import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import {
  Printer,
  X,
  Send,
  CheckCircle2,
  HardHat,
  Phone,
  MapPin,
  MessageSquare,
  Edit2,
} from 'lucide-react';

interface InvoicePreviewModalProps {
  sale: any;
  onClose: () => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({ sale, onClose }) => {
  const navigate = useNavigate();
  const { loadSaleForEdit } = useCartStore();
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [customMobile, setCustomMobile] = useState(sale.customerMobile || '');

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const shop = settingsData?.settings || {
    shopName: 'Vaibhav Traders, Kashil',
    shopAddress: 'Sadguru Nivas, Near ST Stand, Pal Road, Kashil 415519',
    shopMobile: '+91 9657982117',
    gstin: '27ABCDE1234F1Z5',
    termsAndConditions: '1. Goods once sold will not be accepted without tax receipt.\n2. Subject to Kolhapur jurisdiction.',
  };

  const currentSaleTotal = Number(sale.grandTotal || 0);
  const previousBalance = Number(sale.previousBalance ?? sale.customer?.currentBalance ?? 0);
  const totalBillWithPrevious = currentSaleTotal + previousBalance;
  const paidAmount = Number(sale.paidAmount || 0);
  const netClosingDue = Math.max(0, totalBillWithPrevious - paidAmount);
  const labourCharge = Number(sale.labourCharge || 0);
  const transportationCharge = Number(sale.transportationCharge || 0);

  const buildWhatsAppText = () => {
    const shopNameStr = shop.shopName || 'Vaibhav Traders, Kashil';
    const dateStr = new Date(sale.createdAt || sale.invoiceDate).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    let msg = `*TAX INVOICE / BILL*\n`;
    msg += `*${shopNameStr}*\n`;
    msg += `----------------------------------------\n`;
    msg += `*Invoice #:* ${sale.invoiceNumber}\n`;
    msg += `*Date:* ${dateStr}\n`;
    msg += `*Customer:* ${sale.customerName || 'Walk-in Customer'}\n`;
    if (sale.customerMobile) msg += `*Mobile:* ${sale.customerMobile}\n`;
    msg += `----------------------------------------\n`;
    msg += `*ITEMS:*\n`;

    sale.items?.forEach((item: any, i: number) => {
      msg += `${i + 1}. *${item.productName}*\n   ${item.quantity} ${item.unitSymbol} x Rs.${item.unitPrice} = Rs.${item.totalAmount}\n`;
    });

    if (labourCharge > 0) {
      msg += `- *Labour Charge:* Rs.${labourCharge}\n`;
    }
    if (transportationCharge > 0) {
      msg += `- *Transportation Charge:* Rs.${transportationCharge}\n`;
    }

    msg += `----------------------------------------\n`;
    msg += `*Current Sale Total:* Rs.${currentSaleTotal}\n`;
    if (previousBalance > 0) {
      msg += `*Previous Balance:* Rs.${previousBalance}\n`;
    }
    msg += `*TOTAL AMOUNT PAYABLE:* Rs.${totalBillWithPrevious}\n`;
    msg += `*Paid Today:* Rs.${paidAmount} (${sale.paymentMethod})\n`;
    if (netClosingDue > 0) {
      msg += `*NET OUTSTANDING DUE:* Rs.${netClosingDue}\n`;
    } else {
      msg += `*STATUS:* FULLY PAID / NO DUE\n`;
    }
    msg += `----------------------------------------\n`;
    msg += `Thank you for shopping with us!`;

    return msg;
  };

  const handleSendWhatsApp = (mobileNumber: string) => {
    let cleanMobile = mobileNumber.replace(/[^0-9]/g, '');
    if (cleanMobile.length === 10) {
      cleanMobile = `91${cleanMobile}`;
    }

    const text = buildWhatsAppText();
    const waUrl = `https://wa.me/${cleanMobile}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
    setIsWhatsAppModalOpen(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-3xl w-full max-h-[90vh] p-6 shadow-2xl flex flex-col my-auto overflow-hidden">
        {/* Modal Action Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Tax Invoice Generated</h3>
              <p className="text-xs text-slate-500 font-mono">Invoice #{sale.invoiceNumber}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                loadSaleForEdit(sale);
                onClose();
                navigate('/pos');
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
            >
              <Edit2 className="w-4 h-4" /> Edit Bill
            </button>
            <button
              onClick={() => setIsWhatsAppModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs shadow-md transition flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Send via WhatsApp
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md transition flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Bill Area */}
        <div className="flex-1 overflow-y-auto py-2 pr-1">
          <div id="printable-invoice" className="space-y-6 text-slate-900 font-sans p-2">
            {/* Shop Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-amber-500 text-slate-950 rounded-2xl shadow-md">
                  <HardHat className="w-8 h-8 stroke-[2.5]" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {shop.shopName || 'Vaibhav Traders, Kashil'}
                  </h1>
                  <p className="text-xs text-slate-600 mt-1">
                    {shop.shopAddress || 'Plot 42, Industrial Estate, Kolhapur-Sangli Road, MH 416005'}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 font-mono">
                    {shop.gstin && <span>GSTIN: {shop.gstin}</span>}
                    {shop.shopMobile && <span>Ph: {shop.shopMobile}</span>}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 bg-amber-100 text-amber-900 font-extrabold text-xs rounded-lg font-mono uppercase">
                  TAX INVOICE
                </span>
                <div className="text-xs font-mono text-slate-500 mt-2">
                  <div><strong className="text-slate-700">Invoice #:</strong> {sale.invoiceNumber}</div>
                  <div><strong className="text-slate-700">Date:</strong> {new Date(sale.createdAt || sale.invoiceDate).toLocaleString('en-IN')}</div>
                </div>
              </div>
            </div>

            {/* Customer & Payment Info Header */}
            <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Billed To (Customer Details)
                </span>
                <h4 className="font-bold text-slate-900 text-sm">{sale.customerName || 'Walk-in Cash Customer'}</h4>
                {sale.customerMobile && (
                  <div className="text-xs text-slate-600 font-mono mt-0.5 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{sale.customerMobile}</span>
                  </div>
                )}
                {sale.customerAddress && (
                  <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{sale.customerAddress}</span>
                  </div>
                )}
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Payment Details
                </span>
                <div className="text-xs text-slate-700 font-medium">
                  <div>Payment Method: <span className="font-bold font-mono text-amber-700 uppercase">{sale.paymentMethod}</span></div>
                  <div>Paid Amount: <span className="font-bold font-mono text-emerald-700">{formatCurrency(sale.paidAmount)}</span></div>
                  {sale.dueAmount > 0 && (
                    <div className="text-rose-600 font-bold">Credit Due: {formatCurrency(sale.dueAmount)}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Item Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Product Description</th>
                    <th className="py-2.5 px-3">HSN/SAC</th>
                    <th className="py-2.5 px-3 text-center">Qty & Unit</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sale.items?.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {item.productName}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{item.hsnSac || '7318'}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                        {formatQuantity(item.quantity)} {item.unitSymbol}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatCurrency(item.unitPrice)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(item.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tax Breakdown & Totals */}
            <div className="flex items-start justify-between gap-6 pt-2">
              <div className="flex-1 space-y-2 text-xs text-slate-500">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-700 block mb-1">Terms & Conditions:</span>
                  <p className="whitespace-pre-line">{shop.termsAndConditions}</p>
                </div>
              </div>

              <div className="w-80 bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal:</span>
                  <span className="font-bold">{formatCurrency(sale.subtotal)}</span>
                </div>

                {labourCharge > 0 && (
                  <div className="flex justify-between text-slate-700 font-semibold">
                    <span>Labour Charge:</span>
                    <span>{formatCurrency(labourCharge)}</span>
                  </div>
                )}

                {transportationCharge > 0 && (
                  <div className="flex justify-between text-slate-700 font-semibold">
                    <span>Transportation Charge:</span>
                    <span>{formatCurrency(transportationCharge)}</span>
                  </div>
                )}

                <div className="flex justify-between text-xs font-bold text-slate-800 border-t border-slate-200 pt-2">
                  <span>Current Sale Bill Total:</span>
                  <span className="font-extrabold">{formatCurrency(currentSaleTotal)}</span>
                </div>

                {previousBalance > 0 && (
                  <div className="flex justify-between text-slate-800 font-bold bg-amber-50/80 px-2 py-1 rounded-md border border-amber-200 text-amber-950">
                    <span>Previous Balance:</span>
                    <span className="font-extrabold">{formatCurrency(previousBalance)}</span>
                  </div>
                )}

                <div className="flex justify-between text-xs font-extrabold text-slate-900 border-t-2 border-slate-400 pt-2 bg-amber-100/80 px-2 py-1.5 rounded-lg text-amber-950">
                  <span>TOTAL BILL / PAYABLE:</span>
                  <span className="text-amber-900 font-extrabold text-sm">{formatCurrency(totalBillWithPrevious)}</span>
                </div>

                <div className="flex justify-between text-slate-700 font-semibold pt-1">
                  <span>Paid Today ({sale.paymentMethod}):</span>
                  <span className="text-emerald-700 font-extrabold">{formatCurrency(paidAmount)}</span>
                </div>

                <div className="flex justify-between text-xs font-extrabold text-rose-700 pt-2 border-t border-slate-300">
                  <span>Net Outstanding Balance Due:</span>
                  <span className="font-extrabold text-sm">{formatCurrency(netClosingDue)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 pt-4 flex justify-end gap-3 shrink-0 print:hidden">
          <button
            onClick={() => setIsWhatsAppModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Send Bill on WhatsApp
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition"
          >
            Close & Start Next Bill
          </button>
        </div>
      </div>

      {/* WhatsApp Options Modal */}
      {isWhatsAppModalOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-emerald-600">
                <MessageSquare className="w-6 h-6" />
                <h3 className="font-extrabold text-slate-900 text-base">Send Bill via WhatsApp</h3>
              </div>
              <button
                onClick={() => setIsWhatsAppModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {sale.customerMobile && (
                <button
                  onClick={() => handleSendWhatsApp(sale.customerMobile)}
                  className="w-full p-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-between transition text-left group"
                >
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Customer Registered Mobile</span>
                    <span className="font-extrabold font-mono text-slate-900 text-sm">{sale.customerMobile}</span>
                  </div>
                  <Send className="w-5 h-5 text-emerald-600 group-hover:translate-x-1 transition-transform" />
                </button>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Or Send to Custom WhatsApp Mobile Number:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customMobile}
                    onChange={(e) => setCustomMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={() => handleSendWhatsApp(customMobile)}
                    disabled={!customMobile.trim()}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsWhatsAppModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
