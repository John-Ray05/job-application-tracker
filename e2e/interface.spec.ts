import { expect, test } from "@playwright/test";

// Playwright starts the local server only when a dedicated test database is configured.
test.skip(!process.env.TEST_DATABASE_URL, "Set TEST_DATABASE_URL to run the local browser suite.");

test("appearance follows the system and persists custom colors across pages", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const root = page.locator("html");
  const toggle = page.getByRole("button", { name: "Appearance" });
  const modes = page.getByRole("group", { name: "Color mode" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await toggle.click();
  await modes.getByRole("button", { name: "Light" }).click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await modes.getByRole("button", { name: "Dark" }).click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await modes.getByRole("button", { name: "Custom" }).click();
  await page.getByRole("button", { name: "Lagoon" }).click();
  await page.getByRole("group", { name: "Custom background" }).getByRole("button", { name: "Light" }).click();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(root).toHaveAttribute("data-mode", "custom");
  await toggle.click();
  await expect(page.getByRole("button", { name: "Lagoon" })).toHaveAttribute("aria-pressed", "true");
  await modes.getByRole("button", { name: "System" }).click();
  await expect(root).toHaveAttribute("data-theme", "dark");
});

test("the demo supports creating, editing, switching layouts and resetting sample jobs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try live demo" }).click();
  await page.getByRole("button", { name: "New demo application" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Company").fill("Example Studio");
  await dialog.getByLabel("Role").fill("Animator");
  await dialog.getByRole("button", { name: "Add application" }).click();
  await page.getByRole("button", { name: "List view" }).click();
  const job = page.getByRole("button", { name: "Edit Animator at Example Studio" });
  await job.click();
  await dialog.getByLabel("Status").selectOption("SAVED");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Board view" }).click();
  await expect(page.getByRole("region", { name: "Saved", exact: true }).getByText("Animator")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(job).toHaveCount(0);
});
