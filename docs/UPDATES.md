# Updating RE:SHANGHAI

This is the website-only repository. The original AFTER_INDUSTRY research workspace is separate and must not be copied wholesale into it.

1. Pull the latest `main` branch.
2. Edit `src/` for interface changes, `index.html` for document metadata, and the necessary processed records in `public/data/` for editorial updates. Preserve `site_id` and `project_id`.
3. Keep Xiaohongshu data aggregate-only. Do not add post IDs, account names, quotations or individual post URLs. Do not replace missing facts with invented values.
4. Add raster images only after a rights review and an explicit update of the publication allowlist. The present repository contains no photographs. Fonts and libraries must retain their licenses.
5. Run:

```sh
node scripts/check.mjs
node tests/core.test.mjs
node scripts/build.mjs --base=/re-shanghai/
node scripts/verify-build.mjs
node scripts/preview.mjs
```

6. Check http://127.0.0.1:4175/re-shanghai/ in desktop and mobile layouts, both languages, including object selection and the map. Stop preview with Ctrl+C.
7. Review `git diff` and `git status`. Stage only the intended website files, commit and push to `main`.
8. Wait for **Build and deploy RE-SHANGHAI** in Actions. Check both the build and deploy jobs, then open the live site and confirm the change.

```sh
git pull --ff-only
git status
git diff
git add src public index.html
git commit -m "Describe the website update"
git push origin main
```

Do not commit `dist/`, `node_modules/`, `.env`, research handoffs, raw GIS databases or source social publications. The workflow rebuilds `dist/` automatically. There is no API key to configure.

The deployment base is `/re-shanghai/`. Renaming the remote repository requires updating the workflow build argument, build defaults, canonical URL, preview mount and published links together. Keep the existing base for ordinary updates.

For new spatial data, prepare and validate it in the private research workspace first, then transfer only reviewed public derivatives. Source MVT files in this repository are gzip-compressed for storage; the build converts them to ordinary static PBF files. Do not manually copy private GIS packages into `public/`.

GitHub Pages and app-launch URI availability in mainland China and WeChat must be checked on the actual network/devices; a successful desktop deployment alone does not establish that availability.
