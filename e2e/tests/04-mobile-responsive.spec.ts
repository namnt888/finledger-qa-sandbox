import { expect, test } from '@playwright/test';
import { CardDetailPage } from '../pages/CardDetailPage';

test.describe('Feature: Mobile Responsive Layout & Receipt Bottom Sheet (390x844)', () => {
  test('Scenario 4: Verify stacked activity cards and tap a transaction to open Receipt Bottom Sheet', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only responsive scenario (390x844)');

    const cardPage = new CardDetailPage(page);

    await test.step('Given I open the VIB Max card detail page on a 390x844 mobile viewport', async () => {
      const viewport = page.viewportSize();
      expect(viewport?.width).toBe(390);
      await cardPage.gotoMock();
    });

    await test.step('Then the compact header and stacked transaction cards should be visible', async () => {
      await expect(cardPage.cardHeaderTitle).toContainText(/VIB Max/i);
      const visibleCards = cardPage.getVisibleTransactionRows();
      await expect(visibleCards.first()).toBeVisible();
      const cardCount = await visibleCards.count();
      expect(cardCount).toBeGreaterThan(0);
    });

    await test.step('And the desktop right receipt panel should remain hidden on mobile', async () => {
      await expect(cardPage.receiptPanel).toBeHidden();
    });

    await test.step('When I tap the first transaction card', async () => {
      await cardPage.openTransactionByIndex(0, true);
    });

    await test.step('Then the slide-up receipt bottom sheet should appear with UUID, timeline, and final price', async () => {
      await expect(cardPage.receiptSheet).toBeVisible();
      await expect(cardPage.getReceiptUuid(true)).toBeVisible();
      await expect(cardPage.getReceiptTimeline(true)).toBeVisible();
      await expect(cardPage.getReceiptFinalPrice(true)).toBeVisible();
      await expect(cardPage.getReceiptFinalPrice(true)).toContainText(/\d/);
    });
  });
});
