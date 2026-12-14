import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { marketApi } from '../api/services';
import { useAuth } from './AuthContext';
import type {
  AppNotification,
  NotificationSeverity,
  OrderSide,
  Stock,
  StockPricePoint,
  Trade,
} from '../types/api';
import { formatINR, formatShortTime } from '../utils/format';

export type TickDirection = 'up' | 'down' | 'flat';

interface OrderModalTarget {
  symbol: string;
  side: OrderSide;
}

interface MarketContextValue {
  stocksMap: Record<string, Stock>;
  stocksList: Stock[];
  tickDirections: Record<string, TickDirection>;
  priceHistory: Record<string, StockPricePoint[]>;
  wsConnected: boolean;
  tradeRevision: number;
  notifications: AppNotification[];
  unreadCount: number;
  orderModalTarget: OrderModalTarget | null;
  refreshStocks: () => Promise<void>;
  notify: (title: string, message: string, severity?: NotificationSeverity) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
  bumpTradeRevision: () => void;
  openOrderModal: (symbol: string, side?: OrderSide) => void;
  closeOrderModal: () => void;
}

const MarketContext = createContext<MarketContextValue | undefined>(undefined);

function resolveWsBrokerUrl(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
  const httpOrigin = apiBase.replace(/\/api\/?$/, '');
  const wsOrigin = httpOrigin.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
  return `${wsOrigin}/ws-direct`;
}

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  const [stocksMap, setStocksMap] = useState<Record<string, Stock>>({});
  const [tickDirections, setTickDirections] = useState<Record<string, TickDirection>>({});
  const [priceHistory, setPriceHistory] = useState<Record<string, StockPricePoint[]>>({});
  const [wsConnected, setWsConnected] = useState(false);
  const [tradeRevision, setTradeRevision] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [orderModalTarget, setOrderModalTarget] = useState<OrderModalTarget | null>(null);
  const stompClientRef = useRef<Client | null>(null);

  const notify = useCallback((title: string, message: string, severity: NotificationSeverity = 'info') => {
    const entry: AppNotification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      message,
      severity,
      timestamp: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [entry, ...prev].slice(0, 50));
  }, []);

  const applyStockBatch = useCallback((incoming: Stock[]) => {
    const timeLabel = formatShortTime();

    setStocksMap((prevMap) => {
      const nextMap: Record<string, Stock> = { ...prevMap };
      const directions: Record<string, TickDirection> = {};

      for (const stock of incoming) {
        const oldPrice = prevMap[stock.symbol]?.currentPrice;
        if (oldPrice !== undefined) {
          if (stock.currentPrice > oldPrice) directions[stock.symbol] = 'up';
          else if (stock.currentPrice < oldPrice) directions[stock.symbol] = 'down';
          else directions[stock.symbol] = 'flat';
        } else {
          directions[stock.symbol] = 'flat';
        }
        nextMap[stock.symbol] = stock;
      }

      setTickDirections(directions);
      return nextMap;
    });

    setPriceHistory((prevHistory) => {
      const nextHistory: Record<string, StockPricePoint[]> = { ...prevHistory };
      for (const stock of incoming) {
        const existing = nextHistory[stock.symbol] || [
          { time: 'Prev Close', price: Number(stock.previousClosePrice) },
        ];
        const updated = [...existing, { time: timeLabel, price: Number(stock.currentPrice) }].slice(-40);
        nextHistory[stock.symbol] = updated;
      }
      return nextHistory;
    });
  }, []);

  const refreshStocks = useCallback(async () => {
    try {
      const page = await marketApi.getStocks({ page: 0, size: 100, sort: 'symbol,asc' });
      applyStockBatch(page.content);
    } catch {
      // Fail quietly if backend is temporarily unreachable
    }
  }, [applyStockBatch]);

  useEffect(() => {
    if (!isAuthenticated) {
      setWsConnected(false);
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
        stompClientRef.current = null;
      }
      return;
    }

    refreshStocks();

    const client = new Client({
      brokerURL: resolveWsBrokerUrl(),
      reconnectDelay: 5000,
      onConnect: () => {
        setWsConnected(true);

        client.subscribe('/topic/market-ticks', (message) => {
          try {
            const ticks: Stock[] = JSON.parse(message.body);
            if (Array.isArray(ticks)) {
              applyStockBatch(ticks);
            }
          } catch {
            // Ignore malformed tick payloads
          }
        });

        client.subscribe('/topic/trades', (message) => {
          try {
            const trade: Trade = JSON.parse(message.body);
            setTradeRevision((prev) => prev + 1);
            notify(
              `Trade Executed: ${trade.side} ${trade.stockSymbol}`,
              `${trade.quantity} sh @ ${formatINR(trade.executionPrice)} (${trade.tradeNumber})`,
              'success'
            );
          } catch {
            // Ignore malformed trade payloads
          }
        });
      },
      onDisconnect: () => setWsConnected(false),
      onWebSocketClose: () => setWsConnected(false),
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      client.deactivate();
      stompClientRef.current = null;
      setWsConnected(false);
    };
  }, [isAuthenticated, refreshStocks, applyStockBatch, notify]);

  const stocksList = useMemo(
    () => Object.values(stocksMap).sort((a, b) => a.symbol.localeCompare(b.symbol)),
    [stocksMap]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const bumpTradeRevision = useCallback(() => {
    setTradeRevision((prev) => prev + 1);
  }, []);

  const openOrderModal = useCallback((symbol: string, side: OrderSide = 'BUY') => {
    setOrderModalTarget({ symbol: symbol.toUpperCase(), side });
  }, []);

  const closeOrderModal = useCallback(() => {
    setOrderModalTarget(null);
  }, []);

  return (
    <MarketContext.Provider
      value={{
        stocksMap,
        stocksList,
        tickDirections,
        priceHistory,
        wsConnected,
        tradeRevision,
        notifications,
        unreadCount,
        orderModalTarget,
        refreshStocks,
        notify,
        markAllRead,
        clearNotifications,
        bumpTradeRevision,
        openOrderModal,
        closeOrderModal,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket(): MarketContextValue {
  const ctx = useContext(MarketContext);
  if (!ctx) {
    throw new Error('useMarket must be used inside a MarketProvider');
  }
  return ctx;
}
