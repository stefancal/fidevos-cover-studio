import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { confirm } from "@tauri-apps/plugin-dialog";
import { sample, schema, filename, type Project } from "./model";
import { branding, decode, type Assets, encode, render } from "./render";
function browserStore(data?: string) {
  return new Promise<string | null>((resolve, reject) => {
    const request = indexedDB.open("cover-studio", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("local");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("local", data ? "readwrite" : "readonly");
      const store = tx.objectStore("local");
      const action = data ? store.put(data, "current") : store.get("current");
      tx.oncomplete = () => {
        db.close();
        resolve(action.result ?? null);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
export async function restore() {
  const raw = isTauri()
    ? await invoke<string | null>("load_project")
    : await browserStore();
  return raw === null ? sample : schema.parse(JSON.parse(raw));
}
let queue = Promise.resolve();
export function persist(p: Project) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      const data = JSON.stringify(p);
      if (isTauri()) await invoke("save_project", { data });
      else await browserStore(data);
    });
  return queue;
}
export function guardClose(get: () => Project | null) {
  if (!isTauri()) return;
  return getCurrentWindow().onCloseRequested(async (e) => {
    e.preventDefault();
    try {
      const project = get();
      if (project) await persist(project);
      else await queue;
    } catch {
      if (
        !(await confirm("Salvataggio non riuscito. Chiudere senza salvare?", {
          okLabel: "Chiudi",
          cancelLabel: "Annulla",
        }))
      )
        return;
    }
    await getCurrentWindow().destroy();
  });
}
export function read(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
export async function loadImages(assets: Project["assets"]) {
  const images: Assets = {};
  await Promise.all(
    Object.entries(assets).map(async ([key, value]) => {
      if (value) images[key as keyof Assets] = await decode(value.src);
    }),
  );
  return images;
}
export async function exportCover(p: Project, assets: Assets) {
  const canvas = document.createElement("canvas");
  if (!render(canvas, p, assets, await branding)) throw Error();
  const blob = await encode(canvas, p.format);
  const name = filename(p);
  if (isTauri())
    return invoke<boolean>("export_image", {
      name,
      data: (await read(blob)).split(",")[1],
    });
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return true;
}
