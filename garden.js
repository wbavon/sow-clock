// Pure calculation helpers for Sow Clock: frost-date analysis, planting dates and
// the small amount of date formatting the page and its actions share. Nothing here
// touches the DOM or the network, so the page and the Node tests can both call it.

export const DAY_MS = 86400000;

/** The crops Sow Clock can plan. Weeks are relative to the last spring frost:
 *  indoor = weeks before it to start seed; transplant = weeks after it to plant out;
 *  direct = weeks after it to sow outdoors. days = days from planting out (or from
 *  direct sowing when there is no transplant step) to the first harvest. */
export const CROPS = [
  {
    id: "tomato", name: "Tomato", kind: "Tender", family: "Nightshade",
    indoor: [6, 8], transplant: [1, 2], direct: null, days: [60, 85],
    note: "Start indoors; plant out only after the last frost. Stake or cage.",
  },
  {
    id: "pepper", name: "Sweet pepper", kind: "Tender", family: "Nightshade",
    indoor: [8, 10], transplant: [1, 2], direct: null, days: [60, 90],
    note: "Needs warmth: harden off slowly before planting out.",
  },
  {
    id: "eggplant", name: "Eggplant", kind: "Tender", family: "Nightshade",
    indoor: [8, 10], transplant: [1, 2], direct: null, days: [60, 80],
    note: "The fussiest of the nightshades: wait for warm soil.",
  },
  {
    id: "basil", name: "Basil", kind: "Tender", family: "Mint",
    indoor: [4, 6], transplant: [1, 2], direct: [1, 2], days: [50, 70],
    note: "Pinch out the tips to keep it bushy.",
  },
  {
    id: "cucumber", name: "Cucumber", kind: "Tender", family: "Cucurbit",
    indoor: null, transplant: null, direct: [1, 2], days: [50, 70],
    note: "Sow where it is to grow; roots resent disturbance.",
  },
  {
    id: "zucchini", name: "Zucchini", kind: "Tender", family: "Cucurbit",
    indoor: null, transplant: null, direct: [1, 2], days: [45, 65],
    note: "One strong plant per spot is usually plenty.",
  },
  {
    id: "pumpkin", name: "Pumpkin", kind: "Tender", family: "Cucurbit",
    indoor: null, transplant: null, direct: [1, 2], days: [90, 110],
    note: "Give it space; needs most of the frost-free season.",
  },
  {
    id: "sweet-corn", name: "Sweet corn", kind: "Tender", family: "Grass",
    indoor: null, transplant: null, direct: [1, 2], days: [70, 100],
    note: "Sow in blocks, not single rows, for good pollination.",
  },
  {
    id: "bush-bean", name: "Bush bean", kind: "Tender", family: "Legume",
    indoor: null, transplant: null, direct: [1, 2], days: [50, 65],
    note: "Succession-sow every three weeks for a longer harvest.",
  },
  {
    id: "sunflower", name: "Sunflower", kind: "Tender", family: "Daisy",
    indoor: null, transplant: null, direct: [0, 2], days: [60, 90],
    note: "Sow directly; tall varieties may want a stake.",
  },
  {
    id: "lettuce", name: "Lettuce", kind: "Half-hardy", family: "Daisy",
    indoor: null, transplant: null, direct: [-4, -2], days: [40, 55],
    note: "Tolerates light frost. Bolts in summer heat; shade it then.",
  },
  {
    id: "spinach", name: "Spinach", kind: "Hardy", family: "Amaranth",
    indoor: null, transplant: null, direct: [-4, -2], days: [35, 50],
    note: "Very frost-tolerant; also a good late-summer sowing.",
  },
  {
    id: "radish", name: "Radish", kind: "Hardy", family: "Mustard",
    indoor: null, transplant: null, direct: [-4, -2], days: [25, 35],
    note: "Fast and forgiving; keep the soil evenly moist.",
  },
  {
    id: "carrot", name: "Carrot", kind: "Half-hardy", family: "Carrot",
    indoor: null, transplant: null, direct: [-2, -1], days: [60, 80],
    note: "Sow shallowly in fine soil that has not been freshly manured.",
  },
  {
    id: "pea", name: "Pea", kind: "Hardy", family: "Legume",
    indoor: null, transplant: null, direct: [-4, -2], days: [55, 70],
    note: "Likes cool weather; give it something to climb.",
  },
  {
    id: "kale", name: "Kale", kind: "Hardy", family: "Mustard",
    indoor: [4, 6], transplant: [-2, 0], direct: [-4, -2], days: [50, 70],
    note: "Hardy and sweetened by light frost.",
  },
  {
    id: "broccoli", name: "Broccoli", kind: "Half-hardy", family: "Mustard",
    indoor: [4, 6], transplant: [-2, 0], direct: null, days: [55, 70],
    note: "Spring crop; plant out while nights are still cool.",
  },
  {
    id: "cabbage", name: "Cabbage", kind: "Half-hardy", family: "Mustard",
    indoor: [4, 6], transplant: [-2, 0], direct: null, days: [65, 90],
    note: "Set out before the last frost; net against cabbage butterflies.",
  },
  {
    id: "marigold", name: "Marigold", kind: "Tender", family: "Daisy",
    indoor: [4, 6], transplant: [1, 2], direct: null, days: [50, 70],
    note: "Easy companion flower; deadhead to keep it blooming.",
  },
];

