import {
  ArrowLeftRight,
  CreditCard,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Send,
  Settings,
  Users,
} from 'lucide-react';
import type { TabKey } from '../types/finance';
import type { AuthUser } from './LoginPage';

export type AppSection = 'cards' | 'transfers';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  activeTab: TabKey;
  onSelectNav: (tab: TabKey) => void;
  onOpenSettings: () => void;
  user: AuthUser;
  onLogout: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  activeSection,
  onSelectSection,
  activeTab,
  onSelectNav,
  onOpenSettings,
  user,
  onLogout,
}: SidebarProps) {
  const navItems: Array<{
    id: string;
    label: string;
    icon: typeof CreditCard;
    testId?: string;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan',
      icon: LayoutDashboard,
      active: false,
      onClick: () => {
        onSelectSection('cards');
        onSelectNav('all');
      },
    },
    {
      id: 'cards',
      label: 'Thẻ tín dụng',
      icon: CreditCard,
      testId: 'nav-cards',
      active:
        activeSection === 'cards' &&
        activeTab !== 'cashback' &&
        activeTab !== 'lent' &&
        activeTab !== 'batch',
      onClick: () => {
        onSelectSection('cards');
        onSelectNav('all');
      },
    },
    {
      id: 'transfers',
      label: 'Chuyển khoản',
      icon: ArrowLeftRight,
      testId: 'nav-transfers',
      active: activeSection === 'transfers',
      onClick: () => onSelectSection('transfers'),
    },
    {
      id: 'cashback',
      label: 'Cashback',
      icon: Percent,
      active: activeSection === 'cards' && activeTab === 'cashback',
      onClick: () => {
        onSelectSection('cards');
        onSelectNav('cashback');
      },
    },
    {
      id: 'debts',
      label: 'Công nợ',
      icon: Users,
      active: activeSection === 'cards' && activeTab === 'lent',
      onClick: () => {
        onSelectSection('cards');
        onSelectNav('lent');
      },
    },
    {
      id: 'batches',
      label: 'Batch thanh toán',
      icon: Send,
      active: activeSection === 'cards' && activeTab === 'batch',
      onClick: () => {
        onSelectSection('cards');
        onSelectNav('batch');
      },
    },
  ];

  const initials = (user.displayName || user.username || 'QA')
    .split(/\s+/)
    .map((part) => part[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      id="left-sidebar"
      className={`${
        collapsed ? 'w-[68px] p-gutter-sm' : 'w-[220px] p-gutter-lg'
      } shrink-0 bg-light-surface border-r border-light-outline-variant flex flex-col justify-between min-h-screen transition-all duration-state-change ease-state-change`}
    >
      <div className="flex flex-col gap-gutter-xl">
        {/* Brand + Collapse Toggle */}
        <div className="flex items-center justify-between gap-gutter-xs px-gutter-xs py-gutter-xs">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-title text-title-sm text-light-on-surface truncate">FinLedger</p>
                <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                  Personal Finance
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            aria-expanded={!collapsed}
            className="w-7 h-7 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Primary Nav */}
        <nav aria-label="Điều hướng chính" className="flex flex-col gap-gutter-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={item.testId}
                title={item.label}
                aria-current={item.active ? 'page' : undefined}
                onClick={item.onClick}
                className={`flex items-center gap-gutter-md py-gutter-sm rounded transition-colors duration-state-change ease-state-change ${
                  collapsed ? 'justify-center px-0' : 'px-gutter-md'
                } ${
                  item.active
                    ? 'bg-light-surface-container text-light-on-surface'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!collapsed && (
                  <span className="font-label text-label-lg truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Nav */}
      <div className="flex flex-col gap-gutter-xs pt-gutter-lg border-t border-light-outline-variant">
        <button
          type="button"
          title="Cài đặt Bridge"
          onClick={onOpenSettings}
          className={`flex items-center gap-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change ease-state-change ${
            collapsed ? 'justify-center px-0' : 'px-gutter-md'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="font-label text-label-lg truncate">Cài đặt</span>}
        </button>

        <div
          data-testid="nav-user-badge"
          className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm mt-gutter-xs ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <div className="w-7 h-7 rounded-full bg-light-surface-container flex items-center justify-center shrink-0">
            <span className="font-label text-label-sm text-light-on-surface">{initials}</span>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-label text-label-md text-light-on-surface truncate">
                {user.displayName}
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                @{user.username}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          data-testid="nav-logout-btn"
          title="Đăng xuất"
          onClick={onLogout}
          className={`flex items-center gap-gutter-md py-gutter-sm rounded text-light-error hover:bg-light-error-container transition-colors duration-state-change ease-state-change ${
            collapsed ? 'justify-center px-0' : 'px-gutter-md'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="font-label text-label-lg truncate">Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );
}
