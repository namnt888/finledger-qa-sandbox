import { expect, type Locator, type Page } from '@playwright/test';

export type CardTabKey = 'all' | 'expense' | 'lent' | 'refund' | 'batch' | 'cashback';

/**
 * Page Object Model (POM) for the FinLedger VIB Max Card Detail view.
 *
 * Encapsulates every `data-testid` defined in
 * `plans/sprint-14-web-ui-playwright/SPEC.md` (Section 3) so BDD specs remain
 * readable, maintainable, and decoupled from CSS/DOM implementation details.
 */
export class CardDetailPage {
  readonly page: Page;

  // Header & Top Actions
  readonly cardHeaderTitle: Locator;
  readonly cycleSelector: Locator;
  readonly syncLiveButton: Locator;
  readonly batchExportButton: Locator;

  // KPI Summary Strip
  readonly kpiAvailable: Locator;
  readonly kpiDebt: Locator;
  readonly kpiCashback: Locator;
  readonly kpiLent: Locator;

  // Linked Family Cards Collapsible Bar
  readonly linkedCardsToggle: Locator;
  readonly linkedCardsList: Locator;

  // Underline Navigation Tabs
  readonly tabAll: Locator;
  readonly tabExpense: Locator;
  readonly tabLent: Locator;
  readonly tabRefund: Locator;
  readonly tabBatch: Locator;
  readonly tabCashback: Locator;

  // Search & Status Filter
  readonly txnSearchInput: Locator;
  readonly txnStatusFilter: Locator;

  // Transaction List & Empty State
  readonly txnList: Locator;
  readonly txnEmptyState: Locator;

  // Receipt Containers (Desktop Panel & Mobile Bottom Sheet)
  readonly receiptPanel: Locator;
  readonly receiptSheet: Locator;

  // Cashback & Rules Tab Elements
  readonly cashbackCapProgress: Locator;
  readonly cashbackTiersTable: Locator;
  readonly cashbackMccList: Locator;

  constructor(page: Page) {
    this.page = page;

    // Header & Actions
    this.cardHeaderTitle = page.getByTestId('card-header-title');
    this.cycleSelector = page.getByTestId('cycle-selector');
    this.syncLiveButton = page.getByTestId('btn-sync-live');
    this.batchExportButton = page.getByTestId('btn-batch-export');

    // KPIs
    this.kpiAvailable = page.getByTestId('kpi-available');
    this.kpiDebt = page.getByTestId('kpi-debt');
    this.kpiCashback = page.getByTestId('kpi-cashback');
    this.kpiLent = page.getByTestId('kpi-lent');

    // Linked Cards
    this.linkedCardsToggle = page.getByTestId('linked-cards-toggle');
    this.linkedCardsList = page.getByTestId('linked-cards-list');

    // Tabs
    this.tabAll = page.getByTestId('tab-all');
    this.tabExpense = page.getByTestId('tab-expense');
    this.tabLent = page.getByTestId('tab-lent');
    this.tabRefund = page.getByTestId('tab-refund');
    this.tabBatch = page.getByTestId('tab-batch');
    this.tabCashback = page.getByTestId('tab-cashback');

    // Filters
    this.txnSearchInput = page.getByTestId('txn-search-input');
    this.txnStatusFilter = page.getByTestId('txn-status-filter');

    // Transaction List
    this.txnList = page.getByTestId('txn-list');
    this.txnEmptyState = page.getByTestId('txn-empty-state');

    // Receipt Containers
    this.receiptPanel = page.getByTestId('receipt-panel');
    this.receiptSheet = page.getByTestId('receipt-sheet');

    // Cashback & Rules
    this.cashbackCapProgress = page.getByTestId('cashback-cap-progress');
    this.cashbackTiersTable = page.getByTestId('cashback-tiers-table');
    this.cashbackMccList = page.getByTestId('cashback-mcc-list');
  }

  /**
   * Navigates to the card detail view in deterministic mock mode (`/?mock=1`),
   * ensuring E2E tests never read or mutate Live DB.
   */
  async gotoMock(): Promise<void> {
    await this.page.goto('/?mock=1');
    await expect(this.cardHeaderTitle).toBeVisible();
  }

  /** Returns all currently visible transaction rows (`txn-row-<id>`). */
  getVisibleTransactionRows(): Locator {
    return this.page.locator('[data-testid^="txn-row-"]:visible');
  }

  /** Returns a specific transaction row by its exact transaction ID. */
  getTransactionRowById(id: string): Locator {
    return this.page.getByTestId(`txn-row-${id}`);
  }

  /** Switches to one of the 6 underline tabs (`all`, `expense`, `lent`, `refund`, `batch`, `cashback`). */
  async selectTab(tab: CardTabKey): Promise<void> {
    const tabMap: Record<CardTabKey, Locator> = {
      all: this.tabAll,
      expense: this.tabExpense,
      lent: this.tabLent,
      refund: this.tabRefund,
      batch: this.tabBatch,
      cashback: this.tabCashback,
    };
    await tabMap[tab].click();
  }

  /** Types a search query into the transaction search bar. */
  async searchTransactions(query: string): Promise<void> {
    await this.txnSearchInput.fill(query);
  }

  /** Clears the transaction search bar. */
  async clearSearch(): Promise<void> {
    await this.txnSearchInput.fill('');
  }

  /** Selects a transaction by its 0-based visible index (uses `tap` on touch/mobile, `click` on desktop). */
  async openTransactionByIndex(index: number, isMobile = false): Promise<void> {
    const row = this.getVisibleTransactionRows().nth(index);
    await expect(row).toBeVisible();
    if (isMobile) {
      await row.tap();
    } else {
      await row.click();
    }
  }

  /** Toggles the collapsible Linked Family Cards section. */
  async toggleLinkedCards(): Promise<void> {
    await this.linkedCardsToggle.click();
  }

  /** Returns the active receipt container (`receipt-sheet` on mobile, `receipt-panel` on desktop). */
  getReceiptContainer(isMobile = false): Locator {
    return isMobile ? this.receiptSheet : this.receiptPanel;
  }

  /** Scoped receipt UUID locator inside the active receipt container. */
  getReceiptUuid(isMobile = false): Locator {
    return this.getReceiptContainer(isMobile).getByTestId('receipt-uuid');
  }

  /** Scoped Copy UUID button inside the active receipt container. */
  getReceiptCopyUuidButton(isMobile = false): Locator {
    return this.getReceiptContainer(isMobile).getByTestId('receipt-copy-uuid');
  }

  /** Scoped Transaction Flow Timeline inside the active receipt container. */
  getReceiptTimeline(isMobile = false): Locator {
    return this.getReceiptContainer(isMobile).getByTestId('receipt-timeline');
  }

  /** Scoped Final Price element inside the active receipt container. */
  getReceiptFinalPrice(isMobile = false): Locator {
    return this.getReceiptContainer(isMobile).getByTestId('receipt-final-price');
  }
}
