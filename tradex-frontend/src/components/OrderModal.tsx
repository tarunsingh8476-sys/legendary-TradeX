import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { OrderTicket } from './OrderTicket';

export function OrderModal() {
  const { orderModalTarget, stocksMap, closeOrderModal } = useMarket();

  useEffect(() => {
    if (!orderModalTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeOrderModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [orderModalTarget, closeOrderModal]);

  if (!orderModalTarget) return null;

  const stock = stocksMap[orderModalTarget.symbol];
  if (!stock) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeOrderModal();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md">
        <button
          onClick={closeOrderModal}
          className="absolute right-4 top-4 z-10 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close order modal"
        >
          <X className="h-5 w-5" />
        </button>
        <OrderTicket stock={stock} initialSide={orderModalTarget.side} />
      </div>
    </div>
  );
}
