import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FileText,
  Download,
  Plus,
  Send,
  X,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';

interface CustomerLedgerModalProps {
  customer: any;
  onClose: () => void;
  onOpenPurchasedItems?: () => void;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  customer: initialCustomer,
  onClose,
  onOpenPurchasedItems,
}) => {
  const queryClient = useQueryClient();
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('CASH');
  const [payNotes, setPayNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const customerId = typeof initialCustomer === 'string' ? initialCustomer : initialCustomer?.id;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['customerLedger', customerId],
    queryFn: () => fetchApi<any>(`/customers/${customerId}`),
    enabled: !!customerId,
  });

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const customer = data?.customer || (typeof initialCustomer === 'object' ? initialCustomer : null);
  const shopName = settingsData?.settings?.shopName || 'Vaibhav Traders, Kashil';

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) {
      setPaymentError('Please enter a valid payment amount');
      return;
    }

    setIsSubmitting(true);
    setPaymentError(null);
    setPaymentSuccessMsg(null);

    try {
      const res: any = await fetchApi(`/customers/${customer.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount,
          paymentMethod: payMethod,
          notes: payNotes,
        }),
      });

      if (res.success) {
        setPaymentSuccessMsg(`Payment of ${formatCurrency(amount)} recorded successfully!`);
        setPayAmount('');
        setPayNotes('');
        setIsRecordPaymentOpen(false);
        refetch();
        queryClient.invalidateQueries({ queryKey: ['customersPage'] });
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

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

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`CUSTOMER ACCOUNT LEDGER STATEMENT | Date: ${dateStr}`, 10, 18);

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
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`Total Transactions: ${customer.ledgers?.length || 0}`, 120, 34);

    const isDue = (customer.currentBalance || 0) > 0;
    if (isDue) {
      doc.setTextColor(225, 29, 72);
      doc.text(`Net Outstanding Balance: Rs.${(customer.currentBalance || 0).toLocaleString('en-IN')}`, 120, 42);
    } else {
      doc.setTextColor(16, 185, 129);
      doc.text(`Net Balance: Rs.${(customer.currentBalance || 0).toLocaleString('en-IN')}`, 120, 42);
    }

    // 3. Build Ledger AutoTable Rows
    const tableRows = (customer.ledgers || []).map((l: any, idx: number) => [
      idx + 1,
      new Date(l.date).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      `${l.description}`,
      l.debit > 0 ? `Rs.${Number(l.debit).toFixed(2)}` : '-',
      l.credit > 0 ? `Rs.${Number(l.credit).toFixed(2)}` : '-',
      `Rs.${Number(l.balance).toFixed(2)}`,
    ]);

    // AutoTable layout: printable width = 190mm (left margin 10mm, right margin 10mm)
    autoTable(doc, {
      startY: 56,
      margin: { left: 10, right: 10 },
      head: [['#', 'Date & Time', 'Description', 'Debit (Billed)', 'Credit (Paid)', 'Balance Due']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 41, 59], // dark slate
        textColor: [255, 255, 255],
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
        2: { cellWidth: 70 },
        3: { cellWidth: 26, halign: 'right', textColor: [225, 29, 72] },
        4: { cellWidth: 26, halign: 'right', textColor: [16, 185, 129] },
        5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    const safeName = (customer.name || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`${safeName}_Ledger_Statement.pdf`);
  };

  const handleSendWhatsAppSummary = () => {
    if (!customer) return;
    let mobile = customer.mobile ? customer.mobile.replace(/[^0-9]/g, '') : '';
    if (mobile.length === 10) mobile = `91${mobile}`;

    const dateStr = new Date().toLocaleDateString('en-IN');
    let text = `*CUSTOMER ACCOUNT STATEMENT*\n`;
    text += `*${shopName}*\n`;
    text += `----------------------------------------\n`;
    text += `*Customer:* ${customer.name}\n`;
    text += `*Date:* ${dateStr}\n`;
    text += `*Total Outstanding Due:* Rs.${customer.currentBalance}\n`;
    text += `----------------------------------------\n`;
    text += `Please find your account statement above. Kindly clear pending balance at your earliest convenience. Thank you!`;

    const waUrl = `https://wa.me/${mobile}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[90vh] p-6 shadow-2xl flex flex-col my-auto overflow-hidden">
        {/* Action Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200">
              <FileText className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Customer Ledger Account
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Detailed transaction log & account statement
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPurchasedItems && (
              <button
                onClick={onOpenPurchasedItems}
                className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-extrabold text-xs border border-amber-200 transition flex items-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4 text-amber-600" /> Purchased Items
              </button>
            )}
            <button
              onClick={() => setIsRecordPaymentOpen(!isRecordPaymentOpen)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Receive Payment
            </button>
            <button
              onClick={handleSendWhatsAppSummary}
              className="px-3 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-extrabold text-xs border border-emerald-300 transition flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> WhatsApp
            </button>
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

        {paymentSuccessMsg && (
          <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-2 mt-3 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{paymentSuccessMsg}</span>
          </div>
        )}

        {/* Record Payment Form Collapsible */}
        {isRecordPaymentOpen && (
          <form
            onSubmit={handleRecordPayment}
            className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 mt-3 shrink-0"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-emerald-950 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-700" /> Record Customer Credit Payment Received
              </h4>
              <button
                type="button"
                onClick={() => setIsRecordPaymentOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            {paymentError && (
              <div className="p-2.5 bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-extrabold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Payment Mode
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI / GPay / PhonePe</option>
                  <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Received via GPay Txn #8493"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-6">
          {isLoading || !customer ? (
            <div className="py-16 text-center text-slate-400 text-xs font-semibold">
              Loading ledger account details...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Customer Info Card */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Customer Account
                  </span>
                  <h4 className="font-bold text-slate-900 text-base">{customer.name}</h4>
                  <div className="flex items-center gap-4 text-xs text-slate-600 font-medium mt-1">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="font-mono">{customer.mobile}</strong>
                    </span>
                    {customer.address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{customer.address}</span>
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-mono font-extrabold text-[10px]">
                      {customer.customerType}
                    </span>
                  </div>
                </div>

                {/* Outstanding Balance Banner */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-right min-w-[200px]">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Net Outstanding Balance
                  </span>
                  <span
                    className={`text-xl font-extrabold font-mono block ${
                      customer.currentBalance > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {formatCurrency(customer.currentBalance)}
                  </span>
                </div>
              </div>

              {/* Ledger Transactions Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-right text-rose-700">Debit (Billed)</th>
                      <th className="py-2.5 px-3 text-right text-emerald-700">Credit (Paid)</th>
                      <th className="py-2.5 px-3 text-right">Balance Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {customer.ledgers?.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                          No ledger transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      customer.ledgers?.map((l: any, idx: number) => (
                        <tr key={l.id || idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono text-slate-500 text-[11px]">
                            {new Date(l.date).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {l.description}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-rose-600 font-bold">
                            {l.debit > 0 ? formatCurrency(l.debit) : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-emerald-600 font-bold">
                            {l.credit > 0 ? formatCurrency(l.credit) : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-slate-900">
                            {formatCurrency(l.balance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 pt-4 flex justify-end shrink-0 print:hidden">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
