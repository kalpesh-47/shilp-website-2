# Shilp: the new site

A new, separate site for Shilp, built on the real temple model from `D:\Temple_VR_Project`. The old site in `..\Shilp Website` is untouched.

Static HTML, CSS and JavaScript, no build step. three.js 0.170 and model-viewer 4.0 load from CDNs (jsDelivr and Google), and the fonts from Google Fonts.

## Run it

```powershell
node serve.js
```

Then open http://localhost:5190. Pramana is served at `/pramana/` from `..\Shilpi Web`, as it is for the old site, and its menu links back to these pages because the file names are the same.

`?debug` on the home page exposes `window.__raise` (renderer, scene, camera, the stage cuts, and the current build progress).

## Pages

| Page | What is on it |
|---|---|
| `index.html` | Hero render; the temple rising in 3D as you scroll, in eight stages, with a stone picker; drawings; three parts; the AR band; how a project runs |
| `temples.html` | The eight stages as renders, a table of heights, the plan, the elevation and three moulding profiles |
| `crafts.html` | A pillar in 3D with its four parts labelled; shikhara, dome, door and kalash; the three stones |
| `work.html` | Study No. 1, the study temple: renders and a summary of the brief |
| `ar-vr.html` | The temple in model-viewer with hotspots and four views, AR on phones, and a note about VR |
| `contact.html` | Enquiry form (not connected; see below) |

The header and footer are written out in each of the six pages. When the menu changes, change it in all six, and in `..\Shilpi Web\index.html` if Pramana should match.

## Files

```
css/site.css            all styles
js/site.js              header, phone menu, drawings inking in, form, year
js/raise.js             home page 3D build (three.js)
js/pillar.js            crafts page pillar viewer (three.js)
js/ar.js                AR page views and notes (model-viewer)
icons/mark.svg          the brand mark
assets/models/          temple_build.glb  912 KB   3D build on the home page, no UVs, Meshopt, pillars instanced
                        temple_ar.glb     833 KB   AR model for model-viewer and Android, Draco, with UVs and texture
                        temple_ar.usdz    7.6 MB   AR model for iPhone and iPad (Quick Look)
                        pillar_detail.glb 194 KB   the pillar on the crafts page
assets/img/             Cycles renders, each as AVIF and WebP
assets/drawings/        SVGs made from the project's DXF drawings
assets/textures/        sandstone.jpg, projected onto the 3D build in the shader
```

## Where the assets come from

Everything in `assets/` was made from the project files in background Blender 5.2.1 runs that only read from disk. Nothing in `D:\Temple_VR_Project` was changed. The scripts, raw exports and logs are in `C:\Users\sompu\Documents\Claude Works\Temple3D_Web_Work`:

- `scripts/export_web.py` exports the models, by stage, from `TMP_Arch_Wall_SegmentA_MESH_v01_Unreal Export.blend`. Then `gltf-transform optimize` compresses them (installed in that folder only).
- `scripts/render_site.py` makes all the renders (`hero`, `stages`, `parts`, `aarti`, `elevation`).
- `scripts/dxf2svg_site.js` makes the SVG drawings from the DXF files in `01_References\Architectural_Drawings`.

To redo a render: `blender.exe -b --factory-startup --python scripts/render_site.py -- "<work folder>" hero 128`, then copy the files into `assets/img/`, replacing `_` with `-` in the names.

## Before it goes live

- **Form.** `contact.html` checks its fields and then says that nothing was sent. Connect it to a real endpoint, and change the thank-you text.
- **AR needs HTTPS.** Phones only start AR on a secure page, so AR can't be tried from `localhost` on a computer. Host the site over HTTPS, or use a tunnel, to test it on a phone.
- **AR on real devices is untested.** Checked in a desktop browser only: the model loads, it turns, and the hotspots sit on the right parts. Not yet checked: Scene Viewer on an Android phone, Quick Look on an iPhone, and whether the USDZ stands upright in Quick Look.
- **Copy.** The stage heights and sizes are measured from the model. The descriptions of stones, parts and process are general. Check the wording, the Hindi names and the claims (for example, the VR walkthrough on the AR page) with whoever speaks for Shilp.
- **Photographs.** Every image is a design render and is captioned as one. Add photographs of built work to `work.html` when there are some.
- **CDNs.** three.js, model-viewer, the Draco decoder and the fonts come from third-party CDNs. Host them with the site if that matters.

## Checked

In the browser preview at 1024 × 768 and at 375 × 812 (phone):

- The console is clean on all six pages.
- Layout shift is 0 and nothing overflows sideways at phone width.
- Every local link and asset loads, and `/pramana/` works.
- The 3D build runs in 11 draw calls, about 181 k triangles.

Reduced motion is handled in the code, but not tested with the setting switched on. With it on: the flag and pillar don't move by themselves, the build follows the scroll without easing, drawings appear at once, and smooth scrolling is off.
