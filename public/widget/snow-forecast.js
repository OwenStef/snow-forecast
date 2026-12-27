// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: snowflake;

// Storm Sense: a Home Screen and Lock Screen widget for the free Scriptable app.
// It shows the snow expected over the next 5 days, from https://owenstef.github.io/snow-forecast/

// The widget shows the ski areas you star on Storm Sense and nothing else. LINK is the long random code they are kept under.
// While it is empty the widget makes one up, and a tap on the widget connects it.
const LINK = "";
// Or ski areas by name, the main one first, with commas between them: "Palisades Tahoe, Kirkwood, Alta".
// To show others in a second widget, type them as its Parameter.
const AREA = "";

const SITE = "https://owenstef.github.io/snow-forecast/";
const DAYS = 5, KEEP = 8; // days in a total, and days saved, so that a saved forecast still works for 3 more days
const INK = new Color("#0C2036"), SOFT = new Color("#0C2036", 0.78);

const STARS = "https://firestore.googleapis.com/v1/projects/storm-sense/databases/(default)/documents/widgets/";
const typed = (args.widgetParameter || "").trim();
const family = config.widgetFamily || "medium";
const inches = /[_-]US\b/.test(Device.locale());

// Forecast

const sum = a => a.reduce((x, y) => x + (y ?? 0), 0);
// Names as people type them: no accents, capitals or periods, a hyphen is a space, and Mount is Mt.
const plain = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/&/g, " and ").replace(/[-‐–]/g, " ")
  .replace(/[^a-z0-9 ]/g, "").replace(/\bmount\b/g, "mt").replace(/\bsaint\b/g, "st").replace(/\bsainte\b/g, "ste").replace(/ +/g, " ").trim();
const load = async name => {
  const request = new Request(`${SITE}data/${name}.json`);
  request.timeoutInterval = 15;
  return request.loadJSON();
};

// Finds the ski area for a name, or says that it is only a place ("Utah"), which is no ski area and shows nothing.
const NOISE = ["ski", "resort", "area", "mountain", "mtn", "usa", "us", "the"];
function match(regions, q, names = {}) {
  const all = regions.flatMap(g => g.resorts.map(r => ({ region: g.id, id: r.id, name: plain(r.name), others: (names[r.id] ?? []).map(plain), places: [g.name, g.area, ...g.also ?? []].map(plain) })));
  const place = test => all.some(r => r.places.some(test)), exact = all.find(r => r.name === q);
  if (exact) return exact;
  if (NOISE.includes(q) || place(p => p === q)) return "place";
  const other = all.find(r => r.others.includes(q)); // a town, an old name: "Girdwood" is Alyeska
  if (other) return other;
  const start = q.length > 2 && all.find(r => r.name.startsWith(q));
  if (start) return start;
  if (place(p => ` ${p} `.includes(` ${q} `))) return "place";
  // Every word has to start a word of the ski area's name, or be part of where it is: "Vail CO", "Heavenly Ski Resort"
  const words = q.split(" ").filter(w => !NOISE.includes(w)), starts = (text, w) => ` ${text}`.includes(` ${w}`);
  if (!words.some(w => w.length > 2)) return null;
  return all.find(r => words.some(w => w.length > 2 && starts(r.name, w)) && words.every(w => starts(r.name, w) || r.places.some(p => ` ${p} `.includes(` ${w} `)))) ?? null;
}
// The ski areas typed, in order, and the names that match none
function pick(regions, text, names) {
  const hits = [], lost = [], whole = match(regions, plain(text), names);
  const add = name => {
    const hit = match(regions, plain(name), names);
    if (hit?.id && !hits.some(h => h.id === hit.id)) hits.push(hit);
    return hit;
  };
  if (whole?.id) return { hits: [whole], lost };
  for (const name of text.split(/[,;\/\n]/).map(s => s.replace(/^\s*(and\b|&)/i, "").trim()).filter(plain)) {
    if (add(name)) continue;
    const parts = name.split(/ and | ?& ?/i).filter(plain);
    if (parts.length < 2) lost.push(name);
    else for (const part of parts) if (!add(part)) lost.push(part);
  }
  if (!hits.length && !lost.length) lost.push(text.trim());
  return { hits: hits.slice(0, 12), lost };
}

