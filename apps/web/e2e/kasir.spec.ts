import { expect, test } from "@playwright/test";

// Alur kasir end-to-end (lokal, PostgreSQL dev): login → papan → bayar.
test("kasir login dan melihat papan pesanan", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@kedaisenja.id");
  await page.locator("#login-pw").fill("fnb-ac1cf892");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL("**/kasir");
  await expect(page.getByText("Baru masuk")).toBeVisible();
  await expect(page.getByText("Pesanan aktif")).toBeVisible();
});

test("pesanan tamu lewat API masuk ke papan tanpa reload", async ({ page, request }) => {
    test.setTimeout(90_000);
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@kedaisenja.id");
  await page.locator("#login-pw").fill("fnb-ac1cf892");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL("**/kasir");

  const token = await request
    .get("/api/public/tables")
    .then((r) => r.json())
    .then((d) => d.tables[0].qrToken);
  const menu = await request
    .get(`/api/public/menu?token=${token}`)
    .then((r) => r.json());
  const res = await request.post("/api/public/orders", {
    data: {
      token,
      customerName: "Tamu E2E",
      items: [{ menuId: menu.products[0].id, qty: 1, note: "e2e" }],
    },
  });
  expect(res.status()).toBe(201);

  // SSE/polling memunculkan pesanan baru di papan.
  // Kartu tamu menampilkan nama menu, bukan nama pelanggan.
  await expect(page.getByText(menu.products[0].name).first()).toBeVisible({ timeout: 20_000 });
});
