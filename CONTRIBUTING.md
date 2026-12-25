# Contributing to Peak and Path

These are the team's rules. Read them before you start working on an Issue.

## What this project is

Peak and Path is a hiking and trail discovery website **for Kosovo only**. It is a 5-person project for "Programimi në Ueb nga Ana e Klientit" (University of Prishtina, FIEK, 2026).

## Work order

We finish one phase before we start the next:

1. Setup and HTML (finished 9 Dec)
2. CSS (finished 11 Dec)
3. JavaScript + jQuery (finished 15 Dec)
4. React + UI library (finished 20 Dec)
5. Testing and final changes (until 27 Dec)

Inside a phase, start with the Issues the others depend on (see "Varet nga" in each Issue). For example `style.css` (#18) and the components (#19) come before any page CSS, and `api.js` (#30) and `auth.js` (#29) come before any page JS. The Lead only merges PRs from the current phase.

## Project rules

- **Main site = plain HTML5 + CSS3 + vanilla JS + jQuery.** No Bootstrap or other CSS framework, only the React page uses one. No React, Vue, TypeScript, bundlers or build steps in the main site. It must open with Live Server.
- **React lives only in `react/`** (Vite + React + React-Bootstrap) and rebuilds the Explore page.
- Main page + at least 4 functional pages. Every page uses:
  - semantic tags (`header`, `nav`, `main`, `section`, `article`, `footer`)
  - one `h1` and headings in order
  - `<title>`, `meta description` and `alt` on every image
  - a `label` for every form field
  - keyboard access and visible `:focus-visible` states
- Every page has its own CSS Grid or Flexbox layout and at least one transition, transform or keyframe animation.
- JS uses `map`, `filter`, `reduce`, `find`, callbacks, `setTimeout`, dates, strings, DOM manipulation and form validation. jQuery is used on at least 4 pages.
- Works in Chrome and Firefox, at 375px, 768px and 1280px.

## Kosovo-only rule

- Pages get trail data only through `js/api.js` (`getTrails`, `getTrailById`, `getRegions`, `getStats`, plus the OpenStreetMap and weather helpers). The functions that load data return a Promise.
- `api.js` checks every trail against the Kosovo bounding box: `lat 41.85–43.27`, `lng 20.01–21.80`. A trail outside it is dropped with a `console.warn`.
- `js/map.js` creates Leaflet maps with `maxBounds` set to that box, `maxBoundsViscosity: 1.0` and `minZoom: 8`, so the map can't leave Kosovo.
- Region names are the ones used in `data/trails.js`: Rugova, Accursed Mountains, Sharr Mountains, Pashtrik, Koritnik, Mirusha, Germia, Batllava, Kaçanik.

## Data honesty

- `data/trails.js` holds 12 real Kosovo trails. Use known values (for example, Gjeravica is 2,656 m) and mark estimates with `// approx`. Flag uncertain numbers in the PR description.
- Trail photos come from Wikimedia Commons. If you add a photo, its licence must allow it, and you add the author, link and licence to `docs/photo-credits.md`. Team images are our own illustrations.

## File ownership

Each member works only in their own files. The owner of each Issue is its assignee on GitHub.

| Member | Pages and files |
|---|---|
| Anisa Shabani (Lead) | Home (`index.html`, `home.css`, `home.js`), Planner (`planner.html`, `planner.css`, `planner.js`), Blog and Article scripts (`blog.js`, `post.js`), `auth.css`, React `SourceSwitch` + `filterTrails`, `README.md`, `CONTRIBUTING.md` |
| Anesa Sejdiu | Explore (`explore.html`, `explore.css`, `explore.js`), `js/api.js`, `data/trails.js`, `data/posts.js`, React setup and `TrailsPage` |
| Lis Arifaj | Trail details (`trail.html`, `trail.css`, `trail.js`), `components.css`, `js/ui.js`, `js/map.js`, trail photos, React `TrailCard`, `TrailList`, `DifficultyBadge` |
| Orgesa Qamili | About (`about.html`, `about.css`, `about.js`), Blog and Article HTML, `blog.css`, `css/style.css`, `js/main.js`, header and footer, React `TrailFilters` + `osmRoutes` |
| Rina Troni | Contact (`contact.html`, `contact.css`, `contact.js`), Log In and Sign Up (HTML and JS), Profile, `js/auth.js`, React `Header`, `Footer`, `Layout`, `StatusMessage` |

If you need a change in someone else's file, ask them or the Lead instead of editing it.

## Design tokens (`css/style.css`)

The palette is "Alpine Forest". To change a colour, change only the values in `:root`.

| Token | Value | Use |
|---|---|---|
| `--color-primary` | `#173b32` | buttons, dark sections, headings |
| `--color-secondary` | `#91a88a` | illustrations, tags |
| `--color-accent` | `#d68a51` | CTAs and highlights, dark text only |
| `--color-bg` | `#f7f5ee` | page background |
| `--color-ink` | `#222b28` | body text |
| `--color-muted` | `#56605b` | secondary text |
| `--diff-easy` / `--diff-moderate` / `--diff-hard` / `--diff-expert` | `#2e6b4f` / `#8a5a00` / `#a63a24` / `#5b2a86` | difficulty badges |
| `--font-heading` / `--font-body` | Fraunces / Work Sans | |

Body text is 17px and nothing is smaller than 13px. Buttons and inputs are at least 44px tall. Animations respect `prefers-reduced-motion`.

## Code style

- Clear, readable code over clever code. No minified or generated files in our own code.
- Short comments where a concept needs explaining.

## Git workflow

- Never commit to `main`. One branch per Issue: `feature/<issue#>-short-name`, for example `feature/21-explore-css`.
- Commit messages are short and imperative: `Add difficulty filter to explore page`.
- PR description: what changed, how to test, and `Closes #<n>` so the Issue closes on merge.
- Before opening a PR, check:
  - the page validates on validator.w3.org
  - the console has no errors
  - it looks right at 375px, 768px and 1280px
  - you can use it with the keyboard only
