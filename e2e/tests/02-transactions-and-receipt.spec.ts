import { expect, test } from '@playwright/test';
import { CardDetailPage } from '../pages/CardDetailPage';

test.describe('Feature: Transactions Filtering & Master-Detail Receipt Panel (Desktop)', () => {
  test('Scenario 2: Filter via tabs & search and inspect Right Receipt Panel updates', async ({ page }) => {
    const cardPage = new CardDetailPage(page);

    await test.step('Given I am viewing the VIB Max transaction ledger in mock mode', async () => {
      await cardPage.gotoMock();
      await expect(cardPage.txnList).toBeVisible();
      const initialCount = await cardPage.getVisibleTransactionRows().count();
      expect(initialCount).toBeGreaterThan(0);
    });

    await test.step('When I switch to the "Quẹt hộ" (lent) tab', async () => {
      await cardPage.selectTab('lent');
    });

    await test.step('Then matching lent transactions should be displayed', async () => {
      const lentCount = await cardPage.getVisibleTransactionRows().count();
      expect(lentCount).toBeGreaterThan(0);
    });

    await test.step('When I switch to the "Chờ hoàn" (refund) tab', async () => {
      await cardPage.selectTab('refund');
    });

    await test.step('Then matching pending-refund transactions should be displayed', async () => {
      const refundCount = await cardPage.getVisibleTransactionRows().count();
      expect(refundCount).toBeGreaterThan(0);
    });

    await test.step('When I return to the "All" tab and search for a non-existent keyword', async () => {
      await cardPage.selectTab('all');
      await cardPage.searchTransactions('__NO_MATCH_99999__');
    });

    await test.step('Then the empty transaction state should be displayed', async () => {
      await expect(cardPage.txnEmptyState).toBeVisible();
      await expect(cardPage.getVisibleTransactionRows()).toHaveCount(0);
    });

    let firstRowUuid = '';

    await test.step('When I clear the search and select the first transaction row', async () => {
      await cardPage.clearSearch();
      await expect(cardPage.getVisibleTransactionRows().first()).toBeVisible();
      await cardPage.openTransactionByIndex(0, false);
    });

    await test.step('Then the Right Receipt Panel should display UUID, Timeline, Final Price, and Copy UUID button', async () => {
      await expect(cardPage.receiptPanel).toBeVisible();

      const uuidLocator = cardPage.getReceiptUuid(false);
      await expect(uuidLocator).toBeVisible();
      firstRowUuid = (await uuidLocator.innerText()).trim();
      expect(firstRowUuid.length).toBeGreaterThanOrEqual(6);

      const timelineLocator = cardPage.getReceiptTimeline(false);
      await expect(timelineLocator).toBeVisible();
      await expect(timelineLocator).not.toBeEmpty();

      const finalPriceLocator = cardPage.getReceiptFinalPrice(false);
      await expect(finalPriceLocator).toBeVisible();
      await expect(finalPriceLocator).toContainText(/\d/);

      const copyButton = cardPage.getReceiptCopyUuidButton(false);
      await expect(copyButton).toBeVisible();
      await copyButton.click();
    });

    const totalVisibleRows = await cardPage.getVisibleTransactionRows().count();
    if (totalVisibleRows >= 2) {
      await test.step('When I click a second transaction row in the ledger', async () => {
        await cardPage.openTransactionByIndex(1, false);
      });

      await test.step('Then the Right Receipt Panel should update to the newly selected transaction UUID', async () => {
        const secondRowUuid = (await cardPage.getReceiptUuid(false).innerText()).trim();
        expect(secondRowUuid.length).toBeGreaterThanOrEqual(6);
        expect(secondRowUuid).not.toBe(firstRowUuid);
      });
    }
  });
});
