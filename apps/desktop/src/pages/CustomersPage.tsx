import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import { UserPlus, Phone, MapPin, FileText, Edit2, Trash2, AlertTriangle, Search, ShoppingBag, UploadCloud } from 'lucide-react';
import { AddCustomerModal } from '../components/customers/AddCustomerModal';
import { CustomerLedgerModal } from '../components/customers/CustomerLedgerModal';
import { CustomerPurchasedItemsModal } from '../components/customers/CustomerPurchasedItemsModal';
import { ImportCustomerExcelModal } from '../components/customers/ImportCustomerExcelModal';

export const CustomersPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<any | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<any | null>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);

  const [selectedCustomerForLedgerId, setSelectedCustomerForLedgerId] = useState<string | null>(null);
  const [selectedCustomerForItemsId, setSelectedCustomerForItemsId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customersPage'],
    queryFn: () => fetchApi<any>('/customers'),
  });

  const customers = data?.customers || [];

  const filteredCustomers = customers.filter((c: any) => {
    const term = searchQuery.toLowerCase().trim();
    return (
      c.name.toLowerCase().includes(term) ||
      c.mobile.toLowerCase().includes(term) ||
      (c.address && c.address.toLowerCase().includes(term)) ||
      (c.gstin && c.gstin.toLowerCase().includes(term))
    );
  });

  const handleOpenAdd = () => {
    setCustomerToEdit(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (customer: any) => {
    setCustomerToEdit(customer);
    setIsAddModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!customerToDelete) return;
    setIsDeleting(true);
    setDeleteMessage(null);

    try {
      const res: any = await fetchApi(`/customers/${customerToDelete.id}`, {
        method: 'DELETE',
      });
      queryClient.invalidateQueries({ queryKey: ['customersPage'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setCustomerToDelete(null);
      if (res.message) {
        alert(res.message);
      }
    } catch (err: any) {
      setDeleteMessage(err.message || 'Failed to delete customer');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Customer Credit & Accounts
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Track contractor balances, project delivery sites & ledger statements
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs border border-slate-300 transition flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4 text-amber-600" /> Import Excel / CSV
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Add New Customer / Contractor
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customer by name, mobile, address, GSTIN..."
          className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition shadow-sm"
        />
      </div>

      {/* Customer Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs">
            Loading customer accounts...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 text-xs font-semibold bg-white rounded-2xl border border-slate-200">
            No matching customer accounts found.
          </div>
        ) : (
          filteredCustomers.map((c: any) => (
            <div
              key={c.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base">{c.name}</h4>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                      {c.customerType}
                    </span>
                  </div>
                  {c.gstin && (
                    <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 font-semibold">
                      GSTIN: {c.gstin}
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 font-medium">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{c.mobile}</span>
                  </div>
                  {c.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{c.address}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Card Footer */}
              <div className="mt-6 pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Outstanding Credit Balance
                    </span>
                    <span className="text-lg font-extrabold font-mono text-rose-600">
                      {formatCurrency(c.currentBalance)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedCustomerForItemsId(c.id)}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-xs font-extrabold text-amber-800 flex items-center gap-1 border border-amber-200 transition"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-amber-600" /> Purchased Items
                    </button>
                    <button
                      onClick={() => setSelectedCustomerForLedgerId(c.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 flex items-center gap-1 border border-slate-300 transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" /> Ledger
                    </button>
                  </div>
                </div>

                {/* Edit & Delete Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEdit(c)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1 border border-slate-300"
                  >
                    <Edit2 className="w-3 h-3 text-amber-600" /> Edit
                  </button>
                  <button
                    onClick={() => setCustomerToDelete(c)}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition flex items-center gap-1 border border-rose-200"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setCustomerToEdit(null);
        }}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['customersPage'] });
          queryClient.invalidateQueries({ queryKey: ['customers'] });
        }}
        customerToEdit={customerToEdit}
      />

      {/* Customer Ledger Modal */}
      {selectedCustomerForLedgerId && (
        <CustomerLedgerModal
          customer={selectedCustomerForLedgerId}
          onClose={() => setSelectedCustomerForLedgerId(null)}
          onOpenPurchasedItems={() => {
            setSelectedCustomerForItemsId(selectedCustomerForLedgerId);
            setSelectedCustomerForLedgerId(null);
          }}
        />
      )}

      {/* Customer Purchased Items Modal */}
      {selectedCustomerForItemsId && (
        <CustomerPurchasedItemsModal
          customer={selectedCustomerForItemsId}
          onClose={() => setSelectedCustomerForItemsId(null)}
        />
      )}

      {/* Confirm Customer Deletion Dialog */}
      {customerToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-2xl bg-rose-100 border border-rose-200">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Delete Customer Account</h3>
                <p className="text-xs text-slate-500 font-medium">Confirm customer account removal</p>
              </div>
            </div>

            {deleteMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {deleteMessage}
              </div>
            )}

            <p className="text-xs text-slate-600 font-medium">
              Are you sure you want to delete customer <strong className="text-slate-900 font-extrabold">{customerToDelete.name}</strong> ({customerToDelete.mobile})?
              <br />
              <span className="text-slate-400 block mt-1">
                Note: If this customer has existing sales invoices or ledger history, their account will be marked inactive instead of hard deletion.
              </span>
            </p>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setCustomerToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 border border-slate-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                {isDeleting ? 'Deleting...' : 'Yes, Delete Customer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Customer Excel Modal */}
      {isImportModalOpen && (
        <ImportCustomerExcelModal
          onClose={() => setIsImportModalOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['customersPage'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}
    </div>
  );
};
