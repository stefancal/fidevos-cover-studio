import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { sample, schema } from "../src/model";
test("single preset saved by older versions is retained", () => {
  expect(schema.parse({ ...sample, decoration: "sparkle" }).decoration).toEqual(
    ["sparkle"],
  );
  expect(schema.parse({ ...sample, decoration: "minimal" }).decoration).toEqual(
    [],
  );
});
test("combine, persist, export and remove decorations independently", async ({
  page,
}, info) => {
  await page.goto("/");
  const option = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const selected = () =>
    page.locator(".deco [aria-pressed=true]").allTextContents();
  const canvas = page.locator("canvas");
  const png = () => canvas.evaluate((c) => c.toDataURL().split(",")[1]);
  await expect(option("Esporta")).toBeEnabled();
  await option("Minima").click();
  const empty = await png();
  await option("Linea").click();
  const line = await png();
  expect(line === empty).toBe(false);
  await option("Scintilla").click();
  const pair = await png();
  expect(pair === line).toBe(false);
  await option("Dinamica").click();
  const all = await png();
  expect(all === pair).toBe(false);
  await expect(page.locator(".status")).toHaveText("Salvato in locale");
  await page.reload();
  await expect(option("Esporta")).toBeEnabled();
  expect(await selected()).toEqual(["Scintilla", "Dinamica", "Linea"]);
  const download = page.waitForEvent("download");
  await option("Esporta").click();
  const bytes = await readFile(await (await download).path());
  expect(bytes.equals(Buffer.from(await png(), "base64"))).toBe(true);
  await page.locator(".toast").click();
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const [layout, theme, image] of [
    ["Finestra", "Standard", ""],
    ["Ritratto", "Chiaro", "man.png"],
    ["Prodotto", "Scuro", "beer22.png"],
  ]) {
    await option(theme).click();
    await page.locator(".layouts").getByText(layout).click();
    if (image) {
      await page.locator("#front").setInputFiles("visual-qa/assets/" + image);
      await expect(page.getByText(image)).toBeVisible();
      if (layout === "Prodotto")
        await page.locator("#main").setInputFiles("visual-qa/assets/table.jpg");
    }
    await expect(page.locator(".status")).toHaveText("Salvato in locale");
    await expect(option("Esporta")).toBeEnabled();
    await page.screenshot({ path: info.outputPath(layout + ".png") });
  }
  await option("Dinamica").click();
  expect(await selected()).toEqual(["Scintilla", "Linea"]);
  await option("Minima").click();
  expect(await selected()).toEqual(["Minima"]);
  await option("Scintilla").click();
  await option("Scintilla").click();
  expect(await selected()).toEqual(["Minima"]);
});
