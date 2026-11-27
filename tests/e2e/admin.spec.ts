import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@bunon.test";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe-Admin-2026!";

test.use({ viewport: { width: 1366, height: 900 }, isMobile: false, hasTouch: false });

test("signed-out visitors and customers cannot reach the admin", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/en\/login\?next=(%2F|\/)admin/);

  const email = `customer-${Date.now()}@example.com`;
  await page.goto("/en/register");
  await page.getByLabel("Full name").fill("Rina Customer");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill("a-long-password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/account/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/en$/); // customers are sent back to the storefront
});

test("admin can sign in and move an order through the state machine", async ({ page }) => {
  await page.goto("/en/login?next=/admin");
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/orders?status=CONFIRMED");
  const firstOrder = page.getByRole("link", { name: /^BN-\d{4}-\d{6}$/ }).first();
  test.skip((await firstOrder.count()) === 0, "No confirmed orders yet — run the checkout spec first");
  await firstOrder.click();

  await page.getByLabel("Move to").selectOption("PROCESSING");
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("Order moved to PROCESSING")).toBeVisible();

  // Illegal jumps are not offered: from PROCESSING only SHIPPED or CANCELLED.
  await page.reload();
  const options = await page.getByLabel("Move to").locator("option").allTextContents();
  expect(options).toEqual(["SHIPPED", "CANCELLED"]);
});
