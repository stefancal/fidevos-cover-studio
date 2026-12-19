import { z } from "zod";
export const W = 1080,
  H = 1920;
export const crops = {
  "9:16": [0, H],
  "3:4": [240, 1680],
  "4:5": [285, 1635],
  "1:1": [420, 1500],
} as const;
export const themes = {
  light: {
    name: "Chiaro",
    geometry: "M850 0 Q878 290 1080 365 V0Z",
    bg: ["#fff7ef", "#ffe7d1"],
    ink: "#211e1d",
    brand: "#ff660d",
    shape: "#ffd8b6",
    panel: ["#ff9428", "#fa5510"],
    band: ["#ed500d", "#ff841d"],
    rim: "#ffdfab",
    detail: "#fffaed",
    footer: "#fff9f1",
    mono: false,
  },
  standard: {
    name: "Standard",
    geometry: "M0 0 H601 L697 165 Q739 236 649 296 L0 778Z",
    bg: ["#f65e16", "#ff8122"],
    ink: "#fffbf6",
    brand: "#fff6ea",
    shape: "#da400f44",
    panel: ["#ffac34", "#e64008"],
    band: ["#ed4a08", "#fc7718"],
    rim: "#ffc370",
    detail: "#fff8ec",
    footer: "#fffaf3",
    mono: true,
  },
  dark: {
    name: "Scuro",
    geometry: "M764 0 Q905 193 1080 318 V0Z",
    bg: ["#191919", "#302e2c"],
    ink: "#fff5ea",
    brand: "#ff7a19",
    shape: "#38363599",
    panel: ["#ff9023", "#d74508"],
    band: ["#171615", "#302e2c"],
    rim: "#ff7618",
    detail: "#fff5e8",
    footer: "#fff5ea",
    mono: false,
  },
};
export type Role = "main" | "front";
export type Slot = {
  role: Role;
  label: string;
  hint: string;
  box: [number, number, number, number];
  fit: "cover" | "contain";
  mask?: string;
  insetMask?: string;
  surface?: boolean;
  topAligned?: boolean;
  contact?: boolean;
  backdrop?: boolean;
};
type Layer =
  | Slot
  | { path: string; fill: "panel" | "shape" | "band" | "rim" | "brand" | "bg" };
export type Layout = {
  name: string;
  bandFooter?: boolean;
  footerRules?: boolean;
  mirrorMarks?: boolean;
  sparkle?: [number, number];
  pairedSparkle?: [number, number];
  layers: Layer[];
  marks: [number, number];
};
const panel =
  "M12 1445 C33 1251 67 1014 100 900 Q127 785 259 815 C547 873 837 985 1110 1129 L1110 1408 L1009 1629 Q978 1728 865 1698 L98 1555 Q-2 1538 12 1445Z";
