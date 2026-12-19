import { test, expect } from "@playwright/test";
import {
  sample,
  base,
  filename,
  crops,
  modules,
  themes,
  schema,
} from "../src/model";
test("portable filenames, automatic extensions, crop coordinates and validation", () => {
  expect(base({ ...sample, title: "Caffè & bar!" })).toBe(
    "fidevos-caffe-bar-standard-editorial-window",
  );
  expect(filename({ ...sample, custom: "CON.jpg" })).toBe("_CON.png");
  expect(
    filename({ ...sample, custom: " A/B:*?<>| .png", format: "jpg" }),
  ).toBe("A-B------.jpg");
  expect(Object.values(crops).map(([a, b]) => [a + b, b - a])).toEqual(
    [1920, 1440, 1350, 1080].map((n) => [1920, n]),
  );
  expect(
    schema.safeParse({ ...sample, layout: "unknown" }).success,
  ).toBeFalsy();
});
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Esporta", { exact: true })).toBeEnabled();
});
test("real font maximum, manual breaks, accents and overflow", async ({
  page,
}) => {
  const results = await page.evaluate(async () => {
    const { fit, typography } = await import("/src/render.ts");
    const c = document.createElement("canvas").getContext("2d")!;
    const blocks = [
      "BAR",
      "TRATTORIA",
      "BIRRERIA",
      "CAFFÈ",
      "LE NOTIFICHE PUSH",
      "COME FIDELIZZARE I TUOI CLIENTI",
      "COME\nFUNZIONA",
      "A".repeat(67),
    ].map((s) => fit(c, s));
    return { blocks, typography };
  });
  const { blocks, typography } = results;
  expect(blocks.slice(0, 4).map((b) => b.size)).toEqual(
    Array(4).fill(typography.max),
  );
  for (const b of blocks) {
    expect(b.size).toBeLessThanOrEqual(typography.max);
    expect(b.h).toBeLessThanOrEqual(typography.height);
    for (const l of b.lines) expect(l.w).toBeLessThanOrEqual(typography.width);
  }
  expect(blocks[5].lines.length).toBeGreaterThan(1);
  expect(blocks[6].lines.map((l: { text: string }) => l.text)).toEqual([
    "COME",
    "FUNZIONA",
  ]);
  expect(blocks[7].warning).toBeTruthy();
});
test("layers survive switching, autosave and restart", async ({ page }) => {
  await page.getByLabel("Nome file").fill("custom");
  await page.getByText("Ritratto", { exact: true }).click();
  await page.locator("#front").setInputFiles("public/mark.png");
  await expect(page.getByText("mark.png")).toBeVisible();
  await page.getByTitle("Regola immagine").last().click();
  await page.locator("input[type=range]").first().fill("1.5");
  await page.getByRole("button", { name: "Scuro" }).click();
  await page.getByText("Finestra", { exact: true }).click();
  await expect(page.locator("#front")).toHaveCount(0);
  await page.getByText("Prodotto", { exact: true }).click();
  await page.getByTitle("Regola immagine").last().click();
  await expect(page.locator("input[type=range]").first()).toHaveValue("1");
  await page.getByText("Ritratto", { exact: true }).click();
  await expect(page.locator(".status")).toHaveText("Salvato in locale");
  await page.reload();
  await expect(page.getByText("mark.png")).toBeVisible();
  await expect(page.locator(".themes [aria-pressed=true]")).toHaveText(/Scuro/);
  await page.getByTitle("Regola immagine").last().click();
  await expect(page.locator("input[type=range]").first()).toHaveValue("1.5");
  await expect(page.getByLabel("Nome file")).toHaveValue("custom");
  await page.getByRole("button", { name: "Nuova copertina" }).click();
  await page.getByText("Crea nuova").click();
  await expect(page.getByLabel("Titolo")).toHaveValue("");
  await expect(page.getByText("mark.png")).toHaveCount(0);
});
test("guide and square crop never change export", async ({ page }) => {
  await page.getByText("1:1", { exact: true }).click();
  await page.getByRole("switch", { name: "Area sicura" }).click();
  await expect(page.locator(".safe")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Esporta", { exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(
    "fidevos-birreria-standard-editorial-window.png",
  );
  const preview = await page
    .locator("canvas")
    .evaluate((canvas) => canvas.toDataURL().split(",")[1]);
  const bytes = await (
    await import("node:fs/promises")
  ).readFile(await file.path());
  expect(bytes.equals(Buffer.from(preview, "base64"))).toBe(true);
});
for (const layout of Object.keys(modules))
  for (const theme of Object.keys(themes)) {
    test("fixture " + layout + " " + theme, async ({ page }, info) => {
      const data = await page.evaluate(
        async ({ layout, theme }) => {
          const { sample } = await import("/src/model.ts");
          const { render, branding, decode, encode } =
            await import("/src/render.ts");
          const canvas = document.createElement("canvas");
          const product = layout === "product-pop";
          const front = await decode(
              product
                ? "/visual-qa/assets/beer22.png"
                : "/visual-qa/assets/man.png",
            ),
            main = await decode(
              product ? "/visual-qa/assets/table.jpg" : "/birreria.jpg",
            );
          render(
            canvas,
            { ...sample, layout, theme, title: "BIRRERIA" },
            { main, front },
            await branding,
          );
          const jpeg = await createImageBitmap(await encode(canvas, "jpg"));
          return {
            w: jpeg.width,
            h: jpeg.height,
            png: canvas.toDataURL().split(",")[1],
          };
        },
        { layout, theme },
      );
      expect([data.w, data.h]).toEqual([1080, 1920]);
      const png = Buffer.from(data.png, "base64");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
        1080, 1920,
      ]);
      const { writeFile } = await import("node:fs/promises");
      await writeFile(info.outputPath("cover.png"), png);
      await info.attach(layout + "-" + theme, {
        body: png,
        contentType: "image/png",
      });
    });
  }
