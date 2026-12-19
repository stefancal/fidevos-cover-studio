import {
  H,
  W,
  modules,
  themes,
  compositionColors,
  position,
  type Project,
  type Role,
  type Layout,
} from "./model";
import "@fontsource/montserrat/latin-900-italic.css";
import "@fontsource/montserrat/latin-800.css";
import "@fontsource/inter/latin-500.css";
type C = CanvasRenderingContext2D;
export const typography = {
  max: 184,
  stretch: 0.8,
  min: 54,
  width: 890,
  height: 181,
  center: 514,
};
function setHeadline(c: C, size: number) {
  c.font = "italic 900 " + size + "px Montserrat";
  c.letterSpacing = -size * 0.028 + "px";
}
export function fit(c: C, title: string) {
  const { width, height, max, min } = typography;
  if (title.length > 4096) return null;
  const paragraphs = title.toLocaleUpperCase("it").trim().split("\n");
  for (let size = max; size >= 8; size -= 2) {
    setHeadline(c, size);
    const measure = (s: string) => {
      const m = c.measureText(s);
      return {
        text: s,
        w:
          typography.stretch *
          Math.max(0, m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
        left: m.actualBoundingBoxLeft,
        up: m.actualBoundingBoxAscent || size * 0.72,
        down: m.actualBoundingBoxDescent || 0,
      };
    };
    const lines: ReturnType<typeof measure>[] = [];
    const limit = size >= min ? 3 : Math.floor(height / size);
    let valid = true;
    for (const part of paragraphs) {
      let line = "";
      for (const word of part.trim().split(/\s+/)) {
        const joined = line ? line + " " + word : word;
        if (measure(joined).w <= width) {
          line = joined;
          continue;
        }
        if (line) lines.push(measure(line));
        line = word;
        if (measure(word).w > width) {
          if (size >= min) {
            valid = false;
            break;
          }
          line = "";
          for (const ch of word) {
            if (measure(line + ch).w > width) {
              lines.push(measure(line));
              line = "";
            }
            line += ch;
            if (lines.length > limit) {
              valid = false;
              break;
            }
          }
        }
        if (!valid || lines.length >= limit) {
          valid = false;
          break;
        }
      }
      if (!valid) break;
      lines.push(measure(line));
      if (lines.length > limit) {
        valid = false;
        break;
      }
    }
    const gap = size * 0.158;
    const h = lines.reduce((sum, m) => sum + m.up + m.down + gap, 0) - gap;
    if (valid && h <= height && lines.every((line) => line.w <= width)) {
      const slope = lines.length === 1 ? -0.049 : -0.022;
      const center = Math.max(
        typography.center,
        441 +
          h / 2 +
          (Math.abs(slope) * Math.max(...lines.map((l) => l.w))) / 2,
      );
      return { lines, size, h, gap, center, slope, warning: size < min };
    }
  }
  return null;
}
export async function decode(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
export const branding = Promise.all([
  decode("/mark.png"),
  document.fonts.load("italic 900 184px Montserrat"),
  document.fonts.load("800 90px Montserrat"),
  document.fonts.load("500 40px Inter"),
]).then(([mark]) => {
  const white = document.createElement("canvas");
  white.width = white.height = 512;
  const ctx = white.getContext("2d")!;
  ctx.drawImage(mark, 0, 0, 512, 512);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 512, 512);
  return { mark, white };
});
export type Assets = Partial<Record<Role, HTMLImageElement>>;
export function render(
  canvas: HTMLCanvasElement,
  p: Project,
  assets: Assets,
  logo: Awaited<typeof branding>,
) {
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const c = canvas.getContext("2d")!;
  c.save();
  c.imageSmoothingQuality = "high";
  const theme = themes[p.theme],
    layout: Layout = modules[p.layout];
  const choice = p.compositionColor === "auto" && p.theme !== "standard" ? null : compositionColors[p.compositionColor];
  const panel = choice?.panel ?? theme.panel;
  const band = choice?.band ?? theme.band;
  const rim = choice?.rim ?? theme.rim;
  function paint(colors: string[] | string) {
    if (typeof colors === "string") return colors;
    const g =
      colors === band
        ? c.createLinearGradient(0, 1640, W, 1880)
        : colors === panel
          ? c.createLinearGradient(160, 830, 670, 1560)
          : c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, colors[0]);
    g.addColorStop(1, colors[1]);
    return g;
  }
  function path(d: string, fill: string | string[]) {
    c.fillStyle = paint(fill);
    c.fill(new Path2D(d));
  }
  c.fillStyle = paint(theme.bg);
  c.fillRect(0, 0, W, H);
  path(theme.geometry, theme.shape);
  const block = fit(c, p.title);
  const inset =
    (block?.lines.length ?? 0) > 1 ||
    p.decoration.includes("underline") ||
    (block?.h ?? 0) > 145;
  for (const layer of layout.layers) {
    if ("path" in layer) {
      path(layer.path, layer.fill === "panel" ? panel : layer.fill === "band" ? band : layer.fill === "rim" ? rim : theme[layer.fill]);
      continue;
    }
    const img = assets[layer.role];
    c.save();
    const mask = inset && layer.insetMask ? layer.insetMask : layer.mask;
    if (mask) c.clip(new Path2D(mask));
    const [x, y, w, h] = layer.box;
    if (img) {
      const t = position(p, layer.role);
      const defaultScale = (layer.fit === "contain" ? Math.min : Math.max)(
        w / img.naturalWidth,
        h / img.naturalHeight,
      );
      const ratio = defaultScale * t.zoom;
      const iw = img.naturalWidth * ratio,
        ih = img.naturalHeight * ratio;
      c.beginPath();
      if (layer.surface) {
        c.rect(x, y, w, h);
        c.clip();
      } else {
        c.rect(
          0,
          layer.role === "front" ? 630 : 0,
          W,
          layer.role === "front" ? 1118 : H,
        );
        c.clip();
      }
      const left = x + (w - iw) / 2 + t.x;
      const top =
        y +
        (layer.topAligned
          ? (img.naturalHeight * defaultScale - ih) / 2
          : (h - ih) / 2) +
        t.y;
      if (
        layer.contact &&
        assets.main &&
        top + ih >= 1446 &&
        top + ih <= 1698
      ) {
        c.save();
        c.translate(left + iw * 0.48, top + ih * 0.977);
        c.scale(iw * 0.52, ih * 0.057);
        const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        shadow.addColorStop(0, "#180c04bc");
        shadow.addColorStop(1, "#180c0400");
        c.fillStyle = shadow;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      if (layer.role === "front") {
        c.shadowBlur = layer.contact ? 19 : 24;
        c.shadowOffsetY = 9;
        c.shadowColor = "#230f033b";
      }
      c.drawImage(img, left, top, iw, ih);
      if (layer.surface || layer.backdrop) {
        const shade = c.createLinearGradient(0, y, 0, y + h);
        shade.addColorStop(0, layer.surface ? "#3718007a" : "#2212063c");
        shade.addColorStop(0.38, layer.surface ? "#ffbf6b17" : "#27150028");
        shade.addColorStop(1, "#200e023a");
        c.fillStyle = shade;
        c.fillRect(x, y, w, h);
      }
    } else if (layer.role === "main" && !layer.surface) {
      c.fillStyle = paint(panel);
      c.fillRect(x, y, w, h);
    }
    c.restore();
  }
  c.font = "800 95px Montserrat";
  c.letterSpacing = "-5px";
  const label = "Fidevos",
    length = c.measureText(label).width;
  const start = (W - length - 128) / 2;
  c.drawImage(theme.mono ? logo.white : logo.mark, start - 9, 100, 136, 136);
  c.fillStyle = theme.ink;
  c.fillText(label, start + 128, 205);
  if (block) {
    setHeadline(c, block.size);
    c.save();
    c.translate(540, block.center);
    c.transform(1, block.slope, 0, 1, 0, 0);
    c.scale(typography.stretch, 1);
    let y = -block.h / 2;
    c.fillStyle = theme.ink;
    for (const l of block.lines) {
      c.save();
      c.translate(0, y + (l.up + l.down) / 2);
      c.transform(1, 0, 0.085, 1, 0, 0);
      c.fillText(
        l.text,
        -l.w / (2 * typography.stretch) + l.left,
        (l.up - l.down) / 2,
      );
      c.restore();
      y += l.up + l.down + block.gap;
    }
    c.restore();
  }
  const marks = {
    dynamic: () => {
      c.translate(...layout.marks);
      c.strokeStyle = theme.brand;
      c.lineWidth = 16;
      c.lineCap = "round";
      if (layout.mirrorMarks) c.scale(-0.83, 0.83);
      c.stroke(new Path2D("M0 0 L22 -57 M37 16 L96 -40 M70 53 L125 37"));
    },
    sparkle: () => {
      const pair = p.decoration.includes("dynamic") && layout.pairedSparkle;
      c.translate(...(pair || layout.sparkle || layout.marks));
      if (pair) c.scale(0.8, 0.8);
      if (layout.sparkle) c.scale(0.77, 0.85);
      path(
        "M0 -63 Q9 -10 59 0 Q9 8 0 63 Q-10 9 -59 0 Q-10 -10 0 -63",
        layout.sparkle ? theme.detail : theme.brand,
      );
    },
    underline: () => {
      c.translate(
        540,
        (block?.center ?? typography.center) +
          (block?.h ?? 0) / 2 +
          (inset && block && block.h > 145 ? 16 : 29),
      );
      c.scale(
        Math.min(1, Math.max(0, ...(block?.lines.map((l) => l.w) ?? [])) / 700),
        block && block.h > 145 ? 0.53 : 1,
      );
      path(
        "M-338 22 Q-50 -43 306 -14 Q0 -11 -322 41 Q-350 43 -338 22",
        theme.brand,
      );
    },
  };
  for (const id of ["sparkle", "dynamic", "underline"] as const) {
    if (!p.decoration.includes(id) || (id === "underline" && !p.title.trim()))
      continue;
    c.save();
    marks[id]();
    c.restore();
  }
  const payoff = p.payoffText.trim().toLocaleUpperCase("it");
  if (p.payoff && payoff) {
    const maxWidth = layout.footerRules ? 730 : 900;
    let size = 39;
    c.font = "500 39px Inter";
    c.letterSpacing = "7.4px";
    c.textAlign = "center";
    c.fillStyle = layout.bandFooter ? (choice?.text ?? theme.footer) : theme.ink;
    // Keep the original tracking for short copy and tighten it before shrinking the type.
    if (c.measureText(payoff).width > maxWidth) {
      c.letterSpacing = "0px";
      const width = c.measureText(payoff).width;
      const tracking = Math.max(
        1,
        (maxWidth - width) / Array.from(payoff).length,
      );
      c.letterSpacing = tracking + "px";
      size = Math.min(
        39,
        Math.floor((39 * maxWidth) / c.measureText(payoff).width),
      );
      c.font = "500 " + size + "px Inter";
    }
    c.fillText(payoff, 540, 1796 + Math.round((15 * size) / 39), maxWidth);
    if (layout.footerRules) {
      c.fillStyle = layout.bandFooter ? (choice?.text ?? theme.footer) : theme.brand;
      c.fillRect(58, 1796, 94, 3);
      c.fillRect(928, 1796, 94, 3);
    }
  }
  c.restore();
  return block;
}
export function encode(canvas: HTMLCanvasElement, format: Project["format"]) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error())),
      format === "png" ? "image/png" : "image/jpeg",
      0.96,
    ),
  );
}
