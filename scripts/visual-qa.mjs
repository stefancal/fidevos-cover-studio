import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const dir = "visual-qa",
  baseline = process.argv.includes("--before");
const server = await createServer({ server: { port: 5194 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  await page.exposeFunction("saveImage", async (name, data) => {
    const file = path.join(dir, name + ".png");
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(data.split(",")[1], "base64"));
  });
  const metrics = await page.evaluate(async (baseline) => {
    const { render, branding, decode, encode } = await import("/src/render.ts");
    const { sample, modules, themes, crops, W, H } =
      await import("/src/model.ts");
    const logo = await branding;
    const [bar, man, beer, phone, table] = await Promise.all(
      [
        "/birreria.jpg",
        ...["man.png", "beer22.png", "phone.png", "table.jpg"].map(
          (f) => "/visual-qa/assets/" + f,
        ),
      ].map(decode),
    );
    const canvas = () => document.createElement("canvas");
    const covers = [],
      titles = [],
      measurements = [];
    async function draw(layout, theme, title = "BIRRERIA", mobile = false) {
      const portrait = layout === "portrait-lift",
        product = layout === "product-pop";
      const assets = {
        main: product ? table : bar,
        front: product ? (mobile ? phone : beer) : man,
      };
      const c = canvas();
      const b = render(
        c,
        {
          ...sample,
          layout,
          theme,
          title,
          decoration: portrait
            ? ["underline", "dynamic"]
            : product
              ? ["sparkle", "dynamic"]
              : [],
        },
        assets,
        logo,
      );
      if (!b) throw Error(title);
      const png = await encode(c, "png");
      const data = await new Promise((resolve) => {
        let r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(png);
      });
      return {
        c,
        data,
        size: b.size,
        lines: b.lines.map((l) => l.text),
        width: b.lines.map((l) => Math.round(l.w)),
      };
    }
    async function sheet(name, items, cols, w, crop = false) {
      const margin = 12,
        h = Math.round((w * H) / W);
      const c = canvas();
      c.width = cols * (w + margin) + margin;
      c.height = Math.ceil(items.length / cols) * (h + margin) + margin;
      const g = c.getContext("2d");
      g.fillStyle = "#eeeae6";
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = "high";
      items.forEach((item, i) => {
        const [a, b] = crop ? Object.values(crops)[i % 4] : [0, H];
        g.drawImage(
          item.c,
          0,
          a,
          W,
          b - a,
          margin + (i % cols) * (w + margin),
          margin + Math.floor(i / cols) * (h + margin) + (a * h) / H,
          w,
          ((b - a) * h) / H,
        );
      });
      await saveImage(name, c.toDataURL());
    }
    for (const theme of Object.keys(themes))
      for (const layout of Object.keys(modules)) {
        const item = await draw(layout, theme);
        covers.push(item);
        if (!baseline)
          await saveImage("covers/" + theme + "-" + layout, item.data);
      }
    const mobile = await draw("product-pop", "dark", "LE NOTIFICHE PUSH", true);
    const refs = [covers[0], covers[4], covers[8], mobile];
    await sheet(baseline ? "before" : "after", refs, 4, 272);
    for (const text of [
      "BAR",
      "TRATTORIA",
      "BIRRERIA",
      "AUTOLAVAGGIO",
      "LE NOTIFICHE PUSH",
      "COME FUNZIONA FIDEVOS",
      "COME FIDELIZZARE I TUOI CLIENTI",
    ]) {
      const item = await draw("editorial-window", "standard", text);
      titles.push(item);
      measurements.push({
        text,
        size: item.size,
        lines: item.lines,
        width: item.width,
      });
      if (!baseline)
        await saveImage(
          "titles/" + text.toLowerCase().replaceAll(" ", "-"),
          item.data,
        );
    }
    await sheet(baseline ? "type-before" : "type-after", titles, 7, 176);
    if (!baseline) {
      await saveImage("phone", mobile.data);
      await sheet("contact-sheet", covers, 3, 300);
      await sheet(
        "crops",
        refs.flatMap((item) => Array(4).fill(item)),
        4,
        188,
        true,
      );
      for (const [index, theme] of Object.keys(themes).entries()) {
        await sheet(
          "crops/" + theme,
          covers
            .slice(index * 3, index * 3 + 3)
            .flatMap((item) => Array(4).fill(item)),
          4,
          220,
          true,
        );
      }
    }
    return measurements;
  }, baseline);
  console.log(metrics);
  await writeFile(
    dir + "/" + (baseline ? "before" : "after") + ".json",
    JSON.stringify(metrics, null, 2),
  );
} finally {
  await browser.close();
  await server.close();
}
