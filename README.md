# Shilp: the new site

Live (GitHub Pages, public): https://kalpesh-47.github.io/shilp-website-2/ · repository https://github.com/kalpesh-47/shilp-website-2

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
assets/models/          temple_build.glb  611 KB   3D build on the home page: Meshopt, repeated parts GPU-instanced, no ceilings
                        temple_ar.glb     872 KB   AR model for model-viewer and Android: Draco, with UVs, texture and ceilings
                        temple_ar.usdz    5.1 MB   AR model for iPhone and iPad (Quick Look)
                        pillar_detail.glb 129 KB   the pillar on the crafts page, 11.5 k triangles
assets/img/             Cycles renders, each as AVIF and WebP
assets/drawings/        SVGs made from the project's DXF drawings
assets/textures/        sandstone.jpg, projected onto the 3D build in the shader
```

## How the models are kept light

The source temple is 2.5 M triangles. The web models store **71 k unique triangles**, by doing what the Unreal version does: every repeated part is stored once and placed many times.

- **Repeated whole parts** are stored once each: the 18 pillars, the three small domes, the kalashes and shringas of the shikhara, and the rail pieces. Copies are found by geometry, and each copy's exact turn and position is computed from its vertices. A near-copy that is mirrored or differs stays a part of its own.
- **The ceilings** are rings of identical carved motifs. They are split into their pieces, and each motif is stored once: about 2.3 k triangles for all four ceilings. Beads under 6 cm are dropped; they can't be seen from the floor.
- **The square ceiling** placed under the front dome is copied under the two side domes, turned 90° about the big dome's centre.
- **Heavy parts** are reduced: planar faces dissolved, then collapsed on a curve (a 101 k pillar becomes 4 k). Parts under 2,000 triangles are only cleaned of flat faces, and their shape is kept.
- **The home page** draws 197 k triangles in about 30 draw calls. The ceilings are left out of its model, because its camera never goes inside.
- **AR** draws 345 k. The AR GLB shares meshes between nodes rather than using EXT_mesh_gpu_instancing, because Android's Scene Viewer isn't known to support that extension.

## Where the assets come from

Everything in `assets/` was made from the project files in background Blender 5.2.1 runs that only read from disk. Nothing in `D:\Temple_VR_Project` was changed. The scripts, raw exports and logs are in `C:\Users\sompu\Documents\Claude Works\Temple3D_Web_Work`:

- `scripts/export_web.py` exports the models, by stage, from `TMP_Arch_Wall_SegmentA_MESH_v01_Unreal Export.blend`, and finds the repeated parts. Then `gltf-transform optimize` compresses them: Meshopt with `--instance-min 2` for the build, Draco without instancing for AR. Next, `scripts/slim_glb_json.js` rounds node transforms, drops copy names, and fixes a `texCoord -1` that Blender writes. gltf-transform is installed in that folder only.
- `scripts/find_repeats.py` and `scripts/islands.py` are the read-only reports used to find the repeated parts.
- `scripts/render_site.py` makes all the renders (`hero`, `stages`, `parts`, `aarti`, `elevation`, and `ceiling`, a check render looking up from the mandapa floor).
- `scripts/dxf2svg_site.js` makes the SVG drawings from the DXF files in `01_References\Architectural_Drawings`.

To redo a render: `blender.exe -b --factory-startup --python scripts/render_site.py -- "<work folder>" hero 128`, then copy the files into `assets/img/`, replacing `_` with `-` in the names.

## Before it goes live

- **Form.** `contact.html` checks its fields and then says that nothing was sent. Connect it to a real endpoint, and change the thank-you text.
- **AR needs HTTPS.** Phones only start AR on a secure page. Test it on the GitHub Pages address above, not on `localhost`.
- **Pramana on Pages.** The Pramana link (`pramana/`) works only through `serve.js`; on GitHub Pages it is a 404, because Pramana is a separate repository.
- **AR on real devices is untested.** Checked in a desktop browser only: the model loads, it turns, and the hotspots sit on the right parts. Not yet checked: Scene Viewer on an Android phone, Quick Look on an iPhone, and whether the USDZ stands upright in Quick Look.
- **Copy.** The stage heights and sizes are measured from the model. The descriptions of stones, parts and process are general. Check the wording, the Hindi names and the claims (for example, the VR walkthrough on the AR page) with whoever speaks for Shilp.
- **Photographs.** Every image is a design render and is captioned as one. Add photographs of built work to `work.html` when there are some.
- **CDNs.** three.js, model-viewer, the Draco decoder and the fonts come from third-party CDNs. Host them with the site if that matters.

## Checked

In the browser preview at 1024 × 768 and at 375 × 812 (phone):

- The console is clean on all six pages.
- Layout shift is 0 and nothing overflows sideways at phone width.
- Every local link and asset loads, and `/pramana/` works.
- The 3D build draws about 197 k triangles.

Reduced motion is handled in the code, but not tested with the setting switched on. With it on: the flag and pillar don't move by themselves, the build follows the scroll without easing, drawings appear at once, and smooth scrolling is off.
