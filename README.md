# RE:SHANGHAI / 重新发现上海

**An atlas of industrial transformation**  
**上海工业遗产再利用图谱**

A bilingual architectural atlas exploring how Shanghai’s industrial past continues through adaptive reuse, public space and contemporary urban life. The project accompanies an individual architecture documentary for 中国概况 at Tongji University.

[Website](https://tchesnokovva.github.io/re-shanghai/) · [Updating the site](docs/UPDATES.md)

## Open the atlas

<img src="public/qr/RE-SHANGHAI-QR.png" width="180" alt="QR code for RE:SHANGHAI">

[Download QR SVG](public/qr/RE-SHANGHAI-QR.svg) · [Download QR PNG](public/qr/RE-SHANGHAI-QR.png)

## Explore

- 2D and height-aware spatial maps, municipal and central-city views, locally hosted vector tiles.
- A two-level catalogue of 30 industrial sites and 52 architectural projects, with search, filters, source references and implementation status.
- Transformation timelines, function/strategy diagrams and anonymized Xiaohongshu aggregates.
- A separate catalogue of 18 city places, thematic selections, nearby suggestions and a locally saved day plan.
- Official external Amap/Baidu navigation links, without paid API keys or invented travel times.
- Chinese and English interfaces, mobile layouts, cinematic mode and reusable architectural GLB studies.

The catalogue is a documented research sample, **not a complete register of Shanghai’s industrial buildings**. The target social sample contains **719 unique publications and 741 project–publication associations**; these measure different units. Online engagement is not visitor attendance. Construction is distinguished from completed adaptive reuse. City POIs do not enter renovation statistics.

## Story, Atlas and capture mode

Story is a full-screen narrative with six chapters, including social analysis and Transformation over time. Atlas is the free map, catalogue and itinerary workspace; its contextual panels open only on demand. About is a document page, without a map. The 22-second Sankey assembly follows the same project markers through original-industry clusters, nodes and sequentially revealed flows; C05 reuses this exact component.

Press **C** for the cinematic scene library C01–C11. Select a scene, then Play/Pause or Replay. **H** hides controls; Space pauses playback; the final frame holds. Capture at 1920×1080. Direct scene links use `#film=C05&lang=zh&clean=1&time=0`. The 1933 and TANK match-cut camera settings are in `public/film/camera_presets.json`; these are source-informed approximations, not calibrated footage tracking. Private filming stills are excluded from this repository.

## Spatial social analysis

Global charts retain 719 unique publications; project associations total 741. Category maps use a conservative subset of 684 publications with one mentioned project and high/medium link confidence; 34 multi-mention publications and one low-confidence association are excluded from project-level category attribution. Coding is still publication-level, not independently verified activity at a building. The anonymous aggregate projection is `public/data/social_spatial.json`.

Four sampled projects lack coordinates. Their 74 links remain in research totals but are not plotted; the mapped union is 648 unique publications / 667 links. Marker area represents linked-publication counts, never visits or platform popularity. Hover/focus or select a Story category to update the map; select it again to return to the sample overview. C09 records the same component with automatic category comparison.

## Run locally

Node.js 22 or newer is sufficient. There are no npm dependencies to install.

```sh
node scripts/check.mjs
node tests/core.test.mjs
node scripts/build.mjs --base=/re-shanghai/
node scripts/verify-build.mjs
node scripts/preview.mjs
```

Open **http://127.0.0.1:4175/re-shanghai/**. The preview serves the production output at the same project subpath as GitHub Pages. Do not open index.html through `file://`.

If npm is available, `npm start` builds and previews; `npm run check` and `npm run build` run the corresponding checks.

## Deployment

Pushes to `main` run `.github/workflows/pages.yml`: validate public data, run research-invariant checks, build `dist/` for `/re-shanghai/`, upload the Pages artifact and deploy it. GitHub Pages uses **GitHub Actions** as its publishing source.

Routing uses URL fragments, for example `#mode=architecture&lang=en&id=P02`, so direct object links work without a server-side router. The build inserts the project base URL. Source resource paths are relative. MVT payloads are decompressed during the build and empty in-bounds tiles are generated, so the public site does not depend on custom development-server headers or fallback responses.

## Data, privacy and limitations

Only processed public research records and anonymized aggregate social statistics are included. No raw Xiaohongshu publications, account identifiers, quoted post text, private research handoffs, source GIS databases, credentials or unlicensed photographs are stored here. Professional architect attribution and public bibliographic references are retained.

Building footprints and administrative geography derive from the existing OSM/Geofabrik Shanghai snapshot of 14 December 2026, under ODbL 1.0. Regional land is Natural Earth 1:10m, public domain. [Spatial attribution and limitations](public/spatial/v2/ATTRIBUTION.md).

The spatial sample has 155,478 valid building/part footprints. Three landmark heights were independently corroborated; other heights are OSM values or explicit floor-based estimates. Unknown heights use a uniform schematic 6 m background mass; actual source heights remain null. Coverage is incomplete; tower roof forms are simplified. Architectural GLBs distinguish metric, estimated, historical and dimensionless studies. They are **not surveyed digital twins**, and the shared Zhangjiang site centroid is not treated as each building’s position. The three source-informed pilots (1933, TANK, Oriental Pearl) include explicitly labelled approximations, never survey claims. [Model components and cinematic control](docs/ARCHITECTURAL_MODELS.md).

Street routing and travel-time calculation are delegated to external navigation services. Testing on physical phones, inside WeChat and from mainland China remains distinct from browser viewport testing.

## Technology and third-party notices

Vanilla ES modules; MapLibre GL JS 5.15.0; Three.js 0.180.0 loaded only for model studies; SVG charts; local Space Grotesk, Inter, Noto Sans SC and IBM Plex Mono. Libraries, fonts and their licenses are included in `public/vendor/` and `public/fonts/`. No external font CDN or paid map service is required. Research materials and the documentary film are outside this website-only repository.

## 中文

RE:SHANGHAI 是关于上海工业遗产再利用的双语建筑图谱。RE 同时指向既有建筑的再思考，以及通过工业遗产重新发现城市。本仓库仅保存公开网站所需的代码、处理后数据与开放地图资源；不包含原始小红书发布、用户资料或私人研究文件。地图覆盖及建筑高度均有明确的数据限制，请在「关于研究」和对象来源中查看说明。
