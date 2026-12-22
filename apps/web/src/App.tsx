import { useMemo, useState } from 'react';
import { BridgeSyncModal } from './components/BridgeSyncModal';
import { CardHeader } from './components/CardHeader';
import { CashbackRulesView } from './components/CashbackRulesView';
import {
  BatchExportModal,
  PersonDebtModal,
  ReceiptPreviewModal,
  TransferTargetModal,
} from './components/DetailModals';
import {
  type AuthUser,
  LoginPage,
  clearAuthSession,
  getStoredAuthSession,
} from './components/LoginPage';
import { MobileView } from './components/MobileView';
import { ReceiptPanel } from './components/ReceiptPanel';
import { type AppSection, Sidebar } from './components/Sidebar';
import { TabsBar } from './components/TabsBar';
import { TransactionTable } from './components/TransactionTable';
import { TransfersPage } from './components/TransfersPage';
import { useFinanceData } from './hooks/useFinanceData';
import { useMediaQuery } from './hooks/useMediaQuery';
import type {
  LinkedCardItem,
  TabKey,
  TransactionItem,
  TransactionStatusKey,
} from './types/finance';

export default function App() {
  const {
    cycle,
    setCycle,
    data,
    isSyncing,
    syncError,
    bridgeConfig,
    forceMock,
    connectLiveBridge,
    switchToMockMode,
  } = useFinanceData();

  const isMobile = useMediaQuery('(max-width: 1023px)');

  const [authUser, setAuthUser] = useState<AuthUser | null>(
    () => getStoredAuthSession()?.user ?? null
  );
  const [loggedOutExplicitly, setLoggedOutExplicitly] = useState(false);
  const [activeSection, setActiveSection] = useState<AppSection>(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/transfers') {
      return 'transfers';
    }
    return 'cards';
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [linkedCardsExpanded, setLinkedCardsExpanded] = useState(true);
  const [selectedLinkedCard, setSelectedLinkedCard] = useState<LinkedCardItem | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatusKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedTxnId, setSelectedTxnId] = useState<string>('vib-9f4a-4c12-8b21');
  const [isDetailVisible, setIsDetailVisible] = useState(true);
  const [mobileSheetTxn, setMobileSheetTxn] = useState<TransactionItem | null>(null);

  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activePersonKey, setActivePersonKey] = useState<string | null>(null);
  const [activeTargetTxn, setActiveTargetTxn] = useState<TransactionItem | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.transactions.filter((tx) => {
      if (activeTab !== 'all' && activeTab !== 'cashback' && tx.tabGroup !== activeTab) {
        return false;
      }
      if (statusFilter !== 'all' && tx.statusKey !== statusFilter) {
        return false;
      }
      if (q) {
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.shop.toLowerCase().includes(q) ||
          tx.debtor.toLowerCase().includes(q) ||
          tx.id.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.transactions, activeTab, statusFilter, searchQuery]);

  const selectedTransaction = useMemo(() => {
    return (
      data.transactions.find((t) => t.id === selectedTxnId) ??
      filteredTransactions[0] ??
      data.transactions[0] ??
      null
    );
  }, [data.transactions, filteredTransactions, selectedTxnId]);

  const pendingBatchCount = useMemo(
    () => data.transactions.filter((t) => t.statusKey === 'pending_batch').length,
    [data.transactions]
  );

  const hasActiveFilters =
    (activeTab !== 'all' && activeTab !== 'cashback') ||
    statusFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setActiveTab('all');
    setStatusFilter('all');
    setSearchQuery('');
  };

  const handleLogout = () => {
    clearAuthSession();
    const apiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
    if (apiBase) {
      fetch(`${apiBase}/api/auth/logout`, { method: 'POST' }).catch(() => {});
    }
    setAuthUser(null);
    setLoggedOutExplicitly(true);
    setActiveSection('cards');
  };

  // AC-101-01: Login Gate unless authenticated OR ?mock=1 bypass is explicitly active
  if ((!forceMock && !authUser) || loggedOutExplicitly) {
    return (
      <LoginPage
        onLoginSuccess={(user) => {
          setAuthUser(user);
          setLoggedOutExplicitly(false);
        }}
      />
    );
  }

  const currentUser: AuthUser = authUser ?? {
    username: 'qa_banking',
    displayName: 'Hoàng Lâm',
    role: 'Mock QA',
  };

  return (
    <>
      {isMobile ? (
        <MobileView
          data={data}
          cycle={cycle}
          onChangeCycle={setCycle}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          statusFilter={statusFilter}
          onChangeStatusFilter={setStatusFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filteredTransactions={filteredTransactions}
          sheetTransaction={mobileSheetTxn}
          onOpenSheet={(tx) => {
            setSelectedTxnId(tx.id);
            setMobileSheetTxn(tx);
          }}
          onCloseSheet={() => setMobileSheetTxn(null)}
          onOpenSyncModal={() => setSyncModalOpen(true)}
          onOpenBatchModal={() => setBatchModalOpen(true)}
          onOpenReceiptModal={() => setReceiptModalOpen(true)}
          isSyncing={isSyncing}
          user={currentUser}
          onLogout={handleLogout}
        />
      ) : (
        <div className="min-h-screen flex bg-light-background text-light-on-background">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            activeTab={activeTab}
            onSelectNav={(tab) => setActiveTab(tab)}
            onOpenSettings={() => setSyncModalOpen(true)}
            user={currentUser}
            onLogout={handleLogout}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            {activeSection === 'transfers' ? (
              <TransfersPage />
            ) : (
              <>
                <CardHeader
                  data={data}
                  cycle={cycle}
                  onChangeCycle={setCycle}
                  linkedCardsExpanded={linkedCardsExpanded}
                  onToggleLinkedCards={() => setLinkedCardsExpanded((prev) => !prev)}
                  selectedLinkedCard={selectedLinkedCard}
                  onSelectLinkedCard={setSelectedLinkedCard}
                  isSyncing={isSyncing}
                  onOpenSyncModal={() => setSyncModalOpen(true)}
                  onOpenBatchModal={() => setBatchModalOpen(true)}
                />

                <TabsBar
                  activeTab={activeTab}
                  onChangeTab={setActiveTab}
                  statusFilter={statusFilter}
                  onChangeStatusFilter={setStatusFilter}
                />

                <main
                  className={`flex-1 grid gap-gutter-xl p-gutter-xl items-start ${
                    isDetailVisible && selectedTransaction
                      ? 'grid-cols-[1fr_380px]'
                      : 'grid-cols-1'
                  }`}
                >
                  {activeTab === 'cashback' ? (
                    <CashbackRulesView cashback={data.cashback} />
                  ) : (
                    <TransactionTable
                      transactions={filteredTransactions}
                      totalUnfilteredCount={data.summary.totalTransactionCount}
                      selectedId={selectedTransaction?.id ?? null}
                      onSelectTransaction={(tx) => {
                        setSelectedTxnId(tx.id);
                        setIsDetailVisible(true);
                      }}
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      isDetailVisible={isDetailVisible}
                      onToggleDetail={() => setIsDetailVisible((prev) => !prev)}
                      people={data.people}
                      onOpenPersonModal={(key) => setActivePersonKey(key)}
                      onOpenTargetModal={(tx) => setActiveTargetTxn(tx)}
                      onResetFilters={handleResetFilters}
                      hasActiveFilters={hasActiveFilters}
                    />
                  )}

                  {isDetailVisible && selectedTransaction && (
                    <ReceiptPanel
                      transaction={selectedTransaction}
                      people={data.people}
                      onClose={() => setIsDetailVisible(false)}
                      onOpenPersonModal={(key) => setActivePersonKey(key)}
                      onOpenTargetModal={(tx) => setActiveTargetTxn(tx)}
                      onOpenReceiptModal={() => setReceiptModalOpen(true)}
                    />
                  )}
                </main>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <BridgeSyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        config={bridgeConfig}
        source={data.source}
        lastSyncedAt={data.lastSyncedAt}
        syncError={syncError}
        forceMock={forceMock}
        isSyncing={isSyncing}
        onSaveAndSync={connectLiveBridge}
        onSwitchToMock={switchToMockMode}
      />

      <PersonDebtModal
        person={activePersonKey ? data.people[activePersonKey] ?? null : null}
        onClose={() => setActivePersonKey(null)}
      />

      <TransferTargetModal
        transaction={activeTargetTxn}
        onClose={() => setActiveTargetTxn(null)}
      />

      <ReceiptPreviewModal
        transaction={mobileSheetTxn ?? selectedTransaction}
        open={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
      />

      <BatchExportModal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        cycle={cycle}
        pendingCount={pendingBatchCount}
      />
    </>
  );
}
