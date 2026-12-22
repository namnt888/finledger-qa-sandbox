import { expect, test } from '@playwright/test';
import { CardDetailPage } from '../pages/CardDetailPage';

const FORMATTED_CURRENCY_PATTERN = /\d[\d.,]*\s*₫/;

test.describe('Feature: VIB Max Card Summary & KPIs (Desktop)', () => {
  test('Scenario 1: Display VIB Max header, 4 formatted KPIs, and toggle linked family cards', async ({ page }) => {
    const cardPage = new CardDetailPage(page);

    await test.step('Given the FinLedger Web App is opened in deterministic mock mode ("/?mock=1")', async () => {
      await cardPage.gotoMock();
    });

    await test.step('Then the card header title should display "VIB Max" with cycle controls visible', async () => {
      await expect(cardPage.cardHeaderTitle).toContainText(/VIB Max/i);
      await expect(cardPage.cycleSelector).toBeVisible();
    });

    await test.step('And all 4 KPI cards (Available, Debt, Cashback, Lent) should be visible and formatted in VND', async () => {
      const kpis = [
        cardPage.kpiAvailable,
        cardPage.kpiDebt,
        cardPage.kpiCashback,
        cardPage.kpiLent,
      ];

      for (const kpi of kpis) {
        await expect(kpi).toBeVisible();
        await expect(kpi).toContainText(FORMATTED_CURRENCY_PATTERN);
      }
    });

    const initiallyVisible = await cardPage.linkedCardsList.isVisible();

    await test.step('When I click the linked family cards toggle button', async () => {
      await expect(cardPage.linkedCardsToggle).toBeVisible();
      await cardPage.toggleLinkedCards();
    });

    await test.step('Then the linked family cards list visibility should toggle cleanly', async () => {
      if (initiallyVisible) {
        await expect(cardPage.linkedCardsList).toBeHidden();
      } else {
        await expect(cardPage.linkedCardsList).toBeVisible();
      }
    });

    await test.step('When I click the linked family cards toggle button a second time', async () => {
      await cardPage.toggleLinkedCards();
    });

    await test.step('Then the linked family cards list should return to its initial state', async () => {
      if (initiallyVisible) {
        await expect(cardPage.linkedCardsList).toBeVisible();
      } else {
        await expect(cardPage.linkedCardsList).toBeHidden();
      }
    });
  });
});
