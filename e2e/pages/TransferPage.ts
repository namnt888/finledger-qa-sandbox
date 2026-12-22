import { type Locator, type Page } from '@playwright/test';

export interface TransferFormInput {
  fromAccount?: string;
  toAccount?: string;
  amount: string | number;
  note?: string;
  idempotencyKey?: string;
}

/**
 * Page Object Model (3-Layer POM) for FinLedger 2-Leg Atomic Fund Transfers (FINQA-102).
 *
 * - Layer 1 (Locators): Centralized `data-testid` selectors from `specs/jira-tickets/FINQA-102-fund-transfer.md`.
 * - Layer 2 (Actions): Navigation, option selection, form submission, and history inspection.
 * - Layer 3 (Assertions): Kept inside `e2e/tests/07-fund-transfer.spec.ts`.
 */
export class TransferPage {
  readonly page: Page;

  // Layer 1 — Navigation Locators
  readonly navCards: Locator;
  readonly navTransfers: Locator;

  // Transfer Form Locators
  readonly transferForm: Locator;
  readonly fromSelect: Locator;
  readonly toSelect: Locator;
  readonly amountInput: Locator;
  readonly noteInput: Locator;
  readonly idempotencyInput: Locator;
  readonly submitButton: Locator;
  readonly resultBanner: Locator;
  readonly historyList: Locator;

  constructor(page: Page) {
    this.page = page;

    this.navCards = page.getByTestId('nav-cards');
    this.navTransfers = page.getByTestId('nav-transfers');

    this.transferForm = page.getByTestId('transfer-form');
    this.fromSelect = page.getByTestId('transfer-from-select');
    this.toSelect = page.getByTestId('transfer-to-select');
    this.amountInput = page.getByTestId('transfer-amount-input');
    this.noteInput = page.getByTestId('transfer-note-input');
    this.idempotencyInput = page.getByTestId('transfer-idempotency-input');
    this.submitButton = page.getByTestId('transfer-submit-btn');
    this.resultBanner = page.getByTestId('transfer-result-banner');
    this.historyList = page.getByTestId('transfer-history-list');
  }

  // Layer 2 — Atomic Actions & Business Flows

  /** Opens FinLedger in `?mock=1` mode and navigates to the Transfers page. */
  async gotoMockAndOpenTransfers(): Promise<void> {
    await this.page.goto('/?mock=1');
    await this.openTransfersTab();
  }

  /** Clicks the Transfers navigation item. */
  async openTransfersTab(): Promise<void> {
    await this.navTransfers.click();
  }

  /** Clicks the Cards navigation item. */
  async openCardsTab(): Promise<void> {
    await this.navCards.click();
  }

  /**
   * Selects an `<option>` inside a `<select>` locator by matching either its
   * exact value or a case-insensitive substring of its visible label.
   */
  private async selectAccountOption(selectLocator: Locator, query: string): Promise<string> {
    const matchedValue = await selectLocator.evaluate((el, q) => {
      const select = el as HTMLSelectElement;
      const lower = q.toLowerCase();
      const option = Array.from(select.options).find(
        (opt) =>
          opt.value.toLowerCase() === lower ||
          opt.text.toLowerCase().includes(lower)
      );
      return option ? option.value : null;
    }, query);

    if (!matchedValue) {
      throw new Error(`Could not find account option matching "${query}"`);
    }

    await selectLocator.selectOption(matchedValue);
    return matchedValue;
  }

  /** Selects the source account by name or value. */
  async selectFromAccount(accountQuery: string): Promise<string> {
    return this.selectAccountOption(this.fromSelect, accountQuery);
  }

  /** Selects the target account by name or value. */
  async selectToAccount(accountQuery: string): Promise<string> {
    return this.selectAccountOption(this.toSelect, accountQuery);
  }

  /** Returns the currently selected source account `<option>` text (including balance if rendered). */
  async getSelectedOptionText(selectLocator: Locator): Promise<string> {
    return selectLocator.evaluate((el) => {
      const select = el as HTMLSelectElement;
      return select.options[select.selectedIndex]?.text ?? '';
    });
  }

  /** Fills the fund transfer form fields. */
  async fillTransferForm(input: TransferFormInput): Promise<void> {
    if (input.fromAccount) {
      await this.selectFromAccount(input.fromAccount);
    }
    if (input.toAccount) {
      await this.selectToAccount(input.toAccount);
    }
    await this.amountInput.fill(String(input.amount));
    if (input.note !== undefined) {
      await this.noteInput.fill(input.note);
    }
    if (input.idempotencyKey !== undefined) {
      await this.idempotencyInput.fill(input.idempotencyKey);
    }
  }

  /** Clicks the transfer submit button. */
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /** High-level flow: fills the transfer form and submits it. */
  async submitTransfer(input: TransferFormInput): Promise<void> {
    await this.fillTransferForm(input);
    await this.submit();
  }
}
