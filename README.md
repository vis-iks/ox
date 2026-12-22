# OX

OX is short for Optimus UI extensions: `optimus-ext`, a set of components Optimus UI does not have,
and a website that shows them next to Optimus UI's own components. The library was copied from `app-template` with the same folders and
doc tooling. The package was called `@starter/optimus-ext` there.

```sh
npm install
npm start            # the showcase on http://localhost:4200
npm run check        # docs up to date, all tests, library and showcase build
npm run ext:docs     # regenerate the component docs after changing a component
npm run ext:eject -- calendar projects/showcase/src/app/shared   # copy one component to change it
npm run lib          # build the package into dist/optimus-ext
```

The tests run in headless Chromium (`npx playwright install chromium` on a new machine).

| Path | What |
|---|---|
| `projects/optimus-ext/` | The library. Start with its `AGENTS.md` |
| `projects/optimus-ext/src/docs/` | Generated docs for people and LLMs: `llms.txt`, a Markdown page per component, `manifest.json`. In the package under `docs/`, on the site under `/llms/` |
| `projects/optimus-ext/demos/`, `templates/` | The examples and whole pages the showcase runs |
| `projects/showcase/` | The website: every component by what it is for, recipes and foundations |
| `tools/` | The doc generator and the eject tool |

## The showcase

`projects/showcase/src/app/`. Components are grouped by what they are for and shown running at their
real size; each has a page with a stage to change its width, theme and example. The palette button in
the bar changes the theme of the whole site.

- A new component needs a demo, a `FEATURE-REQUEST.md` with an Accessibility section, a line in
  `purposes.ts` (its group) and one in `taxonomy.ts` (atom, molecule or organism). A test fails when a
  line is missing.
- A posed example is a file in `scenes/` named after the component, with a line in `scenes.ts`. The
  file is also the code the stage shows. A component without one shows the first example of its docs,
  at the size in `tiles.ts`.
- Optimus UI's own components are the `p-…` files in `scenes/`, listed in `basics.ts`.
- A recipe is a whole page: a component in `recipes/` or `projects/optimus-ext/templates/`, listed in
  `recipes/index.ts`.
- The site is built with Optimus UI and this kit, on the theme's tokens, so it follows the preset.
- Style it with classes only. A rule on a bare element (`table`, `h2`) wins from the kit's own styles.

## Syncing with app-template

`src/`, `demos/`, `templates/` and `testing/` under `projects/optimus-ext/` began as copies.
The package is `optimus-ext` here and `@starter/optimus-ext` in `app-template`, and components have been
fixed here since, so compare before you copy a file either way. Replace the name in files you move, then run `npm run ext:docs`.
Its `AGENTS.md` and the two scripts in `tools/` have small path edits. The boundary test moved to
`projects/showcase/src/app/boundary.spec.ts`.

## Publishing

A push to `main` runs `.github/workflows/pages.yml`: the docs check, all tests, both builds, and then the
site goes to GitHub Pages. The build takes the folder the site lives in from the settings of the
repository, so the same workflow serves `/ox/` and a domain of its own. `tools/pages.mjs` puts a copy of the page
at every route, because GitHub Pages answers a direct link such as `/component/kpi` with a 404 otherwise.

The map demos load tiles from public servers (OpenFreeMap, OpenStreetMap, ArcGIS, NASA GIBS).
Check their usage terms before hosting the showcase publicly.
