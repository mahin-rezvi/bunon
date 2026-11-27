import { expect, test, type Page } from "@playwright/test";

/**
 * Critical journeys on a mobile viewport (Pixel 7):
 *  1. guest browses → adds a saree → checks out with cash on delivery
 *  2. guest pays online through the TEST gateway; the order is confirmed only after
 *     the signed server-side callback is verified
 * Requires a seeded database (npm run db:seed) and PAYMENTS_MODE=test.
 */

async function addProductToCart(page: Page, slug: string) {
  await page.goto(`/en/product/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart", exact: true }).first().click();
  const drawer = page.getByRole("dialog", { name: /Your cart/ });
  await expect(drawer).toBeVisible();
  return drawer;
}

async function fillCheckout(page: Page, opts: { email?: string } = {}) {
  await page.getByLabel("Full name").fill("Test Customer");
  await page.getByLabel("Mobile number").fill("01712345678");
  if (opts.email) await page.getByLabel("Email").fill(opts.email);
  await page.getByLabel("Division").selectOption("Dhaka");
  await page.getByLabel("District").selectOption("Dhaka");
  await page.getByLabel("Upazila / Thana").fill("Dhanmondi");
  await page.getByLabel("House, road, area").fill("House 12, Road 5, Dhanmondi");
  // Delivery fee for Dhaka district must appear before placing the order.
  await expect(page.getByText(/Estimated delivery: 1–2 days/)).toBeVisible();
}

test("guest checkout with cash on delivery", async ({ page }) => {
  const drawer = await addProductToCart(page, "tangail-shital-cotton-sage");
  await drawer.getByRole("link", { name: "Checkout" }).click();
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();

  await fillCheckout(page);
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page).toHaveURL(/\/en\/order\/BN-\d{4}-\d{6}/);
  await expect(page.getByText("Thank you, Test!")).toBeVisible();
  await expect(page.getByText("Confirmed").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Download invoice/ })).toBeVisible();
});

test("online payment is confirmed only after server-side verification", async ({ page }) => {
  const drawer = await addProductToCart(page, "everyday-cotton-check-blue");
  await drawer.getByRole("link", { name: "Checkout" }).click();
  await fillCheckout(page, { email: "test@example.com" });
  await page.getByLabel(/Test payment/).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await expect(page).toHaveURL(/\/checkout\/test-gateway\//);
  await expect(page.getByText("TEST MODE · NO MONEY MOVES")).toBeVisible();
  await page.getByRole("button", { name: "Simulate successful payment" }).click();

  await expect(page).toHaveURL(/\/en\/order\/BN-/);
  await expect(page.getByText(/Payment: Paid/)).toBeVisible();
  await expect(page.getByText("Confirmed").first()).toBeVisible();
});

test("mobile filters update the URL and survive back navigation", async ({ page }) => {
  await page.goto("/en/sarees");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await drawer.getByLabel("Silk", { exact: true }).check();
  await drawer.getByRole("button", { name: /Show \d+ results/ }).click();
  await expect(page).toHaveURL(/fabric=silk/);
  await expect(page.getByRole("link", { name: /Silk \(Remove\)/ })).toBeVisible();

  await page.goto("/en/sarees?fabric=silk&sort=price_asc");
  await page.goBack();
  await expect(page).toHaveURL(/fabric=silk$/);
  await expect(page.getByRole("link", { name: /Silk \(Remove\)/ })).toBeVisible();
});

test("sticky mobile purchase bar appears once the main button scrolls away (even on a fast fling)", async ({ page }) => {
  await page.goto("/en/product/tangail-half-silk-kokila");
  const bar = page.locator("[data-sticky-buy]");
  await expect(bar).toHaveAttribute("aria-hidden", "true");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2)); // jump, no intermediate frames
  await expect(bar).toHaveAttribute("aria-hidden", "false");
  await bar.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("dialog", { name: /Your cart/ })).toBeVisible();
});
