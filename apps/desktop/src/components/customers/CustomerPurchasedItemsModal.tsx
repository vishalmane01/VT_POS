import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import { InvoicePreviewModal } from '../invoice/InvoicePreviewModal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ShoppingBag,
  Download,
  X,
  Search,
  Calendar,
  Clock,
  Package,
  ArrowUpDown,
  FileText,
} from 'lucide-react';

interface CustomerPurchasedItemsModalProps {
  customer: any;
  onClose: () => void;
}

export const CustomerPurchasedItemsModal: React.FC<CustomerPurchasedItemsModalProps> = ({
  customer: initialCustomer,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateFilterMode, setDateFilterMode] = useState<'ALL' | '30DAYS' | '90DAYS' | 'YEAR'>('ALL');
  const [sortOrder, setSortOrder] = useState<'NEWEST' | 'OLDEST' | 'AMOUNT_DESC' | 'AMOUNT_ASC'>('NEWEST');
  const [selectedSaleForInvoicePreview, setSelectedSaleForInvoicePreview] = useState<any | null>(null);

  const customerId = typeof initialCustomer === 'string' ? initialCustomer : initialCustomer?.id;

  const calculateDateRange = () => {
    if (dateFilterMode === 'ALL') return { start: startDate, end: endDate };
    const now = new Date();
    const start = new Date();
    if (dateFilterMode === '30DAYS') start.setDate(start.getDate() - 30);
    else if (dateFilterMode === '90DAYS') start.setDate(start.getDate() - 90);
    else if (dateFilterMode === 'YEAR') start.setFullYear(start.getFullYear() - 1);
    return {
      start: start.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0],
    };
  };

  const { start: effectiveStartDate, end: effectiveEndDate } = calculateDateRange();

  const queryParams = new URLSearchParams();
  if (searchQuery.trim()) queryParams.set('search', searchQuery.trim());
  if (effectiveStartDate) queryParams.set('startDate', effectiveStartDate);
  if (effectiveEndDate) queryParams.set('endDate', effectiveEndDate);

  const { data, isLoading } = useQuery({
    queryKey: ['customerPurchasedItems', customerId, searchQuery, dateFilterMode, startDate, endDate],
    queryFn: () => fetchApi<any>(`/customers/${customerId}/purchased-items?${queryParams.toString()}`),
    enabled: !!customerId,
  });

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const shopName = settingsData?.settings?.shopName || 'Vaibhav Traders, Kashil';

  const customer = data?.customer || (typeof initialCustomer === 'object' ? initialCustomer : null);
  const items: any[] = data?.items || [];
  const summary = data?.summary || {
    totalOrdersCount: 0,
    totalItemsPurchasedCount: 0,
    totalSpent: 0,
    topPurchasedProducts: [],
  };

  // Sort flat items list based on selected sortOrder (defaulting to NEWEST purchase first)
  const sortedItems = useMemo(() => {
    const list = [...items];
    return list.sort((a: any, b: any) => {
      if (sortOrder === 'NEWEST') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortOrder === 'OLDEST') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortOrder === 'AMOUNT_DESC') {
        return Number(b.totalAmount) - Number(a.totalAmount);
      }
      if (sortOrder === 'AMOUNT_ASC') {
        return Number(a.totalAmount) - Number(b.totalAmount);
      }
      return 0;
    });
  }, [items, sortOrder]);

  const handleDownloadPDF = () => {
    if (!customer) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    // 1. Header Banner
    doc.setFillColor(30, 41, 59); // Dark slate
    doc.rect(0, 0, 210, 24, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(shopName, 10, 11);

    const sortLabelMap = {
      NEWEST: 'Newest First',
      OLDEST: 'Oldest First',
      AMOUNT_DESC: 'Highest Amount First',
      AMOUNT_ASC: 'Lowest Amount First',
    };

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`CUSTOMER PURCHASED ITEMS STATEMENT (Sorted: ${sortLabelMap[sortOrder]}) | Date: ${dateStr}`, 10, 18);

    // 2. Customer Summary Card
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(10, 27, 190, 26, 3, 3, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(customer.name, 14, 34);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Mobile: ${customer.mobile || 'N/A'}   |   Type: ${customer.customerType || 'RETAIL'}`, 14, 40);
    if (customer.address) {
      doc.text(`Address: ${customer.address}`, 14, 46);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Total Items: ${summary.totalItemsPurchasedCount || sortedItems.length} Products  |  Bills: ${summary.totalOrdersCount}`, 120, 34);
    doc.text(`Lifetime Spend: Rs.${(summary.totalSpent || 0).toLocaleString('en-IN')}`, 120, 40);
    doc.setTextColor(225, 29, 72);
    doc.text(`Udhar Balance Due: Rs.${(customer.currentBalance || 0).toLocaleString('en-IN')}`, 120, 46);

    // 3. Flat Itemized AutoTable Rows (No Category column for optimal right margin fit)
    const tableRows = sortedItems.map((item: any, idx: number) => [
      idx + 1,
      new Date(item.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      item.invoiceNumber,
      item.productName,
      `${formatQuantity(item.quantity)} ${item.unitSymbol || 'Pcs'}`,
      `Rs.${Number(item.unitPrice).toFixed(2)}`,
      `Rs.${Number(item.totalAmount).toFixed(2)}`,
    ]);

    // AutoTable layout: printable width = 190mm (left margin 10mm, right margin 10mm)
    autoTable(doc, {
      startY: 56,
      margin: { left: 10, right: 10 },
      head: [['#', 'Date & Time', 'Invoice #', 'Product Name', 'Qty', 'Unit Rate', 'Total Amount']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [245, 158, 11], // amber-500
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        overflow: 'linebreak',
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 32 },
        2: { cellWidth: 26, fontStyle: 'bold' },
        3: { cellWidth: 62 },
        4: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
        5: { cellWidth: 21, halign: 'right' },
        6: { cellWidth: 21, halign: 'right', fontStyle: 'bold' },
      },
      alternateRowStyles: {
        fillColor: [255, 255, 255],
      },
    });

    const safeName = (customer.name || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`${safeName}_Purchased_Items.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-5xl w-full max-h-[90vh] p-6 shadow-2xl flex flex-col my-auto overflow-hidden">
        
        {/* Top Action Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-slate-950 shadow-sm border border-amber-400">
              <ShoppingBag className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-lg">
                  Customer Purchased Items Log
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-mono font-extrabold border border-amber-200">
                  Itemized List
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Flat line-item history of all product items purchased by customer till now
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-1.5 active:scale-95"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-6">
          {isLoading || !customer ? (
            <div className="py-20 text-center text-slate-400 text-xs font-semibold">
              Loading customer purchased items history...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Customer Info Banner */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-medium">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Customer Account</span>
                  <h4 className="font-extrabold text-slate-900 text-base mt-0.5">{customer.name}</h4>
                  {customer.mobile && <div className="text-slate-600 font-mono mt-1">Ph: {customer.mobile}</div>}
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold font-mono text-[10px] mt-1.5 border border-amber-200">
                    {customer.customerType || 'RETAIL'}
                  </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Line Items</span>
                  <span className="text-xl font-extrabold font-mono text-slate-900 block mt-0.5">
                    {sortedItems.length} Items
                  </span>
                  <span className="text-[10px] text-slate-400">{summary.totalOrdersCount} Completed Bills</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Lifetime Purchase Spend</span>
                  <span className="text-xl font-extrabold font-mono text-emerald-700 block mt-0.5">
                    {formatCurrency(summary.totalSpent)}
                  </span>
                  <span className="text-[10px] text-slate-400">Total Purchase Value</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Net Credit Due Balance</span>
                  <span className="text-xl font-extrabold font-mono text-rose-600 block mt-0.5">
                    {formatCurrency(customer.currentBalance)}
                  </span>
                  <span className="text-[10px] text-slate-400">Outstanding Credit Balance</span>
                </div>
              </div>

              {/* Search Bar & Date / Sort Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative max-w-md flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search product, SKU, invoice #, category..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition shadow-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Sort Order Selector */}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs">
                    <ArrowUpDown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="font-bold text-slate-500 uppercase text-[10px]">Sort:</span>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as any)}
                      className="bg-transparent font-extrabold text-slate-800 focus:outline-none cursor-pointer text-xs"
                    >
                      <option value="NEWEST">Newest First (Default)</option>
                      <option value="OLDEST">Oldest First</option>
                      <option value="AMOUNT_DESC">Highest Amount First</option>
                      <option value="AMOUNT_ASC">Lowest Amount First</option>
                    </select>
                  </div>

                  {/* Date Filter Quick Modes */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {(['ALL', '30DAYS', '90DAYS', 'YEAR'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          setDateFilterMode(mode);
                          if (mode !== 'ALL') {
                            setStartDate('');
                            setEndDate('');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                          dateFilterMode === mode
                            ? 'bg-amber-500 text-slate-950 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {mode === 'ALL'
                          ? 'All Time'
                          : mode === '30DAYS'
                          ? '30 Days'
                          : mode === '90DAYS'
                          ? '90 Days'
                          : '1 Year'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1 text-xs">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setDateFilterMode('ALL');
                        setStartDate(e.target.value);
                      }}
                      className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                    />
                    <span className="text-slate-400">to</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setDateFilterMode('ALL');
                        setEndDate(e.target.value);
                      }}
                      className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                    />
                  </div>

                  {(searchQuery || startDate || endDate || dateFilterMode !== 'ALL' || sortOrder !== 'NEWEST') && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setStartDate('');
                        setEndDate('');
                        setDateFilterMode('ALL');
                        setSortOrder('NEWEST');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              </div>

              {/* Flat Purchased Items Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-600" />
                    <span>Purchased Items ({sortedItems.length})</span>
                  </h4>
                  <div className="flex items-center gap-1 text-xs text-slate-500 font-mono font-bold">
                    <ArrowUpDown className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      Sorting: {sortOrder === 'NEWEST' ? 'Newest Purchase First (Default)' : sortOrder === 'OLDEST' ? 'Oldest Purchase First' : sortOrder === 'AMOUNT_DESC' ? 'Highest Line Total' : 'Lowest Line Total'}
                    </span>
                  </div>
                </div>

                {sortedItems.length === 0 ? (
                  <div className="py-16 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                    No purchased product items found matching your filter criteria.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Date & Time</th>
                          <th className="py-2.5 px-3">Invoice #</th>
                          <th className="py-2.5 px-3">Product Name</th>
                          <th className="py-2.5 px-3 text-center">Purchased Qty</th>
                          <th className="py-2.5 px-3 text-right">Unit Rate (₹)</th>
                          <th className="py-2.5 px-3 text-right">Total Amount (₹)</th>
                          <th className="py-2.5 px-3 text-center print:hidden">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-medium">
                        {sortedItems.map((item: any, idx: number) => (
                          <tr key={item.id || idx} className="hover:bg-amber-50/40 transition">
                            {/* Date & Time */}
                            <td className="py-2.5 px-3 font-mono text-slate-600 text-[11px] whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>
                                  {new Date(item.createdAt).toLocaleString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            </td>

                            {/* Invoice Number */}
                            <td className="py-2.5 px-3 font-mono">
                              <span className="font-extrabold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {item.invoiceNumber}
                              </span>
                              <span className="block text-[10px] text-slate-400 font-semibold uppercase mt-0.5">
                                {item.paymentMethod}
                              </span>
                            </td>

                            {/* Product Description */}
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              <div className="font-extrabold text-slate-900">{item.productName}</div>
                            </td>

                            {/* Quantity */}
                            <td className="py-2.5 px-3 text-center font-mono font-extrabold text-slate-900">
                              <span className="bg-amber-100/70 text-amber-950 px-2 py-0.5 rounded border border-amber-200">
                                {formatQuantity(item.quantity)} {item.unitSymbol || 'Pcs'}
                              </span>
                            </td>

                            {/* Unit Rate */}
                            <td className="py-2.5 px-3 text-right font-mono text-slate-700 font-semibold">
                              {formatCurrency(item.unitPrice)}
                            </td>

                            {/* Total Amount */}
                            <td className="py-2.5 px-3 text-right font-mono font-extrabold text-emerald-700">
                              {formatCurrency(item.totalAmount)}
                            </td>

                            {/* Action Button */}
                            <td className="py-2.5 px-3 text-center print:hidden">
                              <button
                                onClick={() => setSelectedSaleForInvoicePreview(item.sale || { id: item.saleId, invoiceNumber: item.invoiceNumber })}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-[11px] transition inline-flex items-center gap-1 shadow-xs"
                              >
                                <FileText className="w-3 h-3" /> Bill
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 pt-4 flex justify-end shrink-0 print:hidden">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
          >
            Close
          </button>
        </div>
      </div>

      {/* Invoice Tax Bill Preview Modal */}
      {selectedSaleForInvoicePreview && (
        <InvoicePreviewModal
          sale={selectedSaleForInvoicePreview}
          onClose={() => setSelectedSaleForInvoicePreview(null)}
        />
      )}
    </div>
  );
};
