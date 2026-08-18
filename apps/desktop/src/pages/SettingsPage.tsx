import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import {
  Settings,
  Printer,
  Save,
  Store,
  Phone,
  MapPin,
  Mail,
  FileText,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  HardDrive,
  Download,
  Database,
  RefreshCw,
  Lock,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopMobile, setShopMobile] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [thermalPaperSize, setThermalPaperSize] = useState('80mm');
  const [termsAndConditions, setTermsAndConditions] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const { data: backupData, refetch: refetchBackups } = useQuery({
    queryKey: ['backupsList'],
    queryFn: () => fetchApi<any>('/backup/list'),
  });

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true);
    setBackupMsg(null);
    try {
      const res: any = await fetchApi('/backup/create', { method: 'POST' });
      if (res.success) {
        setBackupMsg(`Database backup created: ${res.filename}`);
        refetchBackups();
        setTimeout(() => setBackupMsg(null), 5000);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create database backup');
    } finally {
      setIsCreatingBackup(false);
    }
  };

  useEffect(() => {
    if (data?.settings) {
      const s = data.settings;
      setShopName(s.shopName || '');
      setShopAddress(s.shopAddress || '');
      setShopMobile(s.shopMobile || '');
      setShopEmail(s.shopEmail || '');
      setGstin(s.gstin || '');
      setThermalPaperSize(s.thermalPaperSize || '80mm');
      setTermsAndConditions(
        s.termsAndConditions ||
          '1. Goods once sold will not be accepted without tax receipt.\n2. Subject to Kolhapur jurisdiction.'
      );
    }
  }, [data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setErrorMessage('Shop name is required');
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res: any = await fetchApi('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          shopName: shopName.trim(),
          shopAddress: shopAddress.trim(),
          shopMobile: shopMobile.trim(),
          shopEmail: shopEmail.trim(),
          gstin: gstin.trim(),
          thermalPaperSize,
          termsAndConditions: termsAndConditions.trim(),
        }),
      });

      if (res.success) {
        setSuccessMessage('Shop name & settings updated successfully!');
        queryClient.invalidateQueries({ queryKey: ['settings'] });
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update shop settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 select-none max-w-4xl">
      {/* Header Banner */}
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Shop Profile & System Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Change your shop name, contact address, GSTIN number & print configurations
          </p>
        </div>
        <div className="p-3 bg-amber-100 text-amber-900 rounded-2xl border border-amber-200">
          <Store className="w-6 h-6" />
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in zoom-in-95">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in zoom-in-95">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 text-xs">
          Loading shop settings...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Shop Profile Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Store className="w-4 h-4 text-amber-600" /> Shop Profile & Identity
              </h3>
              <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                Printed on all Tax Invoices
              </span>
            </div>

            <div className="space-y-4">
              {/* Shop Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Shop Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Vaibhav Traders, Kashil"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-amber-500 transition shadow-inner"
                />
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Shop Address & Location
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={shopAddress}
                    onChange={(e) => setShopAddress(e.target.value)}
                    placeholder="e.g. Plot 42, Industrial Estate, Kolhapur-Sangli Road, MH 416005"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              {/* Mobile, GSTIN & Email */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contact Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={shopMobile}
                      onChange={(e) => setShopMobile(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    GSTIN Number
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold uppercase text-slate-900 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Shop Email (Optional)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="email"
                      value={shopEmail}
                      onChange={(e) => setShopEmail(e.target.value)}
                      placeholder="e.g. contact@vaibhavtraders.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Printer & Bill Terms Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Printer className="w-4 h-4 text-amber-600" /> Thermal Printer & Bill Terms
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Printer Paper Size Format
                </label>
                <select
                  value={thermalPaperSize}
                  onChange={(e) => setThermalPaperSize(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500 transition"
                >
                  <option value="80mm">80mm ESC/POS Thermal Receipt</option>
                  <option value="58mm">58mm Mini Thermal Receipt</option>
                  <option value="A4">A4 Standard Sheet Invoice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Invoice Terms & Conditions (Footnote)
                </label>
                <textarea
                  rows={3}
                  value={termsAndConditions}
                  onChange={(e) => setTermsAndConditions(e.target.value)}
                  placeholder="e.g. 1. Goods once sold will not be accepted without tax receipt."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Data Safety & Anti-Deletion Backup Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" /> Data Safety, Security & Anti-Deletion Safeguards
              </h3>
              <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">
                Active Shop Security Protection
              </span>
            </div>

            {/* Security Badges Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>Password Encryption</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Staff passwords are encrypted with bcrypt hashing. No plaintext passwords stored.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                  <HardDrive className="w-4 h-4 text-amber-600" />
                  <span>Soft-Delete Safeguards</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Customers, products, and users with transaction histories are soft-deleted (`active: false`) so bills & ledgers are never lost.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                  <Database className="w-4 h-4 text-sky-600" />
                  <span>Automatic Startup Backup</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  The backend automatically creates a timestamped database snapshot on server startup and keeps 30 days of backups.
                </p>
              </div>
            </div>

            {/* Instant Backup Controls */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3">
              <div>
                <h4 className="font-extrabold text-slate-900 text-xs">Instant Database Backup</h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  Create a manual snapshot copy of your POS database file (`dev.db`) anytime for safe storage.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateBackup}
                disabled={isCreatingBackup}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-2 disabled:opacity-50"
              >
                <Database className="w-4 h-4" />
                {isCreatingBackup ? 'Creating Backup...' : 'Create Instant Database Backup'}
              </button>
            </div>

            {backupMsg && (
              <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{backupMsg}</span>
              </div>
            )}

            {/* Historical Backups Table */}
            {backupData?.backups && backupData.backups.length > 0 && (
              <div className="pt-2">
                <h4 className="font-extrabold text-slate-900 text-xs mb-2">Available Database Backups</h4>
                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200 text-xs">
                  {backupData.backups.map((b: any, idx: number) => (
                    <div key={b.filename || idx} className="p-3 flex items-center justify-between bg-white hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-bold text-slate-800 block text-xs">{b.filename}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Date: {new Date(b.createdAt).toLocaleString('en-IN')} | Size: {(b.sizeBytes / 1024).toFixed(1)} KB
                        </span>
                      </div>
                      <a
                        href={`http://localhost:3001/api/backup/download/${b.filename}`}
                        download={b.filename}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 border border-slate-300 transition"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-600" /> Download .db
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Save Action Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'Saving Shop Profile...' : 'Save Shop Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
