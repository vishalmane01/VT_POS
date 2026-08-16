import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'F2', action: 'Search Product' },
    { key: 'F4', action: 'Select Customer' },
    { key: 'F6', action: 'Select Payment Method' },
    { key: 'F8', action: 'Hold Bill / Resume' },
    { key: 'F9', action: 'Generate Bill & Print' },
    { key: 'Esc', action: 'Clear Search / Close Modal' },
    { key: 'Tab', action: 'Move to Next Field' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2 text-amber-700">
            <Keyboard className="w-5 h-5" />
            <h3 className="font-bold text-slate-900">POS Keyboard Shortcuts</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200"
            >
              <span className="text-sm font-semibold text-slate-700">{s.action}</span>
              <kbd className="px-2.5 py-1 text-xs font-mono font-extrabold text-amber-800 bg-amber-100 border border-amber-300 rounded-lg shadow-sm">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl transition shadow-sm"
          >
            Got it (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
