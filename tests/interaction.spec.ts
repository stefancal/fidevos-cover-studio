import { test, expect } from "@playwright/test";
test("drag, zoom and reset use cover coordinates in a cropped view", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("Esporta", { exact: true })).toBeEnabled();
  await page.getByText("4:5", { exact: true }).click();
  await page.getByTitle("Regola immagine").click();
  const box = (await page.locator("canvas").boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width * 0.1, y - box.width * 0.05);
  await page.mouse.up();
  const ranges = page.getByRole("slider");
  expect(Math.abs(Number(await ranges.nth(1).inputValue()) - 108)).toBeLessThan(
    5,
  );
  expect(Math.abs(Number(await ranges.nth(2).inputValue()) + 54)).toBeLessThan(
    5,
  );
  await page.mouse.wheel(0, -120);
  await expect
    .poll(async () => Number(await ranges.first().inputValue()))
    .toBeGreaterThan(1);
  await page.getByText("Ripristina posizione").click();
  await expect(ranges.first()).toHaveValue("1");
  await expect(ranges.nth(1)).toHaveValue("0");
});
test("invalid file leaves existing layer intact and clipboard accepts transparent PNG", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#main").setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByText(/Immagine non valida/)).toBeVisible();
  await expect(page.getByText("birreria.jpg")).toBeVisible();
  await page.evaluate(async () => {
    const dt = new DataTransfer();
    dt.items.add(
      new File([await (await fetch("/mark.png")).blob()], "incollata.png", {
        type: "image/png",
      }),
    );
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt }));
  });
  await expect(page.getByText("incollata.png")).toBeVisible();
});
