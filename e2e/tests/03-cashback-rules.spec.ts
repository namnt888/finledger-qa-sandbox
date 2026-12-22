import { expect, test } from '@playwright/test';
import { CardDetailPage } from '../pages/CardDetailPage';

test.describe('Feature: VIB Max Cashback & Rules Tab (Desktop)', () => {
  test('Scenario 3: Switch to Cashback & Quy tắc tab and verify cap progress, 4-tier Elite table, and MCC list', async ({ page }) => {
    const cardPage = new CardDetailPage(page);

    await test.step('Given I am viewing the VIB Max card detail page in mock mode', async () => {
      await cardPage.gotoMock();
    });

    await test.step('When I switch to the "Cashback & Quy tắc" tab', async () => {
      await expect(cardPage.tabCashback).toBeVisible();
      await cardPage.selectTab('cashback');
    });

    await test.step('Then the cashback cap progress bar should be visible with progress figures', async () => {
      await expect(cardPage.cashbackCapProgress).toBeVisible();
      await expect(cardPage.cashbackCapProgress).toContainText(/\d/);
    });

    await test.step('And the 4-tier Elite cashback comparison table should be visible with percentage rates', async () => {
      await expect(cardPage.cashbackTiersTable).toBeVisible();
      await expect(cardPage.cashbackTiersTable).toContainText(/%/);
    });

    await test.step('And the eligible MCC category list should be visible with 4-digit MCC codes', async () => {
      await expect(cardPage.cashbackMccList).toBeVisible();
      await expect(cardPage.cashbackMccList).toContainText(/\b\d{4}\b/);
    });
  });
});
