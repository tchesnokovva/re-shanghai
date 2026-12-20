# Architectural pilots

This local development branch adds three source-informed, schematic models inside the existing MapLibre map: P01 / SITE-P01 (1933), P02 / SITE-P02 (TANK) and POI-002 (Oriental Pearl). They are not surveys or as-built reconstructions. Read the bilingual notes and sources in `public/models/model_manifest.json`.

## Runtime

- `src/architectural-layer.js`: MapLibre 5 custom 3D layer, sharing its WebGL context/depth buffer with vendored Three.js 0.180.0. Uses `defaultProjectionData.mainMatrix` in Mercator projection.
- GLB assets use metres, x east / y up / z south. Each model has its own double-precision Mercator translation and latitude-dependent metre scale. Coordinates are WGS84, never GCJ-02/BD-09.
- The Three module/manifest initialize only in 3D. Individual GLBs load only when the camera approaches their geographic bounds. Landmark fade starts at z12; industrial pilots at z14.3. No textures, network API or decoder dependencies.
- Loaded models replace only their corresponding OSM building feature IDs. Industrial land-use boundaries remain a separate flat layer. In 2D the model replacements are removed and the lightweight footprint map remains available.
- Retained industrial geometry stays white/dark-edged; additions stay graphite/light-edged. Oriental Pearl has neutral landmark material. Selection highlights the sourced ground outline, leaving surface materials unchanged.
- Roof/corner lines for background buildings are generated from currently visible tiled geometry. The outline-only cap is 5,000 features on desktop / 1,800 on narrow screens. This cap never removes building volumes or source data.
- `public/models/display_policy.json`: unknown city heights use a deterministic schematic6 m mass. `height_m` stays null and original quality remains unknown. Tagged levels retain the3 m estimate. The partly buried TANK museum roof is an explicit2 m schematic exception.

## Semantic hierarchy

GLBs retain `existing_structure`, `new_structure`, `industrial_elements`, `facade_details`, `landscape`, `architectural_edges`. Empty groups mean the relevant geometry was not reconstructed, not that it does not exist in reality. Fine edges are derived from mesh geometry at runtime rather than shipping a triangulation wireframe. Smooth tanks/spheres also receive a thin inverted-hull silhouette; `cityContext: false` hides background building geometry independently from the models. Editable Blender sources contain edge curves.

## Cinematic control

```js
await RE_SHANGHAI.ready;
RE_SHANGHAI.setState({
  cinematic: true, pitch: 58, level: 'projects', selected: 'P01',
  camera: {center: [121.487750827, 31.256546557], zoom: 18,
           pitch: 58, bearing: 125, padding: 0, duration: 1600}
});
await RE_SHANGHAI.whenModelsReady();
RE_SHANGHAI.setModelState({
  cityContext: true, existing_structure: true, new_structure: false,
  industrial_elements: true, edges: true,
  opacity: 1, edgeOpacity: 0.6
});
RE_SHANGHAI.orbitModel({bearing: 180, pitch: 58, duration: 1600});
// Surface/edge overrides are for external animation scripts, not UI themes.
RE_SHANGHAI.setModelState({surfaceColors: {new_structure: '#292D2D'},
                          edgeColors: {new_structure: '#DFDFDF'}});
RE_SHANGHAI.setModelState({surfaceColors: {}, edgeColors: {}}); // restore
RE_SHANGHAI.projectModelPoint('pilot-1933', [0, 20.5, 0]); // viewport pixels
RE_SHANGHAI.getModelState(); // loaded entities, triangle counts, errors
```

The orthographic study viewer uses the same GLBs; its existing drag/zoom and PNG export remain available. Map PNG export includes the shared WebGL canvas. SVG export contains the raster map plus vector overlays; it does not export a full vector 3D scene. Offline Blender renders provide an orthographic architecture view. No film animation or publication is part of this pilot.

## Local checks

```sh
node --test tests/core.test.mjs tests/models.test.mjs
node scripts/check.mjs
node scripts/build.mjs --base=/re-shanghai/
node scripts/verify-build.mjs
node scripts/preview.mjs
```

No Blender installation is required to run the website. Editable `.blend`, reproducible Python scripts, local reference documents, A/B renders and browser screenshots are held separately in the project's `11_codex_workspace/04_architectural_models/models/` library, not in the public repository.

City coverage remains the local OSM extract, not a census. The other three tall landmarks retain height-corroborated prisms; their detailed roof/silhouette models are outside this three-object pilot. Validate on real mobile devices and obtain geometry/style approval before extending the library or deploying this branch.
