import { Locator, Page, expect, test } from '@playwright/test';

import { createDoc, openHeaderMenu, overrideConfig } from './utils-common';

// Mosa adds a top bar (z-index 1001) that must stay above the page and the
// left panel, below modals, and is hidden explicitly in the presenter.
const getHeader = (page: Page) => page.locator('.--docs--header');

const getPresenter = (page: Page) =>
  page.getByRole('dialog', { name: 'Presenter mode' });

// True when the element is what the user actually hits at the given point
// (default: its centre), i.e. nothing is stacked on top of it.
const isOnTop = (locator: Locator, offsetFromTop?: number) =>
  locator.evaluate((el, offset) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const hit = document.elementFromPoint(
      x + width / 2,
      offset === undefined ? y + height / 2 : y + offset,
    );
    return !!hit && el.contains(hit);
  }, offsetFromTop);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('Header while presenting', () => {
  test('hides the header in the presenter and shows it again after closing', async ({
    page,
    browserName,
  }) => {
    await createDoc(page, 'header-presenter', browserName, 1);
    await expect(getHeader(page)).toBeVisible();

    await page.getByLabel('Open the document options').first().click();
    await page
      .getByRole('menuitem')
      .getByText(/Present/)
      .click();
    const presenter = getPresenter(page);
    await expect(presenter).toBeVisible();
    await expect(getHeader(page)).toBeHidden();

    // The actions popover of the presenter stays usable.
    const moreOptions = presenter.getByRole('button', { name: 'More options' });
    const copyLink = page.getByRole('menuitem', { name: 'Copy link to slide' });
    await moreOptions.click();
    await expect(copyLink).toBeVisible();
    // Not Escape: browsers differ on whether it also closes the presenter.
    // While the menu is open the rest of the page is aria-hidden, so click on
    // an empty spot instead of the button.
    await page.mouse.click(10, 10);
    await expect(copyLink).toBeHidden();

    await presenter.getByRole('button', { name: 'Close presenter' }).click();
    await expect(presenter).toBeHidden();
    await expect(getHeader(page)).toBeVisible();
  });

  test('hides the header when the presenter is opened from a deep link', async ({
    page,
    browserName,
  }) => {
    await createDoc(page, 'header-presenter-link', browserName, 1);
    const docUrl = page.url().split('?')[0];

    await page.goto(`${docUrl}?view=present&slide=1`);
    await expect(getPresenter(page)).toBeVisible();
    await expect(getHeader(page)).toBeHidden();
  });

  test('keeps the header when no presenter opens for a deep link', async ({
    page,
  }) => {
    // Not a doc page: nothing mounts the presenter, so the header is the only
    // way to navigate.
    await page.goto('/?view=present');
    await expect(getHeader(page)).toBeVisible();

    // Doc that cannot be loaded: the presenter never becomes available.
    await page.goto('/docs/00000000-0000-4000-8000-000000000000/?view=present');
    await expect(getPresenter(page)).toBeHidden();
    await expect(getHeader(page)).toBeVisible();
  });
});

test.describe('Header stacking', () => {
  const openAppSwitcher = async (page: Page) => {
    await overrideConfig(page, {
      APP_URLS: { drive: 'https://drive.example.com' },
    });
    await page.goto('/');
    await getHeader(page).getByLabel('Switch app').click();
    const driveLink = page.getByRole('link', { name: /Drive/ });
    await expect(driveLink).toBeVisible();
    return driveLink;
  };

  test('shows the app switcher above the page', async ({ page }) => {
    const driveLink = await openAppSwitcher(page);

    expect(await isOnTop(driveLink)).toBe(true);
  });

  test('shows the app switcher above the open left panel on mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 500, height: 900 });
    await overrideConfig(page, {
      APP_URLS: { drive: 'https://drive.example.com' },
    });
    await page.goto('/');
    await openHeaderMenu(page);
    await getHeader(page).getByLabel('Switch app').click();

    const driveLink = page.getByRole('link', { name: /Drive/ });
    await expect(driveLink).toBeVisible();
    expect(await isOnTop(driveLink)).toBe(true);
  });

  test('keeps the close button of a modal reachable under the header', async ({
    page,
    browserName,
  }) => {
    // A short viewport pushes the top of the modal under the header.
    await page.setViewportSize({ width: 1280, height: 420 });
    await createDoc(page, 'header-stacking-modal', browserName, 1);

    await page.getByRole('button', { name: 'Share' }).click();
    const close = page.getByRole('button', { name: 'Close the share modal' });
    await expect(close).toBeVisible();

    const headerBox = await getHeader(page).boundingBox();
    const closeBox = await close.boundingBox();
    // The button only just reaches under the header, so check its top edge.
    // Without this overlap the check below would pass for the wrong reason.
    const topEdge = 2;
    expect(closeBox!.y + topEdge).toBeLessThan(
      headerBox!.y + headerBox!.height,
    );

    expect(await isOnTop(close, topEdge)).toBe(true);
    await close.click();
    await expect(close).toBeHidden();
  });
});
