import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../api/client';
import { Scale, Plus, Check, X, ArrowRightLeft, Sparkles } from 'lucide-react';

export const UnitsPage: React.FC = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [unitName, setUnitName] = useState('');
  const [unitSymbol, setUnitSymbol] = useState('');
  const [allowDecimals, setAllowDecimals] = useState(true);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['unitsPage'],
    queryFn: () => fetchApi<any>('/categories/units'),
  });

  const units = data?.units || [];

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res: any = await fetchApi('/categories/units', {
        method: 'POST',
        body: JSON.stringify({
          name: unitName,
          symbol: unitSymbol,
          allowDecimals,
        }),
      });

      if (res.success) {
        alert('Unit added successfully!');
        setIsAddModalOpen(false);
        setUnitName('');
        setUnitSymbol('');
        refetch();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add unit');
    }
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Units of Measurement & Conversions
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Manage hardware units (Kg, Bags, Pieces, Litre, Ton, Feet, Meter, Box, Bundle, etc.) and conversion rules
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Custom Unit
        </button>
      </div>

      {/* Units Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-sm">
            Loading measurement units...
          </div>
        ) : (
          units.map((u: any) => (
            <div
              key={u.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-amber-400 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 font-extrabold font-mono text-sm border border-amber-200">
                    {u.symbol}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                      u.allowDecimals
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-100 text-slate-700 border border-slate-300'
                    }`}
                  >
                    {u.allowDecimals ? 'Decimals Allowed' : 'Integer Only'}
                  </span>
                </div>
                <h4 className="font-extrabold text-slate-900 text-base mt-3">{u.name}</h4>
              </div>

              {u.fromConversions && u.fromConversions.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-600 font-mono">
                  {u.fromConversions.map((c: any) => (
                    <div key={c.id} className="flex items-center gap-1 font-semibold text-amber-700">
                      <ArrowRightLeft className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>1 {u.symbol} = {c.conversionFactor} {c.toUnit?.symbol}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal: Add Unit */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Scale className="w-5 h-5 text-amber-600" /> Add New Unit of Measurement
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddUnit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Unit Full Name</label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="e.g. Barrel / Canister / Gross"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Unit Symbol</label>
                <input
                  type="text"
                  required
                  value={unitSymbol}
                  onChange={(e) => setUnitSymbol(e.target.value)}
                  placeholder="e.g. Brl / Can"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="allowDec"
                  checked={allowDecimals}
                  onChange={(e) => setAllowDecimals(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300"
                />
                <label htmlFor="allowDec" className="text-slate-800 font-bold text-xs cursor-pointer">
                  Allow Decimal Quantities (e.g. 2.50 units)
                </label>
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
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm"
                >
                  Save Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
