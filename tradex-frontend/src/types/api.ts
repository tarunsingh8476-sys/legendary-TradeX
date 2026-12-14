export type Role = 'ROLE_USER' | 'ROLE_ADMIN';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

// --- Auth & Profile ---
export interface AuthResponse {
  accessToken: string | null;
  refreshToken: string | null;
  userId: number;
  email: string;
  fullName: string;
  role: Role;
  authProvider?: string;
  emailVerified?: boolean;
  verificationRequired?: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  authProvider?: string;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface PublicAuthConfig {
  googleEnabled: boolean;
  googleClientId: string;
  recaptchaEnabled: boolean;
  recaptchaSiteKey: string;
  otpResendCooldownSeconds: number;
}

export interface LoginPayload {
  email: string;
  password: string;
  recaptchaToken?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  recaptchaToken?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  recaptchaToken?: string;
}

export interface ResendOtpPayload {
  email: string;
  recaptchaToken?: string;
}

export interface GoogleAuthPayload {
  idToken: string;
  recaptchaToken?: string;
}

// --- Market ---
export interface Stock {
  id: number;
  symbol: string;
  companyName: string;
  sector: string;
  currentPrice: number;
  previousClosePrice: number;
  dayHigh: number;
  dayLow: number;
  changeAmount: number;
  changePercentage: number;
  updatedAt: string;
}

export interface StockPricePoint {
  time: string;
  price: number;
}

// --- Watchlists ---
export interface WatchlistSummary {
  id: number;
  name: string;
  itemCount: number;
  createdAt: string;
}

export interface WatchlistItem {
  id: number;
  stock: Stock;
  addedAt: string;
}

export interface WatchlistDetail {
  id: number;
  name: string;
  itemCount: number;
  items: WatchlistItem[];
  createdAt: string;
  updatedAt: string;
}

// --- Wallet & Ledger ---
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'ORDER_HOLD' | 'ORDER_RELEASE' | 'TRADE_DEBIT' | 'TRADE_CREDIT';
export type TransactionStatus = 'SUCCESS' | 'FAILED' | 'PENDING';
export type LedgerEntryType = 'CREDIT' | 'DEBIT';
export type LedgerCategory =
  | 'ACCOUNT_OPENING'
  | 'VIRTUAL_DEPOSIT'
  | 'VIRTUAL_WITHDRAWAL'
  | 'ORDER_RESERVED'
  | 'ORDER_RELEASED'
  | 'TRADE_BUY'
  | 'TRADE_SELL';

export interface Wallet {
  walletId: number;
  balance: number;
  reservedBalance: number;
  availableBalance: number;
  updatedAt: string;
}

export interface WalletTransaction {
  id: number;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  balanceAfter: number;
  referenceId: string;
  description: string;
  createdAt: string;
}

export interface LedgerEntry {
  id: number;
  userId: number;
  amount: number;
  type: LedgerEntryType;
  balanceAfter: number;
  category: LedgerCategory;
  referenceId: string;
  description: string;
  createdAt: string;
}

// --- Orders & Trades ---
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderSide = 'BUY' | 'SELL';
export type OrderStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';

export interface PlaceOrderPayload {
  stockSymbol: string;
  type: OrderType;
  side: OrderSide;
  quantity: number;
  price?: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  idempotencyKey?: string | null;
  stockSymbol: string;
  companyName: string;
  type: OrderType;
  side: OrderSide;
  status: OrderStatus;
  quantity: number;
  executedQuantity: number;
  price: number;
  executionPrice?: number | null;
  totalAmount: number;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Trade {
  id: number;
  tradeNumber: string;
  orderNumber: string;
  stockSymbol: string;
  companyName: string;
  side: OrderSide;
  quantity: number;
  executionPrice: number;
  totalAmount: number;
  realizedPnL?: number | null;
  executedAt: string;
}

// --- Portfolio ---
export interface Holding {
  id: number;
  stockSymbol: string;
  companyName: string;
  sector: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  investedValue: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

export interface PortfolioSummary {
  totalInvestedValue: number;
  currentPortfolioValue: number;
  totalUnrealizedPnL: number;
  totalUnrealizedPnLPercentage: number;
  totalRealizedPnL: number;
  walletBalance: number;
  totalAccountValue: number;
  holdingsCount: number;
}

// --- Admin ---
export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  enabled: boolean;
  walletBalance: number;
  createdAt: string;
}

export interface AdminPlatformStats {
  totalUsers: number;
  totalTrades: number;
  totalTradeVolume: number;
  totalListedStocks: number;
  totalOrdersPlaced: number;
}

export interface AddStockAdminPayload {
  symbol: string;
  companyName: string;
  sector: string;
  currentPrice: number;
  previousClosePrice: number;
}

export interface UpdateStockAdminPayload {
  companyName?: string;
  sector?: string;
  currentPrice?: number;
}

// --- AI Assistant ---
export interface AiChatPayload {
  message: string;
  conversationId?: string;
}

export interface AiChatResponse {
  conversationId: string;
  reply: string;
  engine: string;
  toolsUsed: string[];
  liveLlmUsed: boolean;
  disclaimer: string;
  timestamp: string;
}

export interface AiMessage {
  role: 'user' | 'assistant' | string;
  content: string;
  createdAt: string;
}

export interface AiConversation {
  conversationId: string;
  title: string;
  messageCount?: number;
  updatedAt: string;
  messages?: AiMessage[];
}

// --- Notifications ---
export type NotificationSeverity = 'info' | 'success' | 'warning' | 'error';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  timestamp: string;
  read: boolean;
}
