import {
  Award,
  Layers,
  Lock,
  Plane,
  Refrigerator,
  RotateCcw,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import type { CashbackCategoryTier, CashbackMccRule, CashbackOverview } from '../types/finance';
import { formatVnd } from '../utils/format';

interface CashbackRulesViewProps {
  cashback: CashbackOverview;
}

function CategoryIcon({ icon }: { icon: CashbackCategoryTier['icon'] }) {
  switch (icon) {
    case 'shopping-bag':
      return <ShoppingBag className="w-4 h-4" aria-hidden="true" />;
    case 'refrigerator':
      return <Refrigerator className="w-4 h-4" aria-hidden="true" />;
    case 'plane':
      return <Plane className="w-4 h-4" aria-hidden="true" />;
    case 'layers':
      return <Layers className="w-4 h-4" aria-hidden="true" />;
  }
}

function RuleIcon({ icon, tone }: { icon: CashbackMccRule['icon']; tone: CashbackMccRule['tone'] }) {
  const colorMap: Record<CashbackMccRule['tone'], string> = {
    success: 'text-on-info-container',
    warning: 'text-on-warning-container',
    locked: 'text-on-locked-container',
  };
  const cls = `w-4 h-4 shrink-0 ${colorMap[tone]}`;
  switch (icon) {
    case 'user-check':
      return <UserCheck className={cls} aria-hidden="true" />;
    case 'rotate-ccw':
      return <RotateCcw className={cls} aria-hidden="true" />;
    case 'lock':
      return <Lock className={cls} aria-hidden="true" />;
  }
}

export function CashbackRulesView({ cashback }: CashbackRulesViewProps) {
  const toneStyles: Record<
    CashbackCategoryTier['tone'],
    { badge: string; text: string; bar: string }
  > = {
    batch: {
      badge: 'bg-batch-container text-on-batch-container',
      text: 'text-on-batch-container',
      bar: 'bg-light-tertiary',
    },
    warning: {
      badge: 'bg-warning-container text-on-warning-container',
      text: 'text-on-warning-container',
      bar: 'bg-warning',
    },
    info: {
      badge: 'bg-info-container text-on-info-container',
      text: 'text-on-info-container',
      bar: 'bg-info',
    },
    success: {
      badge: 'bg-success-container text-on-success-container',
      text: 'text-on-success-container',
      bar: 'bg-success',
    },
  };

  return (
    <section className="flex flex-col gap-gutter-lg min-w-0">
      {/* Monthly Cap & Tier Milestone Card */}
      <div
        data-testid="cashback-cap-progress"
        className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Hạn mức Cashback kỳ {cashback.cycle}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {cashback.tierLabel} • Chu kỳ {cashback.cycleRange} • Trần tối đa{' '}
              {formatVnd(cashback.cap)}
            </p>
          </div>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-batch-container text-on-batch-container">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-label text-label-md tabular-nums">
              Đã đạt {cashback.percent}% trần
            </span>
          </span>
        </div>

        {/* Overall Cap Progress Bar */}
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-lg text-light-on-surface">
              Tổng hoàn tiền đã ghi nhận
            </span>
            <span className="font-title text-title-sm text-light-on-surface tabular-nums">
              {formatVnd(cashback.earned)} / {formatVnd(cashback.cap)}
            </span>
          </div>
          <div
            className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={cashback.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tiến độ trần Cashback"
          >
            <div
              className="h-full rounded-full bg-light-tertiary transition-all duration-surface-enter"
              style={{ width: `${Math.min(100, cashback.percent)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              Còn lại có thể nhận: {formatVnd(cashback.remaining)}
            </span>
            <span className="font-label text-label-sm text-on-success-container tabular-nums">
              Đã mở khóa Hạng Elite (≥ 150M chi tiêu)
            </span>
          </div>
        </div>

        {/* Spend Tier Milestone Bar */}
        <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface">
              Mốc chi tiêu mở khóa tỷ lệ 8%
            </span>
            <span className="font-label text-label-md text-light-on-surface tabular-nums">
              {formatVnd(cashback.currentSpend)} / {formatVnd(cashback.eliteThreshold)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-gutter-xs">
            <div className="flex flex-col gap-gutter-xs">
              <div className="h-2 rounded-full bg-success" />
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                Mốc 1: 50M (4%)
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <div className="h-2 rounded-full bg-success" />
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                Mốc 2: 100M (5%)
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <div className="h-2 rounded-full bg-light-tertiary" />
              <span className="font-label text-label-sm text-on-batch-container tabular-nums">
                Elite: 150M+ (8%)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tier Progress Cards */}
      <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between">
          <h3 className="font-title text-title-md text-light-on-surface">
            Hạn mức theo nhóm danh mục
          </h3>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {cashback.categories.length} nhóm đang áp dụng
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          {cashback.categories.map((cat) => {
            const styles = toneStyles[cat.tone];
            return (
              <div
                key={cat.id}
                className="border border-light-outline-variant rounded p-gutter-lg bg-light-surface-container-low flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${styles.badge}`}
                    >
                      <CategoryIcon icon={cat.icon} />
                    </span>
                    <div>
                      <p className="font-title text-title-sm text-light-on-surface">{cat.name}</p>
                      <p className="font-label text-label-sm text-light-on-surface-variant">
                        {cat.mcc}
                      </p>
                    </div>
                  </div>
                  <span className={`font-title text-title-md tabular-nums ${styles.text}`}>
                    {cat.rateLabel}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full ${styles.bar}`}
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {formatVnd(cat.earned)} / {formatVnd(cat.cap)}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface tabular-nums">
                    {cat.percent}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4-Tier Elite Comparison Table */}
      <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h3 className="font-title text-title-md text-light-on-surface">
            So sánh 4 hạng mức hoàn tiền VIB Max
          </h3>
          <span className="font-label text-label-sm text-on-batch-container bg-batch-container px-gutter-sm py-gutter-xs rounded-full">
            Đang ở hạng Elite
          </span>
        </div>

        <div className="overflow-x-auto border border-light-outline-variant rounded">
          <table
            data-testid="cashback-tiers-table"
            className="w-full text-left border-collapse"
          >
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Hạng thẻ
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant">
                  Chi tiêu tối thiểu
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Online
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Siêu thị
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Du lịch
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant text-right">
                  Trần / kỳ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {cashback.tiersTable.map((row) => (
                <tr
                  key={row.tierName}
                  className={row.isCurrent ? 'bg-batch-container/40' : 'bg-light-surface'}
                >
                  <td className="py-gutter-sm px-gutter-md font-title text-title-sm text-light-on-surface">
                    {row.tierName}
                  </td>
                  <td className="py-gutter-sm px-gutter-md font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {row.minSpendLabel}
                  </td>
                  <td className="py-gutter-sm px-gutter-md font-label text-label-md text-right text-light-on-surface tabular-nums">
                    {row.onlineRate}
                  </td>
                  <td className="py-gutter-sm px-gutter-md font-label text-label-md text-right text-light-on-surface tabular-nums">
                    {row.supermarketRate}
                  </td>
                  <td className="py-gutter-sm px-gutter-md font-label text-label-md text-right text-light-on-surface tabular-nums">
                    {row.travelRate}
                  </td>
                  <td className="py-gutter-sm px-gutter-md font-title text-title-sm text-right text-light-on-surface tabular-nums">
                    {formatVnd(row.monthlyCap)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Cashback & MCC Rules */}
      <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <h3 className="font-title text-title-md text-light-on-surface">
          Quy tắc tự động &amp; Danh sách MCC loại trừ
        </h3>
        <div
          data-testid="cashback-mcc-list"
          className="divide-y divide-light-outline-variant"
        >
          {cashback.mccRules.map((rule) => (
            <div
              key={rule.id}
              className="py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md">
                <RuleIcon icon={rule.icon} tone={rule.tone} />
                <div>
                  <p className="font-title text-title-sm text-light-on-surface">{rule.title}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {rule.description}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {rule.mccCodes.map((code) => (
                      <code
                        key={code}
                        className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-light-surface-container text-light-on-surface-variant"
                      >
                        MCC {code}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
              <span
                className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full shrink-0 ${
                  rule.tone === 'locked'
                    ? 'bg-locked-container text-on-locked-container'
                    : 'bg-success-container text-on-success-container'
                }`}
              >
                {rule.badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
