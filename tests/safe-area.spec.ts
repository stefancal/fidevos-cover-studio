import { test, expect } from "@playwright/test";
test("rendered title ink stays inside protected area, including italic overhangs", async ({
  page,
}) => {
  await page.goto("/");
  const bounds = await page.evaluate(async () => {
    const { sample } = await import("/src/model.ts");
    const { branding, render } = await import("/src/render.ts");
    const logo = await branding;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    return [
      "BAR",
      "TRATTORIA",
      "BIRRERIA",
      "AUTOLAVAGGIO",
      "LE NOTIFICHE PUSH",
      "COME FUNZIONA FIDEVOS",
      "COME FIDELIZZARE I TUOI CLIENTI",
      "PERCHÉ È COSÌ",
    ].map((title) => {
      render(canvas, { ...sample, title, decoration: [], compositionColor: "orange" }, {}, logo);
      const pixels = ctx.getImageData(0, 300, 1080, 430).data;
      let left = 1080,
        right = 0,
        top = 730,
        bottom = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 2] < 100) continue;
        const x = (i / 4) % 1080,
          y = 300 + Math.floor(i / 4320);
        left = Math.min(x, left);
        right = Math.max(x, right);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      return { title, left, right, top, bottom };
    });
  });
  for (const b of bounds) {
    expect(b.left, b.title).toBeGreaterThanOrEqual(90);
    expect(b.right, b.title).toBeLessThan(990);
    expect(b.top, b.title).toBeGreaterThanOrEqual(420);
    expect(b.bottom, b.title).toBeLessThan(650);
    expect(b.right - b.left, b.title).toBeGreaterThan(200);
  }
});
