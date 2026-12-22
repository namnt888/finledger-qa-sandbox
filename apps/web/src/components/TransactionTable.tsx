import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileSearch,
  PanelRightClose,
  PanelRightOpen,
  Search,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { PersonDebtSummary, TransactionItem } from '../types/finance';
import { formatVnd } from '../utils/format';
import { StatusPill, TransactionIcon } from './Icons';

interface TransactionTableProps {
  transactions: TransactionItem[];
  totalUnfilteredCount: number;
  selectedId: string | null;
  onSelectTransaction: (tx: TransactionItem) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isDetailVisible: boolean;
  onToggleDetail: () => void;
  people: Record<string, PersonDebtSummary>;
  onOpenPersonModal: (personKey: string) => void;
  onOpenTargetModal: (tx: TransactionItem) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

export function TransactionTable({
  transactions,
  totalUnfilteredCount,
  selectedId,
  onSelectTransaction,
  searchQuery,
  onSearchChange,
  isDetailVisible,
  onToggleDetail,
  people,
  onOpenPersonModal,
  onOpenTargetModal,
  onResetFilters,
  hasActiveFilters,
}: TransactionTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyRowId = (id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(id).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 900);
  };

  return (
    <section className="flex flex-col gap-gutter-lg min-w-0">
      {/* Search & Toggle Bar */}
      <div className="flex items-center gap-gutter-md relative">
        <div className="flex-1 relative">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            data-testid="txn-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm ghi chú, shop, người nợ, UUID..."
            className="w-full pl-9 pr-9 py-gutter-sm rounded bg-light-surface border border-light-outline-variant text-body-md font-body text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded hover:bg-light-surface-container flex items-center justify-center text-light-on-surface-variant"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          aria-expanded={isDetailVisible}
          aria-controls="detail-panel"
          onClick={onToggleDetail}
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change shrink-0"
        >
          {isDetailVisible ? (
            <PanelRightClose className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
          ) : (
            <PanelRightOpen className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
          )}
          <span className="font-label text-label-lg">
            {isDetailVisible ? 'Ẩn chi tiết' : 'Hiện chi tiết'}
          </span>
        </button>
      </div>

      {/* 4-Column Transaction Table */}
      <div className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
        {transactions.length === 0 ? (
          <div
            data-testid="txn-empty-state"
            className="py-14 px-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md"
          >
            <div className="w-12 h-12 rounded-full bg-light-surface-container flex items-center justify-center text-light-on-surface-variant">
              <FileSearch className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-title text-title-md text-light-on-surface">
                Không tìm thấy giao dịch phù hợp
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Thử đổi từ khóa tìm kiếm, tab phân loại hoặc bộ lọc trạng thái.
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low font-label text-label-lg text-light-on-surface transition-colors"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th scope="col" className="py-gutter-md px-gutter-lg">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Giao dịch
                  </span>
                </th>
                <th scope="col" className="py-gutter-md px-gutter-lg text-right">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Số tiền
                  </span>
                </th>
                <th scope="col" className="py-gutter-md px-gutter-lg">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Ngày
                  </span>
                </th>
                <th scope="col" className="py-gutter-md px-gutter-lg text-right">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Trạng thái
                  </span>
                </th>
              </tr>
            </thead>
            <tbody data-testid="txn-list" className="divide-y divide-light-outline-variant">
              {transactions.map((tx) => {
                const isSelected = tx.id === selectedId;
                const amtColor =
                  tx.amount > 0
                    ? 'text-on-success-container'
                    : tx.amount < 0
                    ? 'text-light-error'
                    : 'text-light-on-surface';
                const person = people[tx.debtor];

                return (
                  <tr
                    key={tx.id}
                    data-testid={`txn-row-${tx.id}`}
                    aria-selected={isSelected}
                    onClick={() => onSelectTransaction(tx)}
                    className={`${
                      isSelected ? 'bg-light-surface-container-low' : 'bg-light-surface'
                    } hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer`}
                  >
                    <td className="py-gutter-md px-gutter-lg">
                      <div className="flex items-center gap-gutter-md">
                        <div className="w-9 h-9 rounded bg-light-surface-container flex items-center justify-center shrink-0 text-light-on-surface">
                          <TransactionIcon icon={tx.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex flex-col gap-gutter-xs">
                          <div className="flex items-center gap-gutter-xs flex-wrap">
                            <p className="font-title text-title-sm text-light-on-surface">
                              {tx.title}
                            </p>
                            <button
                              type="button"
                              aria-label={`Sao chép mã ${tx.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyRowId(tx.id);
                              }}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors ${
                                copiedId === tx.id
                                  ? 'text-on-success-container bg-success-container'
                                  : 'hover:bg-light-surface-container text-light-on-surface-variant'
                              }`}
                            >
                              <code className="font-mono text-mono-sm">{tx.id.slice(0, 8)}</code>
                              {copiedId === tx.id ? (
                                <Check className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3" aria-hidden="true" />
                              )}
                            </button>
                          </div>

                          <div className="font-label text-label-sm text-light-on-surface-variant flex items-center gap-1.5 flex-wrap">
                            <span>{tx.category}</span>
                            <span>•</span>
                            {person ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenPersonModal(tx.debtor);
                                }}
                                className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant text-light-on-surface transition-colors"
                              >
                                <span className="w-4 h-4 rounded-full bg-light-primary text-light-on-primary text-[9px] font-semibold flex items-center justify-center">
                                  {person.initials}
                                </span>
                                <span className="font-label text-label-sm">{tx.debtor}</span>
                              </button>
                            ) : (
                              <span>{tx.debtor}</span>
                            )}
                            <span>•</span>
                            {tx.transferTarget ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenTargetModal(tx);
                                }}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-success-container text-on-success-container hover:opacity-90 transition-opacity"
                              >
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                <span className="font-label text-label-sm">
                                  {tx.transferTarget.label}
                                </span>
                              </button>
                            ) : (
                              <span>Back {tx.backRate}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-gutter-md px-gutter-lg text-right">
                      <p className={`font-title text-title-sm ${amtColor} tabular-nums whitespace-nowrap`}>
                        {formatVnd(tx.amount, { signed: true })}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        Final: {formatVnd(tx.finalPrice, { signed: tx.amount > 0 })}
                      </p>
                    </td>

                    <td className="py-gutter-md px-gutter-lg">
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {tx.dateShort}
                      </span>
                    </td>

                    <td className="py-gutter-md px-gutter-lg text-right">
                      <StatusPill statusKey={tx.statusKey} label={tx.statusLabel} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between px-gutter-xs">
        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          Hiển thị {transactions.length > 0 ? `1–${transactions.length}` : '0'} /{' '}
          {hasActiveFilters ? transactions.length : totalUnfilteredCount}
        </p>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            aria-label="Trang trước"
            className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center"
          >
            <span className="font-label text-label-md tabular-nums">1</span>
          </button>
          <button
            type="button"
            aria-label="Trang sau"
            className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
