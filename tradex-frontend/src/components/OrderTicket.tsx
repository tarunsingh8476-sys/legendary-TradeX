import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { orderApi, walletApi } from '../api/services';
import { useMarket } from '../context/MarketContext';
import type { Order, OrderSide, OrderType, Stock, Wallet } from '../types/api';
import { createIdempotencyKey, formatINR } from '../utils/format';
import { StockAvatar } from './StockAvatar';

interface OrderTicketProps {
  stock: Stock;
  initialSide?: OrderSide;
  onSuccess?: (order: Order) => void;
}

export function OrderTicket({ stock, initialSide = 'BUY', onSuccess }: OrderTicketProps) {
  const { notify, bumpTradeRevision } = useMarket();

  const [side, setSide] = useState<OrderSide>(initialSide);
  const [type, setType] = useState<OrderType>('MARKET');
  const [quantity, setQuantity] = useState<string>('1');
  const [limitPrice, setLimitPrice] = useState<string>(String(stock.currentPrice));
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultOrder, setResultOrder] = useState<Order | null>(null);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  useEffect(() => {
    setLimitPrice(String(stock.currentPrice));
  }, [stock.symbol]);

  useEffect(() => {
    walletApi.getWallet().then(setWallet).catch(() => {});
  }, []);

  const qtyNum = Math.max(0, parseInt(quantity, 10) || 0);
  const effectivePrice = type === 'LIMIT' ? Math.max(0, Number(limitPrice) || 0) : Number(stock.currentPrice);
  const estimatedTotal = qtyNum * effectivePrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResultOrder(null);

    if (qtyNum < 1 || qtyNum > 100000) {
      setError('Quantity must be between 1 and 1,00,000 shares.');
      return;
    }
    if (type === 'LIMIT' && effectivePrice <= 0) {
      setError('Limit price must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await orderApi.placeOrder(
        {
          stockSymbol: stock.symbol,
          type,
          side,
          quantity: qtyNum,
          ...(type === 'LIMIT' ? { price: effectivePrice } : {}),
        },
        idempotencyKeyRef.current
      );

      setResultOrder(order);
      idempotencyKeyRef.current = createIdempotencyKey();
      bumpTradeRevision();
      walletApi.getWallet().then(setWallet).catch(() => {});

      if (order.status === 'REJECTED') {
        notify(
          `Order Rejected (${order.orderNumber})`,
          order.rejectionReason || `${side} ${qtyNum} ${stock.symbol} was rejected.`,
          'warning'
        );
      } else {
        notify(
          `Order ${order.status}: ${order.orderNumber}`,
          `${side} ${qtyNum} ${stock.symbol} (${type}) @ ${formatINR(order.executionPrice ?? order.price)}`,
          order.status === 'COMPLETED' ? 'success' : 'info'
        );
      }

      onSuccess?.(order);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isBuy = side === 'BUY';

  return (
    <div className="card-elevated overflow-hidden">
      <div className="hero-gradient hero-mesh px-5 py-4 pr-12 text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StockAvatar symbol={stock.symbol} sector={stock.sector} size="sm" />
            <div>
              <h3 className="text-base font-extrabold tracking-tight">{stock.symbol}</h3>
              <p className="mt-0.5 font-mono text-xs text-white/85">
                Live quote: {formatINR(stock.currentPrice)}
              </p>
            </div>
          </div>
          <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Paper Trade
          </span>
        </div>
      </div>

      <div className="p-5">
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setSide('BUY');
            setResultOrder(null);
            setError(null);
          }}
          className={`rounded-lg py-2 text-sm font-bold transition ${
            isBuy ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => {
            setSide('SELL');
            setResultOrder(null);
            setError(null);
          }}
          className={`rounded-lg py-2 text-sm font-bold transition ${
            !isBuy ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          SELL
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-2">
          {(['MARKET', 'LIMIT'] as OrderType[]).map((orderType) => (
            <button
              key={orderType}
              type="button"
              onClick={() => setType(orderType)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                type === orderType
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {orderType} ORDER
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-700">Quantity (Shares)</label>
            <div className="flex items-center gap-1">
              {[1, 5, 10, 25].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(String(preset))}
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                    qtyNum === preset
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <input
            type="number"
            min={1}
            max={100000}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="input-refined mt-1.5 font-mono font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {type === 'MARKET' ? 'Market Price (Current Simulated)' : 'Limit Target Price (₹)'}
          </label>
          <input
            type="number"
            step="0.05"
            min="0.05"
            disabled={type === 'MARKET'}
            value={type === 'MARKET' ? stock.currentPrice : limitPrice}
            onChange={(e) => setLimitPrice(e.target.value)}
            className="input-refined mt-1 font-mono font-semibold disabled:bg-slate-100 disabled:text-slate-500"
          />
        </div>

        <div className="surface-accent-strip space-y-1.5 rounded-xl p-3.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Estimated Order Value</span>
            <span className="font-mono font-bold text-slate-900">{formatINR(estimatedTotal)}</span>
          </div>
          {wallet && (
            <div className="flex justify-between text-slate-600">
              <span>Available Virtual Cash</span>
              <span className="font-mono font-semibold text-emerald-700">{formatINR(wallet.availableBalance)}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Duplicate-order protection active • 100% simulated funds</span>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resultOrder && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
              resultOrder.status === 'REJECTED'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                {resultOrder.orderNumber} — {resultOrder.status}
              </p>
              <p className="mt-0.5">
                {resultOrder.status === 'REJECTED'
                  ? resultOrder.rejectionReason
                  : `${resultOrder.side} ${resultOrder.quantity} sh @ ${formatINR(
                      resultOrder.executionPrice ?? resultOrder.price
                    )}`}
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-md transition disabled:opacity-60 ${
            isBuy ? 'bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700' : 'bg-rose-600 shadow-rose-600/20 hover:bg-rose-700'
          }`}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isBuy ? `Buy ${stock.symbol}` : `Sell ${stock.symbol}`}
        </button>
      </form>
      </div>
    </div>
  );
}
