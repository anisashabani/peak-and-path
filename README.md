<div align="center">

# Peak and Path

### Find your trail. Follow your path. Discover your next adventure.

A hiking and trail discovery website built only for Kosovo. Every route, every map tile and every search stays inside Kosovo's borders.

`HTML5` · `CSS3` · `JavaScript (ES6+)` · `jQuery` · `Leaflet + OpenStreetMap` · `React` (separate module)

[Kanban board](https://github.com/users/anisashabani/projects/9) · [Pull requests](../../pulls) · [React version](react/)

</div>

---

## About the project

Peak and Path helps hikers find, explore and plan trails in Kosovo's mountains: Rugova, Bjeshkët e Nemuna with Gjeravica, Malet e Sharrit, Pashtrik, Koritnik, and easier walks like Mirusha, Germia and Batllava.

Each trail page shows the difficulty, distance, estimated time, elevation gain, the start on a map and the gear you need. The site works on desktop, tablet and mobile.

> Our mission: to get more people out into Kosovo's nature and make every hike easier to plan.

### Kosovo only, by design

Global hiking apps try to cover the whole world. We cover one country properly.

- The trail data layer (`js/api.js`) only accepts trails whose coordinates fall inside Kosovo's bounding box. Anything outside is dropped when the data loads.
- The map is locked to Kosovo, so you can't pan or zoom out past the border (`maxBounds` + `minZoom`).
- Regions, filters and search all work over Kosovo's own mountain areas.

---

## Features

| Feature | What it does |
|---|---|
| Explore trails | Our 12 hand-picked trails plus every hiking route mapped in OpenStreetMap |
| Interactive map | Trail starts and routes on a map that stays inside Kosovo |
| Search and filters | Filter by region, difficulty and length, search by name, sort the results |
| Trail details | Stats table, map, elevation profile, gear list and a photo gallery |
| Weather | Forecast for the trail area from Open-Meteo |
| Adventure planner | Plan a hike with date, group size and level, with full form validation |
| Accounts and profile | Sign up, log in and save favourite trails in the browser |
| Blog | Guides and stories about hiking in Kosovo |
| Accessible | Semantic HTML, labelled forms, keyboard navigation, visible focus, AA contrast |

---

## Pages

| Page | File |
|---|---|
| Home | `index.html` |
| Adventure planner | `planner.html` |
| Explore trails | `explore.html` |
| Trail details | `trail.html?id=…` |
| Profile | `profile.html` |
| About us | `about.html` |
| Blog and article | `blog.html`, `post.html` |
| Contact us | `contact.html` |
| Log in and sign up | `login.html`, `signup.html` |
| React: Explore | `react/` |

---

## Tech stack

| Layer | Tools |
|---|---|
| Structure | Semantic HTML5 (`header`, `nav`, `main`, `section`, `article`, `footer`) |
| Styling | CSS3 with custom properties, Flexbox, Grid, media queries, transitions, transforms and keyframes. No CSS framework on the main site |
| Behaviour | Vanilla JavaScript (ES6+) with `map`, `filter`, `reduce`, `find`, `setTimeout`, dates and strings; jQuery for DOM effects |
| Data | `data/trails.js` and `data/posts.js`, plus the free Overpass (OpenStreetMap) and Open-Meteo APIs, no API keys needed |
| Map | Leaflet with OpenStreetMap tiles, locked to Kosovo |
| React module | React + Vite + React-Bootstrap, with props and state |
| Quality | W3C validator, Lighthouse, tested in Chrome and Firefox |
| Workflow | GitHub Issues, GitHub Projects (Kanban), pull requests reviewed by the Lead |

---

## Project structure

```
peak-and-path/
├── index.html            # Home
├── explore.html          # Trail list, filters and map
├── trail.html            # Trail details (?id=)
├── planner.html          # Adventure planner
├── about.html            # About us
├── blog.html, post.html  # Blog and single article
├── contact.html          # Contact us
├── login.html, signup.html, profile.html
├── css/
│   ├── style.css         # Design tokens (CSS variables), base, header, footer, buttons
│   ├── components.css    # Trail cards, badges, chips, article cards
│   └── pages/            # One stylesheet per page
├── js/
│   ├── main.js           # Shared: mobile menu, active link, footer year
│   ├── api.js            # Kosovo-only data layer (our trails, Overpass, Open-Meteo)
│   ├── map.js            # Leaflet maps locked to Kosovo
│   ├── ui.js             # Shared UI helpers
│   ├── auth.js           # Sign up, log in, session
│   └── pages/            # One script per page
├── data/
│   ├── trails.js         # 12 Kosovo trails (array of objects)
│   └── posts.js          # Blog articles
├── assets/img/           # Logo, trail photos and team illustrations
├── docs/screenshots/     # Screenshots used in this README
└── react/                # Explore page in React + React-Bootstrap (see below)
```

---

## Getting started

```bash
git clone https://github.com/anisashabani/peak-and-path.git
cd peak-and-path
```

Open `index.html` with the Live Server extension in VS Code, or run:

```bash
npx http-server .
```

The React version has its own setup, see [React version](#react-version).

---

## How to use the site

1. **Find a trail.** Search from Home, or open Explore and filter by region, difficulty and length. Switch to OpenStreetMap to see every mapped route in Kosovo.
2. **Open a trail.** Check the distance, height, map, weather and gear list before you go.
3. **Create an account.** Use Sign up, then Log in. You need an account to save favourites and plans.
4. **Plan the hike.** In the Planner pick a trail, a date, a start time and your group. You get a timeline, the weather and a packing list.
5. **Save it.** Your plans and favourite trails are in your Profile.
6. **Write to us.** Use Contact to send a message or report a problem on a trail.

There is no server. Accounts, plans and favourites are kept only in your browser, so please don't use a real password. The maps, the weather and the OpenStreetMap routes need an internet connection.

---

## React version

The course asks for one page in React with a UI library. We rebuilt **Explore**, because it is the page with the most state: two data sources, five filters, and a list that changes while you type. It lives in `react/` and uses React 18, Vite and React-Bootstrap. Bootstrap is only used here, the main site is plain CSS.

You need Node.js 18 or newer.

```bash
cd react
npm install
npm run dev       # http://localhost:5173
npm run build     # builds into react/dist
npm run preview   # serves the build
```

The header, footer and trail cards link back to the main site with `../../`, so they work from the build: run `npm run build`, start the main site from the repo root and open `/react/dist/index.html`. With `npm run dev` the React page itself works, but those links have nowhere to go.

### Components

| File | What it does | Who |
|---|---|---|
| `Layout.jsx`, `Header.jsx`, `Footer.jsx` | Skip link, navbar and footer around every view | Rina |
| `StatusMessage.jsx` | Spinner while loading, an alert with Try again on errors | Rina |
| `TrailCard.jsx`, `DifficultyBadge.jsx` | One trail card, works for our picks and for OSM routes | Lis |
| `TrailList.jsx` | The grid of cards, 24 at a time with Show more | Lis |
| `TrailFilters.jsx` | Search, region, difficulty, max length and sort | Orgesa |
| `api/osmRoutes.js` | Hiking routes from OpenStreetMap (Overpass), cached for the session | Orgesa |
| `SourceSwitch.jsx` | Switch between our picks and OpenStreetMap routes | Anisa |
| `utils/filterTrails.js` | Filtering and sorting, same rules as the classic page | Anisa |
| `pages/TrailsPage.jsx` | Holds the state and puts everything together | Anesa |
| `theme.css`, `data/trails.js` | Our colours and fonts on top of Bootstrap, the trail data | Anesa |

### Props and state

`TrailsPage` keeps the source and the filters in `useState`. `TrailFilters` and `SourceSwitch` don't store anything themselves: they get the current value as a prop and call `onChange` with a new one. The OSM routes are loaded in a `useEffect` the first time someone opens that tab. The only other state is in `TrailList`, which remembers how many cards are shown.

React pull requests: [#104](../../pull/104), [#105](../../pull/105), [#106](../../pull/106), [#108](../../pull/108), [#109](../../pull/109), [#110](../../pull/110), [#112](../../pull/112).

### React and the classic Explore page

| | Classic `explore.html` | React `react/` |
|---|---|---|
| Data | Same 12 trails and the same Overpass query | Same |
| Filters | Search, region, difficulty, max length, sort | Same fields, same rules (`filterTrails.js`) |
| How the list updates | jQuery reads the form and redraws the list | The filters live in state, React redraws on its own |
| Map | Leaflet map with a marker for each trail | No map, the list is the focus |
| Shareable filters | Filters are saved in the URL | Not saved, they reset on reload |
| Styling | Our own CSS | React-Bootstrap with our colours in `theme.css` |

Both pages give the same results for the same filters. The React page is the one with props and state, the classic page is the one with the map.

---

## Screenshots

Desktop, 1280 px. Profile is left out because it needs a logged-in account.

| Home | Explore |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Explore](docs/screenshots/explore.png) |
| **Trail details** | **Adventure planner** |
| ![Trail details](docs/screenshots/trail.png) | ![Planner](docs/screenshots/planner.png) |
| **About us** | **Blog** |
| ![About us](docs/screenshots/about.png) | ![Blog](docs/screenshots/blog.png) |
| **Article** | **Contact us** |
| ![Article](docs/screenshots/post.png) | ![Contact](docs/screenshots/contact.png) |
| **Log in** | **Sign up** |
| ![Log in](docs/screenshots/login.png) | ![Sign up](docs/screenshots/signup.png) |
| **React: Explore** | |
| ![React Explore](docs/screenshots/react-explore.png) | |

---

## Team

| Member | Role | Pages | Shared work |
|---|---|---|---|
| Anisa Shabani ([@anisashabani](https://github.com/anisashabani)) | Project Lead | Home, Planner | Repo, Kanban, PR reviews, README |
| Anesa Sejdiu ([@anesasejdiu1](https://github.com/anesasejdiu1)) | Member | Explore | `data/trails.js`, `js/api.js`, React setup |
| Lis Arifaj ([@lisarifaj1](https://github.com/lisarifaj1)) | Member | Trail details, Profile | Trail cards and badges, `js/map.js`, `js/ui.js` |
| Orgesa Qamili ([@orgesaqamili](https://github.com/orgesaqamili)) | Member | About us, Blog | Global styles, header and footer, accessibility check |
| Rina Troni ([@rinatroni-lab](https://github.com/rinatroni-lab)) | Member | Contact, Log in, Sign up | `js/auth.js`, cross-browser testing |

Mentors: Dhuratë Hyseni ([@dhuratehyseni](https://github.com/dhuratehyseni)), Ariana Kadriu ([@arianakadriu](https://github.com/arianakadriu))

---

## How we work

We track the work on the [GitHub Projects board](https://github.com/users/anisashabani/projects/9): `Todo → In Progress → In Review → Done`.

1. Nobody pushes straight to `main`. Every change goes through a pull request that the Lead approves.
2. One task is one Issue and one branch, for example `feature/21-explore-css`.
3. Every PR description includes `Closes #<issue>`, so the issue closes on merge.
4. Move your card to In Progress when you start and to In Review when you open the PR. After the merge it moves to Done by itself.
5. The Lead reviews PRs within 24 hours.
6. Each member works only in their own page's files. Ask the Lead before changing `style.css`, the header or the footer.
7. Keep commits small with clear messages, for example `Add difficulty filter to explore page`.

---

## Course requirements and where we cover them

*Programimi në Ueb nga Ana e Klientit, University of Prishtina, FIEK, 2026*

| Requirement | Weight | Where it is covered |
|---|---|---|
| GitHub management: Lead, PRs with approval, Kanban, 2 mentors | 5% | This repo, the Projects board, PR history |
| HTML: semantic tags, headings, forms, tables, lists, SEO, accessibility, 1 + 4 pages | 20% | All pages; tables on Trail details and About; forms on Planner, Contact, Log in and Sign up |
| CSS: Flexbox, Grid, responsive, pseudo-classes, transitions, transforms, keyframes | 20% | Every page has its own Grid or Flexbox layout and at least one animation |
| JavaScript: validation, DOM, `map`/`filter`/`reduce`, `setTimeout`, dates and strings, jQuery | 20% | Filters on Explore, `reduce` on Trail details and About, dates on Planner and Contact, jQuery on 4+ pages |
| React + UI library, props and state | 20% | `react/`, the Explore page with React-Bootstrap |
| Presentation with every member | 15% | Project defence with a live demo, every member shows their part |
| Usability: responsive, hover/focus states, clear form messages, `alt` text, 2 browsers | Part of HTML/CSS/JS | Tested at 375, 768 and 1280 px in Chrome and Firefox |

---

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Weather and elevation data from [Open-Meteo](https://open-meteo.com)
- Trail photos come from Wikimedia Commons. Authors and licences are listed in [docs/photo-credits.md](docs/photo-credits.md)
- Team images are our own illustrations
- Trail information is for planning only. Always check conditions and weather before you go.

<div align="center">

A student project at the University of Prishtina, Faculty of Electrical and Computer Engineering, 2026.

</div>
