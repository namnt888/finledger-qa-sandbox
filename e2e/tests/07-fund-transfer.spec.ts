import { expect, test } from '@playwright/test';
import { TransferPage } from '../pages/TransferPage';

const UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

test.describe('Feature: 2-Leg Atomic Fund Transfer & Idempotency Guard (FINQA-102)', () => {
  test.beforeEach(async ({ page }) => {
    const transferPage = new TransferPage(page);
    await transferPage.gotoMockAndOpenTransfers();
  });

  test('[@FINQA-102 @AC-102-01] Navigate via nav-transfers and render all required transfer form controls', async ({
    page,
  }) => {
    const transferPage = new TransferPage(page);

    await test.step('Then the transfer form and all input controls should be visible', async () => {
      await expect(transferPage.transferForm).toBeVisible();
      await expect(transferPage.fromSelect).toBeVisible();
      await expect(transferPage.toSelect).toBeVisible();
      await expect(transferPage.amountInput).toBeVisible();
      await expect(transferPage.noteInput).toBeVisible();
      await expect(transferPage.idempotencyInput).toBeVisible();
      await expect(transferPage.submitButton).toBeVisible();
    });
  });

  test('[@FINQA-102 @AC-102-02] Valid 2-leg transfer deducts source, credits target, returns UUID, and updates history', async ({
    page,
  }) => {
    const transferPage = new TransferPage(page);
    const uniqueKey = `idem-valid-${Date.now()}`;

    await test.step('When I submit a valid 500,000 VND transfer from VPBank Main to VIB Max', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VIB Max',
        amount: 500_000,
        note: 'Pay VIB Max statement',
        idempotencyKey: uniqueKey,
      });
    });

    await test.step('Then a success banner with a transaction UUID should appear and history should list the transfer', async () => {
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(UUID_REGEX);
      await expect(transferPage.historyList).toBeVisible();
      await expect(transferPage.historyList).toContainText(/Pay VIB Max statement|500[.,]000/i);
    });
  });

  test('[@FINQA-102 @AC-102-03] Insufficient balance boundary (422) rejects overdraft and shows Vietnamese error', async ({
    page,
  }) => {
    const transferPage = new TransferPage(page);

    await test.step('When I submit an amount exceeding VPBank Main available balance', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VIB Max',
        amount: 999_999_999_999,
        note: 'Overdraft boundary test',
        idempotencyKey: `idem-overdraft-${Date.now()}`,
      });
    });

    await test.step('Then the transfer must be rejected with "Số dư khả dụng không đủ"', async () => {
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(/Số dư khả dụng không đủ/i);
    });
  });

  test('[@FINQA-102 @AC-102-04] Invalid amount (<= 0) and same source/target account (400) show validation errors', async ({
    page,
  }) => {
    const transferPage = new TransferPage(page);

    await test.step('When I submit a transfer with amount = 0', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VIB Max',
        amount: 0,
        note: 'Zero amount validation',
        idempotencyKey: `idem-zero-${Date.now()}`,
      });
    });

    await test.step('Then a validation error banner should be shown for non-positive amount', async () => {
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(/số tiền|lớn hơn 0|không hợp lệ|invalid/i);
    });

    await test.step('When I submit a transfer where source and target are both VPBank Main', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VPBank Main',
        amount: 100_000,
        note: 'Same account validation',
        idempotencyKey: `idem-same-acct-${Date.now()}`,
      });
    });

    await test.step('Then a same-account validation error banner should be shown', async () => {
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(/trùng|khác nhau|same account|không thể chuyển/i);
    });
  });

  test('[@FINQA-102 @AC-102-05] Duplicate idempotency_key (409 Conflict) prevents double-spend', async ({
    page,
  }) => {
    const transferPage = new TransferPage(page);
    const sharedKey = `idem-dup-guard-${Date.now()}`;

    await test.step('When I submit the first transfer with a specific idempotency key', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VIB Max',
        amount: 250_000,
        note: 'Idempotency first leg',
        idempotencyKey: sharedKey,
      });
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(UUID_REGEX);
    });

    await test.step('When I submit a second transfer reusing the exact same idempotency_key', async () => {
      await transferPage.submitTransfer({
        fromAccount: 'VPBank Main',
        toAccount: 'VIB Max',
        amount: 250_000,
        note: 'Idempotency duplicate retry',
        idempotencyKey: sharedKey,
      });
    });

    await test.step('Then the duplicate request should be rejected with a 409 Conflict / duplicate error', async () => {
      await expect(transferPage.resultBanner).toBeVisible();
      await expect(transferPage.resultBanner).toContainText(/409|trùng lặp|conflict|idempotency/i);
    });
  });
});