const wave = "M-10 1764 C281 1620 376 1833 1100 1530 V1930 H-10Z";
export const modules = {
  "portrait-lift": {
    name: "Ritratto",
    marks: [860, 733],
    pairedSparkle: [128, 664],
    bandFooter: true,
    layers: [
      { path: "M0 712 C307 628 523 695 762 942 L0 1116Z", fill: "shape" },
      {
        role: "main",
        label: "Sfondo",
        hint: "Una foto del locale o dell’ambiente",
        box: [0, 766, W, 1030],
        backdrop: true,
        fit: "cover",
        mask: "M0 1009 C225 690 557 707 1080 908 V1796 H0Z",
      },
      {
        role: "front",
        label: "Soggetto",
        hint: "Usa un PNG trasparente per il ritratto",
        box: [28, 651, 1058, 1440],
        topAligned: true,
        fit: "contain",
      },
      { path: "M0 1768 C283 1612 380 1825 1080 1524 V1920 H0Z", fill: "rim" },
      { path: wave, fill: "band" },
    ],
  },
  "editorial-window": {
    name: "Finestra",
    marks: [137, 667],
    pairedSparkle: [945, 359],
    mirrorMarks: true,
    bandFooter: true,
    footerRules: true,
    layers: [
      {
        path: "M0 1570 L168 1528 Q230 1515 264 1580 L422 1820 H0Z",
        fill: "panel",
      },
      {
        role: "main",
        label: "Immagine principale",
        hint: "Scegli una foto del locale o una scena",
        box: [0, 600, W, 1116],
        insetMask:
          "M-12 1338 L127 875 C148 799 177 771 254 758 L1092 670 V1369 Q1082 1490 942 1518 L-12 1717Z",
        fit: "cover",
        mask: "M-12 1338 L127 835 C145 765 173 728 254 714 L1092 600 V1369 Q1082 1490 942 1518 L-12 1717Z",
      },
      {
        path: "M0 1575 L182 1545 C244 1534 264 1554 303 1625 L355 1720 H0Z",
        fill: "panel",
      },
      {
        path: "M0 1714 L942 1518 Q1082 1490 1092 1369 V1920 H0Z",
        fill: "band",
      },
    ],
  },
  "product-pop": {
    name: "Prodotto",
    marks: [864, 712],
    sparkle: [128, 1176],
    footerRules: true,
    layers: [
      { path: panel, fill: "panel" },
      {
        role: "main",
        label: "Base",
        hint: "Facoltativa · Un piano di appoggio o una texture",
        box: [0, 1446, W, 264],
        fit: "cover",
        mask: panel,
        surface: true,
      },
      {
        role: "front",
        label: "Prodotto",
        hint: "Usa un PNG trasparente per il prodotto",
        box: [172, 664, 847, 885],
        contact: true,
        fit: "contain",
      },
    ],
  },
} satisfies Record<string, Layout>;
export const decorations = {
  minimal: "Minima",
  sparkle: "Scintilla",
  dynamic: "Dinamica",
  underline: "Linea",
};
export const transform = z.object({
  x: z.number().min(-1920).max(1920),
  y: z.number().min(-1920).max(1920),
  zoom: z.number().min(0.1).max(6),
});
export type Transform = z.infer<typeof transform>;
export const origin = { x: 0, y: 0, zoom: 1 };
const asset = z.object({
  name: z.string(),
  src: z
    .string()
    .regex(/^(\/birreria\.jpg$|data:image\/(png|jpeg|webp);base64,)/),
});
function keys<T extends object>(o: T) {
  return Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
}
export const defaultPayoff = "Fidelizzazione digitale";
export const compositionColors = {
  auto: { name: "Automatico", panel: ["#ffd7af", "#ffba80"], band: ["#ffe4ca", "#ffc89e"], rim: "#fff1df", text: "#29211d" },
  orange: { name: "Arancione", panel: ["#ff9428", "#e64c0b"], band: ["#ed500d", "#ff841d"], rim: "#ffdfab", text: "#fff9f1" },
  cream: { name: "Crema", panel: ["#fff4e8", "#ffd4ae"], band: ["#fff4e8", "#ffd4ae"], rim: "#ffffff", text: "#29211d" },
  charcoal: { name: "Antracite", panel: ["#47413e", "#1c1b1b"], band: ["#3c3836", "#1c1b1b"], rim: "#d3b39d", text: "#fff9f1" },
  blue: { name: "Petrolio", panel: ["#35747a", "#12434f"], band: ["#35747a", "#12434f"], rim: "#a7dad5", text: "#ffffff" }
};
const decorationKey = z.enum(keys(decorations));
type Accent = Exclude<keyof typeof decorations, "minimal">;
const selection = z
  .union([decorationKey, z.array(decorationKey)])
  .transform((value) => {
    // Older saves stored one preset. An empty set represents Minima.
    const list = Array.isArray(value) ? value : [value];
    return [...new Set(list.filter((key): key is Accent => key !== "minimal"))];
  });
export const schema = z.object({
  theme: z.enum(keys(themes)),
  layout: z.enum(keys(modules)),
  title: z.string(),
  decoration: selection,
  compositionColor: z.enum(keys(compositionColors)).default("auto"),
  payoff: z.boolean(),
  payoffText: z.string().default(defaultPayoff),
  assets: z.object({ main: asset.optional(), front: asset.optional() }),
  positions: z.record(z.string(), transform),
  custom: z.string().nullable(),
  format: z.enum(["png", "jpg"]),
});
export type Project = z.infer<typeof schema>;
export const fresh: Project = {
  theme: "standard",
  layout: "editorial-window",
  title: "",
  decoration: [],
  compositionColor: "auto",
  payoff: true,
  payoffText: defaultPayoff,
  assets: {},
  positions: {},
  custom: null,
  format: "png",
};
export const sample: Project = {
  ...fresh,
  title: "BIRRERIA",
  decoration: ["dynamic"],
  assets: { main: { name: "birreria.jpg", src: "/birreria.jpg" } },
};
export function slots(p: Project) {
  return (modules[p.layout] as Layout).layers.filter(
    (l): l is Slot => "role" in l,
  );
}
export function position(p: Project, r: Role) {
  return p.positions[p.layout + r] ?? origin;
}
export function move(p: Project, r: Role, t: Transform): Project {
  return {
    ...p,
    positions: {
      ...p.positions,
      [p.layout + r]: {
        x: Math.min(H, Math.max(-H, t.x)),
        y: Math.min(H, Math.max(-H, t.y)),
        zoom: Math.min(6, Math.max(0.1, t.zoom)),
      },
    },
  };
}
export function base(p: Project) {
  const slug = p.title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 70)
    .replace(/^-|-$/g, "");
  return "fidevos-" + (slug || "cover") + "-" + p.theme + "-" + p.layout;
}
export function filename(p: Project) {
  let stem =
    Array.from(
      (p.custom ?? "")
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
        .trim()
        .replace(/\.(png|jpe?g)$/i, ""),
    )
      .slice(0, 120)
      .join("")
      .replace(/[ .]+$/, "") || base(p);
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(stem)) stem = "_" + stem;
  const encoder = new TextEncoder();
  while (encoder.encode(stem).length > 245)
    stem = Array.from(stem).slice(0, -1).join("");
  return stem.trimEnd() + "." + p.format;
}
