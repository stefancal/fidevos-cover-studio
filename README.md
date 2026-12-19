# Fidevos Cover Studio

## Installazione rapida su Windows

Fidevos Cover Studio funziona in locale e non richiede un account. Per installarlo bastano Windows 10 o 11 a 64 bit e Microsoft Edge WebView2 Runtime.

1. Scarica o ricevi il file **`Fidevos Cover Studio_1.0.0_x64-setup.exe`**. Dopo una compilazione Windows si trova nella cartella locale `release`, se copiato lì, oppure in `src-tauri/target/release/bundle/nsis`.
2. Apri il file e segui le istruzioni dell'installazione.
3. Avvia **Fidevos Cover Studio** dal menu Start. Non serve avviare un server o installare Node.js.

Se l'app non si apre perché manca WebView2 Runtime, installa il runtime dal [sito ufficiale Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/) e riapri l'app. L'installazione del runtime richiede una connessione. L'app funziona offline dopo l'installazione.

**Per condividere l'app:** invia al tuo socio direttamente il file di installazione. Le cartelle `release` e `src-tauri/target` sono escluse da Git, quindi il file non arriva automaticamente clonando il repository.

In alternativa puoi creare un archivio ZIP con l'eseguibile e il file `WebView2Loader.dll` prodotto dalla compilazione Windows. Dopo averlo estratto, il tuo socio può aprire l'eseguibile lasciando la DLL nella stessa cartella.

Al primo avvio compare una copertina di esempio. Per crearne una nuova, seleziona **Nuova copertina**, scegli tema e composizione, inserisci titolo e immagini, quindi premi **Esporta**. Le modifiche vengono salvate automaticamente sul computer.

Se stai aggiornando una versione già aperta, chiudila prima di installare o aprire quella nuova. La versione macOS richiede una compilazione su Mac e non è stata ancora verificata su hardware Mac.

---

Offline Italian cover editor for Windows and macOS. The desktop executable embeds the Vite build. Opening the packaged app starts the editor directly.

## Using the studio

First launch opens an editable BIRRERIA example. Choose **Nuova copertina** for an empty composition. Choose a theme and composition, edit the title, then select, drop or paste a PNG, JPEG or WebP. Choose the active layer by clicking its row. **Carica** opens a file picker, and pasting targets the selected layer. Product Pop starts with the product selected. Drag the cover or scroll to zoom. **Ripristina** resets only that layer. For keyboard positioning, focus the cover and use the arrow keys (Shift for 10 px), + or − to zoom and 0 to reset. The sliders button opens numeric fields and sliders. A prepared transparent foreground works best for **Ritratto** and **Prodotto**. Opaque images keep their backgrounds.

Select any combination of **Scintilla**, **Dinamica** and **Linea**. Select an active decoration again to remove just that one. **Minima** clears the selection. Older projects retain their original preset.

Edit the text beside **Payoff** to customize the footer (up to 70 characters). It renders in uppercase. The switch hides it without clearing your text. Blank text also hides the decorative rules. Existing projects default to “Fidelizzazione digitale”.

The **Anteprima** buttons simulate centered crops. **PNG** and **JPG** select the export format in one click. **Area sicura** outlines x 90–990 and y 420–1500. Actual social interfaces may vary. Every export is 1080 × 1920. Editing the name locks it until you use the reset arrow. The native file picker chooses the destination.

## Development

Use Node 22.12+ with npm, a stable Rust toolchain and the platform build tools below. Install dependencies once with network access.

```sh
npm ci
npm run tauri dev
```

For just the frontend use `npm run dev`. This mode uses IndexedDB and browser downloads. The desktop app uses native app data and a save dialog. Run `npm run build` for TypeScript checks and the frontend bundle.

### Windows

Use Windows 10/11 with WebView2 Runtime installed, Visual Studio 2022 Build Tools with Desktop development with C++ and Windows SDK, and Rust stable MSVC. Run `npm run tauri build -- --bundles nsis`. Keep WebView2Loader.dll beside the executable for standalone GNU builds. Find the executable in `src-tauri/target/release` and the installer in `bundle/nsis` under that directory. The installer skips WebView2 downloads so machines without the runtime need it installed separately before use.

