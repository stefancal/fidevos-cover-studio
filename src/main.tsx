import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  Plus,
  RotateCcw,
  Download,
  SlidersHorizontal,
  Trash2,
  ImagePlus,
  Replace,
  Move,
  Scan,
  CheckCheck,
  Layers,
  LoaderCircle,
  X,
  FileImage,
  TriangleAlert,
} from "lucide-react";
import {
  themes,
  modules,
  decorations,
  compositionColors,
  slots,
  position,
  move,
  origin,
  crops,
  W,
  H,
  base,
  filename,
  sample,
  fresh,
  type Project,
  type Slot,
  type Role,
  type Transform,
} from "./model";
import { render, branding, decode, type Assets } from "./render";
import {
  restore,
  guardClose,
  loadImages,
  read,
  persist,
  exportCover,
} from "./services";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./style.css";

function Mini({ id }: { id: Project["layout"] }) {
  return (
    <svg viewBox="0 0 110 64" aria-hidden="true">
      {id === "portrait-lift" ? (
        <>
          <path fill="#ffc499" d="M0 64V42Q29 5 110 36V64Z" />
          <path
            fill="#373331"
            d="M27 64Q28 40 46 39L48 33Q41 29 42 17Q42 3 55 3Q69 3 69 17Q70 28 62 33L64 39Q84 40 85 64"
          />
          <path fill="#ff6916" d="M0 60C32 48 47 67 110 44V64H0" />
          <path
            stroke="#ff6916"
            strokeWidth="2.8"
            strokeLinecap="round"
            d="M76 16l2-6m3 10 5-5m-2 10 6-1"
          />
        </>
      ) : id === "editorial-window" ? (
        <>
          <clipPath id="window">
            <path d="M7 56L17 19Q18 14 26 13L103 2L96 42Q95 48 89 49L6 64Z" />
          </clipPath>
          <g clipPath="url(#window)">
            <rect width="110" height="64" fill="#ffb074" />
            <circle cx="40" cy="27" r="7" fill="#fff5e3" />
            <path fill="#ff711e" d="M0 58L35 38L58 52L110 40V64H0Z" />
            <path fill="#343130" d="M20 64L76 23L110 46V64Z" />
          </g>
        </>
      ) : (
        <>
          <path
            fill="#ff781e"
            d="M10 46L17 21Q19 13 27 16L100 34Q104 35 100 42L94 57Q92 62 85 61L14 54Q8 53 10 46"
          />
          <path
            fill="#333130"
            d="M41 25H71L68 55Q67 58 64 58H48Q44 58 44 55Z M40 23L40 18H72V23Z M43 16L45 11H67L69 16Z"
          />
          <path
            fill="#fff1df"
            d="M56 33Q57 39 62 40Q57 41 56 47Q55 41 50 40Q55 39 56 33"
          />
          <path
            fill="#ff701b"
            d="M84 6Q85 14 92 15Q85 16 84 23Q83 16 76 15Q83 14 84 6"
          />
        </>
      )}
    </svg>
  );
}
function Switch({
  value,
  label,
  toggle,
}: {
  value: boolean;
  label: string;
  toggle: () => void;
}) {
  return (
    <button
      role="switch"
      aria-label={label}
      aria-checked={value}
      onClick={toggle}
      className="switch"
    >
      <i />
    </button>
  );
}
function Choice<T extends string>({
  items,
  current,
  onPick,
  draw,
  kind,
}: {
  items: Record<T, unknown>;
  current: T | T[];
  onPick: (id: T) => void;
  draw: (id: T) => React.ReactNode;
  kind: string;
}) {
  return (
    <div className={"choices " + kind}>
      {(Object.keys(items) as T[]).map((id) => (
        <button
          key={id}
          aria-label={
            kind === "themes" ? themes[id as Project["theme"]].name : undefined
          }
          aria-pressed={
            Array.isArray(current) ? current.includes(id) : id === current
          }
          onClick={() => onPick(id)}
        >
          {draw(id)}
          {kind !== "deco" && id === current && (
            <i>
              <Check size={11} strokeWidth={3.5} />
            </i>
          )}
        </button>
      ))}
    </div>
  );
}
function NumberField({
  value,
  min,
  max,
  label,
  apply,
}: {
  value: number;
  min: number;
  max: number;
  label: string;
  apply: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  function commit(text: string) {
    const n = Number(text);
    if (text.trim() && Number.isFinite(n))
      apply(Math.max(min, Math.min(max, n)));
    setDraft(null);
  }
  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => {
        if (draft !== null) commit(e.target.value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setDraft(null);
      }}
    />
  );
}
function App({ initial, problem }: { initial: Project; problem: string }) {
  const [p, set] = useState(initial),
    [active, select] = useState<Role>(
      initial.layout === "product-pop" ? "front" : "main",
    ),
    [open, expand] = useState<Role | null>(null);
  const [ratio, crop] = useState<keyof typeof crops>("9:16"),
    [guides, guide] = useState(false);
  const [status, saveStatus] = useState(
      problem ? "Ripristino non riuscito" : "Salvato",
    ),
    [msg, notify] = useState(problem);
  const [loaded, ready] = useState<{
    assets: Project["assets"];
    images: Assets;
    logo: Awaited<typeof branding>;
  }>();
  const [uploading, setUploading] = useState<Role | null>(null);
  const [busy, working] = useState(false),
    [warning, warn] = useState(""),
    [dragging, over] = useState<Role>();
  const canvas = useRef<HTMLCanvasElement>(null),
    latest = useRef(p),
    dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{
    pointer: number;
    role: Role;
    x: number;
    y: number;
    t: Transform;
    scale: number;
  } | null>(null);
  const layers = slots(p),
    selected = layers.find((l) => l.role === active) ?? layers[0],
    role = selected.role;
  const current = position(p, role);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const saved = useRef(initial);
  useLayoutEffect(() => {
    const title = titleRef.current!;
    function fitInput() {
      title.style.height = "auto";
      title.style.height = title.scrollHeight + 2 + "px";
    }
    fitInput();
    window.addEventListener("resize", fitInput);
    return () => window.removeEventListener("resize", fitInput);
  }, [p.title]);
  useLayoutEffect(() => {
    if (open)
      document.querySelector(".adjust")?.scrollIntoView({ block: "nearest" });
  }, [open]);
  const [top, bottom] = crops[ratio],
    height = bottom - top;
  function update(change: Partial<Project>) {
    set((old) => ({ ...old, ...change }));
  }
  function adjust(change: Partial<Transform>) {
    set((old) => move(old, role, { ...position(old, role), ...change }));
  }
  useEffect(() => {
    const stop = guardClose(() =>
      latest.current === saved.current ? null : latest.current,
    );
    return () => {
      stop?.then((fn) => fn());
    };
  }, []);
  useLayoutEffect(() => {
    latest.current = p;
    if (p === initial) return;
    saveStatus("Salvataggio…");
    const timer = setTimeout(
      () =>
        persist(p)
          .then(() => {
            saved.current = p;
            if (latest.current === p) saveStatus("Salvato");
          })
          .catch(() => {
            if (latest.current === p) saveStatus("Errore di salvataggio");
          }),
      360,
    );
    return () => clearTimeout(timer);
  }, [p]);
  useEffect(() => {
    let alive = true;
    Promise.all([loadImages(p.assets), branding])
      .then(([images, logo]) => {
        if (alive) ready({ images, logo, assets: p.assets });
      })
      .catch(() => {
        if (alive)
          notify(
            "Impossibile leggere le risorse. Sostituisci le immagini danneggiate.",
          );
      });
    return () => {
      alive = false;
    };
  }, [p.assets]);
  const valid = loaded && loaded.assets === p.assets;
  useLayoutEffect(() => {
    if (!valid) return;
    const b = render(canvas.current!, p, loaded.images, loaded.logo);
    warn(
      !b
        ? "Riduci il titolo per continuare."
        : b.warning
          ? "Titolo molto lungo. Prova ad accorciarlo."
          : "",
    );
  }, [loaded, p]);
  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => notify(""), 5500);
    return () => clearTimeout(timer);
  }, [msg]);
  async function upload(file: File | undefined, key: Role) {
    if (!file || busy) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      notify("Seleziona un file PNG, JPG o WebP.");
      return;
    }
    working(true);
    setUploading(key);
    try {
      const src = await read(file);
      await decode(src);
      set((old) => ({
        ...old,
        assets: { ...old.assets, [key]: { name: file.name, src } },
      }));
      select(key);
      expand(null);
    } catch {
      notify("Immagine non valida. Prova un altro file.");
    } finally {
      working(false);
      setUploading(null);
    }
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      const f = e.clipboardData?.files[0];
      if (f && !busy) {
        e.preventDefault();
        upload(f, role);
      }
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [role, busy]);
  useEffect(() => {
    const node = canvas.current!;
    function zoom(e: WheelEvent) {
      if (!p.assets[role] || drag.current) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      set((old) => {
        const t = position(old, role);
        return move(old, role, {
          ...t,
          zoom: t.zoom * Math.exp(-delta * 0.0015),
        });
      });
    }
    node.addEventListener("wheel", zoom, { passive: false });
    return () => node.removeEventListener("wheel", zoom);
  }, [role, p.assets]);
  async function output() {
    if (!valid) return;
    working(true);
    try {
      if (await exportCover(p, loaded.images)) notify("Copertina esportata");
    } catch {
      notify("Esportazione non riuscita. Controlla la cartella e riprova.");
    } finally {
      working(false);
    }
  }
  function slot(s: Slot) {
    const k = s.role,
      a = p.assets[k],
      chosen = k === role,
      t = position(p, k);
    const choose = () => {
      select(k);
      if (k !== open) expand(null);
    };
    return (
      <div
        className={
          (a ? "slot filled " : "slot empty ") +
          (chosen ? "chosen " : "") +
          (dragging === k ? "over" : "")
        }
        key={k}
        onDragOver={(e) => {
          e.preventDefault();
          over(k);
        }}
        onDragLeave={() => over(undefined)}
        onDrop={(e) => {
          e.preventDefault();
          over(undefined);
          upload(e.dataTransfer.files[0], k);
        }}
      >
        <div className="row">
          <input
            hidden
            id={k}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              upload(e.target.files?.[0], k);
              e.target.value = "";
            }}
          />
          <button
            className="layer"
            aria-pressed={chosen}
            onClick={choose}
            aria-label={"Seleziona " + s.label}
            title={s.hint}
          >
            {uploading === k ? (
              <span className="blank">
                <LoaderCircle />
              </span>
            ) : a ? (
              <img src={a.src} alt="" draggable={false} />
            ) : (
              <span className="blank">
                <ImagePlus />
              </span>
            )}
            <span>
              <b>
                {s.label}
                {s.surface && <em> · Facoltativa</em>}
              </b>
              <small title={a?.name}>
                {a?.name ||
                  (s.role === "front"
                    ? "PNG trasparente consigliato"
                    : s.surface
                      ? "Piano di appoggio o texture"
                      : s.hint)}
              </small>
            </span>
          </button>
          {!a && (
            <button
              className="upload"
              disabled={busy}
              aria-label={"Carica " + s.label}
              onClick={() => {
                choose();
                document.getElementById(k)?.click();
              }}
            >
              Carica
            </button>
          )}
          {a && (
            <>
              <button
                title="Sostituisci immagine"
                aria-label={"Sostituisci " + s.label}
                disabled={busy}
                onClick={() => {
                  choose();
                  document.getElementById(k)?.click();
                }}
              >
                <Replace />
              </button>
              <button
                title="Rimuovi immagine"
                aria-label={"Rimuovi " + s.label}
                disabled={busy}
                onClick={() => {
                  const positions = { ...p.positions };
                  for (const layout of Object.keys(modules))
                    delete positions[layout + k];
                  update({
                    assets: { ...p.assets, [k]: undefined },
                    positions,
                  });
                  select(k);
                  expand(null);
                }}
              >
                <Trash2 />
              </button>
              <button
                title="Regola immagine"
                aria-label={"Regola " + s.label}
                aria-expanded={open === k}
                onClick={() => {
                  select(k);
                  expand(open === k ? null : k);
                }}
              >
                <SlidersHorizontal />
              </button>
            </>
          )}
        </div>
        {open === k && a && (
          <div className="adjust">
            <small>{s.hint}</small>
            {(["zoom", "x", "y"] as const).map((key) => (
              <div className="axis" key={key}>
                <label htmlFor={k + key}>
                  {key === "zoom"
                    ? "Scala"
                    : key === "x"
                      ? "Orizzontale"
                      : "Verticale"}
                </label>
                <input
                  type="range"
                  id={k + key}
                  min={key === "zoom" ? 0.1 : -H}
                  max={key === "zoom" ? 6 : H}
                  step={key === "zoom" ? 0.01 : 1}
                  value={t[key]}
                  onChange={(e) => adjust({ [key]: Number(e.target.value) })}
                />
                <NumberField
                  label={
                    key === "zoom" ? "Scala in percentuale" : "Posizione " + key
                  }
                  value={Math.round(t[key] * (key === "zoom" ? 100 : 1))}
                  min={key === "zoom" ? 10 : -H}
                  max={key === "zoom" ? 600 : H}
                  apply={(n) =>
                    adjust({ [key]: n / (key === "zoom" ? 100 : 1) })
                  }
                />
                <span>{key === "zoom" ? "%" : "px"}</span>
              </div>
            ))}
            <button onClick={() => adjust(origin)}>
              <RotateCcw /> Ripristina posizione
            </button>
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <header>
        <div className="brand">
          <img src="/mark.png" alt="" />
          Fidevos
        </div>
        <div className="studio">Cover Studio</div>
        <div className="status" data-saved={status === "Salvato"} role="status">
          {status === "Salvato" ? (
            <CheckCheck />
          ) : status === "Salvataggio…" ? (
            <LoaderCircle className="spin" />
          ) : (
            <TriangleAlert />
          )}
          {status === "Salvato" ? "Salvato in locale" : status}
        </div>
        <button
          className="new"
          disabled={busy}
          onClick={() => dialog.current?.showModal()}
        >
          <Plus />
          Nuova copertina
        </button>
      </header>
      <main>
        <aside>
          <section>
            <h2>Tema</h2>
            <Choice
              kind="themes"
              items={themes}
              current={p.theme}
              onPick={(theme) => update({ theme })}
              draw={(id) => (
                <>
                  <span
                    style={{
                      background:
                        "linear-gradient(140deg," +
                        themes[id].bg.join(",") +
                        ")",
                      color: themes[id].ink,
                    }}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 1080 600"
                      preserveAspectRatio="none"
                    >
                      <path fill={themes[id].shape} d={themes[id].geometry} />
                    </svg>
                    <b>{themes[id].name}</b>
                  </span>
                </>
              )}
            />
          </section>
          <section>
            <h2>Composizione</h2>
            <Choice
              kind="layouts"
              items={modules}
              current={p.layout}
              onPick={(layout) => {
                if (layout !== p.layout) {
                  select(
                    layout === "product-pop"
                      ? "front"
                      : layout === "editorial-window"
                        ? "main"
                        : p.assets.front
                          ? "front"
                          : "main",
                  );
                  update({ layout });
                }
                expand(null);
              }}
              draw={(id) => (
                <>
                  <Mini id={id} />
                  <span>{modules[id].name}</span>
                  <small>
                    {id === "portrait-lift"
                      ? "2 immagini"
                      : id === "editorial-window"
                        ? "1 immagine"
                        : "1 o 2 immagini"}
                  </small>
                </>
              )}
            />
            <div className="composition-colors" role="group" aria-label="Colore composizione">
              <span>Colore</span>
              {(Object.keys(compositionColors) as (keyof typeof compositionColors)[]).map(id => (
                <button key={id} type="button" aria-label={compositionColors[id].name} title={compositionColors[id].name}
                  aria-pressed={p.compositionColor === id} onClick={() => update({compositionColor:id})}
                  style={{background: id === "auto" ? "linear-gradient(135deg,#ff741c 50%,#ffe4ca 50%)" : `linear-gradient(135deg,${compositionColors[id].panel.join(",")})`}}>
                  {p.compositionColor === id && <Check size={14} />}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2>
              <label htmlFor="title">Titolo</label>
            </h2>
            <textarea
              ref={titleRef}
              spellCheck={false}
              id="title"
              rows={1}
              placeholder="Scrivi il titolo"
              value={p.title}
              onChange={(e) => update({ title: e.target.value })}
            />
            {warning && <small className="warning">{warning}</small>}
          </section>
          <section>
            <h2>
              Immagini{" "}
              <span className="help">
                Trascina o incolla sul livello attivo
              </span>
            </h2>
            {layers.map(slot)}
          </section>
          <section>
            <h2>
              Decorazioni <span className="help">Selezione multipla</span>
            </h2>
            <Choice
              kind="deco"
              items={decorations}
              current={p.decoration.length ? p.decoration : ["minimal"]}
              onPick={(key) =>
                update({
                  decoration:
                    key === "minimal"
                      ? []
                      : p.decoration.includes(key)
                        ? p.decoration.filter((id) => id !== key)
                        : [...p.decoration, key],
                })
              }
              draw={(id) => (
                <>
                  <svg viewBox="0 0 36 28" aria-hidden="true">
                    {id === "minimal" ? (
                      <path d="M10 14H26" />
                    ) : id === "sparkle" ? (
                      <path
                        fill="currentColor"
                        stroke="none"
                        d="M18 1Q20 12 30 14Q20 16 18 27Q16 16 6 14Q16 12 18 1"
                      />
                    ) : id === "dynamic" ? (
                      <path d="M6 17L10 6M14 20L24 8M21 23L31 19" />
                    ) : (
                      <path
                        fill="currentColor"
                        stroke="none"
                        d="M2 16 Q15 10 34 12 Q18 13 3 19 Q1 19 2 16"
                      />
                    )}
                  </svg>
                  {decorations[id]}
                </>
              )}
            />
          </section>
          <div className="pay">
            <label htmlFor="payoffText">Payoff</label>
            <input
              id="payoffText"
              type="text"
              placeholder="Scrivi il payoff"
              maxLength={70}
              value={p.payoffText}
              onChange={(e) => update({ payoffText: e.target.value })}
              title="Il payoff appare in maiuscolo sulla copertina"
            />
            <Switch
              label="Payoff"
              value={p.payoff}
              toggle={() => update({ payoff: !p.payoff })}
            />
          </div>
        </aside>
        <article>
          <div className="tools">
            <div
              className="ratios"
              role="group"
              aria-label="Ritaglio di anteprima"
            >
              <span>Anteprima</span>
              {(Object.keys(crops) as (keyof typeof crops)[]).map((id) => (
                <button
                  aria-pressed={id === ratio}
                  key={id}
                  onClick={() => crop(id)}
                >
                  {id}
                </button>
              ))}
            </div>
            <div className="guide" title="Simulazione del ritaglio centrale">
              <Scan />
              Area sicura
              <Switch
                label="Area sicura"
                value={guides}
                toggle={() => guide(!guides)}
              />
            </div>
          </div>
          <div
            className="stage"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files[0], role);
            }}
          >
            <div
              className="frame"
              style={{
                aspectRatio: W + "/" + height,
                width: "min(100%, " + (100 * W) / height + "cqh)",
              }}
            >
              <canvas
                ref={canvas}
                tabIndex={p.assets[role] ? 0 : -1}
                aria-label={"Anteprima copertina, " + selected.label}
                aria-describedby="canvas-help"
                onKeyDown={(e) => {
                  if (
                    !p.assets[role] ||
                    e.metaKey ||
                    e.ctrlKey ||
                    e.altKey ||
                    drag.current
                  )
                    return;
                  const step = e.shiftKey ? 10 : 1;
                  const actions: Record<string, Partial<Transform>> = {
                    ArrowUp: { y: current.y - step },
                    ArrowDown: { y: current.y + step },
                    ArrowLeft: { x: current.x - step },
                    ArrowRight: { x: current.x + step },
                    "+": { zoom: current.zoom * 1.1 },
                    "-": { zoom: current.zoom / 1.1 },
                    "0": origin,
                  };
                  if (Object.hasOwn(actions, e.key)) {
                    e.preventDefault();
                    adjust(actions[e.key]);
                  }
                }}
                style={{
                  top: (-top / height) * 100 + "%",
                  visibility: loaded ? "visible" : "hidden",
                  cursor: p.assets[role] ? "grab" : "default",
                }}
                onPointerDown={(e) => {
                  if (!p.assets[role] || e.button !== 0 || !e.isPrimary || busy)
                    return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = {
                    pointer: e.pointerId,
                    role,
                    x: e.clientX,
                    y: e.clientY,
                    t: position(p, role),
                    scale: W / e.currentTarget.getBoundingClientRect().width,
                  };
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (d && d.pointer === e.pointerId && d.role === role)
                    adjust({
                      x: d.t.x + (e.clientX - d.x) * d.scale,
                      y: d.t.y + (e.clientY - d.y) * d.scale,
                    });
                }}
                onLostPointerCapture={(e) => {
                  if (drag.current?.pointer === e.pointerId)
                    drag.current = null;
                }}
              />
              {guides && (
                <div
                  className="safe"
                  style={{
                    top: ((420 - top) / height) * 100 + "%",
                    height: (1080 / height) * 100 + "%",
                  }}
                />
              )}
            </div>
          </div>
          <div className="hint">
            <span className="sr" id="canvas-help">
              Frecce per spostare, più e meno per lo zoom, zero per
              ripristinare.
            </span>
            {p.assets[role] ? (
              <>
                <b>
                  <Move />
                  {selected.label}
                </b>
                <span className="instructions">
                  Trascina per spostare · Scorri per lo zoom
                </span>
                <button
                  title="Ripristina livello"
                  onClick={() => adjust(origin)}
                >
                  <RotateCcw /> Ripristina
                </button>
              </>
            ) : (
              <b>
                <Layers />
                {selected.label} · Trascina qui o incolla un’immagine
              </b>
            )}
          </div>
          <footer>
            <div className="file">
              <div className="file-head">
                <label htmlFor="filename">Nome file</label>
                <span>1080 × 1920 px</span>
              </div>
              <div>
                <input
                  spellCheck={false}
                  id="filename"
                  value={p.custom ?? base(p)}
                  onChange={(e) => update({ custom: e.target.value })}
                  onBlur={() => {
                    if (p.custom !== null)
                      update({
                        custom: p.custom.trim()
                          ? filename(p).slice(0, -4)
                          : null,
                      });
                  }}
                />
                <button
                  title="Ripristina nome automatico"
                  disabled={p.custom === null}
                  onClick={() => update({ custom: null })}
                >
                  <RotateCcw />
                </button>
              </div>
            </div>
            <div className="format">
              <span>Formato</span>
              <div role="group" aria-label="Formato">
                {(["png", "jpg"] as const).map((f) => (
                  <button
                    key={f}
                    aria-pressed={p.format === f}
                    onClick={() => update({ format: f })}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="primary"
              disabled={!valid || busy || warning.startsWith("Riduci")}
              onClick={output}
            >
              {busy && !uploading ? <LoaderCircle /> : <Download />}Esporta
            </button>
          </footer>
        </article>
      </main>
      {msg && (
        <button role="status" className="toast" onClick={() => notify("")}>
          {msg}
          <X />
        </button>
      )}
      <dialog ref={dialog}>
        <FileImage />
        <h2>Nuova copertina?</h2>
        <p>
          La composizione attuale verrà sostituita. Esportala prima se vuoi
          conservarla.
        </p>
        <div>
          <button onClick={() => dialog.current?.close()}>Annulla</button>
          <button
            className="primary"
            onClick={() => {
              set({ ...fresh });
              select("main");
              expand(null);
              crop("9:16");
              guide(false);
              dialog.current?.close();
            }}
          >
            Crea nuova
          </button>
        </div>
      </dialog>
    </>
  );
}
restore()
  .then((initial) => <App initial={initial} problem="" />)
  .catch(() => (
    <App
      initial={sample}
      problem="Salvataggio illeggibile. Esempio ripristinato."
    />
  ))
  .then((node) => createRoot(document.getElementById("root")!).render(node));
