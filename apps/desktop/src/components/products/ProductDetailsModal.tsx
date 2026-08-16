import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '../../api/client';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';
import {
  X,
  Package,
  Boxes,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  User,
  FileText,
  TrendingUp,
  AlertTriangle,
  History,
  Tag,
  Scale,
} from 'lucide-react';

interface ProductDetailsModalProps {
  product: any | null;
  isOpen: boolean;
  onClose: () => void;
  onAdjustStock?: (product: any) => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  isOpen,
  onClose,
  onAdjustStock,
}) => {
  // Fetch stock movement history specifically for this product
  const { data: movementsData, isLoading: isLoadingMovements } = useQuery({
    queryKey: ['productMovements', product?.id],
    queryFn: () => fetchApi<any>(`/inventory/movements?productId=${product?.id}`),
    enabled: !!product?.id && isOpen,
  });

  if (!isOpen || !product) return null;

  const movements = movementsData?.movements || [];

  const purchasePrice = product.purchasePrice || 0;
  const sellingPrice = product.sellingPrice || 0;
  const profitMargin = sellingPrice - purchasePrice;
  const profitPercentage = purchasePrice > 0 ? ((profitMargin / purchasePrice) * 100).toFixed(1) : '0.0';

  const isLowStock = product.currentStock <= product.minStock;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-slate-950 shadow-md">
              <Package className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg tracking-tight text-white">{product.name}</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-extrabold border border-amber-500/30">
                  {product.productCode}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Category: {product.category?.name || 'General'} • Unit: {product.unit?.name || product.unit?.symbol || 'Pcs'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Purchase Price */}
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                Purchase / Cost Price
              </span>
              <span className="text-lg font-extrabold font-mono text-slate-900">
                {formatCurrency(purchasePrice)}
              </span>
            </div>

            {/* Selling Price */}
            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl">
              <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block mb-1">
                Selling Price
              </span>
              <span className="text-lg font-extrabold font-mono text-amber-950">
                {formatCurrency(sellingPrice)}
              </span>
            </div>

            {/* Profit Margin */}
            <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl">
              <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block mb-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-600" /> Margin / Profit
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-extrabold font-mono text-emerald-950">
                  {formatCurrency(profitMargin)}
                </span>
                <span className="text-[10px] font-bold text-emerald-700">({profitPercentage}%)</span>
              </div>
            </div>

            {/* Current Stock */}
            <div
              className={`border p-3.5 rounded-2xl ${
                isLowStock
                  ? 'bg-rose-50 border-rose-200 text-rose-950'
                  : 'bg-blue-50 border-blue-200 text-blue-950'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider block mb-1 flex items-center justify-between">
                Current Stock
                {isLowStock && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded">
                    <AlertTriangle className="w-3 h-3" /> Low
                  </span>
                )}
              </span>
              <span className="text-lg font-extrabold font-mono">
                {formatQuantity(product.currentStock, product.unit?.allowDecimals)} {product.unit?.symbol || 'Pcs'}
              </span>
            </div>
          </div>

          {/* Stock History Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-600" />
                <h4 className="font-extrabold text-slate-900 text-sm tracking-tight">
                  Stock Audit & Update Movement History
                </h4>
              </div>
              <span className="text-xs text-slate-500 font-mono font-semibold">
                {movements.length} logged entries
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-inner max-h-72 overflow-y-auto">
              {isLoadingMovements ? (
                <div className="py-8 text-center text-slate-400 text-xs font-medium">
                  Loading stock movements...
                </div>
              ) : movements.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs font-semibold">
                  No stock updates or movements recorded for this product yet.
                </div>
              ) : (
                <table className="w-full text-left text-xs font-medium">
                  <thead className="bg-slate-200/70 text-slate-700 font-mono uppercase font-bold text-[10px] sticky top-0 backdrop-blur-sm">
                    <tr>
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3 text-right">Quantity</th>
                      <th className="py-2.5 px-3">Ref Doc / Invoice</th>
                      <th className="py-2.5 px-3">Updated By</th>
                      <th className="py-2.5 px-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {movements.map((m: any) => {
                      const isIncoming = m.quantity > 0;
                      return (
                        <tr key={m.id} className="hover:bg-slate-50 transition">
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{new Date(m.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              })}</span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold inline-block ${
                                isIncoming
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                                  : 'bg-rose-100 text-rose-900 border border-rose-200'
                              }`}
                            >
                              {m.movementType}
                            </span>
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono font-extrabold whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-0.5 ${
                                isIncoming ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {isIncoming ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              {isIncoming ? `+${m.quantity}` : m.quantity} {product.unit?.symbol || ''}
                            </span>
                          </td>

                          <td className="py-2.5 px-3 font-mono text-amber-800 font-semibold whitespace-nowrap">
                            {m.referenceDoc || '-'}
                          </td>

                          <td className="py-2.5 px-3 text-slate-700 font-medium whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3 text-slate-400" />
                              <span>{m.user?.name || 'System Admin'}</span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-slate-500 text-[11px] truncate max-w-xs">
                            {m.notes || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 border border-slate-300 transition"
          >
            Close
          </button>

          {onAdjustStock && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAdjustStock(product);
              }}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center gap-2"
            >
              <Boxes className="w-4 h-4" /> Adjust Stock Level
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
