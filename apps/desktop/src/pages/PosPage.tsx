import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { useCartStore } from '../store/useCartStore';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import { PaymentMethod } from '@hardware-pos/shared-types';
import { InvoicePreviewModal } from '../components/invoice/InvoicePreviewModal';
import { AddCustomerModal } from '../components/customers/AddCustomerModal';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  User,
  UserPlus,
  X,
  ShoppingBag,
  Receipt,
  Phone,
  MapPin,
  Sparkles,
  LayoutGrid,
  List,
  Edit2,
} from 'lucide-react';

export const PosPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string | undefined>();
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [completedSale, setCompletedSale] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const {
    items,
    selectedCustomer,
    walkInName,
    walkInMobile,
    walkInAddress,
    paymentMethod,
    paidAmount,
    labourCharge,
    transportationCharge,
    priceLevel,
    editingSaleId,
    editingInvoiceNumber,
    addItem,
    updateQuantity,
    updateUnitPrice,
    updateDiscount,
    removeItem,
    clearCart,
    cancelEditSale,
    setCustomer,
    setWalkInName,
    setWalkInMobile,
    setWalkInAddress,
    setPaymentMethod,
    setPaidAmount,
    setLabourCharge,
    setTransportationCharge,
    setPriceLevel,
    getSubtotal,
    getTaxTotal,
    getGrandTotal,
  } = useCartStore();

  // Fetch Products
  const { data: productsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products', searchQuery, selectedCatId],
    queryFn: () =>
      fetchApi<any>(
        `/products?q=${encodeURIComponent(searchQuery)}` +
        (selectedCatId ? `&categoryId=${selectedCatId}` : '')
      ),
  });

  // Fetch Categories
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchApi<any>('/categories'),
  });

  // Fetch Customers
  const { data: customersData } = useQuery({
    queryKey: ['customers'],
    queryFn: () => fetchApi<any>('/customers'),
  });

  // Keyboard shortcut listeners (F2 focus search, F9 submit)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'F9' && items.length > 0) {
        e.preventDefault();
        handleCheckout();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items]);

  const grandTotal = getGrandTotal();

  // Auto-set paid amount if Cash or UPI
  useEffect(() => {
    if (paymentMethod === PaymentMethod.CASH || paymentMethod === PaymentMethod.UPI) {
      setPaidAmount(grandTotal);
    } else if (paymentMethod === PaymentMethod.CREDIT_UDHAR) {
      setPaidAmount(0);
    }
  }, [paymentMethod, grandTotal]);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setIsSubmitting(true);

    try {
      const checkoutPayload = {
        customerId: selectedCustomer?.id || null,
        customerName: walkInName || 'Walk-in Cash Customer',
        customerMobile: walkInMobile || null,
        customerAddress: walkInAddress || null,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountPercentage: item.discountPercentage,
        })),
        paymentMethod,
        paidAmount,
        labourCharge,
        transportationCharge,
      };

      const endpoint = editingSaleId ? `/sales/${editingSaleId}` : '/sales';
      const method = editingSaleId ? 'PUT' : 'POST';

      const res: any = await fetchApi(endpoint, {
        method,
        body: JSON.stringify(checkoutPayload),
      });

      if (res.success && res.sale) {
        setCompletedSale(res.sale);
        clearCart();
      }
    } catch (err: any) {
      alert(err.message || 'Sale transaction failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories = categoriesData?.categories || [];
  const products = productsData?.products || [];
  const customers = customersData?.customers || [];

  return (
    <div className="h-[calc(100vh-6rem)] flex gap-4 select-none">
      {/* Left Catalog Area */}
      <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden shadow-sm">
        {/* Top Search Bar */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-3 text-amber-600" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by Name, Category, Brand (e.g. 12mm, cement, supreme)... [F2]"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition font-mono font-medium shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grid / List View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              onClick={() => setViewMode('GRID')}
              title="Grid Cards View"
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'GRID'
                  ? 'bg-amber-500 text-slate-950 shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('LIST')}
              title="List Table View"
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'LIST'
                  ? 'bg-amber-500 text-slate-950 shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1 max-w-xs scrollbar-none">
            <button
              onClick={() => setSelectedCatId(undefined)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${!selectedCatId
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              All Categories
            </button>
            {categories.map((cat: any) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${selectedCatId === cat.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Catalog Display (Grid View or List View) */}
        {isLoadingProducts ? (
          <div className="py-16 text-center text-slate-400 text-sm font-medium">
            Searching hardware catalog...
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-sm font-medium">
            No matching products found. Try searching "cement" or "tmt".
          </div>
        ) : viewMode === 'GRID' ? (
          <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 lg:grid-cols-3 gap-3.5 content-start">
            {products.map((p: any) => (
              <div
                key={p.id}
                onClick={() => addItem(p)}
                className="bg-white hover:bg-amber-50/20 border border-slate-200 hover:border-amber-400 rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:shadow-md group relative flex flex-col justify-between h-fit"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-100/90 text-amber-950 font-extrabold border border-amber-200 uppercase tracking-wider">
                      {p.unit?.symbol || 'Pcs'}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900 mt-2.5 line-clamp-2 group-hover:text-amber-600 transition-colors leading-snug">
                    {p.name}
                  </h4>
                  {p.category?.name && (
                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                      {p.category.name}
                    </span>
                  )}
                </div>

                <div className="mt-3.5 pt-3 border-t border-slate-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase font-extrabold block tracking-wider">Selling Price</span>
                    <span className="text-base font-extrabold text-slate-900 font-mono">
                      {formatCurrency(p.sellingPrice)}
                    </span>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-[10px] font-extrabold block font-mono ${
                        p.currentStock <= p.minStock ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      Stock: {formatQuantity(p.currentStock, p.unit?.allowDecimals)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addItem(p);
                      }}
                      className="mt-1 px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-2xs transition flex items-center gap-1 group-hover:shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pr-1 border border-slate-200 rounded-2xl bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3">Unit</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3 text-center">Category</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                  <th className="py-2.5 px-3 text-right">Selling Price</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {products.map((p: any) => (
                  <tr
                    key={p.id}
                    onClick={() => addItem(p)}
                    className="hover:bg-amber-50/40 transition cursor-pointer group"
                  >
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-extrabold border border-amber-200">
                        {p.unit?.symbol || 'Pcs'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-extrabold text-slate-900 group-hover:text-amber-700 transition">
                        {p.name}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                        {p.category?.name || 'Hardware'}
                      </span>
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono font-extrabold ${p.currentStock <= p.minStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {formatQuantity(p.currentStock, p.unit?.allowDecimals)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-extrabold text-slate-900 text-sm">
                      {formatCurrency(p.sellingPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addItem(p);
                        }}
                        className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-2xs transition inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right Cart Terminal Area */}
      <div className="w-[440px] bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
        <div>
          {/* Edit Mode Banner */}
          {editingSaleId && (
            <div className="bg-amber-50 border border-amber-300 p-2.5 rounded-xl mb-3 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-1.5 text-amber-950 text-xs font-extrabold">
                <Edit2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Editing Invoice #{editingInvoiceNumber}</span>
              </div>
              <button
                onClick={cancelEditSale}
                className="px-2 py-0.5 bg-amber-200 hover:bg-amber-300 text-amber-950 text-[10px] font-extrabold rounded-lg transition"
              >
                Cancel Edit
              </button>
            </div>
          )}

          {/* Cart Header & Clear Button */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2 text-amber-700">
              <ShoppingBag className="w-5 h-5" />
              <h3 className="font-extrabold text-slate-900 text-base">POS Bill Cart</h3>
              <span className="text-xs font-mono bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-extrabold">
                {items.length} items
              </span>
            </div>
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Pricing Tier Selector */}
          <div className="flex gap-1.5 my-3 bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
            {(['sellingPrice', 'contractorPrice', 'wholesalePrice', 'dealerPrice'] as const).map((tier) => (
              <button
                key={tier}
                onClick={() => setPriceLevel(tier)}
                className={`flex-1 py-1 rounded-lg capitalize transition ${priceLevel === tier
                    ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tier.replace('Price', '')}
              </button>
            ))}
          </div>

          {/* Customer Selection & Walk-in Form */}
          <div className="mb-3 space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <User className="w-3 h-3" /> Select Saved Customer
              </span>
              <button
                type="button"
                onClick={() => setIsAddCustomerModalOpen(true)}
                className="text-[11px] text-amber-700 font-extrabold hover:underline flex items-center gap-0.5"
              >
                <UserPlus className="w-3 h-3" /> + Add Customer
              </button>
            </div>

            <select
              value={selectedCustomer?.id || ''}
              onChange={(e) => {
                const c = customers.find((cust: any) => cust.id === e.target.value);
                setCustomer(c || null);
              }}
              className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Select Saved Customer --</option>
              {customers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.mobile}) - {c.customerType}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
              <div>
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Customer Name"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={walkInMobile}
                  onChange={(e) => setWalkInMobile(e.target.value)}
                  placeholder="Mobile Number"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  value={walkInAddress}
                  onChange={(e) => setWalkInAddress(e.target.value)}
                  placeholder="Delivery Address / Project Site Location"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Cart Item List */}
          <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1">
            {items.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs border border-dashed border-slate-300 rounded-2xl font-medium">
                Cart is empty. Click any product from the catalog to add.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.productId}
                  className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900">{item.name}</h5>
                    </div>
                    <button
                      onClick={() => removeItem(item.productId)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200">
                    {/* Quantity Selector */}
                    <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-lg p-0.5">
                      <button
                        onClick={() => {
                          if (item.quantity <= 1) {
                            removeItem(item.productId);
                          } else {
                            updateQuantity(item.productId, item.quantity - 1);
                          }
                        }}
                        className="p-1 text-slate-500 hover:text-slate-900"
                        title="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        step={item.allowDecimals ? '0.1' : '1'}
                        value={item.quantity === 0 ? '' : item.quantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            updateQuantity(item.productId, 0);
                          } else {
                            const parsed = parseFloat(val);
                            if (!isNaN(parsed)) {
                              updateQuantity(item.productId, parsed);
                            }
                          }
                        }}
                        onBlur={() => {
                          if (!item.quantity || item.quantity <= 0) {
                            updateQuantity(item.productId, 1);
                          }
                        }}
                        className="w-12 text-center bg-transparent text-xs font-mono font-bold text-amber-700 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 font-semibold pr-1">{item.unitSymbol}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="p-1 text-slate-500 hover:text-slate-900"
                        title="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Editable Unit Price / Rate */}
                    <div className="flex items-center gap-1 bg-amber-50/70 border border-amber-200 rounded-lg px-2 py-0.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Rate ₹</span>
                      <input
                        type="number"
                        step="any"
                        value={item.unitPrice === 0 ? '' : item.unitPrice}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            updateUnitPrice(item.productId, 0);
                          } else {
                            const parsed = parseFloat(val);
                            if (!isNaN(parsed)) {
                              updateUnitPrice(item.productId, parsed);
                            }
                          }
                        }}
                        placeholder="0"
                        className="w-20 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-right font-mono font-extrabold text-amber-900 focus:outline-none focus:border-amber-500 shadow-sm text-xs"
                      />
                    </div>

                    {/* Total Amount */}
                    <div className="text-right">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Total</span>
                      <span className="text-xs font-extrabold font-mono text-slate-900">
                        {formatCurrency(item.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bill Summary & Payment Section */}
        <div className="pt-3 border-t border-slate-200 space-y-3">
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between items-center">
              <span>Items Subtotal:</span>
              <span className="font-mono font-bold text-slate-900">{formatCurrency(getSubtotal())}</span>
            </div>

            {/* Labour Charge Input */}
            <div className="flex justify-between items-center gap-2">
              <span className="font-semibold text-slate-700">Labour Charge (₹):</span>
              <input
                type="number"
                step="any"
                value={labourCharge === 0 ? '' : labourCharge}
                onChange={(e) => setLabourCharge(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-right font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Transportation Charge Input */}
            <div className="flex justify-between items-center gap-2">
              <span className="font-semibold text-slate-700">Transportation Charge (₹):</span>
              <input
                type="number"
                step="any"
                value={transportationCharge === 0 ? '' : transportationCharge}
                onChange={(e) => setTransportationCharge(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-right font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="text-[10px] text-slate-400 font-medium italic text-right">
              * Product rates are inclusive of GST tax
            </div>

            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total:</span>
              <span className="font-mono text-amber-700">{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { method: PaymentMethod.CASH, label: 'Cash' },
                { method: PaymentMethod.UPI, label: 'UPI / QR' },
                { method: PaymentMethod.CREDIT_UDHAR, label: 'Credit Account' },
              ].map((m) => (
                <button
                  key={m.method}
                  onClick={() => setPaymentMethod(m.method)}
                  className={`py-1.5 rounded-xl text-xs font-extrabold transition ${paymentMethod === m.method
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                    }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || isSubmitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-sm shadow-md shadow-amber-500/20 transition disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {editingSaleId ? <Edit2 className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
            <span>
              {isSubmitting
                ? (editingSaleId ? 'Updating Bill...' : 'Generating Bill...')
                : (editingSaleId ? 'Update & Re-issue Invoice [F9]' : 'Generate Invoice [F9]')}
            </span>
          </button>
        </div>
      </div>

      {/* Invoice Bill Preview Modal */}
      {completedSale && (
        <InvoicePreviewModal
          sale={completedSale}
          onClose={() => setCompletedSale(null)}
        />
      )}

      {/* Add New Customer Modal */}
      <AddCustomerModal
        isOpen={isAddCustomerModalOpen}
        onClose={() => setIsAddCustomerModalOpen(false)}
        onSuccess={(newCustomer) => {
          if (newCustomer) {
            setCustomer(newCustomer);
          }
        }}
      />
    </div>
  );
};