// One ski area at mid-mountain, averaged over the models as on the website. Each day is 2 halves.
function compact(r) {
  const models = Object.values(r.models ?? {}).map(m => m.mid ?? []);
  const half = Array.from({ length: KEEP * 2 }, (_, i) => {
    if (r.average?.mid) return r.average.mid[i] ?? 0; // the website's own average
    const v = models.map(m => m[i]).filter(x => x != null);
    return v.length ? sum(v) / v.length : 0;
  });
  const range = first => {
    const v = models.map(m => m.slice(first * 2, (first + DAYS) * 2)).filter(m => m.length === DAYS * 2 && m.every(x => x != null)).map(sum);
    return v.length > 1 ? [Math.min(...v), Math.max(...v)] : null;
  };
  return {
    id: r.id, name: r.name,
    snow: Array.from({ length: KEEP }, (_, i) => half[i * 2] + half[i * 2 + 1]),
    ranges: Array.from({ length: KEEP - DAYS + 1 }, (_, i) => range(i)),
  };
}

function codeOf() {
  if (LINK) return LINK;
  const files = FileManager.local(), path = files.joinPath(files.documentsDirectory(), "storm-sense-code.txt");
  if (!files.fileExists(path)) files.writeString(path, UUID.string().toLowerCase().replace(/-/g, ""));
  return files.readString(path);
}
// The stars this widget is connected to, or null when it is not connected yet
async function stars(code) {
  const request = new Request(STARS + code);
  request.timeoutInterval = 15;
  const j = await request.loadJSON(), status = request.response.statusCode;
  if (status === 404 || status === 403) return null;
  if (status !== 200) throw new Error(`Favorites: ${status}`);
  const list = JSON.parse(j.fields?.fav?.stringValue ?? "[]");
  return Array.isArray(list) ? list : [];
}

async function forecast() {
  const files = FileManager.local(), area = typed || AREA || "stars";
  const saved = files.joinPath(files.cacheDirectory(), `storm-${plain(area).replace(/ /g, "-").slice(0, 80)}.json`);
  try {
    // Backcountry spots stay out: the widget has no room for the avalanche danger that belongs beside them
    const regions = (await load("regions")).filter(g => !g.touring);
    // Other names of ski areas matter only for typed ones, and the widget works without them
    const names = plain(typed) || plain(AREA) ? await load("names").catch(() => ({})) : {};
    const named = text => plain(text) ? pick(regions, text, names) : { hits: [], lost: [] };
    let { hits, lost } = named(typed);
    if (!hits.length && (LINK || !plain(AREA))) {
      const code = codeOf(), list = await stars(code), all = regions.flatMap(g => g.resorts.map(r => ({ region: g.id, id: r.id })));
      hits = (list ?? []).map(id => all.find(r => r.id === id)).filter(Boolean).slice(0, 12);
      lost = [];
      if (!hits.length && (list || !plain(AREA))) return { missing: true, linked: !!list, code };
    }
    if (!hits.length) ({ hits, lost } = named(AREA));
    if (!hits.length) return { missing: true, code: codeOf() };
    const loaded = Object.fromEntries(await Promise.all([...new Set(hits.map(h => h.region))].map(async id => [id, await load(id)])));
    const areas = hits.flatMap(h => {
      const d = loaded[h.region], r = d.resorts.find(x => x.id === h.id);
      return r ? [{ ...compact(r), tz: d.tz, start: d.start, made: d.made }] : [];
    });
    const f = { lost, areas };
    files.writeString(saved, JSON.stringify(f));
    return f;
  } catch (e) {
    console.error(e);
    return files.fileExists(saved) ? JSON.parse(files.readString(saved)) : null;
  }
}

// The 5 days from today, by the ski area's own calendar
function view(f) {
  if (!f) return { name: "No forecast yet", note: "Check your connection" };
  const lost = f.lost?.length ? `Not found: ${f.lost[0]}` : null;
  if (f.missing) return { name: f.linked ? "No favorites yet" : "Show your favorites", ask: true, note: "Storm Sense", link: f.linked ? "#regions" : `#widget/${f.code}`, how: f.linked ? "Tap to star ski areas on Storm Sense" : "Tap to connect your stars from Storm Sense" };
  const gone = [];
  const areas = f.areas.map(a => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: a.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const first = Date.parse(a.start + "T12:00Z");
    const off = Math.max(0, Math.round((Date.parse(today + "T12:00Z") - first) / 864e5));
    if (off > KEEP - DAYS) {
      gone.push(a.name);
      return null;
    }
    const days = a.snow.slice(off, off + DAYS).map((snow, i) => ({
      snow, name: new Date(first + (off + i) * 864e5).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short" }),
    }));
    const r = a.ranges[off];
    return { id: a.id, name: a.name, made: a.made, days, total: sum(days.map(d => d.snow)), range: r && `${amount(r[0])} to ${say(r[1])}` };
  }).filter(Boolean);
  if (!areas.length) return { name: "Forecast too old", note: "No new one yet" };
  const hero = areas[0], hours = Math.floor((Date.now() - Date.parse(hero.made)) / 36e5);
  const most = hero.days.reduce((a, d) => d.snow > a.snow ? d : a);
  return {
    ...hero, areas, most: most.snow >= 0.05 ? `Most ${most.name}, ${say(most.snow)}` : "No snow expected",
    alert: hours > 20 ? `${hours < 48 ? hours + " hours" : Math.floor(hours / 24) + " days"} old` : lost ?? (gone.length ? `Too old: ${gone[0]}` : null),
    note: hero.total < 0.05 && !(parseFloat(hero.range?.split(" to ")[1]) > 0) ? "No snow expected" : hero.range ? `Models say ${hero.range}` : "Average of the models",
  };
}

