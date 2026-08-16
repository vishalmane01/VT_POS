import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import { StatCard } from '../components/ui/StatCard';
import { InvoicePreviewModal } from '../components/invoice/InvoicePreviewModal';
import {
  IndianRupee,
  TrendingUp,
  CreditCard,
  Users,
  Truck,
  AlertTriangle,
  Clock,
  RefreshCw,
  Calendar,
  Eye,
  FileText,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const getTodayISO = () => new Date().toISOString().slice(0, 10);
  const getYesterdayISO = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [selectedSaleForPreview, setSelectedSaleForPreview] = useState<any | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dashboardStats', selectedDate],
    queryFn: () => fetchApi<any>(`/dashboard/stats?date=${selectedDate}`),
    refetchInterval: 30000,
  });

  const stats = data?.stats || {
    todaySales: 0,
    todayOrdersCount: 0,
    todayProfit: 0,
    cashCollection: 0,
    upiCollection: 0,
    creditSalesTotal: 0,
    customerOutstandingTotal: 0,
    supplierPayableTotal: 0,
    lowStockCount: 0,
    recentSales: [],
  };

  const isToday = selectedDate === getTodayISO();

  return (
    <div className="space-y-6 select-none">
      {/* Top Banner with Date Picker */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Hardware & Construction Overview
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Real-time daily sales, customer credit ledgers, inventory & financial metrics
          </p>
        </div>

        {/* Date Selector & Action Buttons */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 shadow-inner">
            <Calendar className="w-4 h-4 text-amber-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-mono font-extrabold text-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setSelectedDate(getTodayISO())}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition ${isToday
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Today
            </button>
            <button
              onClick={() => setSelectedDate(getYesterdayISO())}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition ${selectedDate === getYesterdayISO()
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Yesterday
            </button>
          </div>

          <button
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4 text-amber-600" />
          </button>
        </div>
      </div>

      {/* Primary Key Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={isToday ? "Today's Sales" : `Sales on ${selectedDate}`}
          value={formatCurrency(stats.todaySales)}
          subtitle={`${stats.todayOrdersCount} Bills Generated`}
          icon={IndianRupee}
          color="amber"
        />
        <StatCard
          title="Estimated Net Profit"
          value={formatCurrency(stats.todayProfit)}
          subtitle="Calculated hardware margins"
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Customer Credit Balance"
          value={formatCurrency(stats.customerOutstandingTotal)}
          subtitle="Total Receivable from Contractors"
          icon={Users}
          color="purple"
        />
        <StatCard
          title="Supplier Payable"
          value={formatCurrency(stats.supplierPayableTotal)}
          subtitle="Outstanding Supplier Balance"
          icon={Truck}
          color="red"
        />
      </div>

      {/* Secondary Cash & Stock Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase">Cash Collection</span>
            <div className="text-xl font-extrabold font-mono text-emerald-600 mt-1">
              {formatCurrency(stats.cashCollection)}
            </div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase">UPI / Digital</span>
            <div className="text-xl font-extrabold font-mono text-sky-600 mt-1">
              {formatCurrency(stats.upiCollection)}
            </div>
          </div>
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase">Low Stock Alert</span>
            <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">
              {stats.lowStockCount} Products
            </div>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Bills / Invoices Table for Selected Date */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            <h3 className="font-extrabold text-slate-900">
              Bills & Invoices Generated on {selectedDate}
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono font-semibold">
            {stats.todayOrdersCount} Total Invoices
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            Loading bills for {selectedDate}...
          </div>
        ) : stats.recentSales.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm font-medium border border-dashed border-slate-300 rounded-2xl">
            No bills or invoices were generated on {selectedDate}. Pick another date from the calendar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-mono border-b border-slate-200 font-bold">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {stats.recentSales.map((sale: any) => (
                  <tr
                    key={sale.id}
                    onClick={() => setSelectedSaleForPreview(sale)}
                    className="hover:bg-slate-50 transition cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-mono text-amber-700 font-extrabold group-hover:underline">
                      {sale.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">
                      {new Date(sale.createdAt || sale.invoiceDate).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-semibold">
                      {sale.customerName}
                      {sale.customerMobile && (
                        <span className="block text-[10px] text-slate-400 font-mono">
                          {sale.customerMobile}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs font-mono font-medium">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-extrabold text-slate-900">
                      {formatCurrency(sale.grandTotal)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSaleForPreview(sale);
                        }}
                        className="px-3 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition inline-flex items-center gap-1 border border-amber-300"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Bill
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Preview Modal */}
      {selectedSaleForPreview && (
        <InvoicePreviewModal
          sale={selectedSaleForPreview}
          onClose={() => setSelectedSaleForPreview(null)}
        />
      )}
    </div>
  );
};
