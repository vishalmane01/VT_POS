import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { CustomerType } from '@hardware-pos/shared-types';
import { UserPlus, UserCheck, X, User, Phone, MapPin, Building, AlertCircle } from 'lucide-react';

interface AddCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (customer: any) => void;
  customerToEdit?: any | null;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  customerToEdit,
}) => {
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [customerType, setCustomerType] = useState<string>(CustomerType.INDIVIDUAL);
  const [gstin, setGstin] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!customerToEdit;

  useEffect(() => {
    if (customerToEdit) {
      setName(customerToEdit.name || '');
      setMobile(customerToEdit.mobile || '');
      setAddress(customerToEdit.address || '');
      setEmail(customerToEdit.email || '');
      setCustomerType(customerToEdit.customerType || CustomerType.INDIVIDUAL);
      setGstin(customerToEdit.gstin || '');
      setOpeningBalance(customerToEdit.openingBalance ? String(customerToEdit.openingBalance) : '0');
      setNotes(customerToEdit.notes || '');
    } else {
      setName('');
      setMobile('');
      setAddress('');
      setEmail('');
      setCustomerType(CustomerType.INDIVIDUAL);
      setGstin('');
      setOpeningBalance('0');
      setNotes('');
    }
    setError(null);
  }, [customerToEdit, isOpen]);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setMobile('');
    setAddress('');
    setEmail('');
    setCustomerType(CustomerType.INDIVIDUAL);
    setGstin('');
    setOpeningBalance('0');
    setNotes('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!mobile.trim()) {
      setError('Mobile number is required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: any = {
        name: name.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        email: email.trim(),
        customerType,
        gstin: gstin.trim(),
        notes: notes.trim(),
      };

      if (!isEditing) {
        payload.openingBalance = parseFloat(openingBalance) || 0;
      }

      let res: any;
      if (isEditing) {
        res = await fetchApi(`/customers/${customerToEdit.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetchApi('/customers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      if (res.success && res.customer) {
        // Invalidate react-query cache for customers
        queryClient.invalidateQueries({ queryKey: ['customers'] });
        queryClient.invalidateQueries({ queryKey: ['customersPage'] });
        queryClient.invalidateQueries({ queryKey: ['customerLedger'] });
        queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });

        if (onSuccess) {
          onSuccess(res.customer);
        }
        handleClose();
      } else {
        setError(res.message || `Failed to ${isEditing ? 'update' : 'create'} customer`);
      }
    } catch (err: any) {
      setError(err.message || `Failed to ${isEditing ? 'update' : 'create'} customer.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
              {isEditing ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-tight">
                {isEditing ? 'Edit Customer Account' : 'Add New Customer / Contractor'}
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                {isEditing ? 'Update customer details & contact information' : 'Save customer details to database for billing & credit balance'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Name & Mobile Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar / Sharma Builders"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="text-xs font-extrabold text-slate-700 block mb-1">
              Address / Project Delivery Location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Site #42, Main Road, Sector 14, City"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          {/* Customer Type & GSTIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-extrabold text-slate-700 block mb-1">Customer Category / Type</label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <select
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 transition"
                >
                  <option value={CustomerType.INDIVIDUAL}>Individual / Resident</option>
                  <option value={CustomerType.CONTRACTOR}>Contractor</option>
                  <option value={CustomerType.BUILDER}>Builder</option>
                  <option value={CustomerType.ENGINEER}>Engineer / Mason</option>
                  <option value={CustomerType.ARCHITECT}>Architect</option>
                  <option value={CustomerType.COMPANY}>Company / Firm</option>
                  <option value={CustomerType.DEALER}>Dealer / Wholesaler</option>
                  <option value={CustomerType.WALK_IN}>Walk-in</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-extrabold text-slate-700 block mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="e.g. 07AAAAA0000A1Z5"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          {/* Opening Balance (Only shown during creation) */}
          {!isEditing && (
            <div className="pt-1">
              <label className="text-xs font-extrabold text-slate-700 block mb-1">Opening Balance (₹ Initial Due)</label>
              <input
                type="number"
                min="0"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                placeholder="0"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          )}

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 border border-slate-300 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              {isEditing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {isSubmitting ? (isEditing ? 'Updating Customer...' : 'Saving Customer...') : (isEditing ? 'Update Customer' : 'Save Customer to DB')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
