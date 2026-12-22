import { Sparkles } from 'lucide-react';
import type { TabKey, TransactionStatusKey } from '../types/finance';

interface TabsBarProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  statusFilter: 'all' | TransactionStatusKey;
  onChangeStatusFilter: (status: 'all' | TransactionStatusKey) => void;
}

const TABS: Array<{ key: TabKey; label: string; testId: string; isCashback?: boolean }> = [
  { key: 'all', label: 'Tất cả', testId: 'tab-all' },
  { key: 'expense', label: 'Chi tiêu', testId: 'tab-expense' },
  { key: 'lent', label: 'Quẹt hộ', testId: 'tab-lent' },
  { key: 'refund', label: 'Chờ hoàn', testId: 'tab-refund' },
  { key: 'batch', label: 'Trả thẻ / Batch', testId: 'tab-batch' },
  { key: 'cashback', label: 'Cashback & Quy tắc', testId: 'tab-cashback', isCashback: true },
];

export function TabsBar({
  activeTab,
  onChangeTab,
  statusFilter,
  onChangeStatusFilter,
}: TabsBarProps) {
  return (
    <div className="bg-light-surface border-b border-light-outline-variant px-gutter-xl pt-gutter-md flex items-center justify-between gap-gutter-lg">
      <div role="tablist" aria-label="Phân loại giao dịch" className="flex items-center gap-gutter-xl">
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <div key={tab.key} className="flex items-center gap-gutter-xl">
              {tab.isCashback && (
                <span className="h-4 w-px bg-light-outline-variant -ml-2" aria-hidden="true" />
              )}
              <button
                type="button"
                role="tab"
                data-testid={tab.testId}
                aria-selected={isSelected}
                onClick={() => onChangeTab(tab.key)}
                className={`pb-gutter-md border-b-2 whitespace-nowrap flex items-center gap-gutter-xs transition-colors duration-state-change ease-state-change ${
                  isSelected
                    ? 'border-light-primary text-light-on-surface'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {tab.isCashback && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                <span className="font-label text-label-lg">{tab.label}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Status Dropdown */}
      <div className="pb-gutter-sm flex items-center gap-gutter-sm">
        <label
          htmlFor="status-filter"
          className="font-label text-label-md text-light-on-surface-variant"
        >
          Trạng thái:
        </label>
        <select
          id="status-filter"
          data-testid="txn-status-filter"
          value={statusFilter}
          onChange={(e) =>
            onChangeStatusFilter(e.target.value as 'all' | TransactionStatusKey)
          }
          className="text-label-lg font-label bg-light-surface border border-light-outline-variant rounded px-gutter-sm py-gutter-xs text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
        >
          <option value="all">Tất cả</option>
          <option value="lent">Quẹt hộ</option>
          <option value="waiting_refund">Chờ hoàn</option>
          <option value="pending_batch">Chờ trả Batch</option>
          <option value="locked">Đã đối soát</option>
          <option value="posted">Hoàn tất</option>
        </select>
      </div>
    </div>
  );
}
