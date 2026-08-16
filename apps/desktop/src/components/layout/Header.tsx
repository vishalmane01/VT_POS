import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { useAuthStore } from '../../store/useAuthStore';
import { KeyboardShortcutsModal } from '../ui/KeyboardShortcutsModal';
import { Keyboard, LogOut, Bell, Wifi, Store, User } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useAuthStore();
  const [isKeyboardModalOpen, setIsKeyboardModalOpen] = useState(false);

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const shopName = settingsData?.settings?.shopName || 'Vaibhav Traders, Kashil';

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between select-none shadow-sm">
      {/* Left Section: Shortcuts & Active Shop Name */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setIsKeyboardModalOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs text-slate-700 font-semibold transition"
          title="Press for Keyboard Shortcuts"
        >
          <Keyboard className="w-4 h-4 text-amber-600" />
          <span>POS Shortcuts</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white text-amber-700 rounded border border-slate-300">
            F1
          </kbd>
        </button>

        {/* Active Shop Badge */}
        <div className="flex items-center gap-2 px-3.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold max-w-xs truncate shadow-sm">
          <Store className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="truncate">{shopName}</span>
        </div>

        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
          <Wifi className="w-3.5 h-3.5" />
          <span>Cloud Database Active</span>
        </div>
      </div>

      {/* Right Section: Logged-in User Profile */}
      <div className="flex items-center gap-4">
        <button className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500"></span>
        </button>

        <div className="h-6 w-px bg-slate-200"></div>

        {/* User Profile */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 font-extrabold text-sm flex items-center justify-center shadow">
            {user?.name ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
          </div>
          <div className="text-left">
            <div className="text-sm font-extrabold text-slate-900 leading-tight">{user?.name || 'Staff User'}</div>
            <div className="text-[10px] text-amber-600 font-mono font-extrabold tracking-wider uppercase">
              {user?.role || 'CASHIER'}
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition ml-2"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      <KeyboardShortcutsModal
        isOpen={isKeyboardModalOpen}
        onClose={() => setIsKeyboardModalOpen(false)}
      />
    </header>
  );
};