function amount(v) {
  const x = inches ? v : v * 2.54;
  return x < 0.05 ? "0" : x < 0.95 ? x.toFixed(1) : String(Math.round(x));
}
function say(v) {
  return v == null ? "–" : amount(v) + (inches ? "″" : " cm");
}

// Picture

// Widget sizes by the height of the screen in points: [small side, medium width, large height]
function widgetSize() {
  const s = Device.screenSize(), tall = Math.max(s.width, s.height);
  const [side, wide, high] = tall >= 920 ? [170, 364, 382] : tall >= 890 ? [169, 360, 379] : tall >= 870 ? [162, 342, 358] : tall >= 840 ? [158, 338, 354]
    : tall >= 760 ? [155, 329, 345] : tall >= 730 ? [157, 348, 357] : tall >= 660 ? [148, 321, 324] : [141, 292, 311];
  return new Size(family === "small" ? side : wide, family === "large" || family === "extraLarge" ? high : side);
}

// A stake with a mark for each foot (or half metre), standing in snow as deep as the total, beside a pile for each day.
function picture(v, size) {
  const W = size.width, H = size.height, small = family === "small";
  const floor = Math.round(family === "large" || family === "extraLarge" ? 126 : H - 44), top = small ? 46 : 48;
  const column = 29, left = W - 20 - DAYS * column, stake = small ? W - 34 : left - 30, slope = small ? 26 : 44;
  const c = new DrawContext();
  c.size = size;
  c.opaque = true;
  c.respectScreenScale = true;
  c.setFillColor(new Color("#8CC4F5"));
  c.fillRect(new Rect(0, 0, W, H));

  const total = (v.total ?? 0) * (inches ? 1 : 2.54), mark = inches ? 12 : 50;
  const scales = inches ? [24, 48, 72, 96, 144, 288] : [100, 200, 300, 400, 600, 1000];
  const scale = scales.find(s => s >= total * 1.3) ?? scales[scales.length - 1], room = floor - top - 6;
  const level = floor - Math.min(1, total / scale) * room;
  const post = new Path();
  post.addRoundedRect(new Rect(stake - 6, top, 12, floor - top), 3, 3);
  c.addPath(post);
  c.setFillColor(new Color("#C92A1E"));
  c.fillPath();
  c.setFillColor(Color.white());
  for (let y = floor - mark / scale * room; y > top + 4; y -= mark / scale * room) c.fillRect(new Rect(stake - 6, y - 1, 12, 2));

  const p = (x, y) => new Point(x, y), snow = new Path();
  snow.move(p(0, floor));
  snow.addLine(p(stake - slope, floor));
  snow.addCurve(p(stake - 7, level), p(stake - slope * 0.45, floor), p(stake - slope * 0.55, level));
  snow.addLine(p(stake + 7, level));
  snow.addCurve(p(stake + 28, floor), p(stake + 17, level), p(stake + 15, floor));
  const days = small ? [] : v.days ?? [], most = Math.max(inches ? 3 : 2, ...days.map(d => d.snow));
  const heights = days.map(d => d.snow < 0.05 ? 0 : Math.max(3, d.snow / most * (floor - top - 21)));
  heights.forEach((h, i) => {
    if (!h) return;
    const x = left + i * column + 4, w = column - 8, r = Math.min(6, h);
    snow.addLine(p(x, floor));
    snow.addLine(p(x, floor - h + r));
    snow.addQuadCurve(p(x + r, floor - h), p(x, floor - h));
    snow.addLine(p(x + w - r, floor - h));
    snow.addQuadCurve(p(x + w, floor - h + r), p(x + w, floor - h));
    snow.addLine(p(x + w, floor));
  });
  snow.addLine(p(W, floor));
  snow.addLine(p(W, H));
  snow.addLine(p(0, H));
  snow.closeSubpath();
  c.addPath(snow);
  c.setFillColor(new Color("#E4F1FD"));
  c.fillPath();

  c.setTextAlignedCenter();
  days.forEach((d, i) => {
    c.setTextColor(INK);
    c.setFont(Font.semiboldSystemFont(13));
    c.drawTextInRect(amount(d.snow), new Rect(left + i * column - 2, floor - heights[i] - 19, column + 4, 17));
    c.setTextColor(SOFT);
    c.setFont(Font.systemFont(13));
    c.drawTextInRect(d.name, new Rect(left + i * column - 2, floor + 6, column + 4, 17));
  });
  return { image: c.getImage(), floor };
}

