export type TransactionStatusKey =
  | 'lent'
  | 'waiting_refund'
  | 'pending_batch'
  | 'locked'
  | 'posted';

export type TabKey = 'all' | 'expense' | 'lent' | 'refund' | 'batch' | 'cashback';

export type TransactionIconKey =
  | 'arrow-down-left'
  | 'shopping-bag'
  | 'refrigerator'
  | 'headphones'
  | 'keyboard'
  | 'utensils'
  | 'shirt'
  | 'plane'
  | 'book-open';

export interface TimelineStep {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  tone: 'success' | 'info' | 'batch' | 'warning' | 'locked';
  icon: 'check' | 'user-check' | 'clock' | 'rotate-ccw' | 'lock';
}

export interface TransferTargetInfo {
  label: string;
  source: string;
  dest: string;
  ref: string;
  amount: number;
}

export interface TransactionItem {
  id: string;
  title: string;
  category: string;
  shop: string;
  debtor: string;
  cycle: string;
  backRate: string;
  /** Signed amount: negative for spend, positive for repayment/credit */
  amount: number;
  originalAmount: number;
  cashbackAmount: number;
  profitAmount: number;
  finalPrice: number;
  dateShort: string;
  dateFull: string;
  statusKey: TransactionStatusKey;
  statusLabel: string;
  icon: TransactionIconKey;
  tabGroup: Exclude<TabKey, 'all' | 'cashback'>;
  note: string;
  mcc?: string;
  transferTarget?: TransferTargetInfo;
  timeline: TimelineStep[];
}

export interface LinkedCardItem {
  id: string;
  name: string;
  last4: string;
  available: number;
  debt: number;
  limit: number;
  tag: string;
}

export interface PersonDebtSummary {
  key: string;
  name: string;
  initials: string;
  role: string;
  totalLent: number;
  cashbackShared: number;
  netReceivable: number;
}

export interface CashbackCategoryTier {
  id: string;
  name: string;
  mcc: string;
  rateLabel: string;
  earned: number;
  cap: number;
  percent: number;
  tone: 'batch' | 'warning' | 'info' | 'success';
  icon: 'shopping-bag' | 'refrigerator' | 'plane' | 'layers';
}

export interface CashbackTierComparisonRow {
  tierName: string;
  minSpendLabel: string;
  onlineRate: string;
  supermarketRate: string;
  travelRate: string;
  otherRate: string;
  monthlyCap: number;
  isCurrent: boolean;
}

export interface CashbackMccRule {
  id: string;
  title: string;
  description: string;
  mccCodes: string[];
  badge: string;
  tone: 'success' | 'warning' | 'locked';
  icon: 'user-check' | 'rotate-ccw' | 'lock';
}

export interface CashbackOverview {
  cycle: string;
  cycleRange: string;
  tierLabel: string;
  earned: number;
  cap: number;
  remaining: number;
  percent: number;
  currentSpend: number;
  eliteThreshold: number;
  categories: CashbackCategoryTier[];
  tiersTable: CashbackTierComparisonRow[];
  mccRules: CashbackMccRule[];
}

export interface CardSummary {
  cardName: string;
  tierBadge: string;
  statementDay: number;
  dueDay: number;
  cycle: string;
  cycleRange: string;
  availableBalance: number;
  currentDebt: number;
  creditLimit: number;
  cashbackEarned: number;
  cashbackCap: number;
  lentTotal: number;
  collectedTotal: number;
  totalTransactionCount: number;
}

export interface CardDashboardData {
  source: 'mock' | 'live';
  lastSyncedAt: string;
  summary: CardSummary;
  availableCycles: Array<{ id: string; label: string; range: string }>;
  linkedCards: LinkedCardItem[];
  transactions: TransactionItem[];
  people: Record<string, PersonDebtSummary>;
  cashback: CashbackOverview;
}

export interface BridgeConfig {
  bridgeUrl: string;
  token: string;
}
