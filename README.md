# CertSmith

A certificate maker for clubs and events: participation, winner, and completion certificates, one at a time or one per row of a CSV, with live Typst rendering and PDF export.

Use it at [cert.toolsmith.online](https://cert.toolsmith.online/). CertSmith is part of [Toolsmith](https://www.toolsmith.online/).

## Features

- Live preview while you edit, with zoom, fit width, fit page, and a fullscreen view.
- Fields for the recipient, award or title, event, date, issuing organization, up to two signers, and an optional logo.
- Three layouts (Classic, Modern, Award) with an adjustable accent color, on US Letter or A4, landscape.
- **From CSV:** load an attendee export, map its columns to certificate fields (an "Award Type" or "Category" column gives each person their own award), preview the first few, and download one combined PDF with a page per row. Columns you don't map use the form values. Blank or missing recipient names are reported by spreadsheet row before you can download.
- Export PDF or Typst source.

The [hackathon guide](https://cert.toolsmith.online/hackathon-certificates) shows how to set up one file for winners, sponsor prizes, and participants.

## Privacy

Certificates compile in your browser. There is no server route, database, or account.

- **Uploads.** UTF-8 CSV files (with or without a byte order mark, up to 1 MB and 500 rows) and logos (PNG or JPEG, up to 2 MB) are read in the browser and never sent anywhere. They are not saved, so reloading the page clears them.
- **Browser storage.** The certificate form, signers, template, paper size, and small UI preferences live in `localStorage`. **More → Your data → Delete saved data** clears them.
- **Fonts.** The app serves its own fonts from `web/static/fonts/`, under the licenses in [LICENSE.txt](web/static/fonts/LICENSE.txt). Nothing is loaded from a CDN.

Text from the form or a CSV reaches Typst only as escaped string literals, and a logo is read from a fixed path chosen by the app, never from the uploaded file name.

## Local development

You need Node.js LTS and npm.

```sh
cd web
npm install
npm run dev
```

Commands, run from `web/`:

| Command           | Purpose                           |
| ----------------- | --------------------------------- |
| `npm run dev`     | Development server                |
| `npm run build`   | Production build                  |
| `npm run preview` | Preview the production build      |
| `npm test`        | Vitest suite                      |
| `npm run check`   | Svelte and TypeScript diagnostics |
| `npm run lint`    | Prettier check                    |
| `npm run format`  | Prettier format                   |

`npm install` copies the Typst WASM compiler and renderer from `node_modules` into `web/static/`. They are not committed.

The header, footer, tabs, preview panel, dialogs, and form styles come from [SmithUI](https://github.com/YoyoJesus/SmithUI), the shared component package for the Toolsmith sites. It is installed from the packed copy in `web/vendor/`.

Fonts download only when a certificate uses them, chosen from the metadata in `web/src/lib/font-info.json`. After changing a font or updating typst.ts, regenerate it with `npx vitest run font-info -u`.

## Templates

Each layout lives in `web/src/lib/templates/` and defines one Typst `certificate()` function, described in `templates/types.ts`. The generator calls it once per certificate, so a layout must fit one page at both paper sizes, including empty and 200-character fields. `src/lib/typst-compile.test.ts` compiles every layout at both sizes with hostile, empty, and long input.

## Known limitations

- The bundled fonts have no Chinese, Japanese, or Korean glyphs, so text in those scripts renders as empty boxes.
- Printers can't print to the paper edge. The layouts keep everything at least 0.45 in from it; print at 100% scale ("Actual size").

## Deployment

The app in `web/` deploys to Vercel with `@sveltejs/adapter-vercel` as a prerendered static page. `web/vercel.json` sets the cross-origin isolation headers the Typst compiler needs and serves `.wasm` files with the right content type. The Vercel build compresses those files with `web/scripts/compress-wasm.js`, so `web/vercel.json` also sends them with `Content-Encoding: br`.

The live address is set in `web/src/lib/site.ts`, `web/static/robots.txt`, and `web/static/sitemap.xml`. Tests check that they agree.

## Community

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

GPL-3.0. See [LICENSE](LICENSE).
