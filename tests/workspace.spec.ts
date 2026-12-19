import { test, expect } from "@playwright/test";
test("complete two-layer workflow at laptop sizes, preview and JPG", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Nuova copertina").click();
  await button("Crea nuova").click();
  const start = Date.now();
  await button("Chiaro").click();
  await page.locator(".layouts").getByText("Ritratto").click();
  await page.getByLabel("Titolo").fill("COME FIDELIZZARE\nI TUOI CLIENTI");
  for (const [label, file] of [
    ["Sfondo", "public/birreria.jpg"],
    ["Soggetto", "visual-qa/assets/man.png"],
  ]) {
    const picker = page.waitForEvent("filechooser");
    await button("Carica " + label).click();
    await (await picker).setFiles(file);
    await expect(button("Seleziona " + label).locator("img")).toBeVisible();
  }
  await page.locator("canvas").press("Shift+ArrowRight");
  await button("Regola Soggetto").click();
  await expect(page.getByLabel("Posizione x")).toHaveValue("10");
  await page.getByLabel("Scala in percentuale").fill("105");
  await page.getByLabel("Scala in percentuale").press("Enter");
  await expect(page.getByRole("slider").first()).toHaveValue("1.05");
  await button("Regola Soggetto").click();
  await button("Linea").click();
  await button("1:1").click();
  await page.getByRole("switch", { name: "Area sicura" }).click();
  await page.getByLabel("Nome file").fill("Fidevos prova.png");
  await button("JPG").click();
  await expect(page.getByLabel("Nome file")).toHaveValue("Fidevos prova");
  const file = page.waitForEvent("download");
  await button("Esporta").click();
  const jpg = await file;
  expect(jpg.suggestedFilename()).toBe("Fidevos prova.jpg");
  const bytes = await (
    await import("node:fs/promises")
  ).readFile(await jpg.path());
  expect(bytes.readUInt16BE(0)).toEqual(0xffd8);
  console.log("Automated workflow, milliseconds", Date.now() - start);
  await button("Ripristina nome automatico").click();
  await expect(page.getByLabel("Nome file")).toHaveValue(
    /fidevos-come-fidelizzare/,
  );
  await page
    .getByRole("status")
    .filter({ hasText: "Copertina esportata" })
    .click();
  await button("9:16").click();
  await page.getByRole("switch", { name: "Area sicura" }).click();
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [1280, 800],
    [1280, 690],
    [840, 620],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    await page.screenshot({
      path: info.outputPath(width + "-" + height + ".png"),
    });
    const result = await page
      .locator("aside")
      .evaluate((el) => ({
        extra: el.scrollHeight - el.clientHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
    expect
      .soft(result, { message: width + "x" + height })
      .toEqual({ extra: 0, overflow: 0 });
  }
});
test("paste into selected foreground without opening a file picker", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".layouts").getByText("Prodotto").click();
  const slot = page.getByRole("button", { name: "Seleziona Prodotto" });
  await expect(slot).toHaveAttribute("aria-pressed", "true");
  let opened = false;
  page.on("filechooser", () => (opened = true));
  await page.getByRole("button", { name: "Seleziona Base" }).click();
  await slot.click();
  expect(opened).toBeFalsy();
  await page.evaluate(async () => {
    const dt = new DataTransfer();
    dt.items.add(
      new File(
        [await (await fetch("/visual-qa/assets/phone.png")).blob()],
        "telefono.png",
        { type: "image/png" },
      ),
    );
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt }));
  });
  await expect(slot).toContainText("telefono.png");
  await expect(
    page.getByRole("button", { name: "Seleziona Base" }),
  ).toContainText("birreria.jpg");
});
