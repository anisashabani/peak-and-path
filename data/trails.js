/*
 * Peak and Path: trail data (array of objects).
 * OWNER: A2. Used by js/api.js, never read directly from page scripts.
 *
 * Peak heights come from public sources (Wikipedia, List of mountains in Kosovo).
 * Distance, elevation gain and duration are ESTIMATES for a typical route (marked "approx")
 * and start coordinates are approximate trailheads. Verify them before the final presentation.
 *
 * difficulty: "easy" | "moderate" | "hard" | "expert"
 * type: "loop" | "out-and-back" | "point-to-point"
 */
window.PP_TRAILS = [
  {
    id: "gjeravica",
    name: "Gjeravica Summit",
    region: "Accursed Mountains",
    municipality: "Deçan",
    difficulty: "hard",
    distanceKm: 16, // approx
    elevationGainM: 1250, // approx
    maxAltitudeM: 2656,
    durationMin: 480, // approx
    type: "out-and-back",
    season: "June – September",
    start: { lat: 42.505, lng: 20.205 }, // approx. trailhead above Jasiq village
    summit: { lat: 42.5336, lng: 20.14 },
    featured: true,
    description:
      "Kosovo's highest official peak. The trail passes Gjeravica Lake (about 2,200 m) and finishes with a long climb over broken rock. Start early: the weather on the summit changes fast.",
    gear: ["Hiking boots", "Windproof jacket", "2 litres of water", "Food for the whole day", "Trekking poles", "Head torch"],
    images: ["assets/img/trails/gjeravica-1.svg", "assets/img/trails/gjeravica-2.svg", "assets/img/trails/gjeravica-3.svg"],
    profile: [1180, 1350, 1560, 1780, 1950, 2100, 2200, 2210, 2350, 2480, 2590, 2656]
  },
  {
    id: "hajla",
    name: "Hajla Peak",
    region: "Rugova",
    municipality: "Pejë",
    difficulty: "hard",
    distanceKm: 14, // approx
    elevationGainM: 1100, // approx
    maxAltitudeM: 2403,
    durationMin: 420, // approx
    type: "out-and-back",
    season: "June – October",
    start: { lat: 42.735, lng: 20.205 }, // approx. near Pepaj village
    summit: { lat: 42.7733, lng: 20.2725 },
    featured: true,
    description:
      "The highest peak in the northern part of the Accursed Mountains, on the border with Montenegro. From Pepaj the trail climbs through pastures to a ridge with views over the whole Rugova Gorge.",
    gear: ["Hiking boots", "Jacket", "1.5 litres of water", "Food", "Sun cream", "Offline map"],
    images: ["assets/img/trails/hajla-1.svg", "assets/img/trails/hajla-2.svg", "assets/img/trails/hajla-3.svg"],
    profile: [1300, 1420, 1560, 1700, 1820, 1950, 2050, 2160, 2250, 2330, 2380, 2403]
  },
  {
    id: "rugova-kanioni",
    name: "Rugova Gorge Trail",
    region: "Rugova",
    municipality: "Pejë",
    difficulty: "moderate",
    distanceKm: 8, // approx
    elevationGainM: 450, // approx
    maxAltitudeM: 1050, // approx
    durationMin: 180, // approx
    type: "out-and-back",
    season: "April – November",
    start: { lat: 42.665, lng: 20.255 }, // approx. gorge entrance west of Peja
    featured: true,
    description:
      "A walk along the Lumbardhi river between the limestone walls of the gorge. Near the entrance you'll also find the gorge cave and a via ferrata for extra adrenaline.",
    gear: ["Trail shoes with good grip", "1 litre of water", "Snacks", "Light jacket"],
    images: ["assets/img/trails/rugova-kanioni-1.svg", "assets/img/trails/rugova-kanioni-2.svg", "assets/img/trails/rugova-kanioni-3.svg"],
    profile: [600, 650, 700, 760, 820, 880, 930, 980, 1010, 1030, 1045, 1050]
  },
  {
    id: "mirusha",
    name: "Mirusha Waterfalls",
    region: "Mirusha",
    municipality: "Malishevë / Klinë",
    difficulty: "easy",
    distanceKm: 5, // approx
    elevationGainM: 150, // approx
    maxAltitudeM: 520, // approx
    durationMin: 120, // approx
    type: "loop",
    season: "April – October",
    start: { lat: 42.523, lng: 20.585 }, // approx
    featured: true,
    description:
      "A chain of waterfalls and pools carved into limestone. A short, family-friendly trail that is at its best after the spring rains.",
    gear: ["Non-slip shoes", "Water", "Spare clothes", "Swimwear in summer"],
    images: ["assets/img/trails/mirusha-1.svg", "assets/img/trails/mirusha-2.svg", "assets/img/trails/mirusha-3.svg"],
    profile: [420, 430, 450, 470, 480, 500, 510, 520, 505, 480, 450, 430]
  },
  {
    id: "germia",
    name: "Germia Forest Loop",
    region: "Germia",
    municipality: "Prishtinë",
    difficulty: "easy",
    distanceKm: 7, // approx
    elevationGainM: 250, // approx
    maxAltitudeM: 900, // approx
    durationMin: 150, // approx
    type: "loop",
    season: "All year",
    start: { lat: 42.677, lng: 21.205 }, // approx. Germia park entrance
    featured: false,
    description:
      "The forest on the edge of Prishtina. Marked paths through beech and oak, ideal for an after-work walk or a first hike with children.",
    gear: ["Trainers", "Water", "Light jacket"],
    images: ["assets/img/trails/germia-1.svg", "assets/img/trails/germia-2.svg", "assets/img/trails/germia-3.svg"],
    profile: [650, 690, 730, 770, 810, 850, 880, 900, 860, 800, 720, 660]
  },
  {
    id: "pashtrik",
    name: "Pashtrik Summit",
    region: "Pashtrik",
    municipality: "Prizren / Gjakovë",
    difficulty: "moderate",
    distanceKm: 12, // approx
    elevationGainM: 900, // approx
    maxAltitudeM: 1986,
    durationMin: 360, // approx
    type: "out-and-back",
    season: "May – October",
    start: { lat: 42.235, lng: 20.585 }, // approx
    summit: { lat: 42.2125, lng: 20.53 },
    featured: false,
    description:
      "A mountain on the border with Albania, with views over the Dukagjini plain and the Drin valley. The path is wide at first and turns rocky near the top.",
    gear: ["Hiking boots", "2 litres of water", "Hat", "Sun cream", "Food"],
    images: ["assets/img/trails/pashtrik-1.svg", "assets/img/trails/pashtrik-2.svg", "assets/img/trails/pashtrik-3.svg"],
    profile: [1080, 1180, 1290, 1380, 1480, 1570, 1650, 1730, 1810, 1880, 1940, 1986]
  },
  {
    id: "luboten",
    name: "Luboten Summit",
    region: "Sharr Mountains",
    municipality: "Ferizaj / Shtërpcë",
    difficulty: "hard",
    distanceKm: 15, // approx
    elevationGainM: 1300, // approx
    maxAltitudeM: 2498,
    durationMin: 480, // approx
    type: "out-and-back",
    season: "June – September",
    start: { lat: 42.235, lng: 21.125 }, // approx
    summit: { lat: 42.2, lng: 21.105 },
    featured: false,
    description:
      "The pyramid you can see from Ferizaj. A long, steady climb to the cone-shaped summit, with views over the Sharr Mountains and North Macedonia.",
    gear: ["Hiking boots", "Trekking poles", "Jacket", "2 litres of water", "Food", "Head torch"],
    images: ["assets/img/trails/luboten-1.svg", "assets/img/trails/luboten-2.svg", "assets/img/trails/luboten-3.svg"],
    profile: [1200, 1330, 1460, 1600, 1740, 1880, 2000, 2110, 2220, 2330, 2420, 2498]
  },
  {
    id: "marijash",
    name: "Marijash Peak",
    region: "Accursed Mountains",
    municipality: "Deçan",
    difficulty: "expert",
    distanceKm: 22, // approx
    elevationGainM: 1600, // approx
    maxAltitudeM: 2533,
    durationMin: 600, // approx
    type: "out-and-back",
    season: "July – September",
    start: { lat: 42.555, lng: 20.215 }, // approx. Deçan gorge
    summit: { lat: 42.6142, lng: 20.1017 },
    featured: false,
    description:
      "One of the highest peaks of the Accursed Mountains, near the Montenegrin border. A long day with route-finding on unmarked ground: only for experienced hikers or with a guide.",
    gear: ["Hiking boots", "GPS or offline map", "3 litres of water", "Food for 2 meals", "First-aid kit", "Head torch"],
    images: ["assets/img/trails/marijash-1.svg", "assets/img/trails/marijash-2.svg", "assets/img/trails/marijash-3.svg"],
    profile: [930, 1100, 1300, 1500, 1690, 1860, 2010, 2150, 2280, 2390, 2480, 2533]
  },
  {
    id: "koritnik",
    name: "Pikëllima Peak (Koritnik)",
    region: "Koritnik",
    municipality: "Dragash",
    difficulty: "hard",
    distanceKm: 14, // approx
    elevationGainM: 1200, // approx
    maxAltitudeM: 2393,
    durationMin: 450, // approx
    type: "out-and-back",
    season: "June – September",
    start: { lat: 42.085, lng: 20.62 }, // approx
    summit: { lat: 42.0817, lng: 20.5625 },
    featured: false,
    description:
      "The main summit of Koritnik in southern Kosovo, on the border with Albania. Wide pastures and views over Opoja and the Sharr Mountains.",
    gear: ["Hiking boots", "Jacket", "2 litres of water", "Food", "Hat"],
    images: ["assets/img/trails/koritnik-1.svg", "assets/img/trails/koritnik-2.svg", "assets/img/trails/koritnik-3.svg"],
    profile: [1190, 1320, 1450, 1580, 1710, 1840, 1960, 2070, 2170, 2260, 2340, 2393]
  },
  {
    id: "radavc",
    name: "White Drin Spring",
    region: "Rugova",
    municipality: "Pejë",
    difficulty: "easy",
    distanceKm: 4, // approx
    elevationGainM: 120, // approx
    maxAltitudeM: 620, // approx
    durationMin: 90, // approx
    type: "out-and-back",
    season: "All year",
    start: { lat: 42.73, lng: 20.205 }, // approx. Radavc village
    featured: false,
    description:
      "A short walk to the spring of the White Drin and the waterfall next to Radavc Cave. Easy and beautiful in every season.",
    gear: ["Trainers", "Water", "Light jacket"],
    images: ["assets/img/trails/radavc-1.svg", "assets/img/trails/radavc-2.svg", "assets/img/trails/radavc-3.svg"],
    profile: [500, 520, 540, 560, 575, 590, 600, 610, 620, 615, 600, 590]
  },
  {
    id: "batllava",
    name: "Batllava Lake Loop",
    region: "Batllava",
    municipality: "Podujevë",
    difficulty: "easy",
    distanceKm: 9, // approx
    elevationGainM: 200, // approx
    maxAltitudeM: 720, // approx
    durationMin: 180, // approx
    type: "loop",
    season: "April – November",
    start: { lat: 42.84, lng: 21.31 }, // approx
    featured: false,
    description:
      "A quiet walk around Batllava Lake, through woods and fields. Good on warm days and for large groups.",
    gear: ["Trainers", "Water", "Hat", "Picnic food"],
    images: ["assets/img/trails/batllava-1.svg", "assets/img/trails/batllava-2.svg", "assets/img/trails/batllava-3.svg"],
    profile: [600, 620, 650, 680, 700, 720, 700, 670, 640, 620, 610, 600]
  },
  {
    id: "kacanik",
    name: "Kaçanik Gorge",
    region: "Kaçanik",
    municipality: "Kaçanik",
    difficulty: "moderate",
    distanceKm: 9, // approx
    elevationGainM: 450, // approx
    maxAltitudeM: 900, // approx
    durationMin: 210, // approx
    type: "point-to-point",
    season: "April – October",
    start: { lat: 42.23, lng: 21.255 }, // approx
    featured: false,
    description:
      "A trail above the gorge where the Lepenc river cuts between the Sharr and Karadak mountains, with views over the river and the old railway.",
    gear: ["Hiking boots", "1.5 litres of water", "Food", "Jacket"],
    images: ["assets/img/trails/kacanik-1.svg", "assets/img/trails/kacanik-2.svg", "assets/img/trails/kacanik-3.svg"],
    profile: [450, 520, 590, 650, 710, 770, 820, 860, 890, 900, 880, 840]
  }
];
