import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import {
  FileBarChart,
  Printer,
  Calendar,
  TrendingUp,
  DollarSign,
  Package,
  Users,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  Filter,
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const [activeReportTab, setActiveReportTab] = useState<'SALES' | 'GST' | 'CREDIT' | 'STOCK'>('SALES');
  const [dateFilter, setDateFilter] = useState<'TODAY' | 'MONTH' | '30DAYS' | 'YEAR'>('MONTH');

  const { data: dashboardData, isLoading: isDashboardLoading } = useQuery({
    queryKey: ['reportsDashboardStats'],
    queryFn: () => fetchApi<any>('/dashboard/stats'),
  });

  const { data: productsData, isLoading: isProductsLoading } = useQuery({
    queryKey: ['reportsProducts'],
    queryFn: () => fetchApi<any>('/products'),
  });

  const { data: customersData, isLoading: isCustomersLoading } = useQuery({
    queryKey: ['reportsCustomers'],
    queryFn: () => fetchApi<any>('/customers'),
  });

  const stats = dashboardData?.stats || {
    todaySales: 0,
    todayOrdersCount: 0,
    todayProfit: 0,
    cashCollection: 0,
    upiCollection: 0,
    creditSalesTotal: 0,
    customerOutstandingTotal: 0,
    supplierPayableTotal: 0,
    lowStockCount: 0,
    topSellingProducts: [],
    salesTrend: [],
  };

  const products = productsData?.products || [];
  const customers = customersData?.customers || [];

  // Valuation Calculations
  const stockValuationCost = products.reduce(
    (acc: number, p: any) => acc + (p.purchasePrice || p.costPrice || 0) * (p.currentStock || 0),
    0
  );
  const stockValuationSelling = products.reduce(
    (acc: number, p: any) => acc + (p.sellingPrice || 0) * (p.currentStock || 0),
    0
  );
  const potentialProfitMargin = stockValuationSelling - stockValuationCost;

  // Customers with Credit Due
  const creditCustomers = customers.filter((c: any) => c.currentBalance > 0);

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FileBarChart className="w-6 h-6 text-amber-600" /> Financial & Business Reports
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Daily sales summary, GST tax statements, contractor credit aging & stock valuation
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">
            <button
              onClick={() => setDateFilter('TODAY')}
              className={`px-3 py-1.5 rounded-lg transition ${
                dateFilter === 'TODAY' ? 'bg-white text-slate-900 shadow-xs font-extrabold' : 'hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilter('MONTH')}
              className={`px-3 py-1.5 rounded-lg transition ${
                dateFilter === 'MONTH' ? 'bg-white text-slate-900 shadow-xs font-extrabold' : 'hover:text-slate-900'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setDateFilter('30DAYS')}
              className={`px-3 py-1.5 rounded-lg transition ${
                dateFilter === '30DAYS' ? 'bg-white text-slate-900 shadow-xs font-extrabold' : 'hover:text-slate-900'
              }`}
            >
              30 Days
            </button>
          </div>

          <button
            onClick={handlePrintReport}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
          >
            <Printer className="w-4 h-4" /> Print / Export Report
          </button>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 print:hidden">
        <button
          onClick={() => setActiveReportTab('SALES')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 ${
            activeReportTab === 'SALES'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TrendingUp className="w-4 h-4" /> Sales & Revenue Summary
        </button>

        <button
          onClick={() => setActiveReportTab('GST')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 ${
            activeReportTab === 'GST'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> GST R1 & R2 Tax Statement
        </button>

        <button
          onClick={() => setActiveReportTab('CREDIT')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 ${
            activeReportTab === 'CREDIT'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" /> Contractor Credit Aging
        </button>

        <button
          onClick={() => setActiveReportTab('STOCK')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 ${
            activeReportTab === 'STOCK'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Package className="w-4 h-4" /> Stock Valuation & Margin Analysis
        </button>
      </div>

      {/* Printable Report Section */}
      <div id="printable-invoice" className="space-y-6">
        
        {/* TAB 1: Sales & Revenue */}
        {activeReportTab === 'SALES' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 font-bold block uppercase mb-1">Today's Sales</span>
                <span className="text-2xl font-extrabold font-mono text-emerald-700">
                  {formatCurrency(stats.todaySales)}
                </span>
                <span className="text-[11px] text-slate-400 block mt-1">{stats.todayOrdersCount} Completed Orders</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 font-bold block uppercase mb-1">Cash Collection</span>
                <span className="text-2xl font-extrabold font-mono text-slate-900">
                  {formatCurrency(stats.cashCollection)}
                </span>
                <span className="text-[11px] text-slate-400 block mt-1">Direct Cash Received</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 font-bold block uppercase mb-1">UPI / Digital Payments</span>
                <span className="text-2xl font-extrabold font-mono text-blue-700">
                  {formatCurrency(stats.upiCollection)}
                </span>
                <span className="text-[11px] text-slate-400 block mt-1">GPay, PhonePe, Bank Transfer</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 font-bold block uppercase mb-1">Credit Udhar Sales</span>
                <span className="text-2xl font-extrabold font-mono text-rose-600">
                  {formatCurrency(stats.creditSalesTotal)}
                </span>
                <span className="text-[11px] text-slate-400 block mt-1">Pending Ledger Accounts</span>
              </div>
            </div>

            {/* Fast-Moving Items List */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-base">Top Fast-Moving Products</h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Product Name</th>
                      <th className="py-2.5 px-3 text-right">Quantity Sold</th>
                      <th className="py-2.5 px-3 text-right">Revenue Generated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {stats.topSellingProducts?.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-extrabold text-slate-900">{item.name}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-extrabold text-emerald-700">
                          {formatCurrency(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GST Tax Statement */}
        {activeReportTab === 'GST' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">GST R1 Sales Tax Statement</h3>
                  <p className="text-xs text-slate-500">Summary of intra-state (CGST + SGST @ 9% each) and inter-state tax liability</p>
                </div>
                <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-lg font-mono font-bold text-xs">
                  Standard HSN: 7318
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Taxable Goods Value</span>
                  <span className="text-xl font-extrabold text-slate-900">
                    {formatCurrency(stats.todaySales / 1.18)}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">CGST Collected (9%)</span>
                  <span className="text-xl font-extrabold text-amber-700">
                    {formatCurrency((stats.todaySales - stats.todaySales / 1.18) / 2)}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">SGST Collected (9%)</span>
                  <span className="text-xl font-extrabold text-amber-700">
                    {formatCurrency((stats.todaySales - stats.todaySales / 1.18) / 2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Contractor Credit Aging */}
        {activeReportTab === 'CREDIT' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Contractor & Customer Receivables</h3>
                  <p className="text-xs text-slate-500">Active credit accounts with pending ledger balance due</p>
                </div>
                <span className="text-base font-extrabold font-mono text-rose-600">
                  Total Receivables: {formatCurrency(stats.customerOutstandingTotal)}
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Customer / Contractor</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Mobile</th>
                      <th className="py-2.5 px-3 text-right">Credit Limit</th>
                      <th className="py-2.5 px-3 text-right">Current Due Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {creditCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No pending customer credit accounts! All ledgers are clear.
                        </td>
                      </tr>
                    ) : (
                      creditCustomers.map((c: any) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-extrabold text-slate-900">{c.name}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[10px]">
                              {c.customerType}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{c.mobile}</td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">{formatCurrency(c.creditLimit)}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-rose-600">
                            {formatCurrency(c.currentBalance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Stock Valuation */}
        {activeReportTab === 'STOCK' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 uppercase font-bold block mb-1">Stock Cost Valuation</span>
                <span className="text-2xl font-extrabold text-slate-900">{formatCurrency(stockValuationCost)}</span>
                <span className="text-[11px] text-slate-400 block mt-1">Based on purchase cost price</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 uppercase font-bold block mb-1">Stock Retail Valuation</span>
                <span className="text-2xl font-extrabold text-amber-700">{formatCurrency(stockValuationSelling)}</span>
                <span className="text-[11px] text-slate-400 block mt-1">Based on retail selling prices</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 uppercase font-bold block mb-1">Potential Profit Margin</span>
                <span className="text-2xl font-extrabold text-emerald-700">{formatCurrency(potentialProfitMargin)}</span>
                <span className="text-[11px] text-slate-400 block mt-1">Gross profit margin in inventory</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