/** The catalog without the private fields, in the order the page shows it. */
export function cropCatalog() {
  return CROPS.map((c) => ({
    id: c.id, name: c.name, kind: c.kind, family: c.family,
    indoorWeeksBefore: c.indoor, transplantWeeksAfter: c.transplant,
    directWeeksAfter: c.direct, daysToHarvest: c.days, note: c.note,
  }));
}

export function findCrop(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function pad2(n) {
  return String(n).padStart(2, "0");
}

/** A local-time midnight Date from a YYYY-MM-DD string. */
export function parseIsoDate(text) {
  const [y, m, d] = String(text).split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** YYYY-MM-DD for a local-time Date. */
export function isoDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

/** "Apr 2" for a month (1-12) and day. */
export function monthDayText(month, day) {
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[month - 1]} ${day}`;
}

/** A Date for a month/day in a given year, at local midnight. */
export function dateInYear(year, month, day) {
  return new Date(year, month - 1, day);
}

/** The month and day for a 1-based day of a non-leap year. */
export function monthDayOfDoy(doy) {
  const date = new Date(2001, 0, doy);
  return { month: date.getMonth() + 1, day: date.getDate() };
}

function percentile(sorted, p) {
  const index = Math.round((sorted.length - 1) * p);
  return sorted[Math.min(sorted.length - 1, Math.max(0, index))];
}

/**
 * Work the frost climatology out of a daily-minimum series.
 *
 * @param {string[]} dates  ISO dates in local time, one per daily value.
 * @param {Array<number|null>} tmin  Daily minimum temperature in degrees Celsius.
 * @param {number} latitude  Degrees; the sign picks the frost season.
 * @return {object} The statistics the page shows and the planner uses.
 */
export function analyseFrost(dates, tmin, latitude) {
  const south = Number(latitude) < 0;
  const byYear = new Map();
  for (let i = 0; i < dates.length; i += 1) {
    const iso = dates[i];
    const value = tmin[i];
    if (typeof iso !== "string" || iso.length < 10 || value === null || value === undefined) continue;
    const year = Number(iso.slice(0, 4));
    const month = Number(iso.slice(5, 7));
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push({ iso, month, value });
  }

  const years = [...byYear.keys()].sort((a, b) => a - b);
  const rows = [];
  for (const year of years) {
    const days = byYear.get(year);
    let lastFrost = null;
    let firstFrost = null;
    if (!south) {
      for (const d of days) if (d.month <= 6 && d.value <= 0) lastFrost = d.iso;
      for (const d of days) if (d.month >= 7 && d.value <= 0) { firstFrost = d.iso; break; }
    } else {
      for (const d of days) if (d.month <= 6 && d.value <= 0) { firstFrost = d.iso; break; }
      for (const d of days) if (d.month >= 7 && d.value <= 0) lastFrost = d.iso;
    }
    rows.push({ year, lastFrost, firstFrost });
  }

  function field(key, label) {
    const values = rows.filter((r) => r[key]).map((r) => {
      const date = parseIsoDate(r[key]);
      const doy = Math.round((date - new Date(date.getFullYear(), 0, 1)) / DAY_MS) + 1;
      return { year: r.year, iso: r[key], doy };
    });
    if (!values.length) return { label, median: null, p10: null, p90: null, years: 0, dates: [] };
    const doys = values.map((v) => v.doy).sort((a, b) => a - b);
    const medianDoy = Math.round(percentile(doys, 0.5));
    const median = monthDayOfDoy(medianDoy);
    const p10 = monthDayOfDoy(percentile(doys, 0.1));
    const p90 = monthDayOfDoy(percentile(doys, 0.9));
    return {
      label,
      median: { ...median, doy: medianDoy, text: monthDayText(median.month, median.day) },
      p10: { ...p10, text: monthDayText(p10.month, p10.day) },
      p90: { ...p90, text: monthDayText(p90.month, p90.day) },
      years: values.length,
      dates: values.map((v) => ({ year: v.year, date: v.iso })),
    };
  }

  const lastFrost = field("lastFrost", south ? "Last frost of the cold season" : "Last spring frost");
  const firstFrost = field("firstFrost", south ? "First frost of the cold season" : "First autumn frost");

  // Frost-free days: north, this year's last frost to this year's first frost.
  // South, this year's last frost (spring, late in the year) to next year's first.
  const frostFree = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    let start = null;
    let end = null;
    if (!south) {
      if (row.lastFrost && row.firstFrost) {
        start = parseIsoDate(row.lastFrost);
        end = parseIsoDate(row.firstFrost);
      }
    } else if (row.lastFrost) {
      const next = rows.find((r) => r.year === row.year + 1);
      if (next && next.firstFrost) {
        start = parseIsoDate(row.lastFrost);
        end = parseIsoDate(next.firstFrost);
      }
    }
    if (start && end && end > start) frostFree.push({ year: row.year, days: Math.round((end - start) / DAY_MS) });
  }
  let frostFreeDays = null;
  if (frostFree.length) {
    const values = frostFree.map((v) => v.days).sort((a, b) => a - b);
    frostFreeDays = { median: percentile(values, 0.5), min: values[0], max: values[values.length - 1], years: values.length };
  }

  return {
    hemisphere: south ? "south" : "north",
    period: { start: dates[0] || null, end: dates[dates.length - 1] || null, years: years.length },
    lastFrost,
    firstFrost,
    frostFreeDays,
    rows,
  };
}

/** The planting calendar for one crop, anchored on the median last frost. */
export function scheduleFor(crop, lastFrost, year) {
  const base = dateInYear(year, lastFrost.median.month, lastFrost.median.day);
  const steps = [];
  const range = (fromDate, weeksMin, weeksMax, label) => {
    const a = addDays(fromDate, Math.round(weeksMin * 7));
    const b = addDays(fromDate, Math.round(weeksMax * 7));
    const first = a <= b ? a : b;
    const last = a <= b ? b : a;
    steps.push({ step: label, from: isoDate(first), to: isoDate(last), text: spanText(first, last) });
    return first;
  };
  if (crop.indoor) range(base, -crop.indoor[1], -crop.indoor[0], "Start indoors");
  let earliest = null;
  if (crop.transplant) earliest = range(base, crop.transplant[0], crop.transplant[1], "Plant out");
  if (crop.direct) {
    const direct = range(base, crop.direct[0], crop.direct[1], "Direct sow");
    if (!earliest || direct < earliest) earliest = direct;
  }
  if (earliest) {
    const a = addDays(earliest, crop.days[0]);
    const b = addDays(earliest, crop.days[1]);
    steps.push({ step: "Harvest from", from: isoDate(a), to: isoDate(b), text: spanText(a, b) });
  }
  return { cropId: crop.id, name: crop.name, year, steps };
}

/** "Mar 14" or "Mar 14 – Mar 28" for a date range. */
export function spanText(a, b) {
  const one = (d) => monthDayText(d.getMonth() + 1, d.getDate());
  if (a.getTime() === b.getTime()) return one(a);
  return `${one(a)} – ${one(b)}`;
}
