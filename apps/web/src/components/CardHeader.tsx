import {
  Calendar,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Percent,
  RefreshCw,
  Send,
  Users,
  Wallet,
} from 'lucide-react';
import type { CardDashboardData, LinkedCardItem } from '../types/finance';
import { formatVnd } from '../utils/format';
import { VibMaxCardThumb } from './Icons';

interface CardHeaderProps {
  data: CardDashboardData;
  cycle: string;
  onChangeCycle: (cycle: string) => void;
  linkedCardsExpanded: boolean;
  onToggleLinkedCards: () => void;
  selectedLinkedCard: LinkedCardItem | null;
  onSelectLinkedCard: (card: LinkedCardItem | null) => void;
  isSyncing: boolean;
  onOpenSyncModal: () => void;
  onOpenBatchModal: () => void;
}

export function CardHeader({
  data,
  cycle,
  onChangeCycle,
  linkedCardsExpanded,
  onToggleLinkedCards,
  selectedLinkedCard,
  onSelectLinkedCard,
  isSyncing,
  onOpenSyncModal,
  onOpenBatchModal,
}: CardHeaderProps) {
  const { summary, linkedCards, availableCycles, source } = data;

  return (
    <header className="bg-light-surface border-b border-light-outline-variant px-gutter-xl py-gutter-lg">
      {/* Top Title + Cycle & Actions */}
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <VibMaxCardThumb size="md" />
            <h1
              data-testid="card-header-title"
              className="font-headline text-headline-lg text-light-on-surface"
            >
              {summary.cardName}
            </h1>
            <span className="font-label text-label-md text-light-on-surface-variant bg-light-surface-container px-gutter-md py-gutter-xs rounded-full">
              {summary.tierBadge}
            </span>
            <button
              type="button"
              data-testid="linked-cards-toggle"
              aria-expanded={linkedCardsExpanded}
              aria-controls="family-cards-bar"
              onClick={onToggleLinkedCards}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
            >
              <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Thẻ liên kết ({linkedCards.length})
              </span>
              {linkedCardsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label-sm font-label ${
                source === 'live'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-surface-container text-light-on-surface-variant'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  source === 'live' ? 'bg-success' : 'bg-light-outline'
                }`}
              />
              {source === 'live' ? 'Live Bridge' : 'Mock Mode'}
            </span>

            <button
              type="button"
              data-testid="btn-sync-live"
              onClick={onOpenSyncModal}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <RefreshCw
                className={`w-4 h-4 text-light-on-surface-variant ${
                  isSyncing ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span className="font-label text-label-lg">Sync Live</span>
            </button>

            <button
              type="button"
              data-testid="btn-batch-export"
              onClick={onOpenBatchModal}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Xuất Batch</span>
            </button>
          </div>
        </div>

        {/* Cycle Selector + Collapsible Linked Family Cards */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative inline-flex items-center">
            <Calendar
              className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              data-testid="cycle-selector"
              aria-label="Chọn kỳ sao kê"
              value={cycle}
              onChange={(e) => onChangeCycle(e.target.value)}
              className="appearance-none pl-9 pr-8 py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-lg tabular-nums hover:bg-light-surface-container transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-light-primary"
            >
              {availableCycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-light-on-surface-variant absolute right-3 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          {linkedCardsExpanded && (
            <div
              id="family-cards-bar"
              data-testid="linked-cards-list"
              className="flex flex-wrap items-center gap-gutter-xs"
            >
              <span className="font-label text-label-sm text-light-on-surface-variant mr-gutter-xs">
                Thẻ cùng gia đình:
              </span>
              {linkedCards.map((card) => {
                const isSelected = selectedLinkedCard?.id === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onSelectLinkedCard(isSelected ? null : card)}
                    className={`px-gutter-sm py-gutter-xs rounded-full border transition-colors duration-state-change ease-state-change ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-high'
                    }`}
                  >
                    <span className="font-label text-label-sm">{card.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Optional quick preview bar when clicking a linked family card */}
        {selectedLinkedCard && (
          <div className="flex flex-wrap items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex items-center gap-gutter-md">
              <span className="font-title text-title-sm text-light-on-surface">
                {selectedLinkedCard.name} ••{selectedLinkedCard.last4}
              </span>
              <span className="font-label text-label-sm px-2 py-0.5 rounded-full bg-batch-container text-on-batch-container">
                {selectedLinkedCard.tag}
              </span>
            </div>
            <div className="flex items-center gap-gutter-lg text-label-md font-label tabular-nums">
              <span className="text-on-success-container">
                Khả dụng: {formatVnd(selectedLinkedCard.available)}
              </span>
              {selectedLinkedCard.limit > 0 && (
                <span className="text-light-on-surface-variant">
                  Dư nợ: {formatVnd(selectedLinkedCard.debt)} / {formatVnd(selectedLinkedCard.limit)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4 Minimal KPI Cards */}
      <div className="grid grid-cols-4 gap-gutter-lg mt-gutter-lg items-stretch">
        <article
          data-testid="kpi-available"
          className="h-full bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex items-center gap-gutter-md"
        >
          <div className="w-10 h-10 rounded-full bg-success-container flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-on-success-container" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-on-surface-variant">
              Khả dụng còn lại
            </p>
            <p className="font-headline text-headline-md text-on-success-container tabular-nums">
              {formatVnd(summary.availableBalance)}
            </p>
          </div>
        </article>

        <article
          data-testid="kpi-debt"
          className="h-full bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex items-center gap-gutter-md"
        >
          <div className="w-10 h-10 rounded-full bg-light-surface-container flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 text-light-on-surface-variant" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-on-surface-variant">
              Dư nợ hiện tại
            </p>
            <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatVnd(summary.currentDebt)}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              Hạn mức {formatVnd(summary.creditLimit)}
            </p>
          </div>
        </article>

        <article
          data-testid="kpi-cashback"
          className="h-full bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex items-center gap-gutter-md"
        >
          <div className="w-10 h-10 rounded-full bg-batch-container flex items-center justify-center shrink-0">
            <Percent className="w-5 h-5 text-on-batch-container" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-on-surface-variant">
              Cashback {summary.cycle}
            </p>
            <p className="font-headline text-headline-md text-on-success-container tabular-nums">
              {formatVnd(summary.cashbackEarned, { signed: true })}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              Trần {formatVnd(summary.cashbackCap)}
            </p>
          </div>
        </article>

        <article
          data-testid="kpi-lent"
          className="h-full bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex items-center gap-gutter-md"
        >
          <div className="w-10 h-10 rounded-full bg-info-container flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-on-info-container" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-on-surface-variant">
              Quẹt hộ &amp; Đã thu
            </p>
            <p className="font-headline text-headline-md text-light-error tabular-nums">
              {formatVnd(summary.lentTotal)}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              Đã thu{' '}
              <span className="text-on-success-container">
                {formatVnd(summary.collectedTotal, { signed: true })}
              </span>
            </p>
          </div>
        </article>
      </div>
    </header>
  );
}
