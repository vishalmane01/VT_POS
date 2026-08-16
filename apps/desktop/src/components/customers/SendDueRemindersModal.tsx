import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import {
  Send,
  X,
  Search,
  Users,
  CheckSquare,
  Square,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

interface SendDueRemindersModalProps {
  onClose: () => void;
}

export const SendDueRemindersModal: React.FC<SendDueRemindersModalProps> = ({ onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [sentCustomerIds, setSentCustomerIds] = useState<string[]>([]);
  
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const shopName = settingsData?.settings?.shopName || 'Vaibhav Traders, Kashil';

  const [messageTemplate, setMessageTemplate] = useState(
    `Hello {customer_name}, your outstanding credit balance at ${shopName} is Rs.{due_amount}. Kindly clear your pending payment at your earliest convenience. Thank you!`
  );

  const { data, isLoading } = useQuery({
    queryKey: ['dueCustomersList'],
    queryFn: async () => {
      const res = await fetchApi<any>('/customers/due/list');
      const dueList: any[] = res?.customers || [];
      // Select all by default when loaded
      setSelectedCustomerIds(dueList.map((c: any) => c.id));
      return res;
    },
  });

  const customers: any[] = data?.customers || [];
  const totalDueAmount = data?.totalDueAmount || 0;

  const filteredCustomers = customers.filter((c: any) => {
    const term = searchQuery.toLowerCase().trim();
    return (
      c.name.toLowerCase().includes(term) ||
      c.mobile.toLowerCase().includes(term)
    );
  });

  const isAllSelected =
    filteredCustomers.length > 0 &&
    filteredCustomers.every((c: any) => selectedCustomerIds.includes(c.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const filteredIds = filteredCustomers.map((c: any) => c.id);
      setSelectedCustomerIds(selectedCustomerIds.filter((id) => !filteredIds.includes(id)));
    } else {
      const filteredIds = filteredCustomers.map((c: any) => c.id);
      const newSelected = Array.from(new Set([...selectedCustomerIds, ...filteredIds]));
      setSelectedCustomerIds(newSelected);
    }
  };

  const toggleCustomerSelect = (id: string) => {
    if (selectedCustomerIds.includes(id)) {
      setSelectedCustomerIds(selectedCustomerIds.filter((item) => item !== id));
    } else {
      setSelectedCustomerIds([...selectedCustomerIds, id]);
    }
  };

  const constructMessage = (customer: any) => {
    let msg = messageTemplate;
    msg = msg.replace(/\{customer_name\}/g, customer.name);
    msg = msg.replace(/\{due_amount\}/g, (customer.currentBalance || 0).toLocaleString('en-IN'));
    msg = msg.replace(/\{shop_name\}/g, shopName);
    return msg;
  };

  const sendSingleWhatsApp = (customer: any) => {
    if (!customer.mobile) {
      alert(`Customer ${customer.name} does not have a valid mobile number.`);
      return;
    }

    let mobile = customer.mobile.replace(/[^0-9]/g, '');
    if (mobile.length === 10) mobile = `91${mobile}`;

    const text = constructMessage(customer);
    const waUrl = `https://wa.me/${mobile}?text=${encodeURIComponent(text)}`;
    
    window.open(waUrl, '_blank');

    if (!sentCustomerIds.includes(customer.id)) {
      setSentCustomerIds([...sentCustomerIds, customer.id]);
    }
  };

  const handleSendNextSelected = () => {
    const pendingToSent = customers.filter(
      (c: any) => selectedCustomerIds.includes(c.id) && !sentCustomerIds.includes(c.id)
    );

    if (pendingToSent.length === 0) {
      alert('All selected due customers have been sent reminders!');
      return;
    }

    sendSingleWhatsApp(pendingToSent[0]);
  };

  const insertPlaceholder = (tag: string) => {
    setMessageTemplate((prev) => `${prev} ${tag}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[92vh] p-6 shadow-2xl flex flex-col my-auto overflow-hidden">
        
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shadow-sm">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Send Due Reminders (WhatsApp Broadcast)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Notify all contractors & customers with an outstanding credit balance
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-5">
          {isLoading ? (
            <div className="py-20 text-center text-slate-400 text-xs font-semibold">
              Loading customers with due balances...
            </div>
          ) : (
            <>
              {/* Summary Metrics Banner */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Due Customers Count</span>
                  <span className="text-xl font-extrabold font-mono text-slate-900 block mt-0.5">
                    {customers.length} Customers
                  </span>
                  <span className="text-[10px] text-slate-400">Total Pending Accounts</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Outstanding Balance</span>
                  <span className="text-xl font-extrabold font-mono text-rose-600 block mt-0.5">
                    {formatCurrency(totalDueAmount)}
                  </span>
                  <span className="text-[10px] text-slate-400">Total Credit Receivable</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Selection & Progress</span>
                  <span className="text-xl font-extrabold font-mono text-emerald-700 block mt-0.5">
                    {selectedCustomerIds.length} / {customers.length} Selected
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold">
                    {sentCustomerIds.length} Messages Sent
                  </span>
                </div>
              </div>

              {/* Message Template Editor Box */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-emerald-700" />
                    <span>WhatsApp Reminder Message Template</span>
                  </label>

                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-bold mr-1">Insert Tag:</span>
                    <button
                      type="button"
                      onClick={() => insertPlaceholder('{customer_name}')}
                      className="px-2 py-0.5 rounded bg-emerald-200/70 text-emerald-950 text-[10px] font-mono font-extrabold hover:bg-emerald-300 transition"
                    >
                      {'{customer_name}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertPlaceholder('{due_amount}')}
                      className="px-2 py-0.5 rounded bg-emerald-200/70 text-emerald-950 text-[10px] font-mono font-extrabold hover:bg-emerald-300 transition"
                    >
                      {'{due_amount}'}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={messageTemplate}
                  onChange={(e) => setMessageTemplate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-medium shadow-xs"
                />
              </div>

              {/* Search Bar & Select All Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative max-w-sm flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search due customer by name or mobile..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition shadow-xs"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleSelectAll}
                    className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 hover:text-slate-900 transition bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200"
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                    <span>{isAllSelected ? 'Deselect All' : 'Select All'}</span>
                  </button>

                  <button
                    onClick={handleSendNextSelected}
                    disabled={selectedCustomerIds.length === 0}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-sm transition flex items-center gap-1.5 active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Reminders ({selectedCustomerIds.length - sentCustomerIds.filter((id) => selectedCustomerIds.includes(id)).length} Pending)
                  </button>
                </div>
              </div>

              {/* Due Customers List Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllSelected}
                          onChange={toggleSelectAll}
                          className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Customer Name</th>
                      <th className="py-2.5 px-3">Mobile Number</th>
                      <th className="py-2.5 px-3 text-right">Outstanding Due (₹)</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs font-semibold">
                          No due customers found. All customer credit balances are fully paid!
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((customer: any) => {
                        const isSelected = selectedCustomerIds.includes(customer.id);
                        const isSent = sentCustomerIds.includes(customer.id);

                        return (
                          <tr
                            key={customer.id}
                            className={`hover:bg-slate-50 transition ${
                              isSelected ? 'bg-amber-50/30' : ''
                            }`}
                          >
                            {/* Checkbox */}
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleCustomerSelect(customer.id)}
                                className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>

                            {/* Name */}
                            <td className="py-2.5 px-3 font-extrabold text-slate-900">
                              {customer.name}
                              <span className="inline-block ml-2 px-2 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-mono font-bold">
                                {customer.customerType || 'RETAIL'}
                              </span>
                            </td>

                            {/* Mobile */}
                            <td className="py-2.5 px-3 font-mono text-slate-600">
                              {customer.mobile || 'N/A'}
                            </td>

                            {/* Due Amount */}
                            <td className="py-2.5 px-3 text-right font-mono font-extrabold text-rose-600">
                              {formatCurrency(customer.currentBalance)}
                            </td>

                            {/* Status Badge */}
                            <td className="py-2.5 px-3 text-center">
                              {isSent ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold font-mono border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Sent
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-extrabold font-mono border border-slate-200">
                                  Pending
                                </span>
                              )}
                            </td>

                            {/* Action Button */}
                            <td className="py-2.5 px-3 text-center">
                              <button
                                onClick={() => sendSingleWhatsApp(customer)}
                                className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] shadow-xs transition inline-flex items-center gap-1 active:scale-95"
                              >
                                <Send className="w-3 h-3" /> Send WhatsApp <ExternalLink className="w-3 h-3 opacity-60" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 pt-4 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            Clicking <strong className="text-slate-800">Send WhatsApp</strong> launches WhatsApp with pre-filled message for the customer.
          </div>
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
