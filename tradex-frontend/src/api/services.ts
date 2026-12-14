import { apiClient } from './client';
import type {
  AddStockAdminPayload,
  AdminPlatformStats,
  AdminUser,
  AiChatPayload,
  AiChatResponse,
  AiConversation,
  ApiResponse,
  Holding,
  LedgerEntry,
  Order,
  OrderStatus,
  PageResponse,
  PlaceOrderPayload,
  PortfolioSummary,
  Stock,
  Trade,
  UpdateStockAdminPayload,
  Wallet,
  WalletTransaction,
  WatchlistDetail,
  WatchlistSummary,
} from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const marketApi = {
  getStocks: async (params?: { query?: string; sector?: string; page?: number; size?: number; sort?: string }) => {
    const res = await apiClient.get<ApiResponse<PageResponse<Stock>>>('/market/stocks', { params });
    return res.data.data;
  },
  getStockBySymbol: async (symbol: string) => {
    const res = await apiClient.get<ApiResponse<Stock>>(`/market/stocks/${encodeURIComponent(symbol)}`);
    return res.data.data;
  },
  simulateTicks: async () => {
    const res = await apiClient.post<ApiResponse<Stock[]>>('/market/stocks/simulate-ticks');
    return res.data.data;
  },
};

export const watchlistApi = {
  getAll: async () => {
    const res = await apiClient.get<ApiResponse<WatchlistSummary[]>>('/watchlists');
    return res.data.data;
  },
  getById: async (id: number) => {
    const res = await apiClient.get<ApiResponse<WatchlistDetail>>(`/watchlists/${id}`);
    return res.data.data;
  },
  create: async (name: string) => {
    const res = await apiClient.post<ApiResponse<WatchlistDetail>>('/watchlists', { name });
    return res.data.data;
  },
  rename: async (id: number, name: string) => {
    const res = await apiClient.put<ApiResponse<WatchlistDetail>>(`/watchlists/${id}`, { name });
    return res.data.data;
  },
  remove: async (id: number) => {
    await apiClient.delete(`/watchlists/${id}`);
  },
  addStock: async (id: number, symbol: string) => {
    const res = await apiClient.post<ApiResponse<WatchlistDetail>>(`/watchlists/${id}/stocks`, { symbol });
    return res.data.data;
  },
  removeStock: async (id: number, symbol: string) => {
    const res = await apiClient.delete<ApiResponse<WatchlistDetail>>(
      `/watchlists/${id}/stocks/${encodeURIComponent(symbol)}`
    );
    return res.data.data;
  },
};

export const walletApi = {
  getWallet: async () => {
    const res = await apiClient.get<ApiResponse<Wallet>>('/wallet');
    return res.data.data;
  },
  deposit: async (amount: number) => {
    const res = await apiClient.post<ApiResponse<Wallet>>('/wallet/deposit', { amount });
    return res.data.data;
  },
  withdraw: async (amount: number) => {
    const res = await apiClient.post<ApiResponse<Wallet>>('/wallet/withdraw', { amount });
    return res.data.data;
  },
  getTransactions: async (page = 0, size = 10) => {
    const res = await apiClient.get<ApiResponse<PageResponse<WalletTransaction>>>('/wallet/transactions', {
      params: { page, size },
    });
    return res.data.data;
  },
  getLedger: async (page = 0, size = 10) => {
    const res = await apiClient.get<ApiResponse<PageResponse<LedgerEntry>>>('/wallet/ledger', {
      params: { page, size },
    });
    return res.data.data;
  },
};

export const orderApi = {
  placeOrder: async (payload: PlaceOrderPayload, idempotencyKey?: string) => {
    const res = await apiClient.post<ApiResponse<Order>>('/orders', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
    return res.data.data;
  },
  cancelOrder: async (id: number) => {
    const res = await apiClient.post<ApiResponse<Order>>(`/orders/${id}/cancel`);
    return res.data.data;
  },
  getOrders: async (params?: { status?: OrderStatus; page?: number; size?: number }) => {
    const res = await apiClient.get<ApiResponse<PageResponse<Order>>>('/orders', { params });
    return res.data.data;
  },
  getOrderById: async (id: number) => {
    const res = await apiClient.get<ApiResponse<Order>>(`/orders/${id}`);
    return res.data.data;
  },
};

export const tradeApi = {
  getTrades: async (page = 0, size = 15) => {
    const res = await apiClient.get<ApiResponse<PageResponse<Trade>>>('/trades', {
      params: { page, size },
    });
    return res.data.data;
  },
  getTradesForOrder: async (orderId: number) => {
    const res = await apiClient.get<ApiResponse<Trade[]>>(`/trades/order/${orderId}`);
    return res.data.data;
  },
};

export const portfolioApi = {
  getHoldings: async () => {
    const res = await apiClient.get<ApiResponse<Holding[]>>('/portfolio/holdings');
    return res.data.data;
  },
  getSummary: async () => {
    const res = await apiClient.get<ApiResponse<PortfolioSummary>>('/portfolio/summary');
    return res.data.data;
  },
};

export const adminApi = {
  getStats: async () => {
    const res = await apiClient.get<ApiResponse<AdminPlatformStats>>('/admin/stats');
    return res.data.data;
  },
  getUsers: async (page = 0, size = 10) => {
    const res = await apiClient.get<ApiResponse<PageResponse<AdminUser>>>('/admin/users', {
      params: { page, size },
    });
    return res.data.data;
  },
  toggleUserStatus: async (id: number) => {
    const res = await apiClient.patch<ApiResponse<AdminUser>>(`/admin/users/${id}/toggle-status`);
    return res.data.data;
  },
  addStock: async (payload: AddStockAdminPayload) => {
    const res = await apiClient.post<ApiResponse<Stock>>('/admin/stocks', payload);
    return res.data.data;
  },
  updateStock: async (id: number, payload: UpdateStockAdminPayload) => {
    const res = await apiClient.put<ApiResponse<Stock>>(`/admin/stocks/${id}`, payload);
    return res.data.data;
  },
};

export const aiApi = {
  chat: async (payload: AiChatPayload) => {
    const res = await apiClient.post<ApiResponse<AiChatResponse>>('/ai/chat', payload);
    return res.data.data;
  },
  streamChat: async (payload: AiChatPayload, onChunk: (chunkText: string) => void) => {
    const token = localStorage.getItem('tradex_access_token');
    const response = await fetch(`${API_BASE_URL}/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok || !response.body) {
      throw new Error(`AI streaming failed (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const evt of events) {
        const dataLines = evt
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart());
        if (dataLines.length > 0) {
          onChunk(dataLines.join('\n'));
        }
      }
    }
  },
  listConversations: async () => {
    const res = await apiClient.get<ApiResponse<AiConversation[]>>('/ai/conversations');
    return res.data.data;
  },
  getConversation: async (conversationId: string) => {
    const res = await apiClient.get<ApiResponse<AiConversation>>(
      `/ai/conversations/${encodeURIComponent(conversationId)}`
    );
    return res.data.data;
  },
  deleteConversation: async (conversationId: string) => {
    await apiClient.delete(`/ai/conversations/${encodeURIComponent(conversationId)}`);
  },
};
