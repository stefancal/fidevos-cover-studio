# Visual review

The images in `assets/` are test fixtures used by the automated tests and the visual review script. Generated covers, contact sheets and screenshots are excluded from Git.

Run `node scripts/visual-qa.mjs` after `npm ci` with Google Chrome installed to generate the current contact sheet, crop comparisons, title examples and full-resolution covers locally. The script starts and stops its own Vite server. The historic before-refinement images are not part of the repository and cannot be regenerated from the current renderer.

The reference uses a different bartender, bar and beer glass. The Fidevos symbol is paired with a temporary typeset wordmark. Crop previews are simulations and do not guarantee the way social platforms will display a cover.

## Test-only assets

The following cutouts are for noncommercial visual evaluation only. Keep them out of the app bundle and replace them with cleared photography before publishing a cover. They are scaled, composited and shaded in the QA outputs.

- PNGimg.com [person](https://pngimg.com/uploads/man/man_PNG6531.png), [beer mug](https://pngimg.com/uploads/beer/beer_PNG2388.png) and [phones](https://pngimg.com/uploads/iphone_14/iphone_14_PNG35.png), [CC BY-NC 4.0](https://pngimg.com/license).
- [Wood Table](https://polyhaven.com/a/wood_table) from Poly Haven, diffuse texture.
- [Bar interior](https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=2000&q=93) from Unsplash, already included as the studio example.
