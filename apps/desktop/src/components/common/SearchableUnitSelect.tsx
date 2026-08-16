import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Scale } from 'lucide-react';

export interface UnitOption {
  id: string;
  name: string;
  symbol: string;
  allowDecimals?: boolean;
}

interface SearchableUnitSelectProps {
  units: UnitOption[];
  value: string;
  onChange: (unitId: string) => void;
  placeholder?: string;
}

export const SearchableUnitSelect: React.FC<SearchableUnitSelectProps> = ({
  units,
  value,
  onChange,
  placeholder = 'Type to search unit (e.g. bsg, bag, kg, pcs)...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedUnit = units.find((u) => u.id === value);

  // Sync display value when selected unit changes or modal opens
  useEffect(() => {
    if (selectedUnit && !isOpen) {
      setQuery(`${selectedUnit.name} (${selectedUnit.symbol})`);
    }
  }, [value, selectedUnit, isOpen]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (selectedUnit) {
          setQuery(`${selectedUnit.name} (${selectedUnit.symbol})`);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedUnit]);

  // Fuzzy & Substring Match logic
  const filterUnits = (q: string) => {
    const search = q.toLowerCase().trim();
    if (!search) return units;

    return units.filter((u) => {
      const name = u.name.toLowerCase();
      const symbol = u.symbol.toLowerCase();

      // Direct substring match
      if (name.includes(search) || symbol.includes(search)) return true;

      // Character inclusion match (e.g., typing 'bsg' matches 'bags')
      const queryChars = search.split('');
      const nameMatches = queryChars.every((ch) => name.includes(ch));
      const symbolMatches = queryChars.every((ch) => symbol.includes(ch));

      return nameMatches || symbolMatches;
    });
  };

  const filteredUnits = filterUnits(query);

  const handleSelect = (unit: UnitOption) => {
    onChange(unit.id);
    setQuery(`${unit.name} (${unit.symbol})`);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Scale className="w-4 h-4 absolute left-3 top-3 text-amber-600 z-10" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            setIsOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-8 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-sm transition"
        />
        <ChevronDown
          className={`w-4 h-4 absolute right-3 top-3 text-slate-400 pointer-events-none transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-amber-600' : ''
          }`}
        />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-56 overflow-y-auto z-50 p-1 divide-y divide-slate-100 animate-in fade-in duration-150">
          {filteredUnits.length === 0 ? (
            <div className="py-3 px-4 text-center text-xs text-slate-400 font-medium">
              No matching unit found for "{query}". Try "bag", "kg", "pcs".
            </div>
          ) : (
            filteredUnits.map((u) => {
              const isSelected = u.id === value;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleSelect(u)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                    isSelected
                      ? 'bg-amber-100 text-amber-900 font-extrabold'
                      : 'hover:bg-slate-50 text-slate-800 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900">{u.name}</span>
                    <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded text-amber-800 font-bold border border-slate-200">
                      {u.symbol}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-amber-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