For the GNU build on the original development machine, the 64-bit WinLibs tools and Rust are available via the following PowerShell session settings. The target directory alias avoids spaces during resource compilation.

```powershell
$env:PATH="$HOME\.cargo\fidevos-mingw64\bin;$HOME\.cargo\bin;$env:PATH"
$env:CARGO_TARGET_DIR="$HOME\.cargo\fidevos-target"
npm.cmd run tauri build -- --bundles nsis
```

### macOS

Install Xcode Command Line Tools with `xcode-select --install`, Node and Rust stable for the host CPU. Run `npm ci`, then `npm run tauri build -- --bundles app,dmg` on a Mac. Find the app in `src-tauri/target/release/bundle/macos` and the disk image in `bundle/dmg`. For universal builds install both Rust Darwin targets and add `--target universal-apple-darwin`. Distribution signing and notarization require the organization's own credentials.

## Architecture

- `src/model.ts` defines the validated project, three theme palettes and geometry, ordered module layers, image slots, crop bounds, transforms and filename rules. Shared roles are main and front. Each module has separate transforms per role. Switching layouts only changes the visible slots.
- `src/render.ts` loads bundled fonts and the mark, measures real glyph bounds, and draws Canvas 2D paths, masks, images and lettering in canonical pixels. Canvas gives the preview and encoder the same clipping, resampling, gradients and text metrics. The preview scales this canvas with CSS. Guides and crops live outside it. Export redraws on a separate full-resolution canvas and uses PNG or JPEG quality 0.96.
- `src/main.tsx` contains Italian controls, preview pointer mapping and the debounced save lifecycle. `src/services.ts` serializes writes, flushes on desktop close and dispatches native commands.
- `src-tauri/src/main.rs` stores a single composition.json with original uploaded bytes embedded as base64 alongside metadata. The first-run sample is an embedded app resource. Writes use a synchronized temporary file and atomic replacement. Look in %APPDATA%/it.fidevos.coverstudio on Windows or ~/Library/Application Support/it.fidevos.coverstudio on macOS. destination.txt remembers the last export folder.

### Extending the renderer

Add a theme entry to themes with the existing color fields, background path and mark mode. Add a module entry to modules with an Italian label, accent anchor and layers in back-to-front order. A layer is either a palette-filled vector path or a role with an image rectangle, fit rule and optional SVG mask. Use surface for a clipped base strip, bandFooter for a colored bottom wave, footerRules for payoff lines and mirrorMarks for left-side strokes. Add the module illustration in Mini. Registry keys drive the schema and selectors. Add decoration names in decorations, matching vector functions in render and selector icons in the UI.

### Branding and assets

The transparent Fidevos symbol in public/mark.png comes from the local Fidevos website project. The orange theme uses its alpha as a white mask. The accompanying typeset Fidevos wordmark is a temporary stand-in for a complete official lockup. Replace the square transparent mark and regenerate icons with `npm run tauri icon -- public/mark.png`. For an official full lockup, place the colored and reversed files in public, decode them in branding and replace the mark/text block before fit in render. Update the header .brand in main.tsx as well.

The bundled [bar photo](https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=2000&q=93) is a replaceable example from Unsplash. Inter and Montserrat are bundled via Fontsource with license files in public. Lucide icons ship in the JavaScript bundle. No runtime network requests are needed.

## Verification

Run `npm test` with Google Chrome installed. Playwright starts Vite on port 5173 if needed. The tests cover real-font title fitting, accents, manual breaks, bounds, role persistence, restart, direct manipulation, invalid files, paste, filenames, crops and PNG/JPEG dimensions. The fixture loop attaches a full-resolution PNG for each theme/module pair under test-results. It uses the bar photo and test images in visual-qa/assets as repeatable layer inputs. For desktop smoke testing, replace an image, close and reopen, then export both formats to a local folder.

