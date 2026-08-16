import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import { SearchableUnitSelect } from '../components/common/SearchableUnitSelect';
import { ProductDetailsModal } from '../components/products/ProductDetailsModal';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { ImportExcelModal } from '../components/inventory/ImportExcelModal';
import { exportProductsPDF } from '../utils/exportProductsPDF';
import {
  Boxes,
  Plus,
  Edit2,
  Trash2,
  Search,
  X,
  PlusCircle,
  MinusCircle,
  Eye,
  Layers,
  FileSpreadsheet,
  Download,
} from 'lucide-react';

export const InventoryPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'inventory' | 'movements'>('inventory');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [isImportExcelOpen, setIsImportExcelOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState<any | null>(null);

  // Form states for Add Product
  const [newProductName, setNewProductName] = useState('');
  const [newProductCode, setNewProductCode] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newUnitId, setNewUnitId] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newSellingPrice, setNewSellingPrice] = useState('');
  const [newPurchasePrice, setNewPurchasePrice] = useState('');
  const [newGstRate, setNewGstRate] = useState('18');
  const [newHsnSac, setNewHsnSac] = useState('7318');
  const [newMinStock, setNewMinStock] = useState('10');
  const [newCurrentStock, setNewCurrentStock] = useState('');

  // Form states for Stock Adjust
  const [adjustQuantity, setAdjustQuantity] = useState<string | number>('10');
  const [adjustReason, setAdjustReason] = useState('Manual stock update');
  const [adjustType, setAdjustType] = useState<'ADD' | 'DECREASE'>('ADD');

  // Form states for Edit Product
  const [editSellingPrice, setEditSellingPrice] = useState('');
  const [editPurchasePrice, setEditPurchasePrice] = useState('');
  const [editMinStock, setEditMinStock] = useState('');

  // Fetch Inventory List
  const { data: inventoryData, isLoading, refetch: refetchInventory } = useQuery({
    queryKey: ['inventory', searchQuery],
    queryFn: () => fetchApi<any>(`/inventory?q=${encodeURIComponent(searchQuery)}`),
  });

  // Fetch Stock Movements Log
  const { data: movementsData } = useQuery({
    queryKey: ['inventoryMovements'],
    queryFn: () => fetchApi<any>('/inventory/movements'),
    enabled: activeTab === 'movements',
  });

  // Fetch Categories
  const { data: categoriesData, refetch: refetchCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchApi<any>('/categories'),
  });

  // Fetch Units from Units & Conversions
  const { data: unitsData } = useQuery({
    queryKey: ['units'],
    queryFn: () => fetchApi<any>('/categories/units'),
  });

  const categories = categoriesData?.categories || [];
  const units = unitsData?.units || [];
  const products = inventoryData?.products || [];
  const movements = movementsData?.movements || [];

  // Filter products by category
  const filteredProducts = products.filter((p: any) => {
    if (selectedCategoryFilter === 'ALL') return true;
    return p.categoryId === selectedCategoryFilter;
  });

  // Submit Add Product
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitId) {
      alert('Please select a unit of measurement for this product');
      return;
    }

    try {
      const code = newProductCode.trim() || `PRD-${Date.now().toString().slice(-6)}`;
      const payload = {
        name: newProductName.trim(),
        productCode: code,
        sku: `SKU-${code}`,
        categoryId: newCategoryId || categories[0]?.id,
        unitId: newUnitId || units[0]?.id,
        purchasePrice: newPurchasePrice !== '' ? Number(newPurchasePrice) : 0,
        sellingPrice: newSellingPrice !== '' ? Number(newSellingPrice) : 0,
        mrp: newMrp !== '' ? Number(newMrp) : (newSellingPrice !== '' ? Number(newSellingPrice) : 0),
        gstRate: newGstRate !== '' ? Number(newGstRate) : 18,
        hsnSac: newHsnSac || '7318',
        minStock: newMinStock !== '' ? Number(newMinStock) : 5,
        currentStock: newCurrentStock !== '' ? Number(newCurrentStock) : 0,
      };

      const res: any = await fetchApi('/inventory/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        alert('Product added to inventory successfully!');
        setIsAddModalOpen(false);
        setNewProductName('');
        setNewProductCode('');
        setNewSellingPrice('');
        setNewPurchasePrice('');
        setNewMrp('');
        setNewCurrentStock('');
        refetchInventory();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add product');
    }
  };

  // Submit Stock Adjustment (Add / Decrease stock)
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const numQty = Math.abs(Number(adjustQuantity) || 0);
      const delta = adjustType === 'ADD' ? numQty : -numQty;
      const payload = {
        productId: selectedProduct.id,
        quantityDelta: delta,
        movementType: adjustType === 'ADD' ? 'PURCHASE' : 'DAMAGE',
        notes: adjustReason,
      };

      const res: any = await fetchApi('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        alert(res.message);
        setIsAdjustModalOpen(false);
        refetchInventory();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to adjust stock');
    }
  };

  // Submit Edit Product details
  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const payload = {
        purchasePrice: editPurchasePrice !== '' ? Number(editPurchasePrice) : selectedProduct.purchasePrice,
        sellingPrice: editSellingPrice !== '' ? Number(editSellingPrice) : selectedProduct.sellingPrice,
        minStock: editMinStock !== '' ? Number(editMinStock) : selectedProduct.minStock,
      };

      const res: any = await fetchApi(`/inventory/products/${selectedProduct.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        alert('Product updated successfully!');
        setIsEditModalOpen(false);
        refetchInventory();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update product');
    }
  };

  // Delete / Deactivate Product
  const handleDeleteProduct = async (product: any) => {
    if (confirm(`Are you sure you want to deactivate ${product.name} from inventory?`)) {
      try {
        const res: any = await fetchApi(`/inventory/products/${product.id}`, {
          method: 'DELETE',
        });
        if (res.success) {
          alert('Product deactivated!');
          refetchInventory();
        }
      } catch (err: any) {
        alert(err.message || 'Failed to delete product');
      }
    }
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header Banner */}
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Inventory & Stock Management
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Add new products, manage categories, adjust stock levels, edit prices & audit stock movements
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportProductsPDF(filteredProducts, 'Inventory & Stock Balance Report')}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-2 active:scale-95"
          >
            <Download className="w-4 h-4 text-amber-400" /> Download PDF
          </button>

          <button
            onClick={() => setIsImportExcelOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-2 active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Excel / CSV
          </button>

          <button
            onClick={() => setIsCategoryManagerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs border border-slate-300 transition flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-amber-600" /> Manage Categories
          </button>

          <button
            onClick={() => {
              if (categories.length > 0) setNewCategoryId(categories[0].id);
              if (units.length > 0) setNewUnitId(units[0].id);
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Product to Inventory
          </button>
        </div>
      </div>

      {/* Tabs & Filter */}
      <div className="flex items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              activeTab === 'inventory'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Current Stock ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('movements')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              activeTab === 'movements'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Stock Movement History Log
          </button>
        </div>

        {activeTab === 'inventory' && (
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-amber-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stock..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono font-medium"
            />
          </div>
        )}
      </div>

      {/* Category Filter Pills */}
      {activeTab === 'inventory' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-extrabold uppercase text-slate-500 font-mono tracking-wider whitespace-nowrap mr-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-amber-600" /> Category:
          </span>
          <button
            onClick={() => setSelectedCategoryFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition border ${
              selectedCategoryFilter === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All ({products.length})
          </button>

          {categories.map((c: any) => {
            const count = products.filter((p: any) => p.categoryId === c.id).length;
            const isSelected = selectedCategoryFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategoryFilter(c.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition border ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {c.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === 'inventory' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Purchase Price</th>
                <th className="py-3.5 px-4 text-right">Selling Price</th>
                <th className="py-3.5 px-4 text-center">Current Stock</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 font-medium">
                    No products found for selected category.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p: any) => (
                  <tr key={p.id} className="hover:bg-amber-50/60 cursor-pointer transition group">
                    <td
                      onClick={() => {
                        setSelectedProductDetails(p);
                        setIsDetailsModalOpen(true);
                      }}
                      className="py-3 px-4 font-bold text-slate-900 group-hover:text-amber-800"
                    >
                      {p.name}
                    </td>
                    <td
                      onClick={() => {
                        setSelectedProductDetails(p);
                        setIsDetailsModalOpen(true);
                      }}
                      className="py-3 px-4 text-slate-600 font-semibold"
                    >
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px]">
                        {p.category?.name || 'General'}
                      </span>
                    </td>
                    <td
                      onClick={() => {
                        setSelectedProductDetails(p);
                        setIsDetailsModalOpen(true);
                      }}
                      className="py-3 px-4 text-right font-mono font-semibold text-slate-500"
                    >
                      {formatCurrency(p.purchasePrice || 0)}
                    </td>
                    <td
                      onClick={() => {
                        setSelectedProductDetails(p);
                        setIsDetailsModalOpen(true);
                      }}
                      className="py-3 px-4 text-right font-mono font-extrabold text-slate-900"
                    >
                      {formatCurrency(p.sellingPrice)}
                    </td>
                    <td
                      onClick={() => {
                        setSelectedProductDetails(p);
                        setIsDetailsModalOpen(true);
                      }}
                      className="py-3 px-4 text-center font-mono"
                    >
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${
                          p.currentStock <= p.minStock
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {formatQuantity(p.currentStock, p.unit?.allowDecimals)} {p.unit?.symbol}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* View Details Button */}
                        <button
                          onClick={() => {
                            setSelectedProductDetails(p);
                            setIsDetailsModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200"
                          title="View Full Product Details & Stock History"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Adjust Stock Button */}
                        <button
                          onClick={() => {
                            setSelectedProduct(p);
                            setAdjustQuantity('10');
                            setAdjustType('ADD');
                            setIsAdjustModalOpen(true);
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold text-[11px] border border-amber-300 flex items-center gap-1"
                          title="Add / Decrease Stock"
                        >
                          <Boxes className="w-3.5 h-3.5" /> Adjust
                        </button>

                        {/* Edit Product Button */}
                        <button
                          onClick={() => {
                            setSelectedProduct(p);
                            setEditPurchasePrice(p.purchasePrice ? String(p.purchasePrice) : '');
                            setEditSellingPrice(p.sellingPrice ? String(p.sellingPrice) : '');
                            setEditMinStock(p.minStock ? String(p.minStock) : '5');
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
                          title="Edit Details & Prices"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteProduct(p)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200"
                          title="Deactivate from Inventory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Stock Movement Log Table */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4 text-right">Quantity</th>
                <th className="py-3.5 px-4">Ref Document</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {movements.map((m: any) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(m.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 font-sans">{m.product?.name}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        m.quantity > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {m.movementType}
                    </span>
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold ${
                      m.quantity > 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                  </td>
                  <td className="py-3 px-4 text-amber-700 font-semibold">{m.referenceDoc || '-'}</td>
                  <td className="py-3 px-4 text-slate-700 font-sans">{m.user?.name}</td>
                  <td className="py-3 px-4 text-slate-500 font-sans">{m.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal 1: Add New Product to Inventory */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-600" /> Add New Hardware Product
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-4 text-xs font-medium">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-600 font-bold mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={newProductName}
                    onChange={(e) => setNewProductName(e.target.value)}
                    placeholder="e.g. UltraTech Weather Plus Cement 50kg"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-600 font-bold">Category</label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryManagerOpen(true)}
                      className="text-[11px] font-extrabold text-amber-600 hover:text-amber-700 flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" /> Add Category
                    </button>
                  </div>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-amber-500"
                  >
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Searchable Unit Selector */}
                <div className="col-span-2">
                  <label className="block text-slate-600 font-bold mb-1">
                    Unit of Measurement (Type e.g. "bsg" for Bags, "kg", "pcs")
                  </label>
                  <SearchableUnitSelect
                    units={units}
                    value={newUnitId}
                    onChange={(unitId) => setNewUnitId(unitId)}
                  />
                </div>

                {/* Purchase Price Input (No 0 default, blank space) */}
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Purchase / Cost Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={newPurchasePrice}
                    onChange={(e) => setNewPurchasePrice(e.target.value)}
                    placeholder="e.g. 350"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Selling Price Input (No 0 default, blank space) */}
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newSellingPrice}
                    onChange={(e) => setNewSellingPrice(e.target.value)}
                    placeholder="e.g. 420"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Initial Stock Input (No 0 default, blank space) */}
                <div className="col-span-2">
                  <label className="block text-slate-600 font-bold mb-1">Initial Stock Quantity</label>
                  <input
                    type="number"
                    step="any"
                    value={newCurrentStock}
                    onChange={(e) => setNewCurrentStock(e.target.value)}
                    placeholder="e.g. 100"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Stock Adjustment (Add / Decrease Stock) */}
      {isAdjustModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Adjust Stock Level</h3>
                <p className="text-xs text-amber-700 font-bold mt-0.5">{selectedProduct.name}</p>
              </div>
              <button onClick={() => setIsAdjustModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-4 text-xs font-semibold">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between font-mono">
                <span className="text-slate-600">Current Stock:</span>
                <span className="font-extrabold text-slate-900">
                  {selectedProduct.currentStock} {selectedProduct.unit?.symbol}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustType('ADD')}
                  className={`flex-1 py-2 rounded-xl border font-bold transition flex items-center justify-center gap-1 ${
                    adjustType === 'ADD'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" /> Add Stock (+Qty)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('DECREASE')}
                  className={`flex-1 py-2 rounded-xl border font-bold transition flex items-center justify-center gap-1 ${
                    adjustType === 'DECREASE'
                      ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <MinusCircle className="w-4 h-4" /> Decrease (-Qty)
                </button>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Quantity to {adjustType}</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-extrabold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Reason / Notes</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Received new shipment from depot or damaged in transit"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Edit Product Prices & Details */}
      {isEditModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Edit Product Details</h3>
                <p className="text-xs text-amber-700 font-bold mt-0.5">{selectedProduct.name}</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Purchase Price (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={editPurchasePrice}
                  onChange={(e) => setEditPurchasePrice(e.target.value)}
                  placeholder="e.g. 350"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={editSellingPrice}
                  onChange={(e) => setEditSellingPrice(e.target.value)}
                  placeholder="e.g. 420"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Minimum Stock Alert Threshold</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={editMinStock}
                  onChange={(e) => setEditMinStock(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Product Details & Complete Stock Audit History */}
      <ProductDetailsModal
        product={selectedProductDetails}
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        onAdjustStock={(p) => {
          setSelectedProduct(p);
          setAdjustQuantity('10');
          setAdjustType('ADD');
          setIsAdjustModalOpen(true);
        }}
      />

      {/* Modal 5: Category Management (Add / Remove Category) */}
      <CategoryManagerModal
        isOpen={isCategoryManagerOpen}
        onClose={() => setIsCategoryManagerOpen(false)}
        onCategoryChanged={() => {
          refetchCategories();
          refetchInventory();
        }}
      />

      {/* Modal 6: Bulk Import Products from Excel / CSV Sheet */}
      {isImportExcelOpen && (
        <ImportExcelModal
          onClose={() => setIsImportExcelOpen(false)}
          onSuccess={() => {
            refetchInventory();
            refetchCategories();
          }}
        />
      )}
    </div>
  );
};