// Widgets

function text(to, string, font, color = INK) {
  const t = to.addText(string);
  t.font = font;
  t.textColor = color;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.75;
  return t;
}

function homeScreen(v) {
  const w = new ListWidget(), size = widgetSize(), { image, floor } = picture(v, size);
  const small = family === "small", large = family === "large" || family === "extraLarge";
  w.backgroundImage = image;
  w.setPadding(0, 0, 0, 0);
  const all = w.addStack();
  all.layoutVertically();
  all.size = size;
  all.setPadding(18, 20, 18, 20);

  // The words over the snow end where the floor starts
  const head = all.addStack();
  head.layoutVertically();
  head.size = new Size(size.width - 40, floor - 18);
  text(head, v.name, Font.semiboldSystemFont(15));
  if (v.ask) {
    const t = text(head, v.how, Font.systemFont(15), SOFT);
    t.lineLimit = 3;
  } else if (inches || v.total == null) text(head, say(v.total), Font.boldSystemFont(34));
  else { // a small unit keeps the total clear of the stake
    const row = head.addStack();
    row.bottomAlignContent();
    text(row, amount(v.total), Font.boldSystemFont(small ? 28 : 34));
    text(row, " cm", Font.semiboldSystemFont(15));
  }
  if (!v.ask) text(head, "Next 5 days", Font.systemFont(15), SOFT);
  head.addSpacer();

  const line = all.addStack();
  line.size = new Size(small ? size.width - 40 : size.width - 40 - DAYS * 29 - 6, 28);
  line.centerAlignContent();
  text(line, v.alert ?? (small && v.most ? v.most : v.note), Font.systemFont(13), SOFT);
  line.addSpacer();

  if (large && v.areas?.length > 1) {
    all.addSpacer(10);
    const room = size.height - floor - 28 - 18 - 14 - 18, n = Math.min(v.areas.length, Math.floor(room / 32));
    text(all, n < v.areas.length ? `Your first ${n} of ${v.areas.length} favorites` : "Favorites, next 5 days", Font.semiboldSystemFont(15));
    all.addSpacer(4);
    for (const a of v.areas.slice(0, n)) {
      const row = all.addStack();
      row.size = new Size(size.width - 40, room / n);
      row.centerAlignContent();
      row.url = `${SITE}#${a.id}`;
      text(row, a.name, Font.semiboldSystemFont(15));
      row.addSpacer();
      if (a.range) text(row, a.range, Font.systemFont(15), SOFT);
      const total = row.addStack();
      total.size = new Size(inches ? 46 : 64, 20);
      total.addSpacer();
      text(total, say(a.total), Font.boldSystemFont(15));
    }
  }
  all.addSpacer();
  return w;
}

function lockScreen(v) {
  const w = new ListWidget();
  if (family === "accessoryInline") {
    w.addText(v.total == null ? v.ask ? v.name : "Storm Sense" : `Snow ${say(v.total)} in 5 days`);
  } else if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    for (const [string, font] of [["Snow", Font.systemFont(12)], [say(v.total), Font.boldSystemFont(17)]]) {
      const t = w.addText(string);
      t.font = font;
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.6;
      t.centerAlignText();
    }
  } else {
    const lines = [v.name, v.total == null ? v.note : `${say(v.total)} in 5 days`, v.alert ?? v.most];
    lines.filter(Boolean).forEach((string, i) => {
      const t = w.addText(string);
      t.font = i ? Font.systemFont(15) : Font.semiboldSystemFont(15);
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.75;
    });
  }
  return w;
}

const v = view(await forecast());
const widget = family.startsWith("accessory") ? lockScreen(v) : homeScreen(v);
widget.url = v.id ? `${SITE}#${v.id}` : SITE + (v.link ?? "");
widget.refreshAfterDate = new Date(Date.now() + (v.ask ? 5 : 60) * 6e4);
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
