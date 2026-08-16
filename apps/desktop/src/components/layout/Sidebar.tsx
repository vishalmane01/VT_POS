import React from 'react';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Truck,
  Boxes,
  Scale,
  FileBarChart,
  Settings,
  HardHat,
  ShieldCheck,
  Store,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchApi<any>('/settings'),
  });

  const shopName = settingsData?.settings?.shopName || 'Vaibhav Traders';

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'POS Billing', path: '/pos', icon: ShoppingCart, highlight: true },
    { label: 'Products', path: '/products', icon: Package },
    { label: 'Inventory', path: '/inventory', icon: Boxes },
    { label: 'Units & Conversions', path: '/units', icon: Scale },
    { label: 'Customers & Credit', path: '/customers', icon: Users },
    { label: 'Suppliers', path: '/suppliers', icon: Truck },
    { label: 'Staff & Users', path: '/users', icon: ShieldCheck },
    { label: 'Reports', path: '/reports', icon: FileBarChart },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between select-none shadow-sm">
      <div>
        {/* Shop Logo & Title */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl shadow-md text-slate-950 shrink-0">
            <HardHat className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="overflow-hidden">
            <h1 className="font-extrabold text-sm text-slate-900 tracking-tight leading-tight truncate" title={shopName}>
              {shopName}
            </h1>
            <p className="text-[10px] text-amber-600 font-extrabold tracking-wider uppercase flex items-center gap-1 mt-0.5">
              <Store className="w-3 h-3 inline" /> Hardware POS
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="p-3 space-y-1 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md shadow-amber-500/20'
                      : item.highlight
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* System Quick Status */}
      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
          <span>System Status</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Online / Local DB
          </span>
        </div>
        <div className="text-[11px] text-slate-400 font-mono">v1.0.0 • Hardware Edition</div>
      </div>
    </aside>
  );
};
