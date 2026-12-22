import { getMockVibMaxData } from '../data/mockVibMax';
import type { BridgeConfig, CardDashboardData, TransactionItem, TransactionStatusKey } from '../types/finance';

const STORAGE_URL_KEY = 'finledger_bridge_url';
const STORAGE_TOKEN_KEY = 'finledger_bridge_token';
const DEFAULT_BRIDGE_URL =
  import.meta.env.VITE_BRIDGE_URL || 'https://finance-manage-ag-bridge.namnt05.workers.dev';

export function isForceMockMode(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('mock') === '1';
}

export function getSavedBridgeConfig(): BridgeConfig {
  if (typeof window === 'undefined') {
    return { bridgeUrl: DEFAULT_BRIDGE_URL, token: '' };
  }
  return {
    bridgeUrl: window.localStorage.getItem(STORAGE_URL_KEY) || DEFAULT_BRIDGE_URL,
    token: window.localStorage.getItem(STORAGE_TOKEN_KEY) || '',
  };
}

export function saveBridgeConfig(config: BridgeConfig): void {
  if (typeof window === 'undefined') return;
  const trimmedUrl = config.bridgeUrl.trim().replace(/\/+$/, '');
  const trimmedToken = config.token.trim();
  window.localStorage.setItem(STORAGE_URL_KEY, trimmedUrl || DEFAULT_BRIDGE_URL);
  if (trimmedToken) {
    window.localStorage.setItem(STORAGE_TOKEN_KEY, trimmedToken);
  } else {
    window.localStorage.removeItem(STORAGE_TOKEN_KEY);
  }
}

export function clearBridgeToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_TOKEN_KEY);
}

interface RawLiveTransaction {
  id?: string;
  notes?: string;
  shop_source?: string;
  category_name?: string;
  person_name?: string;
  amount?: number;
  final_price?: number;
  cashback_share_amount?: number;
  occurred_at?: string;
  type?: string;
  status?: string;
  recon_status?: string;
}

function mapLiveStatus(raw: RawLiveTransaction): {
  statusKey: TransactionStatusKey;
  statusLabel: string;
  tabGroup: TransactionItem['tabGroup'];
} {
  if (raw.recon_status === 'locked') {
    return { statusKey: 'locked', statusLabel: 'Đã đối soát', tabGroup: 'expense' };
  }
  if (raw.status === 'waiting_refund') {
    return { statusKey: 'waiting_refund', statusLabel: 'Chờ hoàn', tabGroup: 'refund' };
  }
  if (raw.status === 'pending_batch') {
    return { statusKey: 'pending_batch', statusLabel: 'Chờ trả Batch', tabGroup: 'batch' };
  }
  if (raw.person_name) {
    return { statusKey: 'lent', statusLabel: 'Quẹt hộ', tabGroup: 'lent' };
  }
  return {
    statusKey: 'posted',
    statusLabel: 'Hoàn tất',
    tabGroup: raw.type === 'transfer' ? 'batch' : 'expense',
  };
}

export async function fetchVibMaxDashboard(
  cycle: string,
  overrideConfig?: BridgeConfig
): Promise<CardDashboardData> {
  const mockData = getMockVibMaxData(cycle);
  if (isForceMockMode()) {
    return mockData;
  }

  const config = overrideConfig ?? getSavedBridgeConfig();
  if (!config.token) {
    return mockData;
  }

  const endpoint = `${config.bridgeUrl.replace(/\/+$/, '')}/mcp/os`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Bridge-Token': config.token,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: `finledger-${Date.now()}`,
      method: 'tools/call',
      params: {
        name: 'finance_read',
        arguments: {
          operations: [
            { name: 'get_finance_snapshot', arguments: { account_name: 'Vib Max', cycle } },
            { name: 'get_finance_transactions', arguments: { account_name: 'Vib Max', limit: 25 } },
          ],
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Bridge HTTP ${response.status}: không thể đồng bộ Live DB`);
  }

  const payload = await response.json();
  const textContent = payload?.result?.content?.[0]?.text;
  const parsed = typeof textContent === 'string' ? JSON.parse(textContent) : payload?.result;

  const snapshot = parsed?.results?.[0]?.data;
  const txList: RawLiveTransaction[] = parsed?.results?.[1]?.data?.transactions ?? [];
  const vibAccount = Array.isArray(snapshot?.accounts)
    ? snapshot.accounts.find((a: { name?: string }) =>
        (a.name || '').toLowerCase().includes('vib max')
      )
    : undefined;

  const mappedTransactions: TransactionItem[] =
    txList.length > 0
      ? txList.map((raw, idx) => {
          const mapped = mapLiveStatus(raw);
          const amt = Number(raw.amount ?? 0);
          const signedAmt = raw.type === 'income' || raw.type === 'repayment' ? Math.abs(amt) : -Math.abs(amt);
          const cb = Number(raw.cashback_share_amount ?? 0);
          const finalPrice = Number(raw.final_price ?? Math.abs(amt) - Math.abs(cb));
          const occurred = raw.occurred_at ? new Date(raw.occurred_at) : new Date();
          const dayMonth = `${String(occurred.getDate()).padStart(2, '0')}/${String(
            occurred.getMonth() + 1
          ).padStart(2, '0')}`;
          const hhmm = `${String(occurred.getHours()).padStart(2, '0')}:${String(
            occurred.getMinutes()
          ).padStart(2, '0')}`;

          return {
            id: raw.id || `live-txn-${idx}`,
            title: raw.notes || raw.shop_source || 'Giao dịch VIB Max',
            category: raw.category_name || 'Chi tiêu',
            shop: raw.shop_source || 'VIB Max',
            debtor: raw.person_name ? `@${raw.person_name}` : 'Cá nhân',
            cycle,
            backRate: cb > 0 && amt > 0 ? `${Math.round((Math.abs(cb) / Math.abs(amt)) * 100)}%` : '0%',
            amount: signedAmt,
            originalAmount: Math.abs(amt),
            cashbackAmount: cb ? -Math.abs(cb) : 0,
            profitAmount: cb ? -Math.abs(cb) : 0,
            finalPrice,
            dateShort: `${dayMonth} • ${hhmm}`,
            dateFull: `${dayMonth}/${occurred.getFullYear()}, ${hhmm}`,
            statusKey: mapped.statusKey,
            statusLabel: mapped.statusLabel,
            icon: raw.type === 'transfer' ? 'arrow-down-left' : 'shopping-bag',
            tabGroup: mapped.tabGroup,
            note: raw.notes || 'Đồng bộ trực tiếp từ Live DB Bridge.',
            timeline: [
              {
                id: 'live-1',
                date: dayMonth,
                title: `${dayMonth} • Đã ghi nhận trên Live DB`,
                subtitle: `${raw.category_name || 'VIB Max'} • ${mapped.statusLabel}`,
                tone: mapped.statusKey === 'locked' ? 'locked' : 'success',
                icon: mapped.statusKey === 'locked' ? 'lock' : 'check',
              },
            ],
          };
        })
      : mockData.transactions;

  const now = new Date();
  const syncedStamp = `${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')} (Live)`;

  return {
    ...mockData,
    source: 'live',
    lastSyncedAt: syncedStamp,
    summary: {
      ...mockData.summary,
      availableBalance: Number(vibAccount?.available_balance ?? mockData.summary.availableBalance),
      currentDebt: Number(vibAccount?.utilized_debt ?? mockData.summary.currentDebt),
      creditLimit: Number(vibAccount?.credit_limit ?? mockData.summary.creditLimit),
      totalTransactionCount: mappedTransactions.length,
    },
    transactions: mappedTransactions,
  };
}
