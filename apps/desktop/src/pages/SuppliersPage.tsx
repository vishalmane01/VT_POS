import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import {
  Truck,
  Plus,
  Search,
  Phone,
  MapPin,
  FileText,
  Edit2,
  Trash2,
  Building2,
  DollarSign,
  PlusCircle,
  X,
  Send,
  Printer,
} from 'lucide-react';

export const SuppliersPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [supplierToEdit, setSupplierToEdit] = useState<any | null>(null);
  const [selectedSupplierForLedger, setSelectedSupplierForLedger] = useState<any | null>(null);
  const [supplierForPayment, setSupplierForPayment] = useState<any | null>(null);

  // Form State for Add / Edit
  const [formName, setFormName] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formGstin, setFormGstin] = useState('');
  const [formPaymentTerms, setFormPaymentTerms] = useState('Net 30 Days');
  const [formOpeningBalance, setFormOpeningBalance] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Payment State
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK_TRANSFER');
  const [payNotes, setPayNotes] = useState('');
  const [payRef, setPayRef] = useState('');
  const [isPaySubmitting, setIsPaySubmitting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['suppliersPage'],
    queryFn: () => fetchApi<any>('/suppliers'),
  });

  const suppliers = data?.suppliers || [];

  const filteredSuppliers = suppliers.filter((s: any) => {
    const term = searchQuery.toLowerCase().trim();
    return (
      s.name.toLowerCase().includes(term) ||
      s.company.toLowerCase().includes(term) ||
      s.mobile.toLowerCase().includes(term) ||
      (s.address && s.address.toLowerCase().includes(term)) ||
      (s.gstin && s.gstin.toLowerCase().includes(term))
    );
  });

  const handleOpenAdd = () => {
    setSupplierToEdit(null);
    setFormName('');
    setFormCompany('');
    setFormMobile('');
    setFormEmail('');
    setFormAddress('');
    setFormGstin('');
    setFormPaymentTerms('Net 30 Days');
    setFormOpeningBalance('0');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (sup: any) => {
    setSupplierToEdit(sup);
    setFormName(sup.name);
    setFormCompany(sup.company || '');
    setFormMobile(sup.mobile);
    setFormEmail(sup.email || '');
    setFormAddress(sup.address || '');
    setFormGstin(sup.gstin || '');
    setFormPaymentTerms(sup.paymentTerms || 'Net 30 Days');
    setFormOpeningBalance(String(sup.openingBalance || 0));
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      if (supplierToEdit) {
        await fetchApi(`/suppliers/${supplierToEdit.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: formName,
            company: formCompany,
            mobile: formMobile,
            email: formEmail,
            address: formAddress,
            gstin: formGstin,
            paymentTerms: formPaymentTerms,
          }),
        });
      } else {
        await fetchApi('/suppliers', {
          method: 'POST',
          body: JSON.stringify({
            name: formName,
            company: formCompany,
            mobile: formMobile,
            email: formEmail,
            address: formAddress,
            gstin: formGstin,
            paymentTerms: formPaymentTerms,
            openingBalance: parseFloat(formOpeningBalance) || 0,
          }),
        });
      }

      setIsAddModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['suppliersPage'] });
    } catch (err: any) {
      setFormError(err.message || 'Failed to save supplier details');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) {
      setPayError('Please enter a valid payment amount');
      return;
    }

    setIsPaySubmitting(true);
    setPayError(null);

    try {
      await fetchApi(`/suppliers/${supplierForPayment.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount,
          paymentMethod: payMethod,
          notes: payNotes,
          referenceNo: payRef,
        }),
      });

      setPayAmount('');
      setPayNotes('');
      setPayRef('');
      setSupplierForPayment(null);
      queryClient.invalidateQueries({ queryKey: ['suppliersPage'] });
    } catch (err: any) {
      setPayError(err.message || 'Failed to record supplier payment');
    } finally {
      setIsPaySubmitting(false);
    }
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-600" /> Supplier & Vendor Management
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Manage material depots (Cement, Steel, Paints, Tools), purchase payables & credit ledgers
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add New Supplier / Vendor
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search supplier by contact name, company/firm, mobile, GSTIN..."
          className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition shadow-sm"
        />
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs font-semibold">
            Loading supplier accounts...
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 text-xs font-semibold bg-white rounded-2xl border border-slate-200">
            No matching supplier accounts found.
          </div>
        ) : (
          filteredSuppliers.map((s: any) => (
            <div
              key={s.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-amber-600 shrink-0" /> {s.company || s.name}
                    </h4>
                    {s.company && s.name && (
                      <span className="text-xs text-slate-500 font-semibold block mt-0.5">
                        Contact Person: {s.name}
                      </span>
                    )}
                  </div>
                  {s.gstin && (
                    <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 font-semibold">
                      GSTIN: {s.gstin}
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 font-medium">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono">{s.mobile}</span>
                  </div>
                  {s.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.address}</span>
                    </div>
                  )}
                  {s.paymentTerms && (
                    <div className="text-[11px] text-slate-500 font-semibold pt-1">
                      Terms: <span className="text-amber-800">{s.paymentTerms}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-6 pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Outstanding Payable
                    </span>
                    <span className="text-lg font-extrabold font-mono text-rose-600">
                      {formatCurrency(s.currentBalance)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSupplierForPayment(s)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-extrabold text-white flex items-center gap-1 shadow-xs transition"
                    >
                      <DollarSign className="w-3.5 h-3.5" /> Pay
                    </button>
                    <button
                      onClick={() => setSelectedSupplierForLedger(s)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-amber-700 flex items-center gap-1 border border-slate-300 transition"
                    >
                      <FileText className="w-3.5 h-3.5" /> Ledger
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEdit(s)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1 border border-slate-300"
                  >
                    <Edit2 className="w-3 h-3 text-amber-600" /> Edit
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Supplier Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-600" />
                {supplierToEdit ? 'Edit Supplier Details' : 'Add New Supplier / Vendor'}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Company / Firm Name *</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    placeholder="e.g. UltraTech Cement Depot"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Contact Person Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    value={formGstin}
                    onChange={(e) => setFormGstin(e.target.value)}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Address / Depot Location</label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="e.g. Plot 12, Industrial Estate, Kolhapur"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Payment Terms</label>
                  <select
                    value={formPaymentTerms}
                    onChange={(e) => setFormPaymentTerms(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Immediate Cash">Immediate Cash</option>
                    <option value="Net 7 Days">Net 7 Days</option>
                    <option value="Net 15 Days">Net 15 Days</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                  </select>
                </div>
                {!supplierToEdit && (
                  <div>
                    <label className="block text-slate-700 mb-1">Opening Payable Balance (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={formOpeningBalance}
                      onChange={(e) => setFormOpeningBalance(e.target.value)}
                      placeholder="0"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                )}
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
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Supplier Payment Modal */}
      {supplierForPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                Record Payment to Supplier
              </h3>
              <button
                onClick={() => setSupplierForPayment(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <div className="font-extrabold text-slate-900">{supplierForPayment.company || supplierForPayment.name}</div>
              <div className="text-slate-500">Current Outstanding Payable: <strong className="text-rose-600 font-mono">{formatCurrency(supplierForPayment.currentBalance)}</strong></div>
            </div>

            {payError && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold rounded-xl">
                {payError}
              </div>
            )}

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Payment Amount (₹) *</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-emerald-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                >
                  <option value="BANK_TRANSFER">Bank Transfer / NEFT / RTGS</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="UPI">UPI / GPay</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Txn Ref / Cheque No.</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="e.g. NEFT-984210"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Remarks / Notes</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Part payment against cement invoice"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSupplierForPayment(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPaySubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm disabled:opacity-50"
                >
                  {isPaySubmitting ? 'Saving...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Ledger Statement Modal */}
      {selectedSupplierForLedger && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 print:hidden">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200">
                  <FileText className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Supplier Ledger Statement
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {selectedSupplierForLedger.company || selectedSupplierForLedger.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" /> Print Statement
                </button>
                <button
                  onClick={() => setSelectedSupplierForLedger(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">{selectedSupplierForLedger.company || selectedSupplierForLedger.name}</h4>
                <div className="text-xs text-slate-600 font-medium mt-0.5">
                  Mobile: <strong className="font-mono">{selectedSupplierForLedger.mobile}</strong>
                  {selectedSupplierForLedger.gstin && <span className="ml-3 font-mono">GSTIN: {selectedSupplierForLedger.gstin}</span>}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Balance Payable</span>
                <span className="text-xl font-extrabold font-mono text-rose-600">
                  {formatCurrency(selectedSupplierForLedger.currentBalance)}
                </span>
              </div>
            </div>

            {/* Ledger Records Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Description / Ref #</th>
                    <th className="py-2.5 px-3 text-right text-emerald-700">Debit (Paid)</th>
                    <th className="py-2.5 px-3 text-right text-rose-700">Credit (Billed)</th>
                    <th className="py-2.5 px-3 text-right">Balance Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {selectedSupplierForLedger.ledgers?.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No ledger transactions recorded yet for this supplier.
                      </td>
                    </tr>
                  ) : (
                    selectedSupplierForLedger.ledgers?.map((l: any, idx: number) => (
                      <tr key={l.id || idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-slate-500 text-[11px]">
                          {new Date(l.date).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {l.description}
                          {l.referenceNo && (
                            <span className="block text-[10px] font-mono text-slate-400">
                              Ref: {l.referenceNo}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-600 font-bold">
                          {l.debit > 0 ? formatCurrency(l.debit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-600 font-bold">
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

            <div className="border-t border-slate-200 pt-4 flex justify-end">
              <button
                onClick={() => setSelectedSupplierForLedger(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
