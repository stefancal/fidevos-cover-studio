import { test, expect } from "@playwright/test";
import { sample, schema, defaultPayoff } from "../src/model";
import { readFile } from "node:fs/promises";
test("older covers receive the original payoff", () => {
  const { payoffText, ...old } = sample;
  expect(schema.parse(old).payoffText).toBe(defaultPayoff);
});
test("payoff edits render, persist independently of visibility, and export", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Payoff" });
  const toggle = page.getByRole("switch", { name: "Payoff" });
  const canvas = page.locator("canvas");
  const image = () => canvas.evaluate((c) => c.toDataURL().split(",")[1]);
  // Count light lettering separately from the orange gradient and side rules.
  const footer = () =>
    canvas.evaluate((c) => {
      const probe = document.createElement("canvas");
      probe.width = 720;
      probe.height = 75;
      const ctx = probe.getContext("2d")!;
      ctx.drawImage(c, 180, 1760, 720, 75, 0, 0, 720, 75);
      const data = ctx.getImageData(0, 0, 720, 75).data;
      let ink = 0;
      for (let i = 2; i < data.length; i += 4) if (data[i] > 190) ink++;
      return ink;
    });
  await expect(page.getByText("Esporta", { exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Arancione" }).click();
  const original = await footer();
  await field.fill("La fedeltà premia");
  expect(await footer()).not.toBe(original);
  const edited = await footer();
  await toggle.click();
  const hidden = await footer();
  expect(hidden).toBe(0);
  expect(edited).toBeGreaterThan(500);
  await expect(page.locator(".status")).toHaveText("Salvato in locale");
  await page.reload();
  await expect(field).toHaveValue("La fedeltà premia");
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("Esporta", { exact: true })).toBeEnabled();
  expect(await footer()).toBe(hidden);
  await toggle.click();
  expect(Math.abs((await footer()) - edited)).toBeLessThan(edited * 0.02);
  await page.getByRole("button", { name: "Scuro" }).click();
  await page.locator(".layouts").getByText("Ritratto").click();
  await expect(field).toHaveValue("La fedeltà premia");
  await page.locator("#front").setInputFiles("visual-qa/assets/man.png");
  await expect(page.getByText("man.png")).toBeVisible();
  await expect(page.locator(".status")).toHaveText("Salvato in locale");
  await page.screenshot({ path: info.outputPath("payoff.png") });
  const download = page.waitForEvent("download");
  await page.getByText("Esporta", { exact: true }).click();
  const bytes = await readFile(await (await download).path());
  expect(bytes.equals(Buffer.from(await image(), "base64"))).toBe(true);
  await field.fill("");
  const blank = await footer();
  await toggle.click();
  expect(await footer()).toBe(blank);
});
