import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import { ProductDetailsModal } from '../components/products/ProductDetailsModal';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { ImportExcelModal } from '../components/inventory/ImportExcelModal';
import { exportProductsPDF } from '../utils/exportProductsPDF';
import { Search, Layers, Plus, FileSpreadsheet, Download } from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [isImportExcelOpen, setIsImportExcelOpen] = useState(false);

  const { data, isLoading, refetch: refetchProducts } = useQuery({
    queryKey: ['productsList', search],
    queryFn: () => fetchApi<any>(`/products?q=${encodeURIComponent(search)}`),
  });

  const { data: categoriesData, refetch: refetchCategories } = useQuery({
    queryKey: ['categoriesList'],
    queryFn: () => fetchApi<any>('/categories'),
  });

  const products = data?.products || [];
  const categories = categoriesData?.categories || [];

  const filteredProducts = products.filter((p: any) => {
    if (selectedCategoryFilter === 'ALL') return true;
    return p.categoryId === selectedCategoryFilter;
  });

  return (
    <div className="space-y-6 select-none">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Product Catalog</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Manage hardware products, categories, stock levels, unit conversions & pricing
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportProductsPDF(filteredProducts, 'Hardware Product Catalog Report')}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-2 active:scale-95"
          >
            <Download className="w-4 h-4 text-amber-400" /> Download PDF
          </button>

          <button
            onClick={() => setIsImportExcelOpen(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-2 active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Excel / CSV
          </button>

          <button
            onClick={() => setIsCategoryManagerOpen(true)}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs border border-slate-300 transition flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-amber-600" /> Manage Categories
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-amber-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product name, code, or category..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono font-medium"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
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

      {/* Products Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-700 text-xs uppercase font-mono border-b border-slate-200 font-bold">
            <tr>
              <th className="py-3.5 px-4">Product Name</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Unit</th>
              <th className="py-3.5 px-4 text-right">Purchase Price</th>
              <th className="py-3.5 px-4 text-right">Selling Price</th>
              <th className="py-3.5 px-4 text-center">Current Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  Loading product catalog...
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
                <tr
                  key={p.id}
                  onClick={() => {
                    setSelectedProduct(p);
                    setIsDetailsOpen(true);
                  }}
                  className="hover:bg-amber-50/60 cursor-pointer transition group"
                >
                  <td className="py-3 px-4 text-slate-900 font-bold group-hover:text-amber-800">
                    <div>{p.name}</div>
                    {p.variants && p.variants.length > 0 && (
                      <span className="inline-block mt-0.5 text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-semibold">
                        {p.variants.length} Variants
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs font-semibold">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px]">
                      {p.category?.name || 'General'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                    {p.unit?.symbol}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-500 font-semibold">
                    {formatCurrency(p.purchasePrice || 0)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-slate-900">
                    {formatCurrency(p.sellingPrice)}
                  </td>
                  <td className="py-3 px-4 text-center font-mono">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        p.currentStock <= p.minStock
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      }`}
                    >
                      {formatQuantity(p.currentStock, p.unit?.allowDecimals)} {p.unit?.symbol}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Product Details & Stock Update History Modal */}
      <ProductDetailsModal
        product={selectedProduct}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
      />

      {/* Category Manager Modal */}
      <CategoryManagerModal
        isOpen={isCategoryManagerOpen}
        onClose={() => setIsCategoryManagerOpen(false)}
        onCategoryChanged={() => {
          refetchCategories();
          refetchProducts();
        }}
      />

      {/* Bulk Import Products from Excel / CSV Sheet Modal */}
      {isImportExcelOpen && (
        <ImportExcelModal
          onClose={() => setIsImportExcelOpen(false)}
          onSuccess={() => {
            refetchProducts();
            refetchCategories();
          }}
        />
      )}
    </div>
  );
};
