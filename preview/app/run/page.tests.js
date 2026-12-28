// ../pv/shim-playwright.js
var FAKE = "http://127.0.0.1:8099/";
var HOME = () => new URL("test/", globalThis.__ROOT).href;
var toReal = (u) => u.startsWith(FAKE) ? HOME() + u.slice(FAKE.length) : u;
var toFake = (u) => u.startsWith(HOME()) ? FAKE + u.slice(HOME().length).replace(/^index\.html(?=$|[?#])/, "") : u;
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
globalThis.__pages = [];
var uid = 0;
var glob = (g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\?]/g, "\\$&").replace(/\*\*\/?/g, "").replace(/\*/g, "[^/]*").replace(/\u0001/g, ".*") + "$");
var matches = (m, url) => typeof m === "function" ? m(new URL(url)) : m instanceof RegExp || m?.exec ? new RegExp(m.source, m.flags).test(url) : glob(m).test(url);
var norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
var visible = (e) => {
  const r = e.getBoundingClientRect(), w = e.ownerDocument.defaultView;
  return e.checkVisibility?.({ visibilityProperty: true }) !== false && r.width > 0 && r.height > 0 && w.getComputedStyle(e).visibility !== "hidden";
};
var textOf = (e) => norm(e.nodeName === "INPUT" ? e.value : e.textContent);
var byText = (root, q) => {
  let ok;
  const m = q.match(/^\/(.*)\/([a-z]*)$/s);
  if (m) {
    const r = new RegExp(m[1], m[2]);
    ok = (t) => r.test(t);
  } else {
    const l = norm(q).toLowerCase();
    ok = (t) => t.toLowerCase().includes(l);
  }
  const all = [...root.nodeType === 1 ? [root] : [], ...root.querySelectorAll("*")].filter((e) => !/^(HTML|BODY|SCRIPT|STYLE|HEAD|TITLE|META|LINK)$/.test(e.nodeName) && ok(textOf(e)));
  return all.filter((e) => ![...e.children].some((c) => all.includes(c)));
};
function css(root, sel) {
  if (sel.endsWith(":visible")) return css(root, sel.slice(0, -8)).filter(visible);
  const parts = [];
  sel = sel.replace(/:has-text\("((?:[^"\\]|\\.)*)"\)/g, (_, t) => {
    parts.push(t);
    return `:is([data-__ht${parts.length - 1}])`;
  });
  if (!parts.length) return [...root.querySelectorAll(sel)];
  const doc = root.ownerDocument || root;
  parts.forEach((t, i) => {
    for (const e of doc.querySelectorAll("body *")) if (textOf(e).toLowerCase().includes(norm(t).toLowerCase())) Element.prototype.setAttribute.call(e, "data-__ht" + i, "");
  });
  try {
    return [...root.querySelectorAll(sel)];
  } finally {
    parts.forEach((t, i) => {
      for (const e of doc.querySelectorAll(`[data-__ht${i}]`)) e.removeAttribute("data-__ht" + i);
    });
  }
}
function query(root, sel) {
  let set = [root];
  for (const part of sel.split(/\s*>>\s*/)) {
    if (part.startsWith("nth=")) {
      const n = +part.slice(4);
      set = set.slice(n, n === -1 ? void 0 : n + 1);
      continue;
    }
    set = [...new Set(set.flatMap((r) => part.startsWith("text=") ? byText(r, part.slice(5).replace(/^(["'])(.*)\1$/, "$2")) : css(r, part)))];
  }
  return set;
}
var Locator = class _Locator {
  constructor(page, find) {
    this.page = page;
    this.find = find;
  }
  all() {
    try {
      return this.find();
    } catch (e) {
      if (e.name === "SyntaxError") throw e;
      return [];
    }
  }
  async until(f, what, ms = this.page.limit) {
    const end = performance.now() + ms;
    for (; ; ) {
      let v;
      try {
        v = f(this.all());
      } catch (e) {
        if (e.name === "SyntaxError") throw e;
      }
      if (v) return v;
      if (performance.now() > end) throw Error(`Timeout ${ms}ms: ${what} (${this.name})`);
      await sleep(25);
    }
  }
  locator(sel, o = {}) {
    const q = o.hasText, t = (x) => q == null || (q.exec ? new RegExp(q.source, q.flags).test(textOf(x)) : textOf(x).toLowerCase().includes(norm(q).toLowerCase()));
    const l = new _Locator(this.page, () => this.all().flatMap((r) => query(r, sel)).filter(t));
    l.name = `${this.name ?? ""} ${sel} ${q ?? ""}`;
    return l;
  }
  filter({ hasText: q } = {}) {
    const t = (x) => q?.exec ? new RegExp(q.source, q.flags).test(textOf(x)) : textOf(x).toLowerCase().includes(norm(q).toLowerCase());
    return this.pick((a2) => a2.filter(t), " filter " + q);
  }
  pick(f, n) {
    const l = new _Locator(this.page, () => f(this.all()));
    l.name = this.name + n;
    return l;
  }
  first() {
    return this.pick((a2) => a2.slice(0, 1), " first");
  }
  last() {
    return this.pick((a2) => a2.slice(-1), " last");
  }
  nth(n) {
    return this.pick((a2) => a2.slice(n, n + 1), " nth");
  }
  async waitFor({ state = "visible", timeout } = {}) {
    const f = { visible: (a2) => a2.some(visible), attached: (a2) => a2.length > 0, hidden: (a2) => !a2.some(visible), detached: (a2) => !a2.length }[state];
    await this.until((a2) => f(a2), "waiting for " + state, timeout);
  }
  async count() {
    return this.all().length;
  }
  async one() {
    return this.until((a2) => {
      if (a2.length > 1) throw Object.assign(Error("strict: " + a2.length + " for " + this.name), { name: "SyntaxError" });
      return a2[0];
    }, "element");
  }
  async textContent() {
    return (await this.one()).textContent;
  }
  async allTextContents() {
    return this.all().map((e) => e.textContent);
  }
  async getAttribute(k) {
    return (await this.one()).getAttribute(k);
  }
  async inputValue() {
    return (await this.one()).value;
  }
  async isVisible() {
    return this.all().some(visible);
  }
  async boundingBox() {
    const e = await this.one(), r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  }
  async evaluate(f, a2) {
    const e = await this.one();
    return e.ownerDocument.defaultView.eval("(" + f + ")")(e, a2);
  }
  async evaluateAll(f, a2) {
    return this.page.win.eval("(" + f + ")")(this.all(), a2);
  }
  async scrollIntoViewIfNeeded() {
    (await this.one()).scrollIntoView({ block: "nearest" });
  }
  async target() {
    let why = "";
    return this.until((a2) => {
      if (a2.length > 1) throw Object.assign(Error("strict: " + a2.length + " for " + this.name), { name: "SyntaxError" });
      const e = a2[0];
      if (!e || !visible(e) || e.disabled) {
        why = "not visible";
        return;
      }
      const w = e.ownerDocument.defaultView;
      let r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const hit = () => {
        const h = e.ownerDocument.elementFromPoint(x, y);
        return h && (e === h || e.contains(h) || h.contains(e) && h.closest("label") && e.closest("label") === h.closest("label"));
      };
      if (y < 0 || y > w.innerHeight || x < 0 || x > w.innerWidth || !hit()) {
        for (const b2 of ["nearest", "center", "end", "start"]) {
          e.scrollIntoView({ block: b2, inline: "nearest" });
          r = e.getBoundingClientRect();
          x = r.x + r.width / 2;
          y = r.y + r.height / 2;
          if (hit()) break;
        }
      }
      return hit() ? { e, x, y } : 0;
    }, "click target");
  }
  async click() {
    const { e, x, y } = await this.target();
    await this.page.tap(e, x, y, 1);
    await sleep(15);
  }
  async dblclick(o = {}) {
    const { e, x, y } = await this.target();
    await this.page.tap(e, x, y, 1, o.delay);
    const h = this.page.win.document.elementFromPoint(x, y);
    if (h) await this.page.tap(h.closest("button,a,input") || h, x, y, 2, o.delay);
    await sleep(15);
  }
  async fill(v) {
    const e = await this.one();
    e.focus();
    const p = e.ownerDocument.defaultView;
    Object.getOwnPropertyDescriptor(e.nodeName === "TEXTAREA" ? p.HTMLTextAreaElement.prototype : p.HTMLInputElement.prototype, "value").set.call(e, v);
    e.dispatchEvent(new p.Event("input", { bubbles: true }));
    e.dispatchEvent(new p.Event("change", { bubbles: true }));
    await sleep(5);
  }
  async focus() {
    (await this.one()).focus();
  }
  async press(k) {
    (await this.one()).focus();
    await this.page.keyboard.press(k);
  }
  async selectOption(v) {
    const e = await this.one(), p = e.ownerDocument.defaultView;
    e.value = v?.value ?? v;
    e.dispatchEvent(new p.Event("input", { bubbles: true }));
    e.dispatchEvent(new p.Event("change", { bubbles: true }));
  }
};
var Page = class {
  constructor(context, opt) {
    this.context_ = context;
    this.id = __pages.push(this) - 1;
    this.on_ = {};
    this.limit = 4e3;
    this.routes = [];
    const f = this.frame = document.createElement("iframe");
    f.width = opt.viewport.width;
    f.height = opt.viewport.height;
    f.name = JSON.stringify({ ctx: this.id, user: "t" + context.id + "-" + this.id, share: "t" + context.id });
    f.src = "about:blank";
    document.getElementById("stage").append(f);
    this.keyboard = { press: (k) => this.key(k) };
    this.mouse = { move: (x, y, o = {}) => this.move(x, y, o), down: () => this.ptr("pointerdown"), up: () => this.ptr("pointerup"), click: async (x, y) => {
      await this.move(x, y);
      const e = this.win.document.elementFromPoint(x, y);
      await this.tap(e, x, y, 1);
    } };
    this.clock = { setFixedTime: async (t) => {
      context.time = +new Date(t);
    } };
  }
  get context() {
    const c = this.context_;
    const f = () => c;
    return new Proxy(f, { get: (_, k) => typeof c[k] === "function" ? c[k].bind(c) : c[k], set: (_, k, v) => (c[k] = v, true) });
  }
  get win() {
    return this.frame.contentWindow;
  }
  on(k, f) {
    (this.on_[k] ??= []).push(f);
  }
  error(e) {
    for (const f of this.on_.pageerror ?? []) f({ message: String(e?.message ?? e) });
  }
  setDefaultTimeout(n) {
    this.limit = n;
  }
  async request(real, init, go) {
    const url = toFake(real), q = { url: () => url, method: () => (init.method || "GET").toUpperCase(), postData: () => init.body ?? null, headers: () => Object.fromEntries([...new Headers(init.headers || {})]) };
    for (const f of this.on_.request ?? []) f(q);
    const list2 = [...this.routes].reverse().concat([...this.context_.routes].reverse()).filter((r) => matches(r.m, url));
    const step = async (i) => {
      const r = list2[i];
      if (!r) {
        return go();
      }
      return new Promise((ok, no) => {
        const route = { request: () => q, fulfill: async (o = {}) => {
          let b2 = o.body;
          const h = { ...o.headers };
          if ("json" in o) {
            b2 = JSON.stringify(o.json);
            h["content-type"] = "application/json";
          }
          if (o.contentType) h["content-type"] = o.contentType;
          const s = o.status ?? 200;
          if (b2?.buffer) b2 = new Uint8Array(b2.buffer, b2.byteOffset, b2.byteLength).slice();
          ok(new Response([204, 304].includes(s) ? null : b2 ?? "", { status: s, headers: h }));
        }, abort: async () => no(new TypeError("Failed to fetch")), continue: async () => go().then(ok, no), fallback: async () => step(i + 1).then(ok, no) };
        Promise.resolve(r.f(route, q)).catch(no);
      });
    };
    return step(0);
  }
  async route(m, f) {
    this.routes.push({ m, f });
  }
  async unroute(m) {
    this.routes = this.routes.filter((r) => String(r.m) !== String(m));
  }
  async loaded(go) {
    const f = this.frame, p = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error("page did not load")), 15e3);
      f.addEventListener("load", () => {
        clearTimeout(t);
        ok();
      }, { once: true });
    });
    go();
    await p;
  }
  async goto(u) {
    const real = toReal(u).replace(/\/(?=$|[?#])/, "/index.html");
    let now = "";
    try {
      now = this.win.location.href;
    } catch {
    }
    const a2 = now.split("#"), b2 = real.split("#");
    if (a2[0] === b2[0] && b2.length > 1) {
      if (a2[1] !== b2[1]) this.win.location.hash = "#" + b2[1];
      await sleep(30);
      return;
    }
    await this.loaded(() => {
      if (!now || now === "about:blank") this.win.location.replace(real);
      else this.win.location.href = real;
    });
    await sleep(10);
  }
  async reload() {
    await this.loaded(() => this.win.location.reload());
    await sleep(10);
  }
  async goBack() {
    const doc = this.win.document, f = this.frame;
    let load;
    const p = new Promise((r) => {
      load = r;
      f.addEventListener("load", r, { once: true });
    });
    this.win.history.back();
    await Promise.race([p, sleep(250)]);
    f.removeEventListener("load", load);
    await sleep(20);
  }
  url() {
    return toFake(this.win.location.href);
  }
  locator(sel, o) {
    const root = new Locator(this, () => [this.win.document]);
    root.name = "";
    return root.locator(sel, o);
  }
  getByText(t) {
    return this.locator("text=" + (t.source ? `/${t.source}/${t.flags}` : t));
  }
  getByRole(role, { name, exact } = {}) {
    const l = this.locator({ button: "button,[role=button]", link: "a[href]", heading: "h1,h2,h3" }[role] ?? `[role=${role}]`);
    const n = new Locator(this, () => l.all().filter((e) => {
      const t = norm(e.getAttribute("aria-label") || e.textContent);
      return exact ? t === name : t.toLowerCase().includes(String(name).toLowerCase());
    }));
    n.name = role + " " + name;
    return n;
  }
  click(s) {
    return this.locator(s).first().click();
  }
  dblclick(s, o) {
    return this.locator(s).first().dblclick(o);
  }
  fill(s, v) {
    return this.locator(s).first().fill(v);
  }
  focus(s) {
    return this.locator(s).first().focus();
  }
  press(s, k) {
    return this.locator(s).press(k);
  }
  selectOption(s, v) {
    return this.locator(s).selectOption(v);
  }
  textContent(s) {
    return this.locator(s).first().textContent();
  }
  getAttribute(s, k) {
    return this.locator(s).first().getAttribute(k);
  }
  inputValue(s) {
    return this.locator(s).inputValue();
  }
  isVisible(s) {
    return this.locator(s).isVisible();
  }
  async $$eval(s, f, a2) {
    return this.win.eval("(" + f + ")")(this.locator(s).all(), a2);
  }
  async $eval(s, f, a2) {
    return this.win.eval("(" + f + ")")(await this.locator(s).first().one(), a2);
  }
  async evaluate(f, a2) {
    const v = await this.win.eval(typeof f === "string" ? f : "(" + f + ")" + (typeof f === "function" ? "" : ""))?.call?.(void 0, a2);
    return v === void 0 ? v : v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v;
  }
  async waitForFunction(f, a2) {
    const end = performance.now() + this.limit;
    while (!await this.evaluate(f, a2)) {
      if (performance.now() > end) throw Error("Timeout: waitForFunction");
      await sleep(30);
    }
  }
  waitForTimeout(ms) {
    return sleep(ms);
  }
  fire(type, e, x, y, more = {}) {
    const w = e.ownerDocument.defaultView, C = type.startsWith("pointer") ? w.PointerEvent : w.MouseEvent;
    return e.dispatchEvent(new C(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, buttons: /up|click/.test(type) ? 0 : 1, pointerId: 1, pointerType: "mouse", isPrimary: true, view: w, ...more }));
  }
  async tap(e, x, y, detail, delay = 0) {
    const at = e.ownerDocument.elementFromPoint(x, y) || e, h = e.contains(at) ? at : e;
    this.x = x;
    this.y = y;
    this.fire("pointerdown", h, x, y);
    const go = this.fire("mousedown", h, x, y);
    if (go) {
      const f = h.closest("button,a[href],input,select,textarea,summary,[tabindex]");
      if (f) f.focus({ preventScroll: true });
      else h.ownerDocument.activeElement?.blur?.();
    }
    if (delay) await sleep(delay);
    this.fire("pointerup", h, x, y);
    this.fire("mouseup", h, x, y);
    if (h.isConnected) this.fire("click", h, x, y, { detail, buttons: 0 });
  }
  async move(x, y, { steps = 1 } = {}) {
    const a2 = this.x ?? 0, b2 = this.y ?? 0;
    for (let i = 1; i <= steps; i++) {
      this.x = a2 + (x - a2) * i / steps;
      this.y = b2 + (y - b2) * i / steps;
      const e = this.win.document.elementFromPoint(this.x, this.y) || this.win.document.body;
      this.fire("pointermove", e, this.x, this.y, { buttons: this.held ? 1 : 0 });
      await sleep(16);
    }
  }
  async ptr(t) {
    this.held = t === "pointerdown";
    const e = this.win.document.elementFromPoint(this.x, this.y) || this.win.document.body;
    this.fire(t, e, this.x, this.y);
    await sleep(16);
  }
  async key(k) {
    const d = this.win.document, w = this.win, e = d.activeElement || d.body, shift = k.startsWith("Shift+");
    k = k.replace("Shift+", "");
    if (k === "Space") k = " ";
    const go = e.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, shiftKey: shift }));
    if (go) {
      if (k === "Enter" && e.matches("button,a[href],summary")) e.click();
      else if (k === " " && e.matches("button,summary")) e.click();
      else if (k === "Tab") {
        const L = [...d.querySelectorAll('a[href],button:not(:disabled),input,select,textarea,summary,[tabindex="0"]')].filter(visible), i = L.indexOf(e);
        L[(i + (shift ? -1 : 1) + L.length) % L.length]?.focus();
      }
    }
    e.dispatchEvent(new w.KeyboardEvent("keyup", { key: k, bubbles: true }));
    await sleep(15);
  }
};
var Context = class {
  constructor(o) {
    this.o = o;
    this.id = uid++;
    this.routes = [];
    this.init = [];
    this.pages = [];
    this.at = o.geolocation ? { latitude: o.geolocation.latitude, longitude: o.geolocation.longitude } : null;
  }
  async addInitScript(f, a2) {
    this.init.push([String(f), a2]);
  }
  async route(m, f) {
    this.routes.push({ m, f });
  }
  async newPage() {
    const p = new Page(this, this.o);
    this.pages.push(p);
    return p;
  }
  async close() {
    for (const p of this.pages) p.frame.remove();
    for (const S of [localStorage, sessionStorage]) for (const k of Object.keys(S)) if (k.startsWith("pv:t")) S.removeItem(k);
  }
};
var chromium = { launch: async () => ({ newContext: async (o) => new Context(o ?? { viewport: { width: 390, height: 844 } }), close: async () => {
} }) };
var shim_playwright_default = { chromium };

// ../pv/shim-node.js
var T = [];
var b = [];
var a = [];
var test = (name, o, f) => {
  T.push({ name, skip: o?.skip, f: f ?? o });
};
var shim_node_default = test;
var before = (f) => b.push(f);
var after = (f) => a.push(f);
globalThis.__tests = { T, b, a };
var createRequire = () => (n) => {
  if (n === "playwright") return shim_playwright_default;
  throw Error(n);
};
var createServer = () => {
  const s = { listen: () => s, once: (_, f) => f(), address: () => ({ port: 8099 }), close() {
  }, closeAllConnections() {
  } };
  return s;
};
var readFile = async () => {
  throw Error("no files here");
};
var setTimeout2 = globalThis.setTimeout;
var TB = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1;
  return n >>> 0;
});
var crc32 = (u) => {
  let c = ~0;
  for (const x of u) c = TB[(c ^ x) & 255] ^ c >>> 8;
  return ~c >>> 0;
};
var deflateSync = (u) => {
  const n = u.length, out = [120, 1];
  for (let i = 0; i < n || !i; i += 65535) {
    const p = u.slice(i, i + 65535), l = p.length;
    out.push(i + 65535 >= n ? 1 : 0, l & 255, l >> 8, ~l & 255, ~l >> 8 & 255, ...p);
  }
  let A2 = 1, B = 0;
  for (const x of u) {
    A2 = (A2 + x) % 65521;
    B = (B + A2) % 65521;
  }
  out.push(B >> 8, B & 255, A2 >> 8, A2 & 255);
  return Buffer.from(out);
};

// ../pv/shim-assert.js
var show = (v) => {
  try {
    return JSON.stringify(v)?.slice(0, 300) ?? String(v);
  } catch {
    return String(v);
  }
};
var fail = (m, d) => {
  throw Error((m ? m + ": " : "") + d);
};
var eq = (x, y) => {
  if (Object.is(x, y)) return true;
  if (!x || !y || typeof x !== "object" || typeof y !== "object" || Array.isArray(x) !== Array.isArray(y)) return false;
  const k = Object.keys(x);
  return k.length === Object.keys(y).length && k.every((q) => q in y && eq(x[q], y[q]));
};
var A = { ok: (v, m) => v || fail(m, "not true: " + show(v)), equal: (x, y, m) => Object.is(x, y) || fail(m, show(x) + " is not " + show(y)), notEqual: (x, y, m) => !Object.is(x, y) || fail(m, show(x) + " is the same"), deepEqual: (x, y, m) => eq(x, y) || fail(m, show(x) + " is not " + show(y)), match: (s, r, m) => r.test(s) || fail(m, show(s) + " does not match " + r), doesNotMatch: (s, r, m) => !r.test(s) || fail(m, show(s) + " matches " + r + " at " + show(String(s).match(r)?.[0])) };
var shim_assert_default = A;

// ../snow-forecast/gauges.mjs
var LIST = `
bc-new-england|ammonoosuc-ravine|USC00273535|Gray Knob|4373|-5|6
bc-new-england|braintree-mountain|US1VTOG0010|Braintree 2.8 SW|1611|-5|7
bc-new-england|camels-hump|US1VTCH0007|Huntington 1.1 E|991|-5|7
bc-new-england|camels-hump|US1VTCH0013|Richmond 3.4 SSE|733|-5|7
bc-new-england|camels-hump|USC00435490|Nashville 1 E|755|-5|7
bc-new-england|crescent-ridge-glade|USC00270690|Berlin|920|-5|7
bc-new-england|dutch-hill|US1VTBN0012|Stamford 5.0 NNE|2238|-5|16
bc-new-england|maple-villa-glade|US1NHCR0015|Jackson 3.7 NW|1166|-5|7
bc-new-england|mount-cardigan|US1NHGR0001|Bristol 0.4 SSE|502|-5|7
bc-new-england|oquossoc-glade|USC00177039|Rangeley 2 NW|1780|-5|7
bc-new-england|oquossoc-glade|USC00177037|Rangeley|1530|-5|7
bc-new-england|ski-tow-glade|USC00434748|Lunenburg 2 NNW|1472|-5|7
bc-new-england|ski-tow-glade|US1NHCS0019|Carroll 4.6 NE|1728|-5|7
bc-new-england|ski-tow-glade|USC00276365|Northumberland|1112|-5|8
bc-new-england|west-side-glade|USC00275995|North Conway|522|-5|8
bc-new-england|west-side-glade|US1NHCR0011|North Conway 1.4 SSW|512|-5|7
bc-new-england|willoughby-state-forest|US1VTOL0037|Brownington 4.7 ESE|1467|-5|8
mid-atlantic|beech-mountain|USC00310645|Beech Mountain|5060|-5|7
mid-atlantic|blue-mountain-pa|US1PALH0017|Schnecksville 1.7 ENE|655|-5|8
mid-atlantic|camelback|US1PAMN0016|Mount Pocono 0.7 N|1890|-5|7
mid-atlantic|camelback|USC00368596|East Stroudsburg|471|-5|24
mid-atlantic|massanutten|US1VARH0023|Harrisonburg 9.2 NE|1224|-5|7
mid-atlantic|mountain-creek|US1NJSS0069|Vernon Twp 3.8 WSW|592|-5|7
mid-atlantic|mountain-creek|USC00283706|Highland Lakes 1Sw|1363|-5|5
mid-atlantic|mountain-creek|US1NJSS0007|Hardyston Twp 3.2 SE|1061|-5|7
mid-atlantic|seven-springs|US1PASM0001|Hidden Valley 0.3 ENE|2750|-5|5
mid-atlantic|seven-springs|USC00363928|Hidden Valley|2876|-5|8
mid-atlantic|seven-springs|USC00362183|Donegal 2 NW|1800|-5|7
mid-atlantic|sugar-mountain|USC00313566|Grandfather Mtn Museum|4678|-5|11
mid-atlantic|sugar-mountain|USC00310506|Banner Elk|3730|-5|8
mid-atlantic|sugar-mountain|US1NCWT0080|Blowing Rock 2.4 WNW|3726|-5|8
mid-atlantic|timberline-mountain|USC00462211|Davis 3Se|3735|-5|7
mid-atlantic|timberline-mountain|USC00461397|Canaan Valley #2|3254|-5|7
midwest|afton-alps|US1MNWG0233|Lakeland 0.7 SSW|719|-6|8
midwest|afton-alps|US1WISC0065|Hudson 0.8 NNE|878|-6|8
midwest|afton-alps|US1MNDK0104|Hastings 1.6 NW|856|-6|7
midwest|big-powderhorn|USC00204105|Ironwood #2|1520|-6|7
midwest|big-powderhorn|US1WIIR0009|Hurley 1.0 NE|1492|-6|7
midwest|big-powderhorn|USC00204104|Ironwood|1430|-6|7
midwest|boyne-mountain|USC00202381|East Jordan|587|-5|8
midwest|cascade-mountain|US1WICB0004|Portage 5.7 WSW|816|-6|6
midwest|cascade-mountain|USC00476718|Portage Wwtp|785|-6|7
midwest|crystal-mountain-mi|US1MIBZ0001|Benzonia 5.3 S|805|-5|9
midwest|crystal-mountain-mi|USC00200758|Beulah 7Ssw|773|-5|8
midwest|granite-peak|US1WIMT0024|Wausau 2.4 W|1200|-6|8
midwest|granite-peak|USW00014897|Wausau Asos|1201|-6|24
midwest|granite-peak|USC00478969|Wausau Wsaw Tv|1197|-6|24
midwest|lutsen|US1MNCK0003|Tofte 4.9 NE|927|-6|7
midwest|lutsen|US1MNCK0031|Tofte 0.9 SW|620|-6|7
midwest|marquette-mountain|US1MIMQ0030|Marquette 6.1 SSW|1247|-5|9
midwest|marquette-mountain|US1MIMQ0016|Marquette 0.4 ESE|700|-5|8
midwest|marquette-mountain|USW00014838|Marquette|613|-5|8
midwest|perfect-north-slopes|US1INDR0015|Lawrenceburg 3.1 WNW|831|-5|8
midwest|perfect-north-slopes|US1OHHM0075|Cleves 0.7 NNE|667|-5|7
midwest|spirit-mountain|US1MNSL0348|Duluth 9.6 SW|1155|-6|5
midwest|spirit-mountain|US1MNSL0314|Proctor 0.6 NNE|1316|-6|9
midwest|spirit-mountain|US1WIDG0018|Superior 3.7 WNW|641|-6|8
midwest|terry-peak|US1SDLW0006|Lead 5.5 SSW|5879|-7|7
midwest|terry-peak|USC00394834|Lead|5112|-7|9
midwest|the-highlands|US1MIEM0005|Harbor Springs 0.7 ENE|684|-5|7
midwest|the-highlands|USC00206510|Petoskey Ncmc|748|-5|8
midwest|the-highlands|USC00206507|Petoskey|599|-5|8
midwest|welch-village|US1MNGH0021|Welch 1.8 ENE|971|-6|7
midwest|welch-village|US1MNGH0077|Welch 4.1 SW|895|-6|7
midwest|welch-village|USC00216822|Red Wing Dam 3|683|-6|6
midwest|whitecap-mountains|US1WIIR0003|Pence 0.1 E|1637|-6|7
midwest|whitecap-mountains|US1WIIR0008|Saxon 3.8 W|1011|-6|7
new-england|berkshire-east|US1MAFR0017|Buckland 1.8 ESE|930|-5|8
new-england|berkshire-east|US1MAHS0007|Plainfield 2.2 SW|1388|-5|7
new-england|berkshire-east|US1MAFR0031|Colrain 3.7 WNW|738|-5|7
new-england|dartmouth-skiway|US1VTOG0016|Strafford 2.4 SSE|1022|-5|7
new-england|gunstock|USC00274480|Lakeport 2|500|-5|7
new-england|gunstock|US1NHBK0034|Laconia 2.8 SSE|497|-5|7
new-england|jiminy-peak|US1MABE0036|Cheshire 2.6 N|1136|-5|7
new-england|jiminy-peak|US1MABE0021|Cheshire 0.5 NNW|980|-5|7
new-england|mount-sunapee|US1NHMR0070|New London 0.8 S|1238|-5|5
new-england|mount-sunapee|US1NHMR0063|Sutton Mills 0.1 ENE|745|-5|7
new-england|sugarloaf|USC00174324|Kingfield|598|-5|7
new-england|wachusett|US1MAWR0044|Westminster 0.6 WSW|1064|-5|6
new-england|wachusett|US1MAWR0056|Sterling 4.3 NW|771|-5|7
new-england|wachusett|USC00190190|Ashburnham|1108|-5|7
new-york|bristol-mountain|US1NYON0017|Canandaigua 4.6 S|842|-5|9
new-york|bristol-mountain|US1NYYT0008|Middlesex 3.5 S|940|-5|9
new-york|bristol-mountain|US1NYON0027|Canandaigua 2.6 S|789|-5|7
new-york|gore-mountain|USC00305925|North Creek 5 SE|890|-5|7
new-york|greek-peak|US1NYCR0001|Freetown 1.0 NE|1564|-5|7
new-york|greek-peak|US1NYTM0005|Freeville 1.5 NE|1073|-5|7
new-york|holiday-valley|USC00304808|Little Valley|1625|-5|7
new-york|whiteface|USC00304555|Lake Placid 2 S|1888|-5|7
vermont|burke-mountain|USC00432314|East Haven|1000|-5|7
vermont|burke-mountain|US1VTCL0035|Lyndonville 1.8 N|999|-5|8
vermont|burke-mountain|US1VTCL0018|Wheelock 1.6 S|1159|-5|7
vermont|magic-mountain-vt|US1VTBN0003|Landgrove 1.1 NNE|1809|-5|8
vermont|magic-mountain-vt|USC00436335|Peru|1700|-5|7
vermont|middlebury-snowbowl|USC00437612|South Lincoln|1341|-5|7
vermont|smugglers-notch|USC00434261|Jeffersonville|1163|-5|7
vermont|smugglers-notch|US1VTCH0057|Underhill 3.6 ESE|1107|-5|7
vermont|smugglers-notch|US1VTCH0004|Underhill 4.4 NNE|936|-5|7
vermont|sugarbush|USC00430921|Bristol|533|-5|7
canada-bc|whistler-blackcomb|3A20P|Callaghan Creek|3337|-8|24
canada-bc|revelstoke|2A06P|Mount Revelstoke|6070|-8|24
canada-bc|fernie|2C09Q|Morrissey Ridge|6102|-8|24
canada-bc|silverstar|2F10P|Silver Star Mountain|6037|-8|24
canada-bc|cypress-mountain|3A09P|Palisade Lake|2953|-8|24`;
var GAUGES = LIST.trim().split("\n").map((line) => {
  const [region2, area, id, name, ft, zone2, hour] = line.split("|");
  return { region: region2, area, id, name, elevation: +ft, zone: +zone2, hour: +hour };
});
var EAST = GAUGES.filter((g) => g.id.startsWith("US"));
var BC = GAUGES.filter((g) => !g.id.startsWith("US"));

// ../snow-forecast/places.mjs
var LIST2 = {
  "tahoe|Tahoe|America/Los_Angeles|West coast": `
Palisades Tahoe|39.191|-120.255|6200|9010
Alpine Meadows|39.170|-120.240|6835|8637
Northstar|39.256|-120.129|6330|8610
Heavenly|38.929|-119.907|6255|10067
Kirkwood|38.672|-120.072|7800|9800
Sierra-at-Tahoe|38.795|-120.085|6640|8852
Sugar Bowl|39.295|-120.345|6883|8383
Boreal|39.334|-120.350|7200|7700
Donner Ski Ranch|39.318|-120.331|7031|7781
Soda Springs|39.320|-120.380|6700|7352
Tahoe Donner|39.353|-120.265|6750|7350
Royal Gorge|39.314|-120.388|6772|7559
Truckee|39.328|-120.183|5817|5817
Homewood|39.080|-120.175|6230|7880
Mt. Rose|39.320|-119.890|8260|9700
Diamond Peak|39.247|-119.910|6700|8540`,
  "california|Rest of California|America/Los_Angeles|West coast": `
Mammoth Mountain|37.640|-119.030|7953|11053
June Mountain|37.750|-119.075|7545|10090
Bear Valley|38.480|-120.045|6600|8500
Dodge Ridge|38.190|-119.955|6600|8200
China Peak|37.230|-119.155|7030|8709
Mt. Shasta Ski Park|41.320|-122.205|5500|7536
Big Bear Mountain|34.225|-116.862|7140|8805
Snow Valley|34.222|-117.035|6800|7841
Mountain High|34.372|-117.690|6600|8200`,
  "northwest|Oregon and Washington|America/Los_Angeles|West coast": `
Mt. Bachelor|43.990|-121.685|5700|9065
Mt. Hood Meadows|45.335|-121.672|4523|7300
Timberline|45.325|-121.710|4540|8540
Anthony Lakes|44.955|-118.235|7100|8000
Crystal Mountain|46.930|-121.490|4400|7012
Stevens Pass|47.742|-121.090|4061|5845
Snoqualmie|47.415|-121.420|3000|3865
Alpental|47.437|-121.440|3140|5420
Mt. Baker|48.855|-121.675|3500|5089
White Pass|46.630|-121.395|4500|6500
Mission Ridge|47.285|-120.405|4570|6820
Hoodoo|44.405|-121.870|4668|5703
Willamette Pass|43.600|-122.035|5120|6683
Mt. Ashland|42.080|-122.710|6383|7533
Mt. Hood Skibowl|45.295|-121.770|3500|5027
Mt. Spokane|47.920|-117.105|4200|5889
49 Degrees North|48.305|-117.565|3932|5774
Bluewood|46.080|-117.845|4545|5670`,
  "alaska|Alaska|America/Anchorage|West coast": `
Alyeska|60.965|-149.080|250|2750
Eaglecrest|58.265|-134.530|1130|2750
Arctic Valley|61.250|-149.525|2500|4000`,
  "idaho|Idaho|America/Boise|Rockies and Southwest": `
Bogus Basin|43.767|-116.100|5790|7582
Brundage|45.005|-116.155|5840|7803
Tamarack|44.670|-116.125|4900|7700
Sun Valley|43.665|-114.365|5750|9150
Soldier Mountain|43.485|-114.835|5752|7177
Pomerelle|42.318|-113.608|7762|8762
Schweitzer|48.372|-116.625|3960|6400
Silver Mountain|47.500|-116.120|4100|6300
Lookout Pass|47.455|-115.705|4500|6150
Pebble Creek|42.775|-112.160|6360|8560
Kelly Canyon|43.640|-111.625|5600|6600
Magic Mountain|42.185|-114.285|6500|7240`,
  "utah|Utah|America/Denver|Rockies and Southwest": `
Alta|40.580|-111.635|8530|10550
Snowbird|40.568|-111.655|7760|11000
Brighton|40.592|-111.580|8755|10500
Solitude|40.612|-111.598|7988|10035
Park City|40.645|-111.530|6800|10000
Deer Valley|40.620|-111.488|6570|9570
Snowbasin|41.205|-111.870|6450|9350
Powder Mountain|41.375|-111.770|6900|9422
Brian Head|37.690|-112.835|9600|10970
Sundance|40.385|-111.585|6100|8250
Beaver Mountain|41.965|-111.545|7200|8860
Nordic Valley|41.310|-111.865|5440|6400
Eagle Point|38.320|-112.385|9100|10600`,
  "colorado|Colorado|America/Denver|Rockies and Southwest": `
Vail|39.620|-106.365|8120|11570
Beaver Creek|39.580|-106.518|8100|11440
Breckenridge|39.475|-106.085|9600|12998
Keystone|39.585|-105.940|9280|12408
Copper Mountain|39.480|-106.160|9712|12313
Arapahoe Basin|39.635|-105.872|10520|13050
Loveland|39.680|-105.905|10800|13010
Winter Park|39.870|-105.775|9000|12060
Steamboat|40.460|-106.765|6900|10568
Aspen Snowmass|39.185|-106.955|8104|12510
Aspen Mountain|39.165|-106.820|7945|11212
Crested Butte|38.890|-106.945|9375|12162
Monarch|38.512|-106.340|10790|11952
Telluride|37.920|-107.835|8725|13150
Purgatory|37.625|-107.835|8793|10822
Wolf Creek|37.470|-106.795|10300|11904
Aspen Highlands|39.165|-106.860|8040|11675
Eldora|39.935|-105.590|9200|10600
Ski Cooper|39.362|-106.302|10500|11700
Sunlight|39.390|-107.345|7885|9895
Powderhorn|39.060|-108.155|8200|9850
Silverton Mountain|37.890|-107.665|10400|12300`,
  "rockies|Wyoming and Montana|America/Denver|Rockies and Southwest": `
Jackson Hole|43.595|-110.860|6311|10450
Grand Targhee|43.785|-110.935|7400|9920
Snow King|43.468|-110.760|6237|7808
Big Sky|45.280|-111.430|6800|11166
Bridger Bowl|45.815|-110.920|6100|8700
Whitefish|48.490|-114.355|4464|6817
Red Lodge|45.185|-109.345|7016|9416
Montana Snowbowl|47.030|-113.995|5000|7600
Discovery|46.255|-113.245|6480|8150
Lost Trail|45.690|-113.950|6400|8200
Showdown|46.835|-110.705|6800|8200
Great Divide|46.750|-112.315|5750|7330
Blacktail Mountain|48.010|-114.365|5236|6780
Snowy Range|41.345|-106.185|8798|9663`,
  "southwest|New Mexico and Arizona|America/Denver|Rockies and Southwest": `
Taos Ski Valley|36.580|-105.450|9207|12481
Ski Santa Fe|35.790|-105.790|10350|12075
Angel Fire|36.380|-105.255|8600|10677
Arizona Snowbowl|35.325|-111.700|9200|11500
Red River|36.700|-105.415|8750|10350
Sipapu|36.150|-105.555|8200|9255
Ski Apache|33.400|-105.790|9600|11500
Sunrise Park|33.965|-109.565|9200|11100
Lee Canyon|36.305|-115.680|8510|9370`,
  "midwest|Midwest|America/Chicago|Midwest and East": `
Lutsen|47.665|-90.725|650|1688
Spirit Mountain|46.720|-92.215|610|1310
Afton Alps|44.855|-92.785|690|1060
Welch Village|44.565|-92.735|690|1060
Granite Peak|44.935|-89.685|1242|1942
Cascade Mountain|43.500|-89.515|820|1280
Whitecap Mountains|46.400|-90.395|1295|1750
Big Powderhorn|46.505|-90.100|1200|1822
Mount Bohemia|47.390|-88.015|600|1500
Marquette Mountain|46.510|-87.420|760|1360
Boyne Mountain|45.165|-84.930|620|1150
The Highlands|45.468|-84.925|740|1290
Nub's Nob|45.472|-84.900|900|1338
Crystal Mountain (MI)|44.520|-85.990|757|1132
Terry Peak|44.325|-103.835|5900|7100
Perfect North Slopes|39.150|-84.885|400|800`,
  "vermont|Vermont|America/New_York|Midwest and East": `
Stowe|44.535|-72.795|1559|4395
Jay Peak|44.930|-72.515|1815|3968
Killington|43.620|-72.805|1165|4241
Sugarbush|44.140|-72.895|1483|4083
Mad River Glen|44.190|-72.925|1637|3637
Stratton|43.108|-72.915|1872|3875
Okemo|43.405|-72.730|1144|3344
Smugglers' Notch|44.570|-72.785|1030|3640
Mount Snow|42.970|-72.905|1900|3600
Bolton Valley|44.415|-72.850|2100|3150
Burke Mountain|44.580|-71.905|1210|3267
Pico|43.660|-72.835|2000|3967
Bromley|43.220|-72.935|1950|3284
Magic Mountain (VT)|43.195|-72.775|1350|2850
Middlebury Snowbowl|43.940|-72.960|1720|2720`,
  "new-england|New Hampshire, Maine, Massachusetts|America/New_York|Midwest and East": `
Bretton Woods|44.255|-71.450|1500|3100
Cannon|44.165|-71.705|1900|4080
Loon|44.045|-71.630|950|3050
Sunday River|44.465|-70.875|800|3140
Sugarloaf|45.045|-70.310|1417|4237
Wildcat|44.260|-71.225|1950|4062
Attitash|44.075|-71.235|600|2350
Waterville Valley|43.960|-71.540|1984|4004
Mount Sunapee|43.320|-72.070|1233|2743
Gunstock|43.535|-71.375|920|2267
Saddleback|44.945|-70.520|2120|4120
Wachusett|42.495|-71.888|1006|2006
Jiminy Peak|42.548|-73.285|1230|2380
Berkshire East|42.620|-72.880|660|1840
Dartmouth Skiway|43.787|-72.434|975|1943`,
  "new-york|New York|America/New_York|Midwest and East": `
Whiteface|44.375|-73.885|1220|4650
Gore Mountain|43.680|-74.020|998|3600
Hunter Mountain|42.190|-74.225|1600|3200
Windham|42.290|-74.255|1500|3100
Belleayre|42.140|-74.510|2025|3429
Greek Peak|42.505|-76.150|1148|2100
Holiday Valley|42.262|-78.670|1500|2250
Bristol Mountain|42.745|-77.405|1000|2200`,
  "mid-atlantic|Pennsylvania to North Carolina|America/New_York|Midwest and East": `
Blue Mountain (PA)|40.815|-75.515|460|1600
Camelback|41.050|-75.355|1250|2100
Elk Mountain|41.720|-75.560|1693|2693
Seven Springs|40.020|-79.295|2240|2994
Mountain Creek|41.185|-74.510|440|1480
Wisp|39.555|-79.365|2415|3115
Snowshoe|38.405|-79.995|3348|4848
Timberline Mountain|39.040|-79.400|3268|4268
Massanutten|38.410|-78.754|1750|2925
Wintergreen|37.930|-78.940|2512|3515
Beech Mountain|36.190|-81.880|4675|5506
Sugar Mountain|36.125|-81.870|4100|5300
Cataloochee|35.560|-83.090|4660|5400`,
  "canada-bc|British Columbia|America/Vancouver|Canada": `
Whistler Blackcomb|50.085|-122.930|2140|7494
Revelstoke|50.960|-118.145|1680|7300
Kicking Horse|51.295|-117.075|3900|8033
Fernie|49.460|-115.105|3450|7000
Red Mountain|49.105|-117.845|3887|6807
Big White|49.725|-118.930|4950|7606
Sun Peaks|50.900|-119.895|4117|6824
Whitewater|49.440|-117.150|5400|6700
SilverStar|50.360|-119.060|3780|6280
Panorama|50.455|-116.245|3800|7800
Kimberley|49.685|-116.005|4035|6500
Cypress Mountain|49.400|-123.210|2700|4720
Mount Washington|49.745|-125.305|3600|5215
Apex Mountain|49.385|-119.905|5167|7187`,
  "canada-alberta|Alberta|America/Edmonton|Canada": `
Lake Louise|51.455|-116.125|5400|8650
Banff Sunshine|51.085|-115.775|5440|8954
Mt. Norquay|51.205|-115.605|5350|7000
Nakiska|50.940|-115.170|5003|7415
Marmot Basin|52.800|-118.090|5570|8570
Castle Mountain|49.320|-114.420|4630|7461`,
  "canada-east|Quebec and Ontario|America/Toronto|Canada": `
Mont Tremblant|46.215|-74.575|870|2871
Mont-Sainte-Anne|47.085|-70.930|575|2625
Le Massif|47.280|-70.605|118|2645
Stoneham|47.030|-71.385|695|2075
Mont Sutton|45.090|-72.560|1300|3150
Bromont|45.300|-72.650|590|1854
Owl's Head|45.065|-72.310|700|2480
Blue Mountain (ON)|44.500|-80.315|750|1483`,
  "hokkaido|Hokkaido, Japan|Asia/Tokyo|Japan": `
Niseko United|42.862|140.675|837|3898
Rusutsu|42.745|140.925|1312|3261
Kiroro|43.077|140.992|1706|3871
Furano|43.325|142.345|804|3524
Tomamu|43.065|142.610|1923|3842
Sahoro|43.165|142.790|1345|3379
Asahidake|43.655|142.820|3609|5249
Kamui Ski Links|43.695|142.200|492|2464
Sapporo Teine|43.080|141.195|1115|3356
Sapporo Kokusai|43.080|141.080|2067|3609`,
  "honshu|Honshu, Japan|Asia/Tokyo|Japan": `
Happo-one|36.700|137.820|2493|6007
Hakuba Goryu and 47|36.665|137.830|2520|5394
Tsugaike Kogen|36.760|137.870|2625|5591
Hakuba Cortina|36.787|137.880|2861|4600
Nozawa Onsen|36.915|138.455|1854|5413
Shiga Kogen|36.720|138.495|4396|7569
Madarao|36.855|138.285|2625|4396
Myoko Akakura|36.885|138.165|2254|4892
Lotte Arai|36.985|138.160|1079|4199
Naeba|36.790|138.775|2953|5869
Kagura|36.855|138.760|2034|6053
Gala Yuzawa|36.945|138.790|840|3875
Tanigawadake Tenjindaira|36.825|138.945|2461|4921
Zao Onsen|38.165|140.405|2559|5449
Alts Bandai|37.625|140.040|2405|4206
Geto Kogen|39.210|140.900|2100|3510
Appi Kogen|40.005|140.965|2034|4357
Hakkoda|40.675|140.860|2159|4344`,
  "france|France|Europe/Paris|Europe": `
Chamonix|45.955|6.935|3396|9072
Val Thorens|45.290|6.575|5906|10597
Courchevel|45.395|6.635|3609|8983
M\xE9ribel|45.385|6.560|4593|9685
Val d'Is\xE8re|45.440|6.960|5856|10827
Tignes|45.455|6.895|5085|11339
Les Arcs|45.565|6.815|3937|10584
La Plagne|45.505|6.690|3960|10390
Alpe d'Huez|45.105|6.085|3691|10925
Les Deux Alpes|45.005|6.145|4199|11558
La Grave|45.025|6.285|4823|11594
Serre Chevalier|44.920|6.550|3937|9186
Avoriaz|46.185|6.770|3609|7395
Flaine|46.000|6.690|5249|8136
Meg\xE8ve|45.850|6.640|2789|7720
La Clusaz|45.890|6.450|3445|8153`,
  "switzerland|Switzerland|Europe/Zurich|Europe": `
Zermatt|45.995|7.755|5125|12792
Verbier|46.090|7.255|4429|10925
St. Moritz|46.505|9.815|5814|10030
Davos Klosters|46.825|9.815|2657|9331
Laax|46.840|9.225|3609|9902
Andermatt|46.610|8.610|4738|9715
Engelberg|46.785|8.405|3291|9908
Saas-Fee|46.090|7.910|5906|11722
Grindelwald and Wengen|46.590|7.965|3097|7874
M\xFCrren|46.560|7.860|2612|9744
Arosa Lenzerheide|46.780|9.630|4032|9400
Crans-Montana|46.330|7.480|4954|9603`,
  "austria|Austria and Germany|Europe/Vienna|Europe": `
St. Anton|47.145|10.245|4278|9222
Lech Z\xFCrs|47.200|10.155|4757|8038
Ischgl|46.985|10.320|4462|9423
S\xF6lden|46.965|10.970|4429|10958
Obergurgl|46.865|11.020|5906|10105
Stubai Glacier|46.985|11.120|5561|10531
Mayrhofen|47.165|11.815|2067|8202
Hintertux|47.075|11.670|4921|10663
Kitzb\xFChel|47.420|12.360|2493|6562
Saalbach|47.385|12.640|2723|6877
Kitzsteinhorn|47.205|12.685|2520|9938
Bad Gastein|47.115|13.100|2822|7546
Obertauern|47.250|13.555|5348|7589
Schladming|47.375|13.715|2388|6611
Garmisch-Classic|47.455|11.070|2428|6726
Zugspitze|47.412|10.980|6562|8924`,
  "italy|Italy|Europe/Rome|Europe": `
Cortina d'Ampezzo|46.540|12.095|3993|9278
Val Gardena|46.550|11.765|4055|8261
Alta Badia|46.550|11.880|4344|9114
Kronplatz|46.745|11.950|3192|7464
Arabba|46.480|11.880|4744|10725
Madonna di Campiglio|46.235|10.850|2795|8215
Livigno|46.550|10.120|5958|9177
Bormio|46.440|10.385|3937|9898
Cervinia|45.935|7.655|5000|11417
Courmayeur|45.785|6.935|3953|9039
La Thuile|45.700|6.930|4728|8661
Monterosa|45.875|7.810|3976|10745
Sestriere|44.945|6.875|5046|9150`,
  "spain|Spain and Andorra|Europe/Madrid|Europe": `
Grandvalira|42.565|1.665|5610|8661
Pal Arinsal|42.560|1.470|5085|8323
Ordino Arcal\xEDs|42.635|1.490|6365|8612
Baqueira Beret|42.695|0.960|4921|8563
Formigal|42.785|-0.400|4925|7431
Cerler|42.570|0.550|4921|8629
Sierra Nevada|37.080|-3.385|6890|10827`,
  "scandinavia|Norway and Sweden|Europe/Stockholm|Europe": `
\xC5re|63.420|13.080|1247|4327
S\xE4len|61.170|13.000|1877|2861
Riksgr\xE4nsen|68.420|18.110|1706|2982
Trysil|61.308|12.200|1296|3609
Hemsedal|60.845|8.505|2034|4757
Hafjell|61.240|10.480|640|3474
Voss|60.645|6.380|932|3163
Narvik|68.430|17.460|427|3301`,
  // Backcountry touring spots: trailhead and the top of the usual terrain. Keep these last, and keep commas out of
  // the names, because the widgets look places up by name in this order and split lists at commas.
  "bc-california|California and Nevada backcountry|America/Los_Angeles|Backcountry": `
Donner Pass|39.310|-120.325|7050|8250
Castle Peak|39.362|-120.350|7200|9100
Tamarack Peak|39.317|-119.920|8600|9900
Mount Tallac|38.906|-120.099|6400|9735
Carson Pass|38.690|-119.985|8570|9580
Ebbetts Pass|38.545|-119.811|7100|9000
Sonora Pass|38.320|-119.600|8500|11400
Matterhorn Peak|38.110|-119.385|7100|12200
Tioga Pass|37.930|-119.230|9000|12000
Mammoth Lakes Basin|37.590|-119.000|8900|11600
Rock Creek|37.445|-118.745|8900|12500
Bishop Creek|37.180|-118.560|8500|12500
Mount Shasta Avalanche Gulch|41.370|-122.215|6950|10400
Lassen Peak|40.480|-121.505|6700|10400
Jakes Peak|38.975|-120.120|6300|9180
Echo Peak|38.850|-120.070|7000|8900
Virginia Lakes|38.045|-119.270|9300|12000
Lamoille Canyon|40.600|-115.375|7400|10800
Convict Lake|37.575|-118.856|7620|12241
June Lake|37.758|-119.107|7545|10909
Waterhouse Peak|38.782|-119.955|7740|9497
Onion Valley|36.760|-118.351|9200|13589
Mount Baldy|34.277|-117.639|6000|10064`,
  "bc-northwest|Oregon and Washington backcountry|America/Los_Angeles|Backcountry": `
Artist Point|48.850|-121.692|4200|5500
Washington Pass|48.525|-120.650|5000|7500
Skyline Lake|47.755|-121.090|4060|5500
Commonwealth Basin|47.440|-121.405|3000|5900
Blewett Pass|47.335|-120.578|4100|6000
Mount Rainier Paradise|46.800|-121.730|5400|10000
Mount St. Helens|46.180|-122.190|2700|8300
Hurricane Ridge|47.970|-123.500|5200|5750
Mount Hood South Side|45.355|-121.710|5900|9300
Tumalo Mountain|44.022|-121.665|6350|7775
Crater Lake Rim|42.910|-122.145|7100|8000
McCully Basin|45.255|-117.140|5600|9000
Broken Top|44.080|-121.700|6300|9000
Mount Bailey|43.155|-122.220|5300|8300
Mount Adams South Climb|46.165|-121.497|5600|11500
Bullion Basin|46.935|-121.465|4400|6479
Tilly Jane|45.407|-121.625|3819|5700
Anthony Lakes Backcountry|44.953|-118.232|7100|8646
Santiam Pass|44.434|-121.844|4817|7844
Mount Thielsen|43.150|-122.096|5300|9182
Chinook Pass|46.870|-121.512|5430|6452
Alpental Valley|47.445|-121.423|3100|4400`,
  "bc-idaho|Idaho backcountry|America/Boise|Backcountry": `
Mores Creek Summit|43.932|-115.666|6100|8100
Banner Summit|44.305|-115.235|7050|8700
Redfish Lake|44.110|-114.960|6550|10000
Galena Summit|43.871|-114.713|8000|10000
Smoky Mountains|43.760|-114.570|6800|9500
Lick Creek Summit|45.030|-115.930|6000|8500
Saint Regis Basin|47.435|-115.720|4700|6300
Roman Nose|48.630|-116.590|4000|7200`,
  "bc-utah|Utah backcountry|America/Denver|Backcountry": `
Tony Grove|41.895|-111.645|6300|9900
Ben Lomond|41.363|-111.955|6000|9700
Butler Fork|40.650|-111.660|7100|9800
Cardiff Pass|40.597|-111.652|8600|10400
White Pine Canyon|40.550|-111.685|7700|11000
Timpanogos|40.395|-111.625|6900|11000
Wolf Creek Pass (UT)|40.485|-111.035|8500|9900
Trial Lake|40.680|-110.950|8900|11000
Fairview Canyon|39.670|-111.320|8700|9900
La Sal Mountains|38.455|-109.255|9600|12000
Franklin Basin|41.940|-111.590|6700|9000
Grizzly Gulch|40.598|-111.620|8700|10500
Days Fork|40.620|-111.635|7400|10400
Abajo Mountains|37.840|-109.465|8500|11300
Mill Creek Canyon|40.686|-111.698|6161|10246`,
  "bc-colorado|Colorado and Southwest backcountry|America/Denver|Backcountry": `
Cameron Pass|40.520|-105.893|10280|12500
Buffalo Pass|40.545|-106.685|8600|10500
Rabbit Ears Pass|40.385|-106.610|9400|10500
Hidden Valley (CO)|40.395|-105.655|9400|12000
Brainard Lake|40.080|-105.580|10000|12500
Berthoud Pass|39.798|-105.777|11300|12500
Loveland Pass|39.664|-105.879|11000|12900
Vail Pass|39.530|-106.215|10600|12000
Hoosier Pass|39.360|-106.065|10900|13300
Ashcroft|39.050|-106.800|9500|13000
Marble|39.090|-107.190|8000|11500
Washington Gulch|38.950|-107.020|9500|12300
Red Mountain Pass|37.899|-107.712|11000|13000
Coal Bank Pass|37.700|-107.778|10600|12500
Lizard Head Pass|37.810|-107.910|10200|12500
Williams Lake (Taos)|36.565|-105.430|10200|12500
Jones Pass|39.775|-105.880|10400|12700
Kebler Pass|38.850|-107.100|9000|11500
Mayflower Gulch|39.425|-106.160|10950|12500
Saint Marys Glacier|39.835|-105.645|10400|11700
Molas Pass|37.740|-107.698|10900|12500
San Francisco Peaks|35.335|-111.670|9300|12300
Wolf Creek Pass (CO)|37.491|-106.810|10857|11820
Monarch Pass|38.496|-106.322|11312|11898
Bear Lake|40.311|-105.669|9450|12324
East Portal|39.877|-105.667|9200|13294
Quandary Peak|39.392|-106.084|10884|14271
Santa Fe Baldy|35.814|-105.780|10350|12622
Tennessee Pass|39.365|-106.363|10424|13209
Buffalo Mountain|39.618|-106.127|9720|12781
Ophir|37.857|-107.831|9725|12421
Grand Mesa|39.069|-108.090|9497|10500
Guanella Pass|39.596|-105.693|10867|14060
Independence Pass|39.094|-106.571|12095|13198
Snodgrass Mountain|38.929|-106.979|9491|11145`,
  "bc-rockies|Wyoming and Montana backcountry|America/Denver|Backcountry": `
Teton Pass|43.497|-110.955|7700|10000
Grand Teton National Park|43.690|-110.790|6700|10500
Togwotee Pass|43.752|-110.069|9000|11000
Snowy Range Pass|41.345|-106.300|9800|11800
Cooke City|45.025|-109.930|7600|10500
Bacon Rind|44.965|-111.110|7000|9500
Lionhead|44.730|-111.320|7000|9800
Beehive Basin|45.335|-111.390|7900|10700
Hyalite Canyon|45.440|-110.960|7000|10000
Marias Pass|48.300|-113.400|5200|7500
Jewel Basin|48.160|-113.950|4500|7400
Lolo Pass|46.635|-114.580|5200|6500
Battle Pass|41.155|-106.975|9000|10500
Powder River Pass|44.150|-107.080|9000|10400
Ross Peak Meadows|45.852|-110.929|6244|9004
Mount Ellis|45.592|-110.939|5480|8331
Teton Canyon|43.751|-110.882|7000|11106
Lost Trail Pass|45.706|-113.966|7014|8460
Gash Point|46.424|-114.296|5796|8886`,
  "bc-alaska|Alaska backcountry|America/Anchorage|Backcountry": `
Turnagain Pass|60.780|-149.210|1000|3500
Hatcher Pass|61.775|-149.300|3000|4900
Thompson Pass|61.135|-145.730|2600|5000
Summit Lake (AK)|60.630|-149.500|1300|4000
Arctic Valley Backcountry|61.250|-149.525|2500|4101`,
  "bc-new-england|Northeast backcountry|America/New_York|Backcountry": `
Tuckerman Ravine|44.262|-71.297|2030|5100
Gulf of Slides|44.245|-71.285|2030|4900
Baldface Glade|44.236|-71.055|500|3000
Maple Villa Glade|44.105|-71.118|500|2200
West Side Glade|44.085|-71.205|600|1200
Cooley-Jericho Glade|44.168|-71.813|1200|2600
Crescent Ridge Glade|44.400|-71.298|1800|3200
Ski Tow Glade|44.453|-71.573|1300|2050
The Pike Glades|44.005|-71.973|700|2050
Black and White Glade|44.580|-70.637|700|2300
Oquossoc Glade|44.944|-70.778|1500|2440
Doublehead|44.168|-71.131|1500|3050
Mount Cardigan|43.650|-71.914|1400|3150
Mount Moosilauke|44.024|-71.831|2450|4800
Katahdin Chimney Pond|45.915|-68.905|1500|4500
Brandon Gap|43.835|-72.960|1800|3300
Braintree Mountain|43.952|-72.775|1290|3030
Dutch Hill|42.812|-73.004|1940|2600
Willoughby State Forest|44.713|-72.060|1300|2650
Camels Hump|44.320|-72.886|1500|4080
Thunderbolt Trail|42.638|-73.158|1200|3490
Mount Marcy|44.113|-73.924|2180|5340
Wright Peak|44.152|-73.980|2180|4580
Bolton Valley Backcountry|44.433|-72.855|2100|3690
Mount Mansfield West Side|44.537|-72.824|2246|4393
Ammonoosuc Ravine|44.263|-71.340|2492|5000`
};
var slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/'/g, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
var WEST = ["tahoe", "california", "northwest", "idaho", "utah", "colorado", "rockies", "southwest"];
var SCALE = { alaska: 0.7, "bc-alaska": 0.7 };
var WESTERN = {
  ecmwf_ifs025: [0.7, 0.5],
  ecmwf_aifs025_single: [1, 1.8],
  gfs_global: [0.8, 0.7],
  ncep_nbm_conus: [2.5, 2],
  gfs_hrrr: [1.7, 1],
  icon_global: [1, 1.1],
  gem_global: [0.7, 0.8],
  ukmo_global_deterministic_10km: [1.7, 1.8],
  meteofrance_arpege_world: [0.6, 0.5],
  jma_gsm: [0.4, 0.2],
  cma_grapes_global: [0.1, 0.4]
};
var WEIGHTS = {
  west: WESTERN,
  "canada-bc": {
    ecmwf_ifs025: [0.3],
    ecmwf_aifs025_single: [0.3],
    gfs_global: [0.7],
    ncep_nbm_conus: [3.6],
    gfs_hrrr: [2],
    icon_global: [0.5],
    gem_global: [0.4],
    ukmo_global_deterministic_10km: [1],
    meteofrance_arpege_world: [1.3],
    jma_gsm: [0.4],
    cma_grapes_global: [0.5]
  },
  alaska: Object.fromEntries(Object.entries(WESTERN).map(([id, [first]]) => [id, [first]]))
};
var GBA = "Granite Backcountry Alliance";
var gba = "https://granitebackcountryalliance.org/";
var CTA = "Catamount Trail Association";
var cta = "https://catamounttrail.org/bc-zones/bc-zones/";
var GUIDES = {
  "tuckerman-ravine": ["Mount Washington Avalanche Center", "https://www.mountwashingtonavalanchecenter.org/"],
  "gulf-of-slides": ["Mount Washington Avalanche Center", "https://www.mountwashingtonavalanchecenter.org/"],
  "baldface-glade": [GBA, gba + "baldface"],
  "maple-villa-glade": [GBA, gba + "bartlett-mountain"],
  "west-side-glade": [GBA, gba + "westsideglade"],
  "cooley-jericho-glade": [GBA, gba + "cooleyjericho-glade"],
  "crescent-ridge-glade": ["Trail Finder", "https://www.trailfinder.info/trails/trail/crescent-ridge-glade"],
  "ski-tow-glade": [GBA, gba + "ski-tow-glade"],
  "the-pike-glades": [GBA, gba + "the-pike-glades"],
  "black-and-white-glade": [GBA, gba + "black-white-glade"],
  "oquossoc-glade": ["High Peaks Alliance", "https://highpeaksalliance.org/blog/oquossoc-glade-is-ready-for-snow/"],
  "brandon-gap": [CTA, cta + "brandon-gap-rasta/"],
  "braintree-mountain": [CTA, cta + "braintree-mountain-forest-rasta/"],
  "dutch-hill": [CTA, cta + "dutch-hill-recreation-area-dhash/"],
  "willoughby-state-forest": [CTA, cta + "willoughby-state-forest-nekbc/"]
};
var REGIONS = Object.entries(LIST2).map(([key, text]) => {
  const [id, name, tz, area] = key.split("|");
  const abroad2 = area === "Japan" || area === "Europe", touring = area === "Backcountry";
  const west = WEST.includes(id) || touring && !["bc-alaska", "bc-new-england"].includes(id);
  return { id, name, tz, area, abroad: abroad2, touring, scale: SCALE[id] ?? 1, west, weights: west ? "west" : id === "bc-alaska" ? "alaska" : WEIGHTS[id] ? id : null, every: WEST.includes(id) ? 3 : abroad2 || touring ? 12 : 6, resorts: text.trim().split("\n").map((line) => {
    const [n, ...v] = line.split("|"), [lat, lon, base2, summit] = v.map(Number);
    return { id: slug(n), name: n, lat, lon, base: base2, mid: Math.round((base2 + summit) / 2), summit };
  }) };
});
var ALSO = {
  tahoe: ["Lake Tahoe", "Nevada", "Reno", "South Lake Tahoe"],
  california: ["California", "CA", "Southern California", "Los Angeles"],
  northwest: ["Oregon", "Washington", "OR", "WA", "Pacific Northwest", "PNW", "Seattle", "Portland", "Bend"],
  alaska: ["AK", "Anchorage"],
  idaho: ["ID", "Boise"],
  utah: ["UT", "Salt Lake City", "Salt Lake"],
  colorado: ["CO", "Denver"],
  rockies: ["Wyoming", "Montana", "WY", "MT", "Bozeman"],
  southwest: ["New Mexico", "Arizona", "NM", "AZ", "Nevada", "Las Vegas", "Flagstaff"],
  midwest: ["Minnesota", "Wisconsin", "Michigan", "MN", "WI", "MI", "South Dakota", "Indiana"],
  vermont: ["VT"],
  "new-england": ["New England", "New Hampshire", "Maine", "Massachusetts", "NH", "ME", "MA", "Boston"],
  "new-york": ["NY", "Lake Placid"],
  "bc-new-england": ["New England backcountry", "New York backcountry", "New Hampshire", "Vermont", "Maine", "Adirondacks", "White Mountains", "NH", "VT", "ME"],
  "mid-atlantic": ["Mid-Atlantic", "Pennsylvania", "North Carolina", "West Virginia", "Maryland", "New Jersey", "Virginia", "PA", "NC", "WV", "MD", "NJ", "VA", "Poconos"],
  "canada-bc": ["BC", "Vancouver"],
  "canada-alberta": ["AB", "Calgary"],
  "canada-east": ["Quebec", "Ontario", "QC", "ON", "Montreal", "Toronto"],
  hokkaido: ["Japan", "Sapporo"],
  honshu: ["Japan", "Nagano", "Niigata", "Tokyo"],
  france: ["French Alps", "Alps"],
  switzerland: ["Swiss Alps", "Alps"],
  austria: ["Germany", "Tyrol", "Innsbruck", "Alps"],
  italy: ["Dolomites", "Alps"],
  spain: ["Pyrenees", "Barcelona"],
  scandinavia: ["Scandinavia"]
};
var MODELS = [
  ["ecmwf_ifs025", "ECMWF", "European Centre"],
  ["ecmwf_aifs025_single", "ECMWF AI", "European Centre, AI model"],
  ["gfs_global", "GFS", "NOAA, US global"],
  ["ncep_nbm_conus", "NBM", "NOAA, blend of models"],
  ["gfs_hrrr", "HRRR", "NOAA, short range, 3 km"],
  ["icon_global", "ICON", "Germany"],
  ["gem_global", "GEM", "Canada"],
  ["ukmo_global_deterministic_10km", "UK Met", "United Kingdom"],
  ["meteofrance_arpege_world", "ARPEGE", "France"],
  ["jma_gsm", "JMA", "Japan"],
  ["cma_grapes_global", "CMA", "China"]
].map(([id, name, by]) => ({ id, name, by }));

// ../snow-forecast/own.mjs
var HOUR = 36e5;
var STALE = 15 * HOUR;

// ../snow-forecast/public/extras.js
(() => {
  const ELEVS = ["base", "mid", "summit"], DAY = 864e5, HOUR2 = 36e5;
  const plus = (date, n) => new Date(Date.parse(date + "T12:00Z") + n * DAY).toISOString().slice(0, 10);
  const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
  function advance(d, now = Date.now()) {
    const today = new Date(now).toLocaleDateString("en-CA", { timeZone: d.tz }), off = gap(d.start, today);
    if (!(off > 0)) return false;
    const cut = (o) => {
      for (const k in o) if (Array.isArray(o[k])) o[k] = o[k].slice(off * 2);
    };
    for (const r of d.resorts) {
      cut(r.blend);
      cut(r.wx);
      Object.values(r.models).forEach(cut);
      if (r.nws) r.nws.snow = r.nws.snow.slice(off * 2);
    }
    d.start = today;
    return true;
  }
  const norm2 = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/&/g, " and ").replace(/[-‐–]/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").replace(/\bmount\b/g, "mt").replace(/\bsaint\b/g, "st").replace(/\bsainte\b/g, "ste").replace(/ +/g, " ").trim();
  function slips(a2, b2) {
    if (Math.abs(a2.length - b2.length) > 2) return 9;
    let row = Array.from({ length: b2.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a2.length; i++) row = row.reduce((out, up, j) => [...out, j ? Math.min(up + 1, out[j - 1] + 1, row[j - 1] + (a2[i - 1] !== b2[j - 1])) : i], []);
    return row[b2.length];
  }
  const CLOSE = {
    "donner summit": ["sugar-bowl", "boreal", "donner-ski-ranch", "soda-springs", "donner-pass", "castle-peak"],
    "tahoe city": ["palisades-tahoe", "alpine-meadows", "homewood", "jakes-peak"],
    "olympic valley": ["palisades-tahoe"],
    "echo summit": ["sierra-at-tahoe", "echo-peak", "waterhouse-peak"],
    "incline village": ["diamond-peak", "mt-rose", "tamarack-peak"],
    stateline: ["heavenly"],
    "mammoth lakes": ["mammoth-mountain", "mammoth-lakes-basin"],
    "mt shasta": ["mt-shasta-ski-park", "mount-shasta-avalanche-gulch"],
    "snoqualmie pass": ["snoqualmie", "alpental", "commonwealth-basin", "alpental-valley"],
    leavenworth: ["stevens-pass", "skyline-lake"],
    wenatchee: ["mission-ridge"],
    bellingham: ["mt-baker", "artist-point"],
    "government camp": ["timberline", "mt-hood-skibowl", "mt-hood-meadows", "mount-hood-south-side"],
    "mt hood": ["timberline", "mt-hood-meadows", "mt-hood-skibowl", "mount-hood-south-side", "tilly-jane"],
    "crater lake": ["crater-lake-rim"],
    "west yellowstone": ["lionhead", "bacon-rind", "big-sky"],
    "island park": ["lionhead"],
    ketchum: ["sun-valley", "galena-summit"],
    mccall: ["brundage", "tamarack", "lick-creek-summit"],
    sandpoint: ["schweitzer", "roman-nose"],
    kellogg: ["silver-mountain"],
    stanley: ["banner-summit", "redfish-lake"],
    "idaho city": ["mores-creek-summit"],
    driggs: ["grand-targhee", "teton-canyon"],
    victor: ["teton-pass", "grand-targhee"],
    jackson: ["jackson-hole", "snow-king", "teton-pass"],
    kalispell: ["whitefish", "blacktail-mountain", "jewel-basin"],
    missoula: ["montana-snowbowl", "discovery", "lolo-pass"],
    "cottonwood canyon": ["alta", "snowbird", "brighton", "solitude"],
    "little cottonwood": ["alta", "snowbird", "white-pine-canyon", "grizzly-gulch"],
    "big cottonwood": ["brighton", "solitude", "butler-fork", "days-fork"],
    ogden: ["snowbasin", "powder-mountain", "nordic-valley", "ben-lomond"],
    logan: ["beaver-mountain", "tony-grove", "franklin-basin"],
    provo: ["sundance", "timpanogos"],
    frisco: ["copper-mountain", "keystone", "breckenridge"],
    silverthorne: ["keystone", "copper-mountain", "breckenridge", "arapahoe-basin"],
    dillon: ["keystone", "arapahoe-basin", "breckenridge"],
    "glenwood springs": ["sunlight"],
    durango: ["purgatory"],
    "pagosa springs": ["wolf-creek", "wolf-creek-pass-co"],
    gunnison: ["crested-butte", "monarch"],
    salida: ["monarch"],
    "grand junction": ["powderhorn"],
    leadville: ["ski-cooper", "copper-mountain"],
    hakuba: ["happo-one", "hakuba-goryu-and", "tsugaike-kogen", "hakuba-cortina"]
  };
  const NAMES2 = {
    "palisades-tahoe": ["Olympic Valley", "KT-22", "Squaw Valley USA", "Squaw Alpine", "Squaw Valley Alpine Meadows", "Squaw Vally"],
    northstar: ["Northstar California", "Northstar at Tahoe"],
    heavenly: ["Stateline NV", "Heavenly Valley"],
    "sierra-at-tahoe": ["Twin Bridges CA", "Sierra Ski Ranch"],
    boreal: ["Woodward Tahoe"],
    homewood: ["Tahoma"],
    "mt-rose": ["Slide Mountain"],
    "diamond-peak": ["Incline Village", "Ski Incline"],
    "mammoth-mountain": ["Mammoth Lakes", "Mammoth Mt"],
    "june-mountain": ["June Mt"],
    "bear-valley": ["Arnold CA"],
    "dodge-ridge": ["Pinecrest", "Twain Harte", "Long Barn", "Sonora CA"],
    "china-peak": ["Huntington Lake", "Shaver Lake", "Sierra Summit"],
    "mt-shasta-ski-park": ["McCloud", "Dunsmuir", "Weed CA", "Mt Shata"],
    "big-bear-mountain": ["Big Bear Lake", "Big Bear City", "Snow Summit", "Goldmine"],
    "snow-valley": ["Running Springs", "Lake Arrowhead", "Green Valley Lake", "Arrowbear Lake"],
    "mountain-high": ["Wrightwood", "Holiday Hill", "Ski Sunrise"],
    "mt-bachelor": ["Sunriver", "Bachelor Butte"],
    "mt-hood-meadows": ["Parkdale", "Hood River"],
    timberline: ["Timberline Lodge"],
    "anthony-lakes": ["North Powder", "Baker City", "La Grande", "Haines OR"],
    "crystal-mountain": ["Greenwater", "Enumclaw"],
    "stevens-pass": ["Skykomish", "Leavenworth"],
    snoqualmie: ["Hyak", "Snoqualmie Pass", "Summit at Snoqualmie", "Summit West", "Summit Central", "Summit East", "Ski Acres"],
    "mt-baker": ["Glacier WA", "Maple Falls", "Bellingham", "Heather Meadows"],
    "white-pass": ["Packwood", "Naches"],
    "mission-ridge": ["Wenatchee"],
    hoodoo: ["Sisters", "Camp Sherman", "Hoodoo Butte"],
    "willamette-pass": ["Oakridge", "Crescent Lake", "Odell Lake"],
    "mt-ashland": ["Medford"],
    "mt-hood-skibowl": ["Government Camp", "Multorpor"],
    "mt-spokane": ["Mead WA"],
    "degrees-north": ["Chewelah"],
    bluewood: ["Dayton WA", "Walla Walla"],
    alyeska: ["Girdwood"],
    eaglecrest: ["Juneau", "Douglas AK"],
    "arctic-valley": ["Eagle River AK", "Alpenglow"],
    brundage: ["McCall", "New Meadows"],
    tamarack: ["Donnelly"],
    "sun-valley": ["Ketchum", "Hailey", "Bald Mountain", "Dollar Mountain"],
    "soldier-mountain": ["Fairfield ID"],
    pomerelle: ["Albion ID", "Burley"],
    schweitzer: ["Sandpoint", "Ponderay"],
    "silver-mountain": ["Kellogg", "Wardner", "Jackass Ski Bowl", "Silverhorn"],
    "lookout-pass": ["Mullan"],
    "pebble-creek": ["Inkom", "Pocatello"],
    "kelly-canyon": ["Ririe", "Idaho Falls", "Rexburg"],
    "magic-mountain": ["Twin Falls", "Hansen ID"],
    snowbird: ["Hidden Peak"],
    "park-city": ["Kimball Junction", "Snyderville", "PCMR", "The Canyons", "Canyons Resort", "Park City West", "ParkWest"],
    "deer-valley": ["Heber City", "Heber"],
    "powder-mountain": ["PowMow", "Pow Mow"],
    "brian-head": ["Parowan", "Cedar City"],
    sundance: ["Provo", "Orem", "Timp Haven"],
    "beaver-mountain": ["Garden City UT", "Logan UT"],
    "nordic-valley": ["Liberty UT", "Wolf Creek Utah"],
    "eagle-point": ["Beaver UT", "Elk Meadows", "Mt Holly"],
    "beaver-creek": ["Avon CO", "Edwards CO"],
    breckenridge: ["Blue River"],
    keystone: ["Montezuma"],
    loveland: ["Silver Plume", "Georgetown CO", "Eisenhower Tunnel"],
    "winter-park": ["Fraser", "Granby CO", "Tabernash", "Mary Jane"],
    steamboat: ["Steamboat Springs", "Mount Werner", "Howelsen Hill"],
    "aspen-snowmass": ["Snowmass Village", "Basalt"],
    "aspen-mountain": ["Ajax"],
    "crested-butte": ["Mount Crested Butte", "Gunnison"],
    monarch: ["Salida", "Poncha Springs", "Garfield CO"],
    telluride: ["Mountain Village"],
    purgatory: ["Durango", "Hermosa", "Durango Mountain Resort"],
    "wolf-creek": ["Pagosa Springs", "South Fork CO"],
    "aspen-highlands": ["Highland Bowl"],
    eldora: ["Nederland", "Boulder CO", "Lake Eldora"],
    "ski-cooper": ["Leadville", "Chicago Ridge", "Cooper Hill"],
    sunlight: ["Glenwood Springs", "Carbondale CO"],
    powderhorn: ["Mesa CO", "Collbran", "Grand Junction"],
    "jackson-hole": ["Teton Village", "Corbet's Couloir", "Rendezvous Mountain", "JHMR"],
    "grand-targhee": ["Driggs", "Tetonia"],
    "snow-king": ["Jackson WY"],
    "big-sky": ["Lone Peak", "Lone Mountain", "Moonlight Basin"],
    whitefish: ["Columbia Falls", "Big Mountain", "The Big Mountain"],
    "red-lodge": ["Billings", "Grizzly Peak"],
    "montana-snowbowl": ["Missoula"],
    discovery: ["Philipsburg", "Anaconda", "Georgetown Lake"],
    "lost-trail": ["Darby", "Sula", "Salmon ID"],
    showdown: ["Neihart", "White Sulphur Springs", "Kings Hill Pass"],
    "great-divide": ["Marysville MT", "Helena"],
    "blacktail-mountain": ["Lakeside MT", "Kalispell", "Polson"],
    "snowy-range": ["Centennial WY", "Laramie"],
    "taos-ski-valley": ["Arroyo Seco", "Toas"],
    "ski-santa-fe": ["Tesuque", "Santa Fe Ski Basin"],
    "red-river": ["Questa"],
    sipapu: ["Vadito", "Penasco"],
    "ski-apache": ["Ruidoso", "Sierra Blanca"],
    "sunrise-park": ["Greer", "McNary", "Pinetop", "Show Low", "Eagar"],
    "lee-canyon": ["Mount Charleston", "Las Vegas Ski and Snowboard Resort"],
    lutsen: ["Tofte", "Grand Marais"],
    "spirit-mountain": ["Duluth", "Proctor"],
    "afton-alps": ["Hastings MN", "Stillwater MN"],
    "welch-village": ["Red Wing", "Cannon Falls"],
    "granite-peak": ["Wausau", "Rib Mountain"],
    "cascade-mountain": ["Portage WI", "Wisconsin Dells", "Baraboo"],
    "whitecap-mountains": ["Upson"],
    "big-powderhorn": ["Bessemer MI", "Ironwood", "Wakefield MI"],
    "mount-bohemia": ["Lac La Belle MI", "Copper Harbor", "Calumet", "Houghton", "Boho"],
    "boyne-mountain": ["Boyne Falls", "Boyne City"],
    "the-highlands": ["Boyne Highlands"],
    "crystal-mountain-mi": ["Thompsonville", "Beulah", "Frankfort MI"],
    "terry-peak": ["Lead SD", "Deadwood", "Spearfish"],
    "perfect-north-slopes": ["Lawrenceburg"],
    stowe: ["Mount Mansfield", "Spruce Peak", "Stowe Mountian"],
    "jay-peak": ["Montgomery Center", "Newport VT", "Troy VT"],
    killington: ["Beast of the East"],
    sugarbush: ["Warren VT", "Lincoln Gap", "Mount Ellen", "Lincoln Peak", "Glen Ellen"],
    "mad-river-glen": ["Appalachian Gap", "Stark Mountain"],
    stratton: ["Bondville", "Winhall"],
    okemo: ["Ludlow VT"],
    "smugglers-notch": ["Jeffersonville", "Cambridge VT", "Madonna Mountain", "Smuggs"],
    "mount-snow": ["West Dover", "Wilmington VT", "Dover VT", "Carinthia"],
    "bolton-valley": ["Richmond VT"],
    "burke-mountain": ["Lyndonville"],
    pico: ["Sherburne Pass", "Pico Peek"],
    bromley: ["Peru VT"],
    "magic-mountain-vt": ["Londonderry VT"],
    "middlebury-snowbowl": ["Hancock VT", "Ripton", "Middlebury Gap"],
    "bretton-woods": ["Twin Mountain", "Carroll NH", "Crawford Notch"],
    cannon: ["Franconia", "Franconia Notch", "Mittersill", "Canon Mountain"],
    loon: ["Lincoln NH", "North Woodstock"],
    "sunday-river": ["Newry", "Bethel ME"],
    sugarloaf: ["Carrabassett Valley", "Kingfield", "Eustis"],
    attitash: ["Bartlett NH", "Glen NH"],
    "waterville-valley": ["Campton", "Mount Tecumseh"],
    "mount-sunapee": ["Newbury NH"],
    gunstock: ["Gilford", "Laconia", "Belknap"],
    saddleback: ["Rangeley"],
    wachusett: ["Princeton MA", "Westminster MA"],
    "jiminy-peak": ["Lanesborough", "Hancock MA", "Pittsfield"],
    "berkshire-east": ["Charlemont", "Thunder Mountain"],
    "dartmouth-skiway": ["Lyme NH", "Hanover NH"],
    whiteface: ["Wilmington NY"],
    "gore-mountain": ["North Creek"],
    "hunter-mountain": ["Tannersville NY"],
    windham: ["Hensonville", "Cave Mountain"],
    belleayre: ["Highmount", "Pine Hill", "Margaretville", "Fleischmanns"],
    "greek-peak": ["Cortland", "Virgil NY"],
    "holiday-valley": ["Ellicottville"],
    "bristol-mountain": ["Canandaigua", "Naples NY"],
    "blue-mountain-pa": ["Palmerton"],
    camelback: ["Tannersville PA", "Stroudsburg", "Big Pocono"],
    "elk-mountain": ["Union Dale"],
    "seven-springs": ["Champion PA", "Somerset PA"],
    "mountain-creek": ["Vernon NJ", "Vernon Valley Great Gorge", "Great Gorge", "Vernon Valley", "Mt Creek"],
    wisp: ["McHenry MD", "Oakland MD", "Deep Creek Lake", "Deep Creek"],
    snowshoe: ["Slaty Fork", "Marlinton"],
    "timberline-mountain": ["Davis WV", "Canaan Valley", "Timberline Four Seasons"],
    massanutten: ["McGaheysville", "Harrisonburg"],
    wintergreen: ["Nellysford", "Waynesboro"],
    cataloochee: ["Maggie Valley", "Waynesville"],
    "whistler-blackcomb": ["Pemberton"],
    revelstoke: ["Mount Mackenzie"],
    "kicking-horse": ["Golden BC"],
    fernie: ["Ferny"],
    "red-mountain": ["Rossland"],
    "big-white": ["Kelowna"],
    "sun-peaks": ["Kamloops", "Tod Mountain"],
    whitewater: ["Nelson BC", "Ymir"],
    silverstar: ["Vernon BC"],
    panorama: ["Invermere"],
    kimberley: ["Cranbrook"],
    "cypress-mountain": ["West Vancouver"],
    "mount-washington": ["Courtenay", "Comox", "Cumberland BC", "Comox Valley"],
    "apex-mountain": ["Penticton", "Keremeos"],
    "banff-sunshine": ["Sunshine Village", "Banff Sunshine Village"],
    "mt-norquay": ["Banff AB"],
    nakiska: ["Kananaskis Village", "Kananaskis"],
    "marmot-basin": ["Jasper"],
    "castle-mountain": ["Pincher Creek"],
    "mont-tremblant": ["Saint-Jovite"],
    "mont-sainte-anne": ["Beaupr\xE9", "Mount Saint Anne"],
    "le-massif": ["Petite-Rivi\xE8re-Saint-Fran\xE7ois", "Baie-Saint-Paul", "Charlevoix", "Massif de Charlevoix"],
    bromont: ["Granby QC"],
    "owls-head": ["Mansonville"],
    "blue-mountain-on": ["Collingwood", "The Blue Mountains"],
    "niseko-united": ["Kutchan", "Hirafu", "Hanazono", "Annupuri", "Niseko Village"],
    kiroro: ["Akaigawa"],
    tomamu: ["Shimukappu", "Hoshino Resorts Tomamu"],
    sahoro: ["Shintoku"],
    asahidake: ["Higashikawa", "Mount Asahi"],
    "kamui-ski-links": ["Asahikawa"],
    "sapporo-kokusai": ["Jozankei"],
    "happo-one": ["Hakuba Happo", "Hakuba Happo-one"],
    "hakuba-goryu-and": ["Iimori", "Hakuba Goryo"],
    "tsugaike-kogen": ["Hakuba Tsugaike"],
    "hakuba-cortina": ["Hakuba Norikura"],
    "shiga-kogen": ["Yamanouchi", "Yudanaka", "Okushiga", "Yakebitaiyama"],
    "myoko-akakura": ["Suginohara", "Ikenotaira", "Myoko Kogen", "Akakura Onsen", "Akakura Kanko"],
    naeba: ["Neaba"],
    kagura: ["Mitsumata", "Tashiro"],
    "gala-yuzawa": ["Ishiuchi Maruyama"],
    "tanigawadake-tenjindaira": ["Minakami"],
    "zao-onsen": ["Yamagata"],
    "alts-bandai": ["Inawashiro", "Aizu", "Nekoma Mountain", "Nekoma", "Hoshino Resorts Nekoma"],
    "geto-kogen": ["Kitakami"],
    "appi-kogen": ["Hachimantai"],
    hakkoda: ["Aomori", "Sukayu"],
    chamonix: ["Argenti\xE8re", "Les Houches", "Grands Montets", "Br\xE9vent", "Fl\xE9g\xE8re", "Vall\xE9e Blanche", "Aiguille du Midi", "Mont Blanc"],
    "val-thorens": ["Les Menuires", "Orelle"],
    courchevel: ["La Tania", "Courcheville"],
    meribel: ["Brides-les-Bains", "Mottaret"],
    tignes: ["Grande Motte", "Tinges", "Tinyes"],
    "les-arcs": ["Bourg-Saint-Maurice", "Peisey-Vallandry", "Vallandry"],
    "la-plagne": ["Champagny", "Montchavin", "Bellec\xF4te"],
    "alpe-dhuez": ["Vaujany", "Oz en Oisans"],
    "les-deux-alpes": ["Les 2 Alpes"],
    "la-grave": ["Villar-d'Ar\xEAne", "La Meije"],
    "serre-chevalier": ["Brian\xE7on", "Le Mon\xEAtier-les-Bains", "Chantemerle"],
    avoriaz: ["Morzine", "Les Gets", "Ch\xE2tel", "Portes du Soleil"],
    flaine: ["Samo\xEBns", "Morillon", "Les Carroz", "Grand Massif"],
    megeve: ["Combloux", "Saint-Gervais-les-Bains", "Les Contamines-Montjoie"],
    "la-clusaz": ["Le Grand-Bornand", "Annecy"],
    zermatt: ["Matterhorn Glacier Paradise", "Gornergrat"],
    verbier: ["Nendaz", "Bagnes", "Mont Fort", "Thyon", "4 Vall\xE9es", "Four Valleys"],
    "st-moritz": ["Celerina", "Silvaplana", "Corviglia", "Corvatsch", "Engadin", "Sankt Moritz"],
    "davos-klosters": ["Parsenn", "Jakobshorn"],
    laax: ["Flims", "Falera", "Lax"],
    andermatt: ["Sedrun", "Disentis", "Gemsstock", "Oberalp Pass"],
    engelberg: ["Titlis", "Mount Titlis"],
    "saas-fee": ["Saas-Grund", "Saas-Almagell"],
    "grindelwald-and-wengen": ["Kleine Scheidegg", "M\xE4nnlichen", "Jungfraujoch"],
    murren: ["Lauterbrunnen", "Gimmelwald", "Schilthorn"],
    "arosa-lenzerheide": ["Churwalden"],
    "st-anton": ["Pettneu", "St Christoph am Arlberg", "Sankt Anton"],
    "lech-zurs": ["Warth", "Schr\xF6cken", "Oberlech"],
    ischgl: ["Galt\xFCr", "Samnaun", "Kappl"],
    obergurgl: ["Hochgurgl"],
    "stubai-glacier": ["Neustift im Stubaital"],
    mayrhofen: ["Finkenberg", "Penken"],
    hintertux: ["Tux", "Hintertux Glacier"],
    kitzbuhel: ["Kirchberg", "Hahnenkamm", "KitzSki"],
    saalbach: ["Hinterglemm", "Leogang", "Fieberbrunn", "Skicircus", "Saalbach-Hinterglemm"],
    kitzsteinhorn: ["Kaprun", "Zell am See"],
    "bad-gastein": ["Bad Hofgastein", "Dorfgastein", "Gasteinertal", "Stubnerkogel"],
    obertauern: ["Tweng", "Untertauern"],
    schladming: ["Haus im Ennstal", "Ramsau am Dachstein", "Planai", "Hochwurzen", "Reiteralm", "Dachstein"],
    "garmisch-classic": ["Garmisch-Partenkirchen", "Partenkirchen", "Alpspitze", "Kreuzeck"],
    zugspitze: ["Ehrwald", "Eibsee"],
    "cortina-dampezzo": ["Tofana", "Faloria", "Cinque Torri"],
    "val-gardena": ["Ortisei", "Selva", "Santa Cristina", "Wolkenstein", "Gr\xF6den", "Groeden"],
    "alta-badia": ["Corvara", "San Cassiano", "La Villa", "Colfosco"],
    kronplatz: ["Bruneck", "Brunico", "Plan de Corones"],
    arabba: ["Marmolada"],
    "madonna-di-campiglio": ["Pinzolo", "Folgarida"],
    bormio: ["Valdisotto", "Santa Caterina di Valfurva", "Stelvio Pass"],
    cervinia: ["Valtournenche", "Breuil-Cervinia"],
    "la-thuile": ["Little St Bernard Pass"],
    monterosa: ["Champoluc", "Gressoney-La-Trinit\xE9", "Alagna Valsesia", "Alagna"],
    sestriere: ["Sauze d'Oulx", "Via Lattea", "Milky Way"],
    grandvalira: ["Soldeu", "El Tarter", "Pas de la Casa", "Encamp", "Canillo", "Grau Roig"],
    "pal-arinsal": ["La Massana"],
    "baqueira-beret": ["Vielha", "Bonaigua Pass", "Port de la Bonaigua"],
    formigal: ["Sallent de G\xE1llego", "Panticosa", "Formigal-Panticosa"],
    cerler: ["Benasque"],
    "sierra-nevada": ["Granada", "Monachil", "Pradollano"],
    are: ["Duved", "J\xE4rpen", "\xC5reskutan"],
    salen: ["Lindvallen", "Tand\xE5dalen", "Hundfj\xE4llet", "Kl\xE4ppen"],
    riksgransen: ["Abisko", "Katterj\xE5kk"],
    trysil: ["Trysilfjellet"],
    hafjell: ["Lillehammer", "\xD8yer"],
    voss: ["Vossevangen"],
    narvik: ["Ankenes"],
    "donner-pass": ["Mount Judah"],
    "castle-peak": ["Andesite Peak", "Peter Grubb Hut"],
    "tamarack-peak": ["Mount Rose Summit", "Incline Lake"],
    "mount-tallac": ["Fallen Leaf Lake"],
    "carson-pass": ["Red Lake Peak", "Elephants Back", "Stevens Peak"],
    "sonora-pass": ["Leavitt Peak", "Leavitt Lake"],
    "tioga-pass": ["Lee Vining", "Mount Dana", "Tuolumne Meadows"],
    "mammoth-lakes-basin": ["The Sherwins", "Sherwins"],
    "rock-creek": ["Toms Place", "Little Lakes Valley"],
    "bishop-creek": ["Aspendell", "Lake Sabrina"],
    "mount-shasta-avalanche-gulch": ["Bunny Flat"],
    "lassen-peak": ["Mineral CA", "Lassen Volcanic", "Mount Lassen"],
    "jakes-peak": ["Emerald Bay"],
    "echo-peak": ["Echo Lakes", "Angora Lakes"],
    "virginia-lakes": ["Conway Summit", "Dunderberg Peak"],
    "lamoille-canyon": ["Elko", "Lamoille NV", "Ruby Mountains"],
    "convict-lake": ["Mount Morrison", "Laurel Mountain"],
    "waterhouse-peak": ["Luther Pass"],
    "onion-valley": ["Independence CA", "Kearsarge Pass"],
    "mount-baldy": ["Mount San Antonio"],
    "artist-point": ["Austin Pass", "Mount Shuksan"],
    "washington-pass": ["Mazama WA", "Winthrop WA", "Rainy Pass", "Liberty Bell", "North Cascades", "North Cascades Highway"],
    "commonwealth-basin": ["Kendall Peak"],
    "blewett-pass": ["Swauk Pass"],
    "mount-rainier-paradise": ["Ashford WA", "Camp Muir", "Muir Snowfield", "Longmire", "Mt Ranier"],
    "mount-st-helens": ["Cougar WA", "Worm Flows"],
    "hurricane-ridge": ["Port Angeles", "Olympic National Park"],
    "crater-lake-rim": ["Rim Village", "Crater Lake National Park"],
    "mccully-basin": ["Joseph OR", "Enterprise OR", "Wallowas", "Wallowa Mountains"],
    "mount-adams-south-climb": ["Trout Lake WA"],
    "tilly-jane": ["Cooper Spur"],
    "anthony-lakes-backcountry": ["Elkhorn Mountains", "Elkhorns"],
    "santiam-pass": ["Potato Hill", "Three Fingered Jack"],
    "chinook-pass": ["Cayuse Pass", "Naches Peak"],
    "alpental-valley": ["Source Lake"],
    "mores-creek-summit": ["Idaho City"],
    "redfish-lake": ["Stanley ID", "Sawtooths"],
    "roman-nose": ["Bonners Ferry"],
    "tony-grove": ["Naomi Peak", "Mount Magog"],
    "ben-lomond": ["North Ogden"],
    "cardiff-pass": ["Mount Superior"],
    timpanogos: ["Aspen Grove"],
    "wolf-creek-pass-ut": ["Woodland UT", "Hanna UT"],
    "trial-lake": ["Uintas", "Uinta Mountains", "Mirror Lake Highway", "Bald Mountain Pass"],
    "fairview-canyon": ["Fairview UT"],
    "la-sal-mountains": ["Moab", "Geyser Pass", "Mount Tukuhnikivatz", "La Sals"],
    "abajo-mountains": ["Monticello UT", "Blanding", "Abajo Peak", "Blue Mountains"],
    "mill-creek-canyon": ["Millcreek"],
    "cameron-pass": ["Gould CO"],
    "brainard-lake": ["Ward CO", "Indian Peaks"],
    "berthoud-pass": ["Empire CO"],
    "loveland-pass": ["Mount Sniktau"],
    "vail-pass": ["Shrine Pass"],
    "hoosier-pass": ["Alma CO", "Fairplay"],
    ashcroft: ["Pearl Pass"],
    marble: ["Redstone CO"],
    "red-mountain-pass": ["Ouray"],
    "coal-bank-pass": ["Engineer Mountain"],
    "lizard-head-pass": ["Rico CO", "Lizardhead"],
    "williams-lake-taos": ["Wheeler Peak"],
    "jones-pass": ["Henderson Mine"],
    "kebler-pass": ["Ohio Pass", "Irwin", "Lake Irwin"],
    "saint-marys-glacier": ["Alice CO", "St Mary's Lake"],
    "san-francisco-peaks": ["Humphreys Peak", "Inner Basin", "Kachina Peaks"],
    "monarch-pass": ["Old Monarch Pass"],
    "east-portal": ["Rollinsville", "Moffat Tunnel"],
    "quandary-peak": ["McCullough Gulch"],
    "santa-fe-baldy": ["Pecos Wilderness"],
    "tennessee-pass": ["Camp Hale"],
    "buffalo-mountain": ["Silverthorne"],
    ophir: ["Ophir Pass"],
    "grand-mesa": ["Cedaredge", "Mesa Lakes", "Lands End"],
    "guanella-pass": ["Grant CO", "Mount Bierstadt"],
    "independence-pass": ["Twin Lakes CO", "Mount Elbert"],
    "teton-pass": ["Wilson WY", "Victor ID", "Mount Glory", "Glory Bowl"],
    "grand-teton-national-park": ["Moose WY", "Garnet Canyon", "Grand Titon"],
    "togwotee-pass": ["Dubois WY"],
    "snowy-range-pass": ["Medicine Bow Peak", "Libby Flats"],
    "cooke-city": ["Silver Gate", "Daisy Pass", "Lulu Pass", "Beartooth Mountains"],
    lionhead: ["West Yellowstone", "Island Park", "Targhee Pass", "Hebgen Lake"],
    "hyalite-canyon": ["Mount Blackmore", "Hyalite Reservoir"],
    "marias-pass": ["East Glacier", "Essex MT", "Glacier National Park"],
    "jewel-basin": ["Bigfork", "Swan Range"],
    "lolo-pass": ["Lolo MT", "Lee Creek", "Packer Meadows"],
    "battle-pass": ["Encampment"],
    "powder-river-pass": ["Buffalo WY", "Ten Sleep", "Bighorns", "Bighorn Mountains"],
    "lost-trail-pass": ["Chief Joseph Pass"],
    "gash-point": ["Victor MT", "Stevensville"],
    "turnagain-pass": ["Hope AK"],
    "hatcher-pass": ["Palmer AK", "Wasilla", "Independence Mine", "Talkeetna Mountains"],
    "thompson-pass": ["Valdez", "Worthington Glacier"],
    "summit-lake-ak": ["Moose Pass"],
    "tuckerman-ravine": ["Mount Washington NH", "Hermit Lake", "Huntington Ravine", "Tucks"],
    "gulf-of-slides": ["GOS"],
    "baldface-glade": ["Chatham NH", "South Baldface"],
    "cooley-jericho-glade": ["Easton NH", "Cooley Jerico"],
    "crescent-ridge-glade": ["Randolph NH"],
    "ski-tow-glade": ["Lancaster NH"],
    "black-and-white-glade": ["Rumford"],
    doublehead: ["Jackson NH", "North Doublehead"],
    "mount-cardigan": ["Alexandria NH", "Canaan NH"],
    "katahdin-chimney-pond": ["Millinocket", "Baxter State Park", "Baxter Peak", "Mt Katadin"],
    "brandon-gap": ["Goshen VT"],
    "braintree-mountain": ["Randolph VT"],
    "dutch-hill": ["Readsboro"],
    "willoughby-state-forest": ["Westmore", "Lake Willoughby", "Mount Hor", "Willoby"],
    "camels-hump": ["Huntington VT"],
    "thunderbolt-trail": ["Adams MA", "Mount Greylock", "Greylock"],
    "mount-marcy": ["Keene Valley", "Adirondak Loj", "Adirondack Loj", "Van Hoevenberg"],
    "wright-peak": ["Algonquin Peak"],
    "mount-mansfield-west-side": ["Underhill VT", "Underhill State Park"],
    "ammonoosuc-ravine": ["Lakes of the Clouds"]
  };
  const SHARED = {
    "Tahoe City": ["palisades-tahoe", "alpine-meadows", "homewood"],
    "Donner Lake": ["tahoe-donner", "truckee", "donner-pass"],
    "Serene Lakes": ["soda-springs", "sugar-bowl", "royal-gorge"],
    "Little Cottonwood Canyon": ["alta", "snowbird"],
    "Big Cottonwood Canyon": ["brighton", "solitude"],
    "Wolf Mountain": ["park-city", "nordic-valley"],
    "Summit County": ["breckenridge", "keystone", "copper-mountain", "arapahoe-basin"],
    Buttermilk: ["aspen-highlands", "aspen-snowmass", "aspen-mountain"],
    Petoskey: ["the-highlands", "nubs-nob", "boyne-mountain"],
    "Harbor Springs": ["the-highlands", "nubs-nob"],
    Waitsfield: ["mad-river-glen", "sugarbush"],
    "Mad River Valley": ["mad-river-glen", "sugarbush"],
    "Pinkham Notch": ["wildcat", "tuckerman-ravine", "gulf-of-slides"],
    Conway: ["attitash", "west-side-glade", "maple-villa-glade"],
    "North Conway": ["attitash", "west-side-glade", "maple-villa-glade"],
    "Banner Elk": ["sugar-mountain", "beech-mountain"],
    Vernon: ["silverstar", "mountain-creek"],
    Tannersville: ["hunter-mountain", "camelback"],
    Wilmington: ["mount-snow", "whiteface"],
    Banff: ["mt-norquay", "banff-sunshine"],
    "Rogers Pass": ["revelstoke", "kicking-horse"],
    "Quebec City": ["stoneham", "mont-sainte-anne"],
    Hakuba: ["happo-one", "hakuba-goryu-and", "tsugaike-kogen", "hakuba-cortina"],
    "Three Valleys": ["courchevel", "meribel", "val-thorens"],
    "Les 3 Vall\xE9es": ["courchevel", "meribel", "val-thorens"],
    "Espace Killy": ["val-disere", "tignes"],
    Paradiski: ["les-arcs", "la-plagne"],
    Tarentaise: ["val-disere", "tignes", "les-arcs", "la-plagne", "courchevel", "meribel", "val-thorens"],
    Jungfrau: ["grindelwald-and-wengen", "murren"],
    Interlaken: ["grindelwald-and-wengen", "murren"],
    Arlberg: ["st-anton", "lech-zurs"],
    "Ski Arlberg": ["st-anton", "lech-zurs"],
    "\xD6tztal": ["solden", "obergurgl"],
    Zillertal: ["mayrhofen", "hintertux"],
    "Ski Amad\xE9": ["schladming", "bad-gastein"],
    "Sella Ronda": ["val-gardena", "alta-badia", "arabba"],
    "Dolomiti Superski": ["cortina-dampezzo", "val-gardena", "alta-badia", "kronplatz", "arabba"],
    "Andorra la Vella": ["grandvalira", "pal-arinsal", "ordino-arcalis"],
    "Diamond Lake": ["mount-bailey", "mount-thielsen"],
    "Logan Canyon": ["tony-grove", "franklin-basin", "beaver-mountain"],
    "Rocky Mountain National Park": ["bear-lake", "hidden-valley-co"],
    "Twin Lakes": ["matterhorn-peak", "independence-pass", "grizzly-gulch"],
    Victor: ["teton-pass", "gash-point"],
    Randolph: ["crescent-ridge-glade", "braintree-mountain"],
    "Mount Washington": ["mount-washington", "tuckerman-ravine"],
    Yellowstone: ["lionhead", "cooke-city", "bacon-rind"],
    "Lake Placid": ["whiteface", "mount-marcy", "wright-peak"],
    Baldy: ["mount-baldy", "sun-valley", "santa-fe-baldy"],
    Snowbowl: ["arizona-snowbowl", "montana-snowbowl", "middlebury-snowbowl"],
    Silverton: ["silverton-mountain", "molas-pass", "red-mountain-pass"],
    Norden: ["sugar-bowl", "boreal", "donner-ski-ranch", "soda-springs", "royal-gorge"],
    "Kings Beach": ["northstar", "diamond-peak"],
    "Echo Summit": ["sierra-at-tahoe", "echo-peak"],
    "North Bend": ["snoqualmie", "alpental"],
    Wallace: ["silver-mountain", "lookout-pass"],
    Huntsville: ["snowbasin", "nordic-valley", "powder-mountain"],
    Ogden: ["snowbasin", "nordic-valley", "powder-mountain"],
    Eden: ["powder-mountain", "nordic-valley", "snowbasin"],
    Minturn: ["vail", "beaver-creek"],
    Dillon: ["keystone", "arapahoe-basin", "loveland"],
    Frisco: ["breckenridge", "copper-mountain"],
    "Red Cliff": ["vail", "ski-cooper"],
    "Eagle Nest": ["angel-fire", "red-river"],
    Hurley: ["whitecap-mountains", "big-powderhorn"],
    Mendon: ["pico", "killington"],
    Rutland: ["pico", "killington"],
    Manchester: ["bromley", "stratton"],
    Boone: ["beech-mountain", "sugar-mountain"],
    Thornton: ["waterville-valley", "loon"],
    Canmore: ["nakiska", "mt-norquay"],
    Otari: ["hakuba-cortina", "tsugaike-kogen"],
    Iiyama: ["madarao", "nozawa-onsen"],
    Matterhorn: ["zermatt", "cervinia"],
    "Saint-Martin-de-Belleville": ["val-thorens", "meribel"],
    Stuben: ["st-anton", "lech-zurs"],
    Grainau: ["garmisch-classic", "zugspitze"],
    Bridgeport: ["matterhorn-peak", "virginia-lakes", "sonora-pass"],
    "Todd Lake": ["tumalo-mountain", "broken-top"],
    Lowman: ["mores-creek-summit", "banner-summit"],
    "Gobblers Knob": ["butler-fork", "mill-creek-canyon"],
    Kamas: ["trial-lake", "wolf-creek-pass-ut"],
    "Flagstaff Mountain": ["cardiff-pass", "days-fork"],
    Walden: ["cameron-pass", "buffalo-pass"],
    "North Star Mountain": ["hoosier-pass", "quandary-peak"],
    Gothic: ["washington-gulch", "snodgrass-mountain"],
    "James Peak": ["saint-marys-glacier", "east-portal"],
    "Estes Park": ["bear-lake", "hidden-valley-co"],
    RMNP: ["bear-lake", "hidden-valley-co"],
    Saratoga: ["battle-pass", "snowy-range-pass"],
    Bitterroots: ["gash-point", "lost-trail-pass"],
    "Bitterroot Mountains": ["gash-point", "lost-trail-pass"],
    Intervale: ["maple-villa-glade", "west-side-glade"],
    "Warren NH": ["mount-moosilauke", "the-pike-glades"],
    "Rochester VT": ["brandon-gap", "braintree-mountain"],
    "Million Dollar Highway": ["red-mountain-pass", "molas-pass", "coal-bank-pass"],
    "Lake Helen": ["mount-shasta-avalanche-gulch", "lassen-peak"],
    "Table Mountain": ["artist-point", "teton-canyon"],
    "June Lake": ["june-lake", "june-mountain"],
    "Guardsman Pass": ["brighton", "park-city", "deer-valley"],
    "Donner Summit": ["donner-pass", "castle-peak", "boreal", "sugar-bowl", "donner-ski-ranch", "soda-springs"],
    Vallnord: ["pal-arinsal", "ordino-arcalis"]
  };
  const KNOWN = /* @__PURE__ */ new Map();
  for (const [n, ids] of [...Object.entries(CLOSE), ...Object.entries(SHARED), ...Object.entries(NAMES2).flatMap(([id, l]) => l.map((n2) => [n2, [id]]))]) KNOWN.set(norm2(n), [.../* @__PURE__ */ new Set([...KNOWN.get(norm2(n)) ?? [], ...ids])]);
  const NICK = { squaw: "palisades", "squaw valley": "palisades", whistler: "whistler blackcomb", abasin: "arapahoe basin", "a basin": "arapahoe basin" };
  function search(regions, text) {
    const q = NICK[norm2(text)] ?? norm2(text);
    if (!q) return [];
    if (/^(us|usa|united states|america)$/.test(q)) return regions.filter((g) => !["Canada", "Japan", "Europe"].includes(g.area)).flatMap((g) => g.resorts.map((r) => ({ ...r, g })));
    const known = (g) => [g.name, g.area, ...g.also ?? []].map(norm2), all = regions.flatMap((g) => g.resorts.map((r) => ({ ...r, g })));
    const exact = regions.filter((g) => known(g).includes(q)), starts = (r) => norm2(r.name).startsWith(q);
    const named = all.filter((r) => (" " + norm2(r.name)).includes(" " + q)).sort((a2, b2) => starts(b2) - starts(a2));
    const place = all.filter((r) => exact.includes(r.g) || known(r.g).some((n) => n.length > 2 && q.length > 2 && (" " + n).includes(" " + q)));
    const of = (ids) => ids.flatMap((id) => all.filter((r) => r.id === id)), own = all.filter((r) => norm2(r.name) === q), other = of(KNOWN.get(q) ?? []);
    const part = own.length || q.length < 3 ? [] : of([...KNOWN].filter(([n]) => (" " + n).includes(" " + q)).flatMap((x) => x[1]));
    const beside = q.length < 4 ? [] : Object.entries(CLOSE).filter(([n, ids]) => n.startsWith(q) || q.startsWith(n + " ") && (KNOWN.get(q) ?? ids).some((id) => ids.includes(id))).flatMap((x) => of(x[1]));
    const hits = [.../* @__PURE__ */ new Set([...own, ...other, ...named, ...beside, ...place, ...part])];
    if (hits.length) return hits;
    if (KNOWN.has(q)) return [];
    const words = q.split(" ").filter((w) => !["ski", "resort", "area", "mountain", "mtn", "usa", "us", "the"].includes(w));
    const at = (text2, w) => (" " + text2).includes(" " + w), wordy = words.length ? all.filter((r) => words.some((w) => at(norm2(r.name), w)) && words.every((w) => at(norm2(r.name), w) || known(r.g).some((n) => (" " + n + " ").includes(" " + w + " ")))) : [];
    if (wordy.length) return wordy;
    const towns = [...KNOWN].filter(([n]) => q.startsWith(n + " ")).flatMap(([n, ids]) => of(ids).filter((r) => q.slice(n.length + 1).split(" ").every((w) => !words.includes(w) || known(r.g).some((k) => (" " + k + " ").includes(" " + w + " ")))));
    if (towns.length) return [...new Set(towns)];
    const inside = q.length > 3 ? all.filter((r) => norm2(r.name).includes(q)) : [];
    if (inside.length || q.length < 4) return inside;
    const limit = q.length < 7 ? 1 : 2, close = all.map((r) => ({ r, d: Math.min(...[norm2(r.name), ...norm2(r.name).split(" ")].map((n) => slips(q, n))) })).filter((x) => x.d <= limit);
    const best = Math.min(...close.map((x) => x.d));
    return close.filter((x) => x.d === best).map((x) => x.r);
  }
  function skiDays(blend, wx, feet, mid, base2, last = 6) {
    const shift = (mid - feet) * 0.3048 * 65e-4 * 1.8, out = [];
    for (let i = 1; i <= last; i++) {
      const night = blend[i * 2 - 1], day2 = blend[i * 2], gust = wx.gust[i * 2], hi = wx.hi[i * 2];
      if (night == null || day2 == null || hi == null) continue;
      const temp = Math.round(hi + shift), fresh = night + day2 / 2 + (blend[i * 2 - 2] || 0) / 4;
      const rain = [i * 2 - 1, i * 2].some((b2) => wx.level[b2] > feet + 500 && wx.liquid[b2] >= 0.1);
      let score = (1 + fresh) * (1 - 0.7 * Math.min(1, Math.max(0, ((gust || 0) - 30) / 30))) * (1 - 0.03 * i);
      if (rain) score *= 0.3;
      if (temp > 40) score *= 0.7;
      else if (temp < 5) score *= 0.85;
      const after2 = blend[i * 2 + 1], below = !rain && base2 != null && [i * 2 - 1, i * 2].some((b2) => wx.level[b2] > base2 + 500 && wx.liquid[b2] >= 0.1);
      out.push({ i, score, night, day: day2, all: day2 + (after2 || 0), fresh, gust, temp, rain, below });
    }
    return out.sort((a2, b2) => b2.score - a2.score);
  }
  const HOLDS = { "palisades-tahoe": 29, "mammoth-mountain": 34, heavenly: 36, kirkwood: 31, "deer-valley": 28 };
  const mayHold = (id, gust, i) => gust != null && i <= 5 && gust >= (HOLDS[id] ?? Infinity);
  const windWord = (g, u, hold) => hold ? `${g < 40 ? "breezy" : g < 55 ? "windy" : "very windy"}, gusts ${u.wind(g)}, lifts may go on hold` : g == null ? "" : g < 25 ? "light wind" : g < 40 ? "breezy" : g < 55 ? `windy, gusts ${u.wind(g)}` : `very windy, gusts ${u.wind(g)}, lifts may close`;
  const US = { snow: (v) => (v < 1 ? v.toFixed(1) : String(Math.round(v))) + "\u2033", wind: (g) => g + " mph", temp: (t) => t + "\xB0F" };
  const reason = (d, u = US, id) => [
    d.night >= 0.5 ? `${u.snow(d.night)} the night before${d.all >= 0.5 ? `, ${u.snow(d.all)} more that day and night` : ""}` : d.all >= 0.5 ? `${u.snow(d.all)} that day and night` : "little or no new snow",
    windWord(d.gust, u, mayHold(id, d.gust, d.i)),
    d.rain ? "rain possible" : `high ${u.temp(d.temp)}`,
    d.below ? "rain at the base" : ""
  ].filter(Boolean).join(", ");
  function snapshot(data) {
    const r = {};
    for (const x of data.resorts) r[x.id] = Object.fromEntries(ELEVS.map((e) => [e, Array.from({ length: 10 }, (_, i) => {
      const a2 = x.average?.[e]?.[i * 2], b2 = x.average?.[e]?.[i * 2 + 1];
      return a2 == null || b2 == null ? null : +(a2 + b2).toFixed(1);
    })]));
    return { made: data.made, start: data.start, r };
  }
  function keepPast(old, made) {
    if (!old?.resorts) return [];
    const past = [...old.past ?? []], last = past.at(-1);
    if (!last || Date.parse(old.made) - Date.parse(last.made) >= 5 * HOUR2) past.push(snapshot(old));
    return past.filter((p) => Date.parse(made) - Date.parse(p.made) <= 40 * HOUR2);
  }
  function earlier(data) {
    const age = (p) => (Date.parse(data.made) - Date.parse(p.made)) / HOUR2;
    return (data.past ?? []).filter((p) => age(p) >= 5).sort((a2, b2) => Math.abs(age(a2) - 24) - Math.abs(age(b2) - 24))[0];
  }
  function change(data, id, elev, blend, from, to) {
    const p = earlier(data), was = p?.r[id]?.[elev];
    if (!was) return null;
    const off = gap(p.start, data.start), days = [];
    for (let i = Math.max(1, from); i < to; i++) {
      const a2 = was[i + off], x = blend[i * 2], y = blend[i * 2 + 1];
      if (a2 != null && x != null && y != null) days.push({ i, was: a2, now: x + y });
    }
    if (!days.length) return null;
    const sum = (k) => days.reduce((s, d) => s + d[k], 0), before2 = sum("was"), now = sum("now");
    const big = (a2, b2) => Math.abs(b2 - a2) >= 2 && Math.abs(b2 - a2) >= 0.25 * Math.max(a2, b2);
    const moves = days.filter((d) => big(d.was, d.now)).sort((a2, b2) => Math.abs(b2.now - b2.was) - Math.abs(a2.now - a2.was)), day2 = moves[0];
    const hours2 = Math.round((Date.parse(data.made) - Date.parse(p.made)) / HOUR2);
    return { before: before2, now, moved: big(before2, now) ? Math.sign(now - before2) : 0, day: day2, moves, since: hours2 >= 18 && hours2 <= 30 ? "since yesterday" : `in the last ${hours2} hours` };
  }
  function chances(odds, start, id, elev, from, to, total, limits = [1, 6, 12]) {
    const runs = odds?.areas?.[id]?.[elev];
    if (!runs || total == null) return null;
    const off = gap(odds.start, start);
    if (off < 0 || off > 2) return null;
    const sums = runs.map((m) => m.slice(from + off, to + off)).filter((m) => m.length === to - from && m.every((v) => v != null)).map((m) => m.reduce((a2, v) => a2 + v, 0) / 10);
    if (sums.length < 20) return null;
    const mean = sums.reduce((a2, v) => a2 + v, 0) / sums.length, k = mean > 0.05 ? Math.min(2.5, Math.max(0.5, total / mean)) : 1;
    return limits.map((t) => Math.round(sums.filter((v) => v * k >= t).length / sums.length * 100));
  }
  const percent = (p) => p == null ? "\u2013" : p < 5 ? "under 5%" : p > 95 ? "over 95%" : Math.round(p / 5) * 5 + "%";
  const alertZones = (resorts) => [...new Set(resorts.flatMap((r) => (r.zones ?? []).filter((z) => /^[A-Z]{2}Z\d{3}$/.test(z))))];
  const alertsUrl = (zones) => "https://api.weather.gov/alerts/active?zone=" + zones.join();
  const readAlerts = (j) => j.features.map(({ properties: p }) => ({ event: p.event, area: p.areaDesc, text: p.description, action: p.instruction, ends: p.ends || p.expires, zones: p.geocode?.UGC }));
  globalThis.Extras = { alertZones, alertsUrl, readAlerts, ELEVS, plus, gap, advance, norm: norm2, search, skiDays, reason, mayHold, snapshot, keepPast, earlier, change, chances, percent, CLOSE, NAMES: NAMES2, SHARED };
})();

// ../snow-forecast/engine.mjs
var DAYS = 15;
var BLOCKS = DAYS * 2;
var round = (x, d = 1) => x == null || !isFinite(x) ? null : +x.toFixed(d);
async function get(url, type = "json") {
  let err;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "storm-sense/1.0", Accept: type === "json" ? "application/json" : "*/*" }, signal: AbortSignal.timeout(3e4) });
      if (r.ok) return await r[type]();
      err = new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) {
      err = e;
    }
    await new Promise((s) => setTimeout(s, 3e3 * (i + 1) ** 2));
  }
  throw err;
}
var HOURS = 24 * 7;
function average(lists) {
  return Array.from({ length: BLOCKS }, (_, b2) => {
    const v = lists.map((l) => l[b2]).filter((x) => x != null);
    return v.length ? v.reduce((x, y) => x + y) / v.length : null;
  });
}
var NWS_HOURS = 24 * 5;
var summary = (region2, data) => ({
  id: region2.id,
  name: region2.name,
  area: region2.area,
  touring: region2.touring || void 0,
  also: ALSO[region2.id] ?? [],
  start: data?.start,
  tz: region2.tz,
  resorts: region2.resorts.map((r) => {
    const d = data?.resorts.find((x) => x.id === r.id);
    const half = d && (d.average?.mid ?? average(Object.values(d.models).map((m) => m.mid)));
    const days = half && Array.from({ length: 8 }, (_, i) => half[i * 2] == null && half[i * 2 + 1] == null ? null : round((half[i * 2] || 0) + (half[i * 2 + 1] || 0), 2));
    return { id: r.id, name: r.name, ...region2.touring ? {} : { lat: r.lat, lon: r.lon }, snow: days && round(days.slice(0, 5).reduce((a2, b2) => a2 + (b2 || 0), 0), 1), days };
  })
});

// ../snow-forecast/public/avalanche.js
(() => {
  const LEVELS = [null, "low", "moderate", "considerable", "high", "extreme"];
  const utc = (s) => s ? new Date(/Z|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z").toISOString() : null;
  const DETAIL = true;
  const productUrl = (center, zone3) => `https://api.avalanche.org/v2/public/product?type=forecast&center_id=${center}&zone_id=${zone3}`;
  const mapUrl = (center) => `https://api.avalanche.org/v2/public/products/map-layer${center ? "/" + center : ""}`;
  function zone2(f) {
    const p = f.properties, level = Math.max(0, LEVELS.indexOf(p.danger));
    return {
      name: p.name === "CAIC zone" ? "CAIC forecast zone" : p.name,
      center: p.center,
      id: p.center_id,
      level,
      link: p.link || p.center_link,
      // Colorado's zones have no names
      advice: level ? p.travel_advice : null,
      from: utc(p.start_date),
      until: utc(p.end_date),
      notice: p.warning?.product || null
    };
  }
  function detail(z, p) {
    if (!DETAIL || !z.level || p?.product_type !== "forecast" || utc(p.published_time) !== z.from) return null;
    const bands = (day3) => {
      const d = p.danger?.find((d2) => d2.valid_day === day3), b2 = d && BANDS.map(([k]) => d[k]);
      return b2?.every((x) => x >= 1 && x <= 5) ? b2 : null;
    };
    const problems = [...p.forecast_avalanche_problems || []].sort((a2, b2) => a2.rank - b2.rank).map((x) => ({ name: x.name, likely: x.likelihood, size: x.size, where: x.location }));
    return { now: bands("current"), next: bands("tomorrow"), problems, parts: z.id === "CAIC" ? [...new Set(p.forecast_zone?.map((x) => x.name))].sort() : [] };
  }
  const SIDES = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"], SHORT = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const BANDS = [["upper", "Above treeline"], ["middle", "Near treeline"], ["lower", "Below treeline"]];
  const where = (list2) => BANDS.map(([b2, label]) => [label, SIDES.flatMap((s, i) => list2?.includes(`${s} ${b2}`) ? SHORT[i] : [])]).filter((x) => x[1].length);
  const live = (z, now = Date.now()) => z.level > 0 && (z.until ? Date.parse(z.until) : z.from ? Date.parse(z.from) + 864e5 : 0) > now;
  const day2 = (z) => z.from && z.until ? (Date.parse(z.from) + Date.parse(z.until)) / 2 : null;
  const covers = (z, date, tz) => {
    if (!(z.level > 0 && z.from)) return false;
    const at = (t) => new Date(t).toLocaleString("sv-SE", { timeZone: tz }).slice(0, 16), noon = date + " 12:00";
    return at(z.from) <= noon && at(z.until ?? Date.parse(z.from) + 864e5) > noon;
  };
  const turn = (z, now = Date.now()) => z?.next && Date.parse(z.next.from) <= now ? { ...z, ...z.next, next: void 0 } : z;
  globalThis.Avalanche = { LEVELS, BANDS, DETAIL, mapUrl, productUrl, zone: zone2, detail, where, live, day: day2, covers, turn };
})();

// ../snow-forecast/europe.mjs
var FILES = "https://static.avalanche.report/eaws_bulletins";
var BY = ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"];
var service = (name, link, licence, credit = name) => ({ name, link, rated: !!licence, credit: licence && { text: credit, licence: licence[0], terms: licence[1] } });
var SERVICES = {
  CH: service("SLF", "https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/", BY, "WSL Institute for Snow and Avalanche Research SLF (www.slf.ch)"),
  FR: service("M\xE9t\xE9o-France", "https://meteofrance.com/meteo-montagne/alpes-du-nord/risques-avalanche", ["Licence Ouverte 2.0", "https://www.etalab.gouv.fr/licence-ouverte-open-licence/"], "Source: M\xE9t\xE9o-France"),
  "AT-05": service("Avalanche Warning Service Salzburg", "https://lawine.salzburg.at/", BY, "State of Salzburg, Avalanche Warning Service Salzburg"),
  "AT-06": service("Avalanche Warning Service Styria", "https://lawine-steiermark.at/", BY, "Daten bereitgestellt vom Lawinenwarndienst Steiermark, Amt der Steierm\xE4rkischen Landesregierung"),
  "AT-07": service("Avalanche Warning Service Tyrol", "https://avalanche.report/", BY, "Avalanche Warning Service Tyrol, avalanche.report"),
  "IT-32-BZ": service("Avalanche Warning Service South Tyrol", "https://avalanche.report/", BY, "Avalanche Warning Services of South Tyrol and Trentino, avalanche.report"),
  "IT-32-TN": service("Avalanche Warning Service Trentino", "https://avalanche.report/", BY, "Avalanche Warning Services of South Tyrol and Trentino, avalanche.report"),
  "IT-21": service("AINEVA Piedmont", "https://bollettini-en.aineva.it/", BY, "AINEVA and Piedmont"),
  "IT-23": service("AINEVA Aosta Valley", "https://bollettini-en.aineva.it/", BY, "AINEVA and Aosta Valley"),
  "IT-25": service("AINEVA Lombardy", "https://bollettini-en.aineva.it/", BY, "AINEVA and Lombardy"),
  "IT-34": service("AINEVA Veneto", "https://bollettini-en.aineva.it/", BY, "AINEVA and Veneto"),
  // Its terms want the whole warning shown or linked, never a number alone.
  NO: service("Norwegian Avalanche Warning Service", "https://www.varsom.no/en/", ["NLOD", "https://data.norge.no/nlod/en/2.0"], "Varsler fra Sn\xF8skredvarslingen i Norge og www.varsom.no"),
  // Links only. Aran allows it (CC BY 4.0), but avalanche.report's files left its bulletin out when checked on 2026-12-27.
  "ES-CT-L": { ...service("Centre de Lauegi d'Aran", "https://lauegi.report/"), absent: true },
  // The others need to give permission first, or their terms do not say.
  "AT-08": service("Avalanche Warning Service Vorarlberg", "https://lawinen-warnung.eu/"),
  "DE-BY": service("Avalanche Warning Service Bavaria", "https://lawinenwarndienst.bayern.de/"),
  "ES-AR": service("Aragon avalanche service", "https://aludes.aragon.es/"),
  AD: service("Andorra weather service", "https://www.meteo.ad/en/snowstate/general"),
  SE: service("Swedish avalanche service", "https://www.lavinprognoser.se/en/")
};
var AREAS = {
  chamonix: "FR-03",
  "val-thorens": "FR-10",
  courchevel: "FR-10",
  meribel: "FR-10",
  "val-disere": "FR-06",
  tignes: "FR-06",
  "les-arcs": "FR-06",
  "la-plagne": "FR-10",
  "alpe-dhuez": "FR-12",
  "les-deux-alpes": "FR-15",
  "la-grave": "FR-15",
  "serre-chevalier": "FR-16",
  avoriaz: "FR-01",
  flaine: "FR-01",
  megeve: "FR-03",
  "la-clusaz": "FR-02",
  zermatt: "CH-4222",
  verbier: "CH-4115",
  "st-moritz": "CH-7114",
  "davos-klosters": "CH-5123",
  laax: "CH-5124",
  andermatt: "CH-2224",
  engelberg: "CH-2122",
  "saas-fee": "CH-4223",
  "grindelwald-and-wengen": "CH-1242",
  murren: "CH-1234",
  "arosa-lenzerheide": "CH-5122",
  "crans-montana": "CH-4121",
  "st-anton": "AT-07-07",
  "lech-zurs": "AT-08-03-01",
  ischgl: "AT-07-13",
  solden: "AT-07-20",
  obergurgl: "AT-07-21",
  "stubai-glacier": "AT-07-22",
  mayrhofen: "AT-07-16",
  hintertux: "AT-07-23-02",
  kitzbuhel: "AT-07-17-02",
  saalbach: "AT-05-14",
  kitzsteinhorn: "AT-05-10",
  "bad-gastein": "AT-05-05",
  obertauern: "AT-05-04",
  schladming: "AT-06-04-01",
  "garmisch-classic": "DE-BY-30",
  zugspitze: "DE-BY-30",
  "cortina-dampezzo": "IT-34-BL-02",
  "val-gardena": "IT-32-BZ-18-02",
  "alta-badia": "IT-32-BZ-18-02",
  kronplatz: "IT-32-BZ-19",
  arabba: "IT-34-BL-01",
  "madonna-di-campiglio": "IT-32-TN-04",
  livigno: "IT-25-SO-03",
  bormio: "IT-25-SO-03",
  cervinia: "IT-23-AO-20",
  courmayeur: "IT-23-AO-22",
  "la-thuile": "IT-23-AO-15",
  monterosa: "IT-23-AO-06",
  sestriere: "IT-21-TO-03",
  grandvalira: "AD-01",
  "pal-arinsal": "AD-01",
  "ordino-arcalis": "AD-01",
  "baqueira-beret": "ES-CT-L-01",
  formigal: "ES-AR-04",
  cerler: "ES-AR-19",
  are: "SE-03",
  riksgransen: "SE-02",
  hemsedal: "NO-3032",
  voss: "NO-3031",
  narvik: "NO-3015"
};
var NAMES = {
  "FR-03": "Mont-Blanc",
  "FR-10": "Vanoise",
  "FR-06": "Haute-Tarentaise",
  "FR-12": "Grandes-Rousses",
  "FR-15": "Oisans",
  "FR-16": "Pelvoux",
  "FR-01": "Chablais",
  "FR-02": "Aravis",
  "CH-4222": "Zermatt",
  "CH-4115": "Martigny-Verbier",
  "CH-7114": "St. Moritz",
  "CH-5123": "Davos",
  "CH-5124": "Flims",
  "CH-2224": "Southern Urseren",
  "CH-2122": "Engelberg",
  "CH-4223": "Saas Fee",
  "CH-1242": "Grindelwald",
  "CH-1234": "Jungfrau - Schilthorn",
  "CH-5122": "Schanfigg",
  "CH-4121": "Montana",
  "AT-07-07": "Lechtal Alps West",
  "AT-07-13": "Samnaun Mountains",
  "AT-07-20": "Wei\xDFkugel Group",
  "AT-07-21": "Gurgler Group",
  "AT-07-22": "Stubai Alps Central",
  "AT-07-16": "Tuxer Alps East",
  "AT-07-23-02": "Zillertal Alps Northwest",
  "AT-07-17-02": "Kitzb\xFChel Alps Brixental",
  "AT-08-03-01": "Lechtal Alps Vorarlberg",
  "AT-05-14": "Kitzb\xFChel Alps Glemmtal",
  "AT-05-10": "Glockner Group North",
  "AT-05-05": "Goldberg Group Central",
  "AT-05-04": "Lower Tauern Central",
  "AT-06-04-01": "Schladming Tauern North",
  "DE-BY-30": "Werdenfels Alps",
  "IT-34-BL-02": "Ampezzo Dolomites",
  "IT-34-BL-01": "Agordo and Zoldano Dolomites",
  "IT-32-BZ-18-02": "Gr\xF6den Dolomites",
  "IT-32-BZ-19": "Prags Dolomites",
  "IT-32-TN-04": "Northern Brenta - Peller",
  "IT-25-SO-03": "Eastern Retiche Alps",
  "IT-23-AO-20": "Cervinia and Upper Valpelline Valley",
  "IT-23-AO-22": "Veny Valley",
  "IT-23-AO-15": "La Thuile Valley",
  "IT-23-AO-06": "Gressoney and Ayas Valleys Head",
  "IT-21-TO-03": "Upper Susa and Chisone Valleys",
  "AD-01": "North Zone",
  "ES-CT-L-01": "North and center of Aran",
  "ES-AR-04": "Canal Roya-Portalet",
  "ES-AR-19": "Cerler-Castanesa",
  "SE-03": "S\xF6dra J\xE4mtlandsfj\xE4llen",
  "SE-02": "Abisko/Riksgr\xE4nsfj\xE4llen",
  "NO-3032": "Hallingdal",
  "NO-3031": "Voss",
  "NO-3015": "Ofoten"
};
var serviceOf = (region2) => Object.keys(SERVICES).filter((id) => region2.startsWith(id + "-")).sort((a2, b2) => b2.length - a2.length)[0];
var LEVEL = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 };
var LINKS = { "FR-16": "https://meteofrance.com/meteo-montagne/alpes-du-sud/risques-avalanche" };
var zone = (region2, x = {}) => {
  const s = SERVICES[serviceOf(region2)];
  return { name: NAMES[region2] ?? s.name, center: s.name, id: serviceOf(region2), eu: true, rated: s.rated, absent: s.absent, credit: s.credit || void 0, level: 0, link: LINKS[region2] ?? s.link, advice: null, from: null, until: null, notice: null, ...x };
};
function current(bulletins, region2, now = Date.now()) {
  const start = (b3) => Date.parse(b3.validTime.startTime), mine = bulletins.filter((b3) => b3.regions?.some((r) => r.regionID === region2) && start(b3));
  mine.sort((a2, b3) => start(b3) - start(a2) || Date.parse(b3.publicationTime ?? 0) - Date.parse(a2.publicationTime ?? 0));
  const b2 = mine.find((b3) => start(b3) <= now), first = mine.filter((b3) => start(b3) > now).at(-1), then = first && mine.find((b3) => start(b3) === start(first));
  const next = then && rate(then), z = zone(region2, b2 && rate(b2));
  return next?.level ? { ...z, next } : z;
}
function rate(b2) {
  const iso = (t) => t && !isNaN(Date.parse(t)) ? new Date(t).toISOString() : null, until = iso(b2.validTime.endTime);
  const level = until ? Math.max(0, ...(b2.dangerRatings ?? []).map((d) => LEVEL[d.mainValue] ?? 0)) : 0;
  return { level, from: iso(b2.validTime.startTime), until };
}
async function europe(regions, old, now = Date.now(), load = get) {
  const places = {}, zones = {}, day2 = (n) => new Date(now + n * 864e5).toISOString().slice(0, 10);
  for (const g of regions) if (g.area === "Europe") {
    for (const r of g.resorts) if (AREAS[r.id]) places[r.id] = AREAS[r.id];
  }
  const ids = [...new Set(Object.values(places))];
  await Promise.all([...new Set(ids.map(serviceOf))].map(async (s) => {
    const mine = ids.filter((id) => serviceOf(id) === s);
    const [today, tomorrow] = SERVICES[s].rated ? await Promise.all([0, 1].map((d) => load(`${FILES}/${day2(d)}/${day2(d)}-${s}.json`).then((j) => j.bulletins).catch((e) => {
      if (!d) console.error(`Avalanche danger, ${s}: ${e.message}`);
    }))) : [];
    const list2 = today || tomorrow ? [...today ?? [], ...tomorrow ?? []] : null;
    for (const id of mine) {
      if (!SERVICES[s].rated) {
        zones[id] = zone(id);
        continue;
      }
      const found = list2 && current(list2, id, now), before2 = old?.zones?.[id];
      zones[id] = found?.level || found?.next || today ? found : before2?.rated ? before2 : zone(id, { gone: true });
    }
  }));
  return { zones, places };
}

// ../snow-forecast/samples.mjs
var day = (n, tz = "America/Los_Angeles", now = Date.now()) => new Date(Date.parse(new Date(now).toLocaleDateString("en-CA", { timeZone: tz }) + "T12:00Z") + n * 864e5).toISOString().slice(0, 10);
var list = (f) => Array.from({ length: 30 }, (_, i) => f(i));
function region(id, { first = 0, snow = (n) => n + 1, made, stations = {}, near = {}, station = null } = {}) {
  const g = REGIONS.find((x) => x.id === id), at = (k) => (n) => list(() => snow(n) / 2 * k);
  const heights = (n) => ({ base: at(0.5)(n), mid: at(1)(n), summit: at(2)(n) });
  return {
    region: id,
    weighted: false,
    every: 3,
    touring: g.touring,
    abroad: g.abroad,
    name: g.name,
    tz: g.tz,
    made: made ?? new Date(Date.now() + first * 864e5 - 36e5).toISOString(),
    start: day(first, g.tz),
    models: [{ id: "a", name: "Model A" }, { id: "b", name: "Model B" }],
    sources: [{ id: "a", name: "Model A", by: "Test", url: "https://example.com/", ok: true }],
    alerts: [],
    discussions: [],
    avalanche: [],
    stations,
    past: [],
    resorts: g.resorts.map((r, n) => ({
      ...r,
      stations: near[r.id],
      station,
      nws: null,
      average: heights(n),
      models: { a: heights(n), b: heights(n) },
      wx: { liquid: list(() => 0.1), lo: list(() => 20), hi: list(() => 30), wind: list(() => 10), gust: list(() => 20), level: list(() => 3e3) }
    }))
  };
}
function hours(id, { from = 30, to = 50 } = {}) {
  const g = REGIONS.find((x) => x.id === id), by = (f) => Array.from({ length: HOURS }, (_, i) => f(i)), wet = (v) => by((i) => i >= from && i < to ? v : 0);
  return { made: (/* @__PURE__ */ new Date()).toISOString(), start: day(0, g.tz), hours: HOURS, areas: Object.fromEntries(g.resorts.map((r) => [r.id, { snow: { base: wet(0.3), mid: wet(0.5), summit: wet(0.7) }, water: wet(0.05), temp: by(() => 25), level: by((i) => i < 40 ? 7e3 : 4e3), gust: by(() => 20), agree: wet(100) }])) };
}
function measured(id, now = Date.now()) {
  const from = now - now % 36e5 - 203 * 36e5, by = (n, f) => Array.from({ length: n }, (_, i) => f(i)), late = (v) => by(234, (i) => i > 130 ? v : null);
  return {
    made: new Date(now).toISOString(),
    from: new Date(from).toISOString(),
    hours: 204,
    places: { [id]: { station: "s", miles: 3, near: [{ id: "s", miles: 3 }], snow: late(1), water: late(0.1), gust: late(30) } },
    stations: { s: { name: "Test Creek", elevation: 8e3, zone: -8, depth: by(204, (i) => 20 + i / 2), water: by(204, (i) => i / 20), temp: by(204, (i) => 20 + i % 5), wind: by(204, () => 12), gust: by(204, (i) => 20 + i % 7), dir: by(204, () => 225) } }
  };
}
function season(id, { normal = true, days = 88 } = {}) {
  const by = (n, f) => Array.from({ length: n }, (_, i) => Math.round(f(i) * 10) / 10);
  return { made: new Date(Date.UTC(2026, 9, 1 + days)).toISOString(), winter: 2026, places: { [id]: { station: "s", miles: 3 } }, stations: { s: { name: "Test <Creek>", elevation: 8e3, now: by(days, (i) => i / 4), last: by(273, (i) => i / 5), normal: normal ? by(273, (i) => i / 4.5) : null } } };
}
var index = (options = {}) => REGIONS.map((g) => summary(g, region(g.id, options)));
function chains(rows, { now = Date.now(), made = now - 2 * 6e4 } = {}) {
  const wall2 = (t) => new Date(t).toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" }).split(" "), none = ["Not Reported", "Not Reported"];
  const WORDS = { "R-0": "No chain controls are in effect at this time.", "R-2": "Chains or traction devices are required on all vehicles except four wheel / all wheel drive vehicles with snow-tread tires on all four wheels.", "R-3": "Chains or traction devices are required on all vehicles, no exceptions.", RC: "Closed to traffic." };
  return { data: rows.map(([route, milepost, locationName, status, o = {}], i) => {
    const [recordDate, recordTime] = made == null ? none : wall2(made), [day2, hour] = wall2(now - 36e5);
    return { cc: {
      index: String(i),
      recordTimestamp: { recordDate, recordTime },
      location: { district: "3", locationName, nearbyPlace: "Truckee", longitude: "-120.18", latitude: "39.32", elevation: "6000", direction: "East", route, milepost: String(milepost) },
      inService: o.on ?? "true",
      statusData: { statusTimestamp: { statusDate: o.date ?? day2, statusTime: o.time ?? hour }, status, statusDescription: o.words ?? WORDS[status] ?? "Something else." }
    } };
  }) };
}

// ../snow-forecast/spots.mjs
var CHECKED = "December 2026";
var STATES = { CA: "California", NV: "Nevada", OR: "Oregon", WA: "Washington", ID: "Idaho", UT: "Utah", CO: "Colorado", NM: "New Mexico", AZ: "Arizona", WY: "Wyoming", MT: "Montana", AK: "Alaska", NH: "New Hampshire", VT: "Vermont", ME: "Maine", MA: "Massachusetts", NY: "New York" };
var SPOTS = {
  "donner-pass": { state: "CA", start: ["Donner Pass Road pullout at the Pacific Crest Trail access", 39.31637, -120.32609, 7110], park: "Pullout on old Highway 40 near the top. The lot right beside it is private. The Donner Summit Sno-Park off I-80 is the official backup and needs a permit", source: "https://web.thebackcountry.com/?p=15741", road: "https://roads.dot.ca.gov/?roadnumber=80", land: "https://www.fs.usda.gov/r05/tahoe/recreation/donner-summit-snowpark", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://www.onxmaps.com/backcountry/skiing/tahoe", "onX area list including Mount Judah. Full maps need the app"], report: ["https://snowbrains.com/public-access-now-allowed-for-one-of-lake-tahoe-cas-best-backcountry-ski-routes-the-donner-lake-run1", "2020: Donner Lake Run access allowed again"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "castle-peak": { state: "CA", start: ["Donner Summit Sno-Park", 39.33911, -120.34328, 7204], park: "South side of I-80 at the Castle Peak and Boreal exit", permit: "Sno-Park permit, $15 a day or $40 a season, November 1 to May 30", source: "https://www.fs.usda.gov/r05/tahoe/recreation/donner-summit-snowpark", road: "https://roads.dot.ca.gov/?roadnumber=80", land: "https://www.fs.usda.gov/r05/tahoe/recreation/donner-summit-snowpark", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://tahoemountainsports.com/castle-peak-backcountry-skiing", "2017 guide. Sno-Park pass needed at Boreal Ridge Road"], report: ["https://www.hikr.org/tour/post141255.html", "2019 tours, Andesite and Castle Peaks"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "tamarack-peak": { state: "NV", start: ["Mount Rose Summit lot", 39.31353, -119.89751, 8927], park: "Top of Highway 431", source: "https://climber.org/driving/MtRoseTahoe.html", road: "https://www.nvroads.com", land: "https://www.fs.usda.gov/r04/humboldt-toiyabe/recreation/opportunities/winter-sports", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://tahoemountainsports.com/mount-rose-lake-tahoe-mount-rose-pass-backcountry-skiing", "2017 guide from the Mount Rose Summit trailhead"], report: ["https://snowbrains.com/tamarack-peak-conditions-report-nov-24/", "Hourglass Bowl, November 2013"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "mount-tallac": { state: "CA", park: "No winter lot found. People use roadside turnouts at the end of Spring Creek Road, among summer homes. Legal spots only, with all four tires inside the white line, and very little room after 9 AM on powder days", source: "https://www.summitpost.org/mount-tallac/150430", road: "https://roads.dot.ca.gov/?roadnumber=89", land: "https://www.fs.usda.gov/r05/laketahoebasin/recreation/opportunities/winter-sports", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://www.summitpost.org/mount-tallac/150430", "Ski routes and Spring Creek winter access"], report: ["https://turns-all-year.com/trip-reports/march-22-2006-mt-tallac-ca", "2006 report, North Bowl"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "carson-pass": { state: "CA", start: ["Carson Pass Sno-Park, north lot", 38.69675, -119.99152, 8560], park: "The south lot by the information station suits Round Top", permit: "Sno-Park permit, $15 a day or $40 a season, November 1 to May 30. Not sold at the lots", source: "https://tahoetrailguide.com/cross-country-skiing-to-red-lake-peak/", road: "https://roads.dot.ca.gov/?roadnumber=88", land: "https://www.parks.ca.gov/?page_id=30969", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://tahoetrailguide.com/cross-country-skiing-to-red-lake-peak/", "Red Lake Peak. Sno-Park permit needed and not sold at the lots"], report: ["https://sierrarecmagazine.com/article/backcountry-paradise-at-stephens-peak/", "Reds and Stephens Peaks, updated December 2026. Meiss lot needs a Sno-Park permit"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "ebbetts-pass": { state: "CA", start: ["Lake Alpine Sno-Park", 38.48154, -120.01707, 7568], park: "Winter driving on Highway 4 ends here. The rest is over snow", plowed: "yes, but not promised every day", permit: "Sno-Park permit, $15 a day or $40 a season", source: "https://www.fs.usda.gov/r05/stanislaus/recreation/lake-alpine-sno-park", facts: ["The pass is closed in winter", "The road is groomed for snowmobiles"], road: "https://dot.ca.gov/caltrans-near-me/district-10/district-10-popular-links/mountain-passes", land: "https://www.fs.usda.gov/r05/stanislaus/recreation/lake-alpine-sno-park", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://www.summitpost.org/area/range/170939/ebbetts-pass-area.html", "Area page. Pass closed in winter"] },
  "sonora-pass": { state: "CA", park: "No checked winter lot. A 2011 page describes room to park by the closure gate past the Marine base", source: "https://climber.org/driving/SonoraPass.html", facts: ["The pass is closed in winter"], road: "https://roads.dot.ca.gov/?roadnumber=108", land: "https://www.fs.usda.gov/r04/humboldt-toiyabe/recreation/opportunities/winter-sports", classes: "https://bridgeportavalanchecenter.org/events/category/classes/", guide: ["https://www.sierradescents.com/2012/05/leavitt-peak-groove.html", "Leavitt Peak Y-Couloir, 2012"], report: ["https://snowbrains.com/sonora-pass-ca-conditions-report-11572-leavitt-peaks-y-couloir", "Leavitt Peak, May 2018"] },
  "matterhorn-peak": { state: "CA", start: ["Twin Lakes, Mono Village lot", 38.14693, -119.3777, 7102], park: "The lot belongs to a private resort at the end of the paved road", permit: "paid parking", source: "https://www.sierradescents.com/skiing/matterhorn-peak/east-ridge-ramp.html", road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r04/humboldt-toiyabe/recreation/opportunities/winter-sports", classes: "https://bridgeportavalanchecenter.org/events/category/classes/", guide: ["https://www.sierradescents.com/skiing/matterhorn-peak/east-ridge-ramp.html", "East Ridge Ramp from Twin Lakes, 2005"], report: ["https://snowbrains.com/trip-report-eastern-sierra-ca-matterhorn-peak-ski-dreams-couloir", "June 2021"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "tioga-pass": { state: "CA", park: "No checked winter lot. The road is shut at the gate near Lee Vining, where there is very little roadside room and the gate must stay clear", plowed: "no, the pass road is closed all winter", source: "https://climber.org/driving/TiogaPass.html", facts: ["Tioga Road is closed in winter", "No snowmobiles in wilderness"], road: "https://roads.dot.ca.gov/?roadnumber=120", land: "https://www.fs.usda.gov/r05/inyo/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://climberkyle.com/2022/04/30/mt-dana-dana-couloir/", "Dana Couloir and Ellery Bowl, April 2022"], report: ["https://snowbrains.com/trip-report-mt-dana-ca-dana-couloir", "Dana Couloir, June 2020"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "mammoth-lakes-basin": { state: "CA", start: ["Lake Mary Road winter closure", 37.6216, -119.005, 8615], park: "The point is on Lake Mary Road where winter driving ends, not in a lot. Park only where signs allow it", source: "https://www.mammothtrails.org/trail/93/winter-access-corridor-lakes-basin/", facts: ["Dogs on a leash inside Mammoth Lakes", "No snowmobiles in wilderness"], road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r05/inyo/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://www.mammothtrails.org/experience/161/backcountry-ski-and-snowboarding-the-sherwins-from-the-sherwins-trailhead/", "The Sherwins from Sherwin Meadows trailhead"], report: ["https://powderproject.com/trail/7001653/red-cone-bowl-ascent", "Red Cone Bowl ascent, 8,929 to 9,872 ft"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "rock-creek": { state: "CA", start: ["Rock Creek Sno-Park, East Fork", 37.49294, -118.71737, 8897], park: "The East Fork day-use lots", plowed: "yes, road and lot", permit: "Sno-Park permit", source: "https://www.fs.usda.gov/r05/inyo/recreation/sno-park-rock-creek", road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r05/inyo/recreation/sno-park-rock-creek", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://web.thebackcountry.com/mt-dade/", "Mount Dade from Little Lakes Valley, one long day"], report: ["https://turns-all-year.com/trip-reports/april-18-2016-rock-creek-eastern-sierra-ca", "Tour from Rock Creek Road, April 2016"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "bishop-creek": { state: "CA", park: "No checked winter lot. The North Lake road is shut at the gate above Aspendell, and South Lake Road at Bishop Creek Lodge", source: "https://www.inyocounty.us/sites/default/files/2026-03/Additional%20Road%20status%20information%2003.17.26.pdf", facts: ["No snowmobiles in wilderness"], road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r05/inyo/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://web.thebackcountry.com/mt-darwin-and-lamarck/", "Mounts Lamarck and Darwin from North Lake, overnight, May 2002"], report: ["https://www.highsierratopix.com/community/viewtopic.php?p=153703", "Aspendell to Blue Lake, February 2020"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "mount-shasta-avalanche-gulch": { state: "CA", start: ["Bunny Flat trailhead", 41.3538, -122.2336, 6916], park: "The road above is gated in winter", plowed: "yes, but low priority during storms", permit: "free wilderness permit, and a summit pass above 10,000 ft", source: "https://www.fs.usda.gov/r05/shasta-trinity/conditions", facts: ["Free wilderness permit needed", "Summit pass above 10,000 ft, $25", "No dogs"], land: "https://www.fs.usda.gov/r05/shasta-trinity/recreation/mt-shasta-wilderness", classes: "https://www.shastaavalanche.org/events", guide: ["https://www.mountaineers.org/activities/routes-places/mount-shasta-avalanche-gulch", "Climb and ski route"], report: ["https://www.summitpost.org/route/155406/avalanche-gulch.html", "Route page. Bunny Flat road open all year"], group: ["Shasta Mountain Guides", "https://shastaguides.com"] },
  "lassen-peak": { state: "CA", start: ["Kohm Yah-mah-nee Visitor Center lot, southwest entrance", 40.43683, -121.53314, 6718], park: "Winter driving ends at the visitor center by the southwest entrance", plowed: "the park keeps the road open to here", permit: "park entrance fee", source: "https://www.nps.gov/lavo/planyourvisit/winter.htm", facts: ["No pets on snow-covered routes"], road: "https://roads.dot.ca.gov/?roadnumber=89", land: "https://www.nps.gov/thingstodo/skiing-snowboarding-lavo.htm", guide: ["https://summitpost.org/lassen-peak-in-winter/930960", "Winter route, about 6 miles from the south entrance"], report: ["https://snowbrains.com/trip-report-lassen-peak-ca-devastated-area-to-east-ridge", "East ridge from Devastated Area, May 2021"] },
  "jakes-peak": { state: "CA", start: ["Highway 89 pullout below Jakes Peak", 38.97554, -120.10016, 6821], park: "Small pullout, room for about 10 cars in 2023. Keep all four tires inside the white line. The highway closes in storms for avalanche work", source: "https://powderproject.com/trail/7001607/jakes-peak-eastern-approach", road: "https://roads.dot.ca.gov/?roadnumber=89", land: "https://www.fs.usda.gov/r05/laketahoebasin/recreation/opportunities/winter-sports", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://powderproject.com/trail/7001607/jakes-peak-eastern-approach", "Eastern approach, 6,861 to 9,136 ft. Roadside parking"], report: ["https://rangergupta.substack.com/p/jakes-peak-backcountry-tour", "April 2023. Room for about 10 cars"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "echo-peak": { state: "CA", park: "No lot. People park on the street at the west end of Wintoon Drive, among homes. Carpool, keep quiet and follow the snow removal signs", plowed: "yes, by a 2017 guide", source: "https://web.thebackcountry.com/?p=15670", road: "https://roads.dot.ca.gov/?roadnumber=89", land: "https://www.fs.usda.gov/r05/laketahoebasin/recreation/opportunities/winter-sports", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://web.thebackcountry.com/?p=15670", "East Ridge. Park on Wintoon Street, carpool and keep quiet"], report: ["https://snowbrains.com/lake-tahoe-backcountry-report-3-pow-laps-echo-peak-april-3rd", "April 2014"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "virginia-lakes": { state: "CA", park: "We found no page that says how far the road is cleared or where to park in winter", road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r04/humboldt-toiyabe/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://web.thebackcountry.com/?p=29243", "Virginia Peak east face"], report: ["https://snowbrains.com/backcountry-trip-report-photo-tour-virginia-lakes-ca", "April 2014"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "lamoille-canyon": { state: "NV", park: "No checked winter lot. The canyon road is shut in winter, near the canyon mouth in a 2019 report", road: "https://www.nvroads.com", land: "https://www.fs.usda.gov/r04/humboldt-toiyabe/recreation/opportunities/winter-sports", guide: ["https://www.powderproject.com/trail/7000458/terminal-cancer", "Terminal Cancer, 7,436 to 9,304 ft"], report: ["https://snowbrains.com/ruby-mountains-nv-report-a-smooth-powder-lap-through-shadowy-wildfire-scorched-trees", "March 2023"] },
  "artist-point": { state: "WA", start: ["Mount Baker Ski Area upper lot, overflow and backcountry parking", 48.86261, -121.68219, 4252], park: "The highest ski area lot. Carry chains", permit: "none, by the guide", source: "https://mountaineers.org/activities/routes-places/artist-point", road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/mbs/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://mountaineers.org/activities/routes-places/artist-point", "Winter parking in the top ski-area lot, no permit"], report: ["https://www.mountaineers.org/activities/trip-reports/backcountry-ski-snowboard-artist-point-1", "January 2023"], group: ["American Alpine Institute", "https://www.alpineinstitute.com"] },
  "washington-pass": { state: "WA", start: ["Silver Star Sno-Park", 48.59843, -120.58566, 3457], park: "Highway 20 is shut to the west. The state may move the closure down the valley later in winter, and then you cannot drive to this lot", permit: "Sno-Park signs may apply", source: "https://content.govdelivery.com/accounts/WADOT/bulletins/43490c1", facts: ["North Cascades Highway closed for the winter on November 30, 2026"], road: "https://wsdot.wa.gov/travel/roads-bridges/mountain-pass-closure-and-opening-dates", land: "https://www.fs.usda.gov/r06/okanogan-wenatchee/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://www.alpineinstitute.com/the-birthday-tour/", "Birthday Tour, spring"], report: ["https://climberkyle.com/2019/05/12/wa-pass-birthday-tour/", "May 2019"], group: ["North Cascades Mountain Guides", "https://www.ncmountainguides.com"] },
  "skyline-lake": { state: "WA", start: ["Stevens Pass lot D, north side", 47.74718, -121.08797, 4051], park: "North side of the highway, at the ski area", permit: "free reservation may be needed before 10 AM on most weekends and holidays", source: "https://www.mountaineers.org/activities/routes-places/skyline-lake-skyline-ridge-tye-peak", road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/mbs/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://www.mountaineers.org/activities/routes-places/skyline-lake-skyline-ridge-tye-peak", "Route page. No parking permit"], report: ["https://www.mountaineers.org/activities/trip-reports/backcountry-ski-snowboard-skyline-lake-and-tye-peak", "December 2022"] },
  "commonwealth-basin": { state: "WA", start: ["Summit West lot", 47.42606, -121.41662, 2989], park: "The summer trailhead is not plowed, so people start from the ski area lot", permit: "the ski area charges cars without a lift ticket, $55 a day in 2024-25", source: "https://mountaineers.org/activities/routes-places/red-pass-mountain-commonwealth-basin", road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/mbs/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://mountaineers.org/activities/routes-places/red-pass-mountain-commonwealth-basin", "Red Pass and Red Mountain. Parking pass needed"], report: ["https://www.wta.org/go-hiking/trip-reports/trip_report-2026-03-02.174108345386", "Snowshoe report, March 2026. Summit parking free on weekdays"] },
  "blewett-pass": { state: "WA", start: ["Blewett Pass Sno-Park", 47.33444, -120.58065, 4105], park: "There is little parking outside the Sno-Park", permit: "Sno-Park permit", source: "https://parks.wa.gov/find-sno-parks/blewett-pass-sno-park", road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/okanogan-wenatchee/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", report: ["https://climberkyle.com/2025/01/04/diamond-head-tour/", "Diamond Head, January 2025"] },
  "mount-rainier-paradise": { state: "WA", start: ["Paradise upper lot", 46.7858, -121.73553, 5412], park: "The Longmire gate usually opens at 9 AM, and uphill traffic stops at 3 PM. Cars may be held at Longmire when the lot is full", plowed: "the park reopens the road each day when conditions allow", permit: "park entrance fee", source: "https://www.nps.gov/mora/planyourvisit/winter-travel.htm", facts: ["Carry chains November 1 to May 1", "No pets on trails or snow", "Permit needed for overnight trips"], road: "https://www.nps.gov/mora/planyourvisit/winter-travel.htm", land: "https://www.nps.gov/mora/planyourvisit/winter-recreation.htm", classes: "https://nwac.us/events", guide: ["https://home.nps.gov/mora/planyourvisit/upload/25-26-Paradise-Winter-Recreation-w-newmap_508.pdf", "Park winter map for 2025-26: Skyline, Barn Flats, Paradise Valley, Edith Creek Basin, Mazama Ridge"], report: ["https://www.mountaineers.org/activities/trip-reports/backcountry-ski-snowboard-mazama-ridge-mount-rainier", "Mazama Ridge, March 2023"] },
  "mount-st-helens": { state: "WA", start: ["Marble Mountain Sno-Park", 46.13068, -122.17135, 2669], park: "The usual winter start for the Worm Flows route", permit: "Sno-Park permit, and a climbing permit", source: "https://www.mountaineers.org/activities/routes-places/mount-st-helens-worm-flows", facts: ["Free climbing permit November to March", "Paid permits with daily limits April to October"], road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/giffordpinchot/recreation/mount-st-helens-summit", classes: "https://nwac.us/events", guide: ["https://www.mountaineers.org/activities/routes-places/mount-st-helens-worm-flows", "Worm Flows. Climbing permit needed, by lottery in season"], report: ["https://www.wta.org/go-hiking/hikes/mount-st.-helens-summit-worm-flow-route/", "Route page with hundreds of trip reports. Free winter permits November to March"] },
  "hurricane-ridge": { state: "WA", start: ["Hurricane Ridge lot", 47.9697, -123.49457, 5235], park: "Usually open 9 AM to 4 PM, Friday to Sunday and some holidays", plowed: "yes, but it can open late or close in storms", permit: "park entrance fee", source: "https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm", facts: ["Carry chains"], road: "https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm", land: "https://www.nps.gov/olym/planyourvisit/hurricane-ridge-in-winter.htm", classes: "https://nwac.us/events", guide: ["https://www.nps.gov/olym/planyourvisit/cross-country-skiing-snowshoeing-routes.htm", "Park list of ski routes"] },
  "mount-hood-south-side": { state: "OR", start: ["Timberline Lodge, Salmon River lot", 45.33117, -121.70772, 5881], park: "Day visitors use this lot or the main lodge lot", permit: "Sno-Park permit, November 1 to April 30", source: "https://timberlinelodge.com/plan-your-trip/parking-ev-charging/", facts: ["Climbing permit needed above 9,500 ft"], road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/mthood/permits/climbing-mt-hood", classes: "https://nwac.us/events", guide: ["https://mountaineers.org/activities/routes-places/mount-hood-south-side", "Route page"], report: ["https://www.mountaineers.org/activities/trip-reports/mount-hood-south-side-6", "December 5, 2026"], group: ["Timberline Mountain Guides", "https://timberlinemtguides.com"] },
  "tumalo-mountain": { state: "OR", start: ["Dutchman Flat Sno-Park", 43.9998, -121.6637, 6351], park: "A small lot that fills early", plowed: "yes", permit: "Sno-Park permit, $4 a day or $25 a year", source: "https://www.fs.usda.gov/r06/deschutes/recreation/dutchman-sno-park-trailhead", facts: ["No dogs November 1 to May 1"], road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/deschutes/recreation/dutchman-sno-park-trailhead", classes: "https://coavalanche.org/pages/education-opportunities", guide: ["https://visitbend.com/journal/backcountry-skiing-in-bend-oregon/", "Covers Tumalo and Broken Top. Updated June 2026. Sno-Park permit $4 to $25"], report: ["https://pages.uoregon.edu/dbelitz/db_virtual/db_climbing/peaks/tumalo_mt.html", "2009 East Bowl"], group: ["Three Sisters Backcountry", "https://www.threesistersbackcountry.com"] },
  "crater-lake-rim": { state: "OR", start: ["Rim Village lot", 42.91111, -122.14769, 7123], park: "No overnight parking at the rim. The road can close for days in storms", plowed: "yes, as much as the park can", permit: "park entrance fee", source: "https://www.nps.gov/places/west-rim-winter.htm", facts: ["Permit needed for winter overnight trips"], road: "https://www.tripcheck.com", land: "https://www.nps.gov/crla/planyourvisit/skiing-and-snowshoeing.htm", guide: ["https://www.nps.gov/places/west-rim-winter.htm", "West Rim winter route, up to 6 miles. No overnight at the rim lot"], report: ["https://www.patagonia.com/stories/sports/snow/backcountry-lunch/story-73872.html", "2019 ski around the lake"] },
  "mccully-basin": { state: "OR", start: ["Ferguson Ridge Sno-Park", 45.28543, -117.11965, 5197], park: "The closest Sno-Park, about a mile from the McCully trailhead", permit: "Sno-Park permit, November 1 to April 30", source: "https://tripcheck.com/Pages/Sno-Parks-Northeast-Oregon", road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/wallowa-whitman/recreation/opportunities/winter-sports", classes: "https://wallowaavalanchecenter.org/classes-events/", guide: ["https://www.nationalgeographic.com/adventure/article/ski-oregon-wallowas", "Wallowas feature, 2010"], report: ["https://wildsnow.com/27781/exploring-oregons-little-switzerland-wallowa-trip-report/", "March 2020"], group: ["Wallowa Alpine Huts", "https://www.wallowahuts.com"] },
  "broken-top": { state: "OR", start: ["Dutchman Flat Sno-Park", 43.9998, -121.6637, 6351], park: "The summer road is under snow, so this is a long approach. The lot is small and fills early", plowed: "yes", permit: "Sno-Park permit, $4 a day or $25 a year", source: "https://visitbend.com/journal/backcountry-skiing-in-bend-oregon/", facts: ["No dogs November 1 to May 1"], road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/deschutes/recreation/dutchman-sno-park-trailhead", classes: "https://coavalanche.org/pages/education-opportunities", guide: ["https://visitbend.com/journal/backcountry-skiing-in-bend-oregon/", "Covers Tumalo and Broken Top. Updated June 2026"], report: ["https://snowbrains.com/oregon-trip-report-mt-bachelor-to-broken-top-bike-to-ski-tour", "May 2021"], group: ["Three Sisters Backcountry", "https://www.threesistersbackcountry.com"] },
  "mount-bailey": { state: "OR", start: ["Three Lakes Sno-Park", 43.1075, -122.1854, 5410], park: "On Highway 230", plowed: "yes, but only as far as this lot", permit: "Sno-Park permit, November 1 to April 30", source: "https://www.fs.usda.gov/r06/umpqua/recreation/three-lakes-sno-park", facts: ["Snowmobiles nearby"], road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/umpqua/recreation/three-lakes-sno-park", guide: ["https://pages.uoregon.edu/dbelitz/db_virtual/db_climbing/peaks/mt_bailey.html", "East side from Diamond Lake, March 2004"], report: ["https://www.mountainshop.net/4-mountains-in-4-weeks-mount-bailey-ski-ascent/", "May 2023"] },
  "mount-adams-south-climb": { state: "WA", park: "No checked winter lot. Two Sno-Parks serve the area, and we found no page that says which one skiers use", permit: "Sno-Park permit needed December to March", facts: ["Rough road"], road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/giffordpinchot/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://summitpost.org/south-spur/155590", "South Spur from Cold Springs, 5,600 ft"], report: ["https://www.wta.org/go-hiking/trip-reports/trip_report-2025-06-07.182124921328", "June 2025. Rough road, Northwest Forest Pass"] },
  "mores-creek-summit": { state: "ID", start: ["Mores Creek Summit lot", 43.93184, -115.66896, 6097], park: "Fills quickly on winter weekends", source: "https://www.fs.usda.gov/r04/boise/recreation/opportunities/winter-sports", facts: ["No dogs on some groomed trails"], road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/boise/recreation/opportunities/winter-sports", guide: ["https://www.idahoaclimbingguide.com/bookupdates/pilot-peak/", "Pilot Peak, 8,128 ft, a popular winter spot"], report: ["https://www.morescreeksummit.com", "Local snow reports, up to December 2018"], group: ["Sawtooth Mountain Guides", "https://sawtoothguides.com/trips/"] },
  "banner-summit": { state: "ID", park: "We found no page that names a place to park at the pass", facts: ["Highway 21 can close for avalanche danger"], road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/sawtooth/recreation/opportunities/winter-sports", classes: "https://www.sawtoothavalanche.com/events", guide: ["https://sawtoothguides.com/trips/banner-summit-backcountry-skiing/", "Guided day tours"], report: ["https://www.morescreeksummit.com/2008/05/copper-mountain-banner-summit-may-3rd.html", "May 2008"], group: ["Sawtooth Mountain Guides", "https://sawtoothguides.com/trips/"] },
  "redfish-lake": { state: "ID", park: "No checked winter lot. A guide describes a turnout for 10 to 15 cars on Highway 75, just west of Redfish Lake Road", plowed: "yes, by the guide", source: "https://theoutbound.com/idaho/skiing/ski-to-redfish-lake", road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/sawtooth/recreation/opportunities/winter-sports", classes: "https://www.sawtoothavalanche.com/events", guide: ["https://skimo.co/heyburn-north-couloir", "Mount Heyburn north couloir, 8,600 to 9,970 ft"], report: ["https://visitsunvalley.com/searching-for-sun-valley/williams-peak-yurt/", "Williams Peak yurt in the Sawtooths, March 2013"], group: ["Sawtooth Mountain Guides", "https://sawtoothguides.com/trips/"] },
  "galena-summit": { state: "ID", start: ["Galena Summit pullout", 43.86994, -114.71248, 8701], park: "Roadside pullout at the pass", source: "https://www.powderproject.com/trail/7000189/galena-summit", road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/sawtooth/recreation/opportunities/winter-sports", classes: "https://www.sawtoothavalanche.com/events", guide: ["https://www.powderproject.com/trail/7000189/galena-summit", "8,801 to 9,602 ft"], report: ["https://ultralightbackpacking.blogspot.com/2011/01/backcountry-forays-along-ketchum-idahos.html", "January 2011, Galena Summit and Titus Ridge"], group: ["Sawtooth Mountain Guides", "https://sawtoothguides.com/trips/"] },
  "smoky-mountains": { state: "ID", park: "No checked winter lot. Baker Creek and Prairie Creek both have lots on Highway 75, but we found no page on winter use", road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/sawtooth/recreation/opportunities/winter-sports", classes: "https://www.sawtoothavalanche.com/events", guide: ["https://visitidaho.org/travel-tips/how-to-make-the-most-out-of-a-backcountry-ski-trip-in-idaho/", "Yurt trip planning near Hailey, updated 2023"], group: ["Sawtooth Mountain Guides", "https://sawtoothguides.com/trips/"] },
  "lick-creek-summit": { state: "ID", park: "No public winter lot found. It is more than 10 miles in, reached by guided snowcat or snowmobile", plowed: "no, the road is closed to normal cars in winter", road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r04/payette/recreation/opportunities/winter-sports", guide: ["https://mccalllife.com/adventure-guide-backcountry", "McCall touring guide, January 2024"], report: ["https://mccalllife.com/lick-creek-summit-adventure", "Guided tour, January 2024"], group: ["Payette Powder Guides", "https://visitmccall.org/directory/listing/payette-powder-guides"] },
  "saint-regis-basin": { state: "ID", park: "No directions here. Lookout Pass bans uphill travel in its permit area, so ask the ski area before you go", source: "https://skilookout.com/uphill-access/", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/idahopanhandle/recreation/opportunities/winter-sports", classes: "https://www.idahopanhandleavalanche.org/education/", guide: ["https://www.inlandnwroutes.com/stevens-peak-via-west-willow-ridge-6838.html", "Stevens Peak routes with ski options"], report: ["https://www.spokesman.com/stories/2017/apr/17/stevens-peak-traverse-regional-classic-climbing-ca", "Stevens Peak Traverse, April 2017"] },
  "roman-nose": { state: "ID", park: "No checked winter lot. Snowmobile pages mention a staging area on lower Snow Creek, about 16 miles away", road: "https://511.idaho.gov", land: "https://www.fs.usda.gov/r01/idahopanhandle/recreation/opportunities/winter-sports", classes: "https://www.idahopanhandleavalanche.org/education/" },
  "tony-grove": { state: "UT", start: ["Tony Grove winter lot, Highway 89", 41.88493, -111.56511, 6265], park: "The lot at the foot of Tony Grove Road. The road up is not cleared in winter", permit: "Forest Service winter pass, $10 for three days or $60 a season, December 15 to March 1", source: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/tony-grove-winter-sports-trailhead", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://powderproject.com/directory/7000989/logan-area-mountains", "One short Tony Grove tour, 449 ft"], report: ["https://utahavalanchecenter.org/observation/95537", "Utah Avalanche Center observation, Mount Magog, March 2025"] },
  "ben-lomond": { state: "UT", start: ["North Fork Park, south gate lot", 41.37113, -111.90175, 5616], park: "The park\u2019s main winter lot. The Cutler Ridge route starts farther in", plowed: "not stated for the lot. Plowing stops where the pavement ends", source: "https://ogdenvalley.udot.utah.gov/winter/", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.summitpost.org/mountain/rock/152185/ben-lomond.html", "Cutler Ridge and other winter routes"], report: ["https://utahavalanchecenter.org/observation/99316", "Utah Avalanche Center observation, Cutler Ridge, January 2026"] },
  "butler-fork": { state: "UT", start: ["Butler Fork trailhead", 40.6491, -111.6619, 7135], park: "Roadside parking only where marked. If it is full, the Mill D lot is larger", source: "https://www.theoutbound.com/utah/skiing/backcountry-ski-butler-fork", facts: ["No dogs, because these canyons supply drinking water"], road: "https://cottonwoodcanyons.udot.utah.gov/travel-resources/", land: "https://www.slc.gov/utilities/watershed/rules/", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-butler-fork", "Circle All Peak out and back"], report: ["https://utahavalanchecenter.org/route/circle-awl-route-rating", "Utah Avalanche Center route page, Circle Awl"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "cardiff-pass": { state: "UT", start: ["Alta, south side of Highway 210 between Alta Lodge and Rustler Lodge", 40.59044, -111.63459, 8645], park: "South side of Highway 210 between Alta Lodge and Rustler Lodge. The canyon can close to everyone during avalanche work", permit: "reservation for early mornings. The town changes its rules each winter", source: "https://www.skiutah.com/blog/the-first-step-to-getting-the-goods", facts: ["No dogs, because these canyons supply drinking water"], road: "https://cottonwoodcanyons.udot.utah.gov/road-closures-uphill-restrictions/", land: "https://www.slc.gov/utilities/watershed/rules/", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-cardiff-fork", "Cardiff Fork. Mill D South lot"], report: ["https://wbsguide.com/2645.php", "WBSkiing guide page for Cardiff Fork"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "white-pine-canyon": { state: "UT", start: ["White Pine trailhead", 40.5757, -111.6815, 7659], park: "The lot fills very early, and the canyon can close during avalanche work", permit: "Forest Service recreation pass", source: "https://www.theoutbound.com/utah/skiing/backcountry-ski-white-pine-fork", facts: ["No dogs, because these canyons supply drinking water"], road: "https://cottonwoodcanyons.udot.utah.gov/road-closures-uphill-restrictions/", land: "https://www.slc.gov/utilities/watershed/rules/", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-white-pine-fork", "White Pine Fork. Lot fills early"], report: ["https://utahavalanchecenter.org/route/white-pine-red-pine-lake-route-rating", "Utah Avalanche Center route page"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "timpanogos": { state: "UT", start: ["Aspen Grove trailhead", 40.40465, -111.6051, 6886], park: "Highway 92 closes for the winter just above this lot", source: "https://www.theoutbound.com/utah/skiing/skiing-utah-s-mount-timpanogos", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/skiing-utah-s-mount-timpanogos", "Aspen Grove and Primrose Cirque"], report: ["https://utahavalanchecenter.org/observation/99226", "Utah Avalanche Center observation, Aspen Grove, January 2026"] },
  "wolf-creek-pass-ut": { state: "UT", start: ["Nobletts trailhead", 40.54303, -111.09509, 7483], park: "The road above usually closes after Thanksgiving", source: "https://www.ksl.com/article/28234520/snowmobilers-upset-after-udot-plows-groomed-road", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.visitutah.com/articles/hut-to-hut-adventure", "Uinta huts and yurts, from the Mirror Lake Highway side"], report: ["https://www.wasatchmountainclub.org/view-trip-report/2024/December/8/alpine-ski-tour-uintas-wolf-creek-pass", "December 2024"] },
  "trial-lake": { state: "UT", start: ["Soapstone winter trailhead", 40.58126, -111.04876, 7772], park: "Most people go in from here by snowmobile", plowed: "yes, but only as far as this lot", source: "https://www.theoutbound.com/utah/skiing/backcountry-ski-mt-watson-in-the-uinta-mountains", facts: ["Long approach, often by snowmobile"], road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-mt-watson-in-the-uinta-mountains", "Mount Watson. Highway unplowed, snowmobile approach from Soapstone"] },
  "fairview-canyon": { state: "UT", start: ["Fairview winter trailhead lot", 39.67903, -111.31306, 8850], park: "On Highway 31 at Skyline Drive", source: "https://www.recreation.gov/camping/poi/252606", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/manti-lasal/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", report: ["https://utahavalanchecenter.org/observation/91651", "Utah Avalanche Center observation, Skyline region, January 2025"] },
  "la-sal-mountains": { state: "UT", start: ["Geyser Pass winter lot", 38.4772, -109.27809, 9593], park: "The road may need four-wheel drive or chains. The pass itself is about 2.5 miles past the end of plowing", plowed: "yes, to this lot", permit: "free", source: "https://www.fs.usda.gov/r04/manti-lasal/recreation/geyser-pass-winter-recreation-area", facts: ["Free parking", "No snowmobiles in Gold Basin"], road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/manti-lasal/recreation/geyser-pass-winter-recreation-area", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.discovermoab.com/winter-activities/", "Geyser Pass Road plowed to 9,600 ft. May need 4WD or chains"], report: ["https://snowbrains.com/la-sal-range-ut-report-spooky-desert-mountains-red-rocks-and-blower-powder-skiing", "April 2022"] },
  "franklin-basin": { state: "UT", start: ["Franklin Basin winter trailhead", 41.93047, -111.56372, 6651], park: "The lot at the foot of Franklin Basin Road", source: "https://fs.usda.gov/r04/uinta-wasatch-cache/recreation/trails/franklin-basin-winter-trail-772-snow", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", report: ["https://utahavalanchecenter.org/observation/99492", "Utah Avalanche Center observation, January 2026"] },
  "grizzly-gulch": { state: "UT", start: ["Alta, Albion lot", 40.59136, -111.62901, 8695], park: "The upper Alta lot. The canyon can close during avalanche work", permit: "ski area rules and reservations apply", source: "https://www.theoutbound.com/utah/skiing/backcountry-ski-grizzly-gulch", facts: ["No dogs, because these canyons supply drinking water"], road: "https://cottonwoodcanyons.udot.utah.gov/road-closures-uphill-restrictions/", land: "https://www.slc.gov/utilities/watershed/rules/", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-grizzly-gulch", "Route page"], report: ["https://utahavalanchecenter.org/route/grizzly-gulch-twin-lakes-pass-route-rating", "Utah Avalanche Center route page"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "days-fork": { state: "UT", start: ["Spruces Campground lot", 40.64096, -111.63727, 7373], park: "Roadside parking only in marked areas", plowed: "yes, the lot is kept open all winter", permit: "Forest Service recreation pass", source: "https://www.skiutah.com/blog/the-first-step-to-getting-the-goods", facts: ["No dogs, because these canyons supply drinking water"], road: "https://cottonwoodcanyons.udot.utah.gov/travel-resources/", land: "https://www.slc.gov/utilities/watershed/rules/", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.theoutbound.com/utah/skiing/backcountry-ski-days-fork", "From the Spruces lot to Peak 10561"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "abajo-mountains": { state: "UT", start: ["Dalton Springs winter trailhead", 37.87538, -109.43484, 8419], park: "About 5 miles west of Monticello", plowed: "yes, from Monticello to here", source: "https://www.fs.usda.gov/r04/manti-lasal/recreation/harts-draw-highway", road: "https://udottraffic.utah.gov", land: "https://www.fs.usda.gov/r04/manti-lasal/recreation/opportunities/winter-sports", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://www.visitutah.com/articles/an-uncommon-confluence", "Skiing near Monticello"] },
  "cameron-pass": { state: "CO", start: ["Cameron Pass lot", 40.52047, -105.89375, 10276], park: "The Zimmerman Lake lot is larger, and suits Montgomery Pass and Diamond Peaks", source: "https://trails.colorado.gov/trailheads/cameron-pass-23024", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.visitftcollins.com/blog/stories/post/cameron-pass-the-backcountry-jewel-of-fort-collins/", "Montgomery Pass, Diamond Peaks and Seven Utes, March 2025"], report: ["https://www.cmc.org/education-adventure/trips/trip-reports/backcountry-skiing-splitboarding-2013-cameron-pass", "March 2025"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "buffalo-pass": { state: "CO", start: ["Dry Lake trailhead", 40.53451, -106.78499, 8266], park: "Fills early. No parking on the county road", permit: "free Winter Backcountry Permit, which you can pick up at the lot", source: "https://www.steamboatchamber.com/plan-your-trip/visit-responsibly/know-before-you-go/winter-recreation/buffalo-pass/", facts: ["Free Winter Backcountry Permit needed"], road: "https://www.cotrip.org", land: "https://www.steamboatchamber.com/plan-your-trip/visit-responsibly/know-before-you-go/winter-recreation/buffalo-pass/", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.onxmaps.com/backcountry/skiing/buffalo-pass", "onX area list, 22 zones. Full maps need the app"], report: ["https://www.steamboatmagazine.com/2021/02/23/348240/the-backcountry-beckons-at-the-intersection-of-beauty-and-danger", "Steamboat backcountry feature, February 2021"] },
  "rabbit-ears-pass": { state: "CO", park: "No checked point. Forest Service winter maps name East and West Summit lots on US 40, and they fill early", permit: "free", facts: ["East Summit lot allows snowmobiles, West Summit lot does not"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/mbrtb/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.steamboatchamber.com/plan-your-trip/visit-responsibly/know-before-you-go/winter-recreation/rabbit-ears-pass/", "East Summit lot motorized, West Summit lot non-motorized. Lots fill early"], report: ["https://cmc.org/education-adventure/trips/routes-places/walton-peak", "Walton Peak trail, high point 10,135 ft"] },
  "hidden-valley-co": { state: "CO", start: ["Hidden Valley lot", 40.394, -105.6545, 9386], park: "Lower Hidden Valley is open all year, by the guide", permit: "park entrance fee", source: "https://www.cmc.org/education-adventure/trips/routes-places/rmnp-hidden-valley", road: "https://www.nps.gov/romo/planyourvisit/road_status.htm", land: "https://www.nps.gov/romo/planyourvisit/winter-recreation.htm", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.cmc.org/education-adventure/trips/routes-places/rmnp-hidden-valley", "2.2 miles, high point 11,600 ft"], report: ["https://opensnow.com/news/post/insider-s-guide-to-backcountry-skiing-estes-park-colorado", "Hidden Valley and Flattop, January 2019"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "brainard-lake": { state: "CO", start: ["Brainard Gateway trailhead", 40.0799, -105.5323, 10060], park: "The road beyond is closed to cars in winter", plowed: "yes", permit: "$10 a day in winter", source: "https://www.fs.usda.gov/r02/arp/recreation/brainard-lake-gateway-trailhead", facts: ["Dogs on roads only, on a leash"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/brainard-lake-gateway-trailhead", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://cmc.org/education-adventure/trips/routes-places/brainard-lake-rec-area-winter-gateway", "Trailhead page"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "berthoud-pass": { state: "CO", start: ["Berthoud Pass lot", 39.79818, -105.77665, 11329], park: "East side of US 40", source: "https://www.fs.usda.gov/r02/arp/recreation/berthoud-pass-trailhead-cdt-access", facts: ["Dogs on a hand-held leash", "No snowmobiles"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/berthoud-pass-trailhead-cdt-access", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://frontrangeskimo.squarespace.com/berthoud-pass-north", "North side drainages and lots"], report: ["https://www.cmc.org/education-adventure/trips/routes-places/current-creek-hidden-knoll-perfect-trees", "Current Creek route page"], group: ["Friends of Berthoud Pass", "https://berthoudpass.org"] },
  "loveland-pass": { state: "CO", start: ["Loveland Pass lot", 39.6635, -105.8789, 11988], park: "On US 6 at the top of the pass", source: "https://www.fs.usda.gov/r02/arp/recreation/loveland-pass-trailhead", facts: ["Dogs on a hand-held leash"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/loveland-pass-trailhead", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.cmc.org/education-adventure/trips/routes-places/loveland-pass", "Route page"], report: ["https://frontrangeskimo.squarespace.com/blog-1/2019/12/19/backcountry-skiing-loveland-pass", "December 2019"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "vail-pass": { state: "CO", start: ["Vail Pass Rest Area lot", 39.52855, -106.21774, 10594], park: "For skiers and snowshoers since winter 2024-25. Snowmobiles use Black Lakes", permit: "winter recreation fee", source: "https://huts.org/blog/vail-pass-parking-changes-winter-2024-2025/", facts: ["Shared with snowmobiles in many areas"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.onxmaps.com/backcountry/skiing/vail-pass", "onX area list, Uneva Ridge. Full maps need the app"], report: ["https://www.vailmag.com/outdoors/2017/02/getting-to-know-vail-pass", "How Vail Pass is managed, February 2017"] },
  "hoosier-pass": { state: "CO", start: ["Hoosier Pass lot", 39.36173, -106.063, 11536], park: "Highway 9 is usually open all year", permit: "Forest Service permit, by the guide", source: "https://cmc.org/education-adventure/trips/routes-places/hoosier-pass-1", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.cmc.org/education-adventure/trips/routes-places/north-star-mountain", "North Star Mountain, high point 13,614 ft"], report: ["https://www.14ers.com/php14ers/tripreport.php?trip=15249", "January 2024"] },
  "ashcroft": { state: "CO", start: ["Ashcroft trailhead, Castle Creek Road", 39.0537, -106.7993, 9507], park: "East side of the road, and the point may be off by a few hundred feet. Cars get towed from the Toklat lot", plowed: "not stated. The lot is sometimes roped off for plowing", source: "https://huts.org/trailhead/ashcroft-express-creek-winter/?h=428&i=1", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.stio.com/blogs/news/top-spring-ski-routes-in-aspen", "Castle Creek Road routes, updated December 2022"], report: ["https://snowbrains.com/aspen-co-backcountry-report-cold-temperatures-perfect-snow/", "Castle Creek, February 2021"], group: ["Aspen Expeditions", "https://aspenexpeditions.com"] },
  "marble": { state: "CO", start: ["Town of Marble trailhead", 39.06967, -107.19089, 7948], park: "We found no page on winter parking here", plowed: "not stated for the lot. A 2012 article says the quarry road is plowed most winters", source: "https://trails.colorado.gov/trailheads/town-of-marble-27959", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.cmc.org/education-adventure/trips/routes-places/marble-peak", "Marble Peak from Mud Gulch on Quarry Road"], report: ["https://wildsnow.com/7859/marble-yule-skiing-access/", "Quarry road access history, 2012"], group: ["Aspen Expeditions", "https://aspenexpeditions.com"] },
  "washington-gulch": { state: "CO", start: ["Washington Gulch winter trailhead", 38.91542, -107.00152, 9461], park: "The state lists this as the winter trailhead", source: "https://trails.colorado.gov/trailheads/washington-gulch-22649", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/gmug/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://powderproject.com/trail/7001138/coneys-ridge-approach", "Coney's Ridge, 9,465 to 10,833 ft"], report: ["https://matadornetwork.com/read/crested-butte-backcountry/", "Washington Gulch and nearby areas, February 2024"], group: ["Irwin Guides", "https://irwinguides.com"] },
  "red-mountain-pass": { state: "CO", start: ["Red Mountain Pass, west side lot", 37.89864, -107.71222, 11111], park: "Park nose in, on the west side only. Plows turn around on the east side", plowed: "yes, after the highway lanes", source: "https://www.codot.gov/news/2023/november/winter-backcountry-users-watch-where-you-park", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/gmug/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.skywardmountaineering.com/san-juans-backcountry-skiing", "Guide service page, Ouray"], report: ["https://turns-all-year.com/trip-reports/february-1-2015-red-mtn-pass-co-commodore", "West side of the pass, February 2015"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "coal-bank-pass": { state: "CO", start: ["Coal Bank Pass, west side lot", 37.69911, -107.77904, 10678], park: "Use the west side, not the pull-off with the restrooms", source: "https://coloradobirdingtrail.com/site/coal-bank-pass/", facts: ["Some areas nearby are closed to snowmobiles"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/sanjuan/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.powderproject.com/directory/7000973/coal-bank-pass", "Four short ski lines near the pass"], report: ["https://www.alpineinstitute.com/route-profile-engineer-mountain-standard-winter-route/", "Engineer Mountain winter route"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "lizard-head-pass": { state: "CO", start: ["Lizard Head Pass lot", 37.81291, -107.9071, 10270], park: "Highway 145 is kept open all year", permit: "Forest Service permit, by the guide", source: "https://www.cmc.org/education-adventure/trips/routes-places/lizard-head-pass", facts: ["Some areas nearby are closed to snowmobiles"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/sanjuan/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.durangotrails.org/trails/telluride-area-trails/trout-lake-telluride/", "Groomed railroad grade for cross-country skiing"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "williams-lake-taos": { state: "NM", start: ["Williams Lake hikers' lot", 36.57947, -105.43996, 10198], park: "About 2 miles above the ski area. The dirt road is fine for ordinary cars only when it is free of snow and ice", source: "https://fs.usda.gov/r03/carson/recreation/trails/williams-lake-trail", road: "https://nmroads.com", land: "https://www.fs.usda.gov/r03/carson/conditions/winter-conditions-safety", classes: "https://taosavalanchecenter.org/classes-events/", guide: ["https://summitpost.org/wheeler-peak-w-face-ski-descent/444073", "Wheeler Peak west face. Trailhead about 10,160 ft"], report: ["https://www.14ers.com/php14ers/tripreport.php?trip=4178", "Lake Fork Peak, April 2008"] },
  "jones-pass": { state: "CO", start: ["Jones Pass winter trailhead", 39.77118, -105.85477, 10459], park: "Large lot shared with snowmobiles", plowed: "yes, but the last 800 ft may not be cleared after a big storm, so be ready to park lower", source: "https://frontrangeskimo.squarespace.com/jones-pass", facts: ["Dogs on a hand-held leash"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/jones-pass-trailhead-cdt-access", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://frontrangeskimo.squarespace.com/jones-pass", "Large lot shared with snowmobiles"], report: ["https://cmc.org/education-adventure/trips/routes-places/butler-gulch", "Butler Gulch route page"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "kebler-pass": { state: "CO", start: ["Kebler Pass winter trailhead", 38.86806, -107.02324, 9283], park: "A lot built for winter parking, shared with snowmobiles", source: "https://www.recreation.gov/camping/poi/10068766", facts: ["Busy snowmobile route", "The pass road is closed to cars in winter"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/gmug/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.onxmaps.com/backcountry/skiing/crested-butte", "onX area list for Crested Butte. Full maps need the app"], report: ["https://travelcrestedbutte.com/?p=27571", "Kebler winter trailhead, busy snowmobile corridor"], group: ["Irwin Guides", "https://irwinguides.com"] },
  "mayflower-gulch": { state: "CO", start: ["Mayflower Gulch trailhead", 39.43039, -106.16558, 10971], park: "East side of Highway 91", plowed: "usually, but maybe not right after a big storm", source: "https://www.theoutbound.com/colorado/snowshoeing/snowshoe-the-mayflower-gulch", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.powderproject.com/directory/7000524/mayflower-gulch", "Six ski lines and six ascents"], report: ["https://www.summitdaily.com/sports/mayflower-gulch-a-hidden-backcountry-gem-worth-the-pilgrimage/", "Summit Daily feature"] },
  "saint-marys-glacier": { state: "CO", start: ["St. Mary's Glacier paid lot", 39.82537, -105.64463, 10341], park: "No roadside parking", permit: "$20 a car in 2025, by cash or check", source: "https://cmc.org/education-adventure/trips/routes-places/st-marys-glacier", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://cmc.org/education-adventure/trips/routes-places/st-marys-glacier", "Route page"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "molas-pass": { state: "CO", start: ["Molas Pass overlook lot", 37.73709, -107.69743, 10906], park: "On US 550 at the pass", source: "https://www.durangotrails.org/trails/colorado-trail-high-country/molas-pass/", facts: ["Some areas nearby are closed to snowmobiles"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/sanjuan/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.durango.org/places/trail-systems/molas-pass", "Cross-country and snowshoe trails. Warns of avalanche terrain"], report: ["https://wildsnow.com/?p=34227", "Aladdin's Lamp hut near Silverton, March 2024"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "san-francisco-peaks": { state: "AZ", park: "No checked lot for touring. Arizona Snowbowl\u2019s uphill route is closed for 2026-27, and it sends Humphreys Trail users to Lot 1", source: "https://www.snowbowl.ski/the-mountain/parking-information/", facts: ["Above tree line, stay on trails or snow cover", "No camping in the Inner Basin"], road: "https://www.az511.gov", land: "https://www.fs.usda.gov/r03/coconino/alerts/occupancy-and-use-prohibition-san-francisco-peaks-alpine-tundra-and-inner-basin", guide: ["https://www.snowbowl.ski/backcountry-access", "Snowbowl backcountry access points"], report: ["https://arc.lib.montana.edu/snow-science/objects/ISSW16_P3.40.pdf", "Paper on the Kachina Peaks permit"] },
  "teton-pass": { state: "WY", start: ["Teton Pass lot", 43.4973, -110.95541, 8431], park: "On the left at the top, coming from Jackson. Park close together and keep plow turnouts clear", permit: "free", source: "https://www.fs.usda.gov/r04/bridger-teton/recreation/teton-pass-trailhead", facts: ["Summit lot is for day use only", "Dogs on a leash at the lot"], road: "https://www.wyoroad.info", land: "https://www.fs.usda.gov/r04/bridger-teton/recreation/teton-pass-trailhead", classes: "https://bridgertetonavalanchecenter.org/avalanche-education/", guide: ["https://www.nationalgeographic.com/adventure/article/ski-teton-pass", "2010 overview"], report: ["https://buckrail.com/teton-pass-ambassador-says-skier-stewardship-cooperation-needed/", "Parking manners: park tight, keep plow turnouts clear, leash dogs (December 2024)"], group: ["Teton Backcountry Alliance", "https://www.tetonbackcountryalliance.org"] },
  "grand-teton-national-park": { state: "WY", start: ["Taggart Lake trailhead", 43.69281, -110.73269, 6630], park: "Winter driving ends here. The road north is closed November 1 to April 30", plowed: "the park keeps the road open to here", permit: "park entrance fee", source: "https://www.nps.gov/grte/planyourvisit/roads.htm?fullweb=1", facts: ["Some areas close for wildlife December to April", "Dogs only on roads, on a leash"], road: "https://www.wyoroad.info", land: "https://www.nps.gov/grte/planyourvisit/skiing-and-snowshoeing.htm", classes: "https://bridgertetonavalanchecenter.org/avalanche-education/", guide: ["https://57hours.com/best-of/jackson-hole-backcounty-skiing/", "Lists 25 Short and Maverick, updated September 2026"], report: ["https://www.feedthehabit.com/teton-time-epic-backcountry-skiing-in-grand-teton-national-park/", "March 2011"], group: ["Exum Mountain Guides", "https://exumguides.com"] },
  "togwotee-pass": { state: "WY", park: "No checked point. Skiers use pullouts on US 26 just below the pass, on the Teton side", source: "https://peakrover.com/?p=183", facts: ["Some areas close for wildlife December 1 to May 1"], road: "https://www.wyoroad.info", land: "https://www.fs.usda.gov/r04/bridger-teton/recreation/opportunities/winter-sports", classes: "https://bridgertetonavalanchecenter.org/avalanche-education/", guide: ["https://powderproject.com/directory/7000978/togwotee-pass", "Two ski lines and three ascents"], report: ["https://peakrover.com/?p=183", "January 2023. Pull-outs on Highway 26"] },
  "snowy-range-pass": { state: "WY", start: ["Green Rock trailhead", 41.34847, -106.217, 9820], park: "At the winter gate on Highway 130, which is closed over the pass. No trailers", permit: "$5 a day", source: "https://www.fs.usda.gov/r02/mbrtb/recreation/green-rock-trailhead", road: "https://www.wyoroad.info", land: "https://www.fs.usda.gov/r02/mbrtb/recreation/opportunities/winter-sports", report: ["https://frontrangeskimo.squarespace.com/blog-1/2018/6/7/snowy-range-pass-and-medicine-bow-peak", "June 2018. Highway 130 closed all winter over the pass"] },
  "cooke-city": { state: "MT", start: ["Cooke City lot known as the Dump", 45.01763, -109.93602, 7553], park: "On Woody Creek Road at the edge of town", source: "https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-woody-ridge", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/opportunities/winter-sports", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-woody-ridge", 'Woody Ridge from the "Dump" lot'], report: ["https://mtavalanche.com/node/34222", "Avalanche center observation, Republic Creek, February 2025"], group: ["Beartooth Powder Guides", "https://beartoothpowder.com"] },
  "bacon-rind": { state: "MT", start: ["Bacon Rind pullout, US 191", 44.970809, -111.078609, 7027], park: "East side of US 191. There is a second pullout half a mile on", permit: "Yellowstone rules apply", source: "https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-bacon-rind", facts: ["No pets on the trail"], road: "https://www.511mt.net", land: "https://www.nps.gov/places/000/bacon-rind-trailhead-wk4.htm", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-bacon-rind", "2,000 ft gain from the pull-out past the Gallatin bridge"], report: ["https://powderproject.com/trail/7001256/bacon-rind-ridge-ascent", "Ridge ascent, 7,072 to 8,892 ft"] },
  "lionhead": { state: "MT", start: ["Targhee Pass lot, US 20", 44.67383, -111.27404, 7085], park: "The avalanche center describes a tour from Targhee Pass. We found no page on winter parking there", source: "https://mtavalanche.com/entityprint/pdf/node/31229", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/opportunities/winter-sports", classes: "https://www.mtavalanche.com/workshops/calendar", report: ["https://www.mtavalanche.com/entityprint/pdf/node/28195", "Avalanche center observation, Lionhead Ridge, February 2023"] },
  "beehive-basin": { state: "MT", start: ["Beehive Basin trailhead", 45.30714, -111.38427, 7931], park: "The road up is steep and slippery", source: "https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-beehive-basin", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/opportunities/winter-sports", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-beehive-basin", "Route page"], report: ["https://outsidebozeman.com/magazine/archives/winter-2015-16/kickin-hive", "December 2015"] },
  "hyalite-canyon": { state: "MT", start: ["Blackmore trailhead, Hyalite Reservoir", 45.48519, -110.9799, 6720], park: "The road closes to vehicles about April 1 to May 15", plowed: "yes, the county plowed the road to the reservoir in 2020", source: "https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-mt-blackmore", road: "https://www.outsidebozeman.com/community/clubhouse/canyon-caretakers", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/opportunities/winter-sports", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://outsidebozeman.com/trails-tours/ski-tours/ski-tour-mt-blackmore", "Mount Blackmore from the reservoir lot"], report: ["https://mtavalanche.com/node/32109", "Avalanche center observation, History Rock, November 2024"] },
  "marias-pass": { state: "MT", start: ["Marias Pass lot", 48.31729, -113.35289, 5232], park: "By the obelisk on US 2", source: "https://www.summitpost.org/autumn-creek-trailhead-marias-pass-access-point-gnp/595787", facts: ["Register at the trailhead box", "No pets on trails", "Take care at rail crossings"], road: "https://www.511mt.net", land: "https://www.nps.gov/glac/planyourvisit/crosscountryskiing.htm", classes: "https://www.flatheadavalanche.org/education/", guide: ["https://www.summitpost.org/autumn-creek-trailhead-marias-pass-access-point-gnp/595787", "Autumn Creek trailhead, popular with winter skiers"], report: ["https://hungryhorsenews.com/news/2025/jan/22/skiing-calf-robe-a-fun-challenge", "Calf Robe Mountain, January 2025"], group: ["Glacier Adventure Guides", "https://glacieradventureguides.com"] },
  "jewel-basin": { state: "MT", start: ["Foot of Jewel Basin Road", 48.13605, -114.00728, 3087], park: "The lot at the foot of the 7-mile road. Nobody confirms that the lot is cleared", plowed: "no, not the road up", source: "https://dailyinterlake.com/news/2016/jan/07/basin-still-a-jewel-in-winter-6/", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/flathead/recreation/opportunities/winter-sports", classes: "https://www.flatheadavalanche.org/education/", guide: ["https://summitpost.org/mount-aeneas-winter-route/601851", "Mount Aeneas winter route"], report: ["https://dailyinterlake.com/news/2016/jan/07/basin-still-a-jewel-in-winter-6/", "January 2016. Access road not plowed"], group: ["Glacier Adventure Guides", "https://glacieradventureguides.com"] },
  "lolo-pass": { state: "MT", start: ["Lolo Pass Visitor Center", 46.63494, -114.57836, 5232], park: "At the visitor center on US 12", permit: "winter pass, $5 a day or $35 a season, usually December to March", source: "https://www.fs.usda.gov/r01/nezperce-clearwater/recreation/lolo-pass-visitor-center", facts: ["Most trails are groomed"], road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/nezperce-clearwater/recreation/lolo-pass-visitor-center", classes: "https://missoulaavalanche.org/events/category/education/", guide: ["https://visitidaho.org/things-to-do/nordic-skiing-snowshoeing/lolo-pass-2/", "Winter Recreation Pass needed. Mostly groomed trails"] },
  "battle-pass": { state: "WY", start: ["Bottle Creek lot, Highway 70 closure gate", 41.17752, -106.88712, 8598], park: "At the winter closure gate on Highway 70", source: "https://www.fs.usda.gov/r02/mbrtb/recreation/trails/bottle-creek-trails", road: "https://www.wyoroad.info", land: "https://www.fs.usda.gov/r02/mbrtb/recreation/opportunities/winter-sports" },
  "powder-river-pass": { state: "WY", start: ["Powder River Pass pullout", 44.15001, -107.08033, 9658], park: "On US 16 at the pass. Drifts can reach 10 ft beside the highway", source: "https://fs.usda.gov/r02/bighorn/recreation/powder-river-interpretive-site", road: "https://www.wyoroad.info", land: "https://www.fs.usda.gov/r02/bighorn/recreation/opportunities/winter-sports", guide: ["https://www.powderproject.com/directory/7000919/bighorn-mountains", "Lists lines at Powder River Pass and Antelope Butte"], report: ["https://theoutbound.com/isaac-parsons/backcountry-in-bighorns", "Bighorns near Antelope Butte"] },
  "turnagain-pass": { state: "AK", start: ["Tincan lot", 60.79574, -149.19879, 999], park: "Seward Highway, milepost 68", permit: "free", source: "https://highways.dot.gov/sites/fhwa.dot.gov/files/existing-conditions-memo-2.pdf", facts: ["Snowmobile season runs through April 30"], road: "https://511.alaska.gov", land: "https://www.fs.usda.gov/r10/chugach/recreation/opportunities/winter-sports", guide: ["https://wildsnow.com/3159/turnagain-pass-tincan-skiing/", "Tincan, May 2010"], report: ["https://www.cnfaic.org/observations/tincan/", "Avalanche center observation, Tincan"], group: ["Girdwood Backcountry Guides", "https://www.alaska.org/detail/girdwood-backcountry-guides"] },
  "hatcher-pass": { state: "AK", start: ["Fishhook trailhead lot", 61.76679, -149.26546, 2702], park: "Mile 16.5 on Hatcher Pass Road", plowed: "not stated for the lot. The state keeps the paved road open all winter", permit: "$5 a day", source: "https://dnr.alaska.gov/parks/aspunits/matsu/fishhooktrl.htm", road: "https://511.alaska.gov", land: "https://dnr.alaska.gov/parks/aspunits/matsu/hatcherpassema.htm", guide: ["https://www.alaska.org/detail/hatcher-pass", "Mile 16 pullout. State plows to Independence Bowl"], report: ["https://www.cnfaic.org/observations/microdot-9/", "Avalanche center observation, Microdot, February 2018"], group: ["Girdwood Backcountry Guides", "https://www.alaska.org/detail/girdwood-backcountry-guides"] },
  "thompson-pass": { state: "AK", start: ["Thompson Pass pullout", 61.13184, -145.73637, 2669], park: "Pullout at the pass. The guide also uses lots near the hairpin to the south and at Mile 29", permit: "free, by map data", source: "https://zackfields.blogspot.com/2017/04/thompson-pass-basics.html", road: "https://511.alaska.gov", guide: ["https://zackfields.blogspot.com/2017/04/thompson-pass-basics.html", "Terrain, routes and guidebooks, April 2017"], report: ["https://joe-stock-4y5n.squarespace.com/valdez", "Guided trip page"], group: ["Alaska Guide Collective", "https://www.alaskaguidecollective.com"] },
  "summit-lake-ak": { state: "AK", start: ["Seward Highway Mile 48 pullout, Manitoba", 60.6688, -149.47919, 1321], park: "A quarter mile north of the Lower Summit Lake viewpoint", source: "https://www.alaska.org/detail/manitoba-cabin", road: "https://511.alaska.gov", land: "https://www.fs.usda.gov/r10/chugach/recreation/opportunities/winter-sports", guide: ["https://www.alaska.org/detail/manitoba-cabin", "Manitoba Mountain, Seward Highway Mile 48"], report: ["https://www.peninsulaclarion.com/life/doyle-sexton-open-peninsula-eyes-to-nearby-backcountry-skiing", "December 2017, Manitoba, Fresno and Tenderfoot"], group: ["Alaska Guide Collective", "https://www.alaskaguidecollective.com"] },
  "tuckerman-ravine": { state: "NH", start: ["Pinkham Notch Visitor Center", 44.2564, -71.25351, 2023], park: "Fills early on good days", permit: "free, by map data", source: "https://whitemountainski.co/pages/guide-to-skiing-tuckerman-ravine", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", classes: "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/", guide: ["https://whitemountainski.co/pages/guide-to-skiing-tuckerman-ravine", "Guide shop page"], report: ["https://mountainwandering.blogspot.com/2026/03/tuckerman-ravine-pilgrimage.html", "March 2026"], group: ["Guides and courses listed by the avalanche center", "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/"] },
  "gulf-of-slides": { state: "NH", start: ["Pinkham Notch Visitor Center", 44.2564, -71.25351, 2023], park: "Fills early on good days", permit: "free, by map data", source: "https://amcnh.org/?p=6786", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", classes: "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/", guide: ["https://outmap.pro/route/gulf-of-slides-trail-httcuCYVEzjJCvenkzdHPB", "Climb from Pinkham Notch"], report: ["https://whitemountainski.co/blogs/white-mountain-backcountry-conditions/early-season-gos-12-13-25", "December 2025"], group: ["Guides and courses listed by the avalanche center", "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/"] },
  "baldface-glade": { state: "NH", start: ["Baldface Circle and Slippery Brook trailhead, Route 113", 44.23751, -71.01501, 502], park: "On Route 113. The other Slippery Brook trailhead, off Town Hall Road, closes in winter", source: "https://www.trailfinder.info/trails/trail/baldface-glade", facts: ["Dogs on a leash"], road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", guide: ["https://www.trailfinder.info/trails/trail/baldface-glade", "Slippery Brook trailhead on NH-113. Dogs on leash"], report: ["https://mwvvibe.com/backcountry-preview-with-gba/", "South Baldface, November 2019"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/baldface"] },
  "maple-villa-glade": { state: "NH", start: ["Maple Villa lot", 44.10142, -71.14361, 597], park: "70 East Branch Road in Intervale. Overflow parking is at Route 16 and Town Hall Road when signed", source: "https://andrew-drummond-9ab4.squarespace.com/maplevillaglade", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", guide: ["https://granitebackcountryalliance.org/bartlett-mountain", "About 2,000 ft of drop"], report: ["https://mwvvibe.com/granite-backcountry-alliance/", "Maple Villa and other glades, February 2018"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/bartlett-mountain"] },
  "west-side-glade": { state: "NH", address: "629 West Side Road, Bartlett, NH", park: "Park only in the lot at this address, not on the street. Come back later if it is full", facts: ["Private land"], road: "https://newengland511.org", guide: ["https://granitebackcountryalliance.org/westsideglade", "Private land. Lot only at 629 West Side Road, no street parking. Come back later if full"], report: ["https://northeastexplorer.com/granite-backcountry-alliance-skiing/", "About the group's glades, February 2026"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/westsideglade"] },
  "cooley-jericho-glade": { state: "NH", address: "12 Trumpet Round Road, Easton, NH", park: "A small lot at this address", road: "https://newengland511.org", guide: ["https://granitebackcountryalliance.org/cooleyjericho-glade", "The group's page for this glade"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/cooleyjericho-glade"] },
  "crescent-ridge-glade": { state: "NH", start: ["Crescent Ridge trailhead, end of Randolph Hill Road", 44.39158, -71.2866, 1938], park: "At the end of Randolph Hill Road", source: "https://www.trailfinder.info/trails/trail/crescent-ridge-glade", facts: ["Dogs on a leash"], road: "https://newengland511.org", guide: ["https://www.trailfinder.info/trails/trail/crescent-ridge-glade", "Town of Randolph. End of Randolph Hill Road. Dogs on leash"], group: ["Granite Backcountry Alliance", "https://www.trailfinder.info/trails/trail/crescent-ridge-glade"] },
  "ski-tow-glade": { state: "NH", start: ["Mount Prospect Ski Tow lot, Route 3", 44.45706, -71.5769, 1382], park: "Large dirt lot on Route 3, about 2 miles south of downtown Lancaster", source: "https://www.trailfinder.info/trails/trail/ski-tow-glade", road: "https://newengland511.org", guide: ["https://granitebackcountryalliance.org/ski-tow-glade", "The group's page for this glade"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/ski-tow-glade"] },
  "the-pike-glades": { state: "NH", address: "2719 Mt. Moosilauke Highway, Pike, NH", park: "Park at this address", road: "https://newengland511.org", guide: ["https://granitebackcountryalliance.org/the-pike-glades", "The group's page for these glades"], report: ["https://amcnh.org/?p=3553", "February 2025"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/the-pike-glades"] },
  "black-and-white-glade": { state: "ME", start: ["Black Mountain of Maine lot", 44.57631, -70.61251, 924], park: "At the east end of the glade. The local group also names East Andover Road", permit: "follow the ski area\u2019s uphill policy", source: "https://granitebackcountryalliance.org/black-white-glade", facts: ["Private land, so stay in the approved areas"], road: "https://newengland511.org", guide: ["https://granitebackcountryalliance.org/black-white-glade", "Private land. Stay in the approved areas"], report: ["https://www.sunjournal.com/2019/12/06/mountain-to-mountain-ski-glade-connects-two-rumford-mountains/", "2019 news feature"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org/black-white-glade"] },
  "oquossoc-glade": { state: "ME", start: ["Bald Mountain trailhead", 44.95185, -70.79152, 1521], park: "The local group uses this lot for the glade", source: "https://mainetrailfinder.com/trails/trail/bald-mountain-trail-oquossoc", road: "https://newengland511.org", guide: ["https://highpeaksalliance.org/blog/oquossoc-glade-is-ready-for-snow/", "September 2026. Use the Bald Mountain lot"], report: ["https://unofficialnetworks.com/2026/08/21/glade-network-bald-mountain/", "August 2026 news of the new glades"], group: ["High Peaks Alliance", "https://highpeaksalliance.org/blog/oquossoc-glade-is-ready-for-snow/"] },
  "doublehead": { state: "NH", start: ["Doublehead trailhead, Dundee Road", 44.16161, -71.15074, 1528], park: "The ski trail starts at this lot", source: "https://www.trailfinder.info/trails/trail/doublehead-mountain", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", guide: ["https://newenglandskihistory.com/cccskitrails/NewHampshire/doublehead.php", "CCC trail history, 1,500 to 1,600 ft drop"], report: ["https://sectionhiker.com/hiking-north-and-south-doublehead/", "Hiking article on Doublehead, November 2014"], group: ["Granite Backcountry Alliance", "https://granitebackcountryalliance.org"] },
  "mount-cardigan": { state: "NH", start: ["AMC Cardigan Lodge lot", 43.64953, -71.87806, 1390], park: "774 Shem Valley Road in Alexandria", plowed: "yes, but the road can still be hard driving", source: "https://www.outdoors.org/resources/amc-outdoors/outdoor-resources/best-backcountry-skiing-at-mount-cardigan/", road: "https://newengland511.org", guide: ["https://www.outdoors.org/resources/amc-outdoors/outdoor-resources/best-backcountry-skiing-at-mount-cardigan/", "Duke's, Alexandria, Kimball and Mowglis trails, January 2022"], report: ["https://weirs.com/a-spring-skiing-adventure-on-mount-cardigan/", "April 2015"] },
  "mount-moosilauke": { state: "NH", start: ["Ravine Road winter parking", 43.97765, -71.81596, 2106], park: "Off Highway 118, about halfway up Ravine Road. The carriage road starts at Breezy Point instead", plowed: "not certain. The road is partly open in winter, and one hiker found it unplowed", source: "https://www.fs.usda.gov/r09/whitemountain/alerts/forest-roads-status", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/opportunities/winter-sports", guide: ["https://sectionhiker.com/climbing-mt-moosilauke-by-the-historic-carriage-road-trail-in-winter/", "Winter climb by the Carriage Road, on foot"], report: ["https://www.hikethewhites.com/moos4/index.html", "March 1998"] },
  "katahdin-chimney-pond": { state: "ME", start: ["Abol Bridge winter lot, Golden Road", 45.83446, -68.96226, 594], park: "Park roads are closed in winter, so it is about a 16-mile ski in. The Golden Road is private", plowed: "not stated for this lot. Public plowing ends at Millinocket Lake", permit: "park registration, and an application for trips above tree line", source: "https://baxterstatepark.org/winter-basics/", facts: ["No pets", "Apply 7 to 10 days ahead for winter travel above tree line"], road: "https://newengland511.org", land: "https://baxterstatepark.org/winter-basics/", guide: ["https://downeast.com/ski-mount-katahdin/", "2019 feature. About a 16-mile ski in, park roads closed"] },
  "brandon-gap": { state: "VT", start: ["Long Trail lot, top of Brandon Gap", 43.83968, -72.96858, 2170], park: "Serves the Sunrise and Goshen bowls. Bear Brook has its own winter lot a mile east", source: "https://www.trailfinder.info/trails/trail/brandon-gap-backcountry-recreation-area", facts: ["Most forest roads are closed in winter"], road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/gmfl/recreation/opportunities/winter-sports", guide: ["https://catamounttrail.org/bc-zones/brandon-gap-backcountry-recreation-area/", "The four ski zones and where each skin track starts"], report: ["https://snowbrains.com/trip-report-early-season-pow-turns-brandon-gap-vt", "December 2018"], group: ["Catamount Trail Association", "https://catamounttrail.org/bc-zones/bc-zones/brandon-gap-rasta/"] },
  "braintree-mountain": { state: "VT", start: ["Braintree Mountain Forest lot", 43.94384, -72.75043, 1242], park: "At Riford Brook and Laroque Roads. No shoulder parking when it is full", source: "https://www.trailfinder.info/trails/trail/braintree-mountain-forest-backcountry-trails-and-glades", facts: ["Pets allowed"], road: "https://newengland511.org", guide: ["https://www.trailfinder.info/trails/trail/braintree-mountain-forest-backcountry-trails-and-glades", "Lot at Riford Brook and Laroque Roads. No shoulder parking when full. Pets allowed"], group: ["Catamount Trail Association", "https://catamounttrail.org/bc-zones/bc-zones/braintree-mountain-forest-rasta/"] },
  "dutch-hill": { state: "VT", start: ["Dutch Hill lot", 42.81884, -73.00613, 1903], park: "910 VT Route 100 in Readsboro", source: "https://catamounttrail.org/bc-zones/bc-zones/dutch-hill-recreation-area-dhash/", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/gmfl/recreation/opportunities/winter-sports", guide: ["https://catamounttrail.org/bc-zones/bc-zones/dutch-hill-recreation-area-dhash/", "The group's page for this zone"], group: ["Catamount Trail Association", "https://catamounttrail.org/bc-zones/bc-zones/dutch-hill-recreation-area-dhash/"] },
  "willoughby-state-forest": { state: "VT", start: ["State lot, south end of Lake Willoughby", 44.7107, -72.02394, 1311], park: "On Route 5A at the south end of the lake", permit: "free, by map data", source: "https://catamounttrail.org/skinless-intermediate-tour-willoughby-state-forest/", facts: ["No cutting of trees"], road: "https://newengland511.org", land: "https://fpr.vermont.gov/recreation/activities/skiing-and-riding", guide: ["https://catamounttrail.org/skinless-intermediate-tour-willoughby-state-forest/", "4 mile up and down tour, about 1,100 ft. State lot on Route 5A"], group: ["Catamount Trail Association", "https://catamounttrail.org/bc-zones/bc-zones/willoughby-state-forest-nekbc/"] },
  "camels-hump": { state: "VT", start: ["Monroe trail winter lot, Camel's Hump Road", 44.31584, -72.84136, 1248], park: "The winter lot is about 0.3 miles below the main lots", source: "https://www.vtstateparks.com/assets/pdf/camels_hump_trails.pdf", facts: ["No cutting of trees"], road: "https://newengland511.org", land: "https://fpr.vermont.gov/recreation/activities/skiing-and-riding", guide: ["https://blog.uvm.edu/sjacob15/2025/01/26/winter-in-camels-hump-state-park/", "State park winter visit, January 2025"] },
  "thunderbolt-trail": { state: "MA", start: ["Thiel Road lot", 42.63242, -73.13946, 1212], park: "The ski trail starts here. Roads to the summit are closed in winter", source: "https://www.bostonmagazine.com/?p=2639817", facts: ["Dogs on a leash", "Some trails are shared with snowmobiles"], land: "https://www.mass.gov/locations/mount-greylock-state-reservation", report: ["https://www.wbur.org/onlyagame/2015/12/26/skiing-thunderbolt-nowicki-uphill", "December 2015"], group: ["Thunderbolt Ski Runners", "https://www.thunderboltski.com/"] },
  "mount-marcy": { state: "NY", start: ["Adirondack Loj lots", 44.18343, -73.96354, 2199], park: "Pay on the road near the booth", permit: "$25 a day, or $15 after 1 PM", source: "https://adk.org/hiker-parking-at-heart-lake/", facts: ["Skis or snowshoes required with 8 inches of snow", "Dogs on a leash"], road: "https://511ny.org", land: "https://dec.ny.gov/places/high-peaks-wilderness-complex", guide: ["https://pureadirondacks.com/blogs/adirondack-skiing-riding/backcountry-skiing-mt-marcy-trip", "Van Hoevenberg Trail from the Loj"], report: ["https://www.adirondackexplorer.org/?p=94466", "Undated winter report"], group: ["Barkeater Trails Alliance", "https://www.betatrails.org"] },
  "wright-peak": { state: "NY", start: ["Adirondack Loj lots", 44.18343, -73.96354, 2199], park: "Pay on the road near the booth", permit: "$25 a day, or $15 after 1 PM", source: "https://adk.org/hiker-parking-at-heart-lake/", facts: ["Skis or snowshoes required with 8 inches of snow", "Dogs on a leash"], road: "https://511ny.org", land: "https://dec.ny.gov/places/high-peaks-wilderness-complex", guide: ["https://www.powderproject.com/trail/7000199/wright-peak-ski-trail", "Ski trail, 2,174 to 4,225 ft"], report: ["https://www.adirondackexplorer.org/outtakes/wright-peak-adirondack-backcountry-skiing", "Trip report, no date"], group: ["Barkeater Trails Alliance", "https://www.betatrails.org"] },
  "wolf-creek-pass-co": { state: "CO", start: ["Pass summit lot, north side of US 160", 37.48333, -106.80306], top: "Point 11820 above Lobo Overlook", park: "Large lot at the top, open all year", plowed: "yes", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/riogrande/recreation/wolf-creek-trailhead-cdt-access", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://summitpost.org/wolf-creek-pass/617980", "Lobo Overlook, Powerline and The Plunge. Parking east of the summit"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "monarch-pass": { state: "CO", start: ["Pass summit on US 50", 38.49666, -106.32558], top: "South Monarch Ridge", park: "Open all year at the pass", facts: ["Dogs on a leash or under voice control", "Snowmobiles use the area"], road: "https://www.cotrip.org", land: "https://fs.usda.gov/r02/psicc/recreation/monarch-pass-overlook-trailhead-cdt-access", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.powderproject.com/trail/7001294/monarch-pass-point-11692", "Point 11692, 504 ft climb from the US 50 pullout"], report: ["https://www.cmc.org/education-adventure/trips/routes-places/old-monarch-pass", "Club route page, high point 11,350 ft"], group: ["57hours guides", "https://57hours.com/adventure/backcountry-skiing-monarch-pass/"] },
  "bolton-valley-backcountry": { state: "VT", from: "Bolton Valley village", top: "Bolton Mountain", park: "Start at the resort village", facts: ["Backcountry ticket needed, $20 midweek and $40 on peak weekends", "No dogs"], road: "https://newengland511.org", land: "https://www.boltonvalley.com/the-resort/uphill-policy/", guide: ["https://catamounttrail.org/wp-content/uploads/Section-22_-Trail-Description-and-Shuttle-Directions.pdf", "Catamount Trail to Trapp Family Lodge, 9.4 miles, advanced"], report: ["https://www.skimaven.com/post/my-first-bolton-trapp-trail-backcountry-ski-excursion", "Bolton to Trapp Trail, March 2008"], group: ["Bolton Valley backcountry map", "https://www.boltonvalley.com/wp-content/uploads/2025/11/Bolton-BC-and-Nordic-map-2025-2026-web-a1-1.pdf"] },
  "mount-mansfield-west-side": { state: "VT", from: "Underhill State Park", top: "Mount Mansfield", park: "Underhill State Park is closed for the season in winter, so check where you can park", facts: ["No cutting of trees"], road: "https://newengland511.org", land: "https://fpr.vermont.gov/recreation/activities/skiing-and-riding", guide: ["https://outmap.pro/route/teardrop-trail-6s6SP9bV3PKQ6iZR61ArVR", "Teardrop Trail route and history"], report: ["https://www.skimaven.com/post/earning-some-powdery-turns", "CCC road from Underhill State Park, January 2013"], group: ["Mansfield Backcountry Alliance", "https://catamounttrail.org/mansfield-backcountry-alliance-mba/"] },
  "bullion-basin": { state: "WA", from: "Crystal Mountain, upper lot C", top: "Bullion Peak", park: "Upper lot C at Crystal Mountain", facts: ["The free uphill pass covers one route only", "No dogs on the ski area"], road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.crystalmountainresort.com/policies/uphill-travel", classes: "https://nwac.us/events", guide: ["https://www.powderproject.com/trail/7000578/bullion-basin-ascent", "Park in upper lot C and skin the cat road"], report: ["https://www.mountaineers.org/activities/trip-reports/backcountry-ski-snowboard-crystal-mountain-backcountry-8", "December 12, 2026, Bullion Basin trail"], group: ["The Mountaineers", "https://www.mountaineers.org/activities/trip-reports/backcountry-ski-snowboard-crystal-mountain-backcountry-8"] },
  "tilly-jane": { state: "OR", start: ["Tilly Jane Sno-Park", 45.41444, -121.60139], top: "Tilly Jane A-frame", park: "Sno-Park permit needed November to April, $5 a day", road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/mthood/recreation/tilly-jane-sno-park", classes: "https://nwac.us/events", guide: ["https://mountaineers.org/activities/routes-places/tilly-jane", "Sno-Park to the A-frame, 1,900 ft up by a 2.7 mile trail"], report: ["https://turns-all-year.com/trip-reports/december-3-mt-hood-tilly-jane-to-cooper-spur", "December 2011"], group: ["Timberline Mountain Guides", "https://timberlinemtguides.com"] },
  "bear-lake": { state: "CO", start: ["Bear Lake trailhead", 40.31324, -105.64822], top: "Flattop Mountain", park: "Bear Lake lot in Rocky Mountain National Park", road: "https://www.nps.gov/romo/planyourvisit/road_status.htm", land: "https://www.nps.gov/romo/planyourvisit/winter-recreation.htm", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.powderproject.com/trail/7000106/flattop-mountain-approach", "Flattop approach, 9,480 to 12,298 ft, from the Bear Lake lot"], report: ["https://opensnow.com/news/post/insider-s-guide-to-backcountry-skiing-estes-park-colorado", "Hidden Valley and Flattop, January 2019"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "convict-lake": { state: "CA", start: ["Convict Lake", 37.58919, -118.85434], top: "Mount Morrison", park: "No overnight parking past the sign", facts: ["No snowmobiles in wilderness"], road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r05/inyo/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://www.powderproject.com/trail/7000824/morrison-chute-ascent", "Morrison Chute ascent, 7,618 to 10,656 ft. No overnight parking past the sign"], report: ["https://climberkyle.com/2022/04/26/the-fingers-of-esha/", "Esha Peak from nearby McGee Creek, April 2022"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "ross-peak-meadows": { state: "MT", start: ["Brackett Creek trailhead", 45.8456, -110.9022], top: "Ross Peak", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/brackett-creek-trailhead", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://www.outsidebozeman.com/places/tours/ski-tour-texas-meadows", "Texas Meadows from Brackett Creek, 2,200 ft approach"], report: ["https://mtavalanche.com/node/33816", "Avalanche center observation, The Throne, January 2025"], group: ["Crosscut Mountain Sports Center", "https://www.crosscutmt.org/"] },
  "mount-ellis": { state: "MT", start: ["New World Gulch, Bear Canyon Road", 45.60699, -110.92145], top: "Mount Ellis", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/custergallatin/recreation/opportunities/winter-sports", classes: "https://www.mtavalanche.com/workshops/calendar", guide: ["https://outsidebozeman.com/backyard-bounty", "Loop from New World Gulch, 2,940 ft of climbing"], report: ["https://mtavalanche.com/node/27993", "Avalanche center observation, February 2023"] },
  "june-lake": { state: "CA", top: "Carson Peak", facts: ["No snowmobiles in wilderness"], road: "https://roads.dot.ca.gov/?roadnumber=395", land: "https://www.fs.usda.gov/r05/inyo/recreation/opportunities/winter-sports", classes: "https://www.esavalanche.org/local-avalanche-course-providers/", guide: ["https://web.thebackcountry.com/carson-peak/", "Carson Bowl and Devils Slide"], report: ["https://climberkyle.com/2023/05/16/carson-peak-carson-bowl/", "Carson Bowl, May 2023"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "teton-canyon": { state: "WY", top: "Table Mountain", park: "The canyon road is closed to cars in winter", road: "https://www.wyoroad.info", land: "https://www.recreation.gov/camping/poi/231928", classes: "https://bridgertetonavalanchecenter.org/avalanche-education/", guide: ["https://57hours.com/best-of/jackson-hole-backcounty-skiing/", "Covers Teton Canyon, updated September 2026"], report: ["https://tenthousandtoofar.com/2026/02/17/two-days-two-laps-alta-dena-north-chicken-knob-teton-canyon-wy-02-09-25/", "February 2026"], group: ["Yostmark tours at Grand Targhee", "https://www.grandtarghee.com/activities-events/activity-finder/yostmark-backcountry-tours"] },
  "waterhouse-peak": { state: "CA", start: ["Luther Pass, Highway 89", 38.78694, -119.94583], top: "Waterhouse Peak", park: "Pullouts at Luther Pass. Keep all four tires inside the white line", road: "https://roads.dot.ca.gov/?roadnumber=89", land: "https://www.fs.usda.gov/r05/laketahoebasin/recreation/opportunities/winter-sports", classes: "https://www.sierraavalanchecenter.org/courses-by-external-providers", guide: ["https://web.thebackcountry.com/?p=15642", "7,716 to 9,497 ft, park at the pass"], report: ["https://laketahoenews.net/2017/03/waterhouse-provides-lines-adventure-seekers", "March 2017. Park in the pullouts at the summit"], group: ["Tahoe Backcountry Alliance", "https://www.tahoebackcountryalliance.org"] },
  "east-portal": { state: "CO", start: ["East Portal trailhead, Moffat Tunnel", 39.9025, -105.6436], top: "James Peak", park: "The lots can fill early on weekends", plowed: "sources disagree about the road, so check before you go", facts: ["Dogs on a hand-held leash"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/forest-lakes-trailhead", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.cmc.org/education-adventure/trips/routes-places/east-portal-trailhead", "Trailhead page"], report: ["https://www.skimag.com/adventure/trip-report-james-peak-wilderness-colorado-3710/?scope=anon", "James Peak Wilderness from East Portal, March 2010"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "quandary-peak": { state: "CO", from: "Quandary trailhead, County Road 851", top: "Quandary Peak", park: "Small winter lot on Blue Lakes Road, no reservation in winter", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/quandary-peak-th-47", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://summitpost.org/east-ridge-ski-routes/164850", "East Ridge. Small winter lot at the snow closure"], report: ["https://snowbrains.com/trip-report-east-ridge-summit-of-quandary-peak-co", "East Ridge and bowls on skis, March 2024"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "santa-fe-baldy": { state: "NM", start: ["Winsor trailhead, Ski Santa Fe lot", 35.79633, -105.80128], top: "Santa Fe Baldy", park: "Ski Santa Fe lot. The ski area may send you to other parking", road: "https://nmroads.com", guide: ["https://www.onxmaps.com/backcountry/skiing/taos-and-santa-fe", "onX area list: Santa Fe Baldy, Penitente, Nambe Cirque. Full maps need the app"], report: ["https://www.summitpost.org/view_object.php?object_id=451279", "Nambe Chutes, April 2008"] },
  "onion-valley": { state: "CA", from: "Onion Valley road end", top: "University Peak", park: "Road usually open May to November", facts: ["Mostly a spring spot"], road: "https://www.inyocounty.us/sites/default/files/2026-03/Additional%20Road%20status%20information%2003.17.26.pdf", land: "https://fs.usda.gov/r05/inyo/recreation/onion-valley-campground", guide: ["https://climber.org/driving/OnionValley.html", "Driving directions"], report: ["https://www.sierradescents.com/2025/06/university-peak-hourglass.html", "University Peak, June 1, 2025"], group: ["Sierra Mountain Guides", "https://sierramtnguides.com"] },
  "tennessee-pass": { state: "CO", start: ["Tennessee Pass, US 24", 39.3625, -106.31111], top: "Homestake Peak", facts: ["Shared with snowmobiles in many areas"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://elevationoutdoors.com/?p=59256", "Homestake Peak from the Crane Park trailhead, 2018"], report: ["https://wanderingtherockies.squarespace.com/blog/backcountry-skiing-homestake-peak-leadville-colorado", "Homestake Peak, late March"] },
  "lost-trail-pass": { state: "MT", start: ["Lost Trail Pass, US 93", 45.6933, -113.9483], top: "Saddle Mountain", park: "Parking at the pass", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/bitterroot/recreation/opportunities/winter-sports", classes: "https://missoulaavalanche.org/events/category/education/", guide: ["https://www.visitmt.com/listings/general/national-forest-trail/saddle-mountain-lost-trail-pass-ski-trail", "Saddle Mountain, 4.8 km from the ski area"], report: ["https://hikemt.blogspot.com/2011/01/we-skied-cdt.html", "Chief Joseph Pass, January 2011"] },
  "arctic-valley-backcountry": { state: "AK", from: "Arctic Valley Ski Area lot", top: "Rendezvous Peak", park: "Ski area lot, $5 a day", road: "https://511.alaska.gov", land: "https://dnr.alaska.gov/parks/aspunits/chugach/arcticvalleyalpenglow.htm", guide: ["https://powderproject.com/trail/7001597/rendezvous-peak", "Rendezvous Peak from the ski area lot. $5 parking"], report: ["https://www.cnfaic.org/observations/arctic-valley-28/", "Avalanche center observation"], group: ["Alaska Guide Collective", "https://www.alaskaguidecollective.com"] },
  "anthony-lakes-backcountry": { state: "OR", from: "Anthony Lakes ski area", top: "Angell Peak", park: "Sno-Park permit needed November to April", road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/wallowa-whitman/recreation/opportunities/winter-sports", classes: "https://wallowaavalanchecenter.org/classes-events/", report: ["https://turns-all-year.com/trip-reports/march-13-2015-anthony-lakes-elkhorns-deliver", "March 2015"] },
  "santiam-pass": { state: "OR", from: "Santiam Pass, US 20", top: "Three Fingered Jack", road: "https://www.tripcheck.com", classes: "https://coavalanche.org/pages/education-opportunities", guide: ["https://pages.uoregon.edu/dbelitz/db_virtual/db_climbing/peaks/jack_ski_summit.html", "Three Fingered Jack from the Santiam Pass Sno-Park"], report: ["https://turns-all-year.com/trip-reports/january-1-2012-santiam-pass", "January 2012"], group: ["Three Sisters Backcountry", "https://www.threesistersbackcountry.com"] },
  "mount-baldy": { state: "CA", start: ["Manker Flat", 34.26501, -117.63083], top: "Mount San Antonio", park: "The road gate may be closed in winter", facts: ["The Forest Service closed these trails for six days in December 2026. Check for a closure first"], land: "https://www.fs.usda.gov/r05/angeles/recreation/manker-flat-campground", guide: ["https://sierradescents.com/2009/01/baldy-bowl.html", "Ski Hut Trail and Baldy Bowl, 6,200 to 10,000 ft"] },
  "buffalo-mountain": { state: "CO", from: "Buffalo Cabin trailhead, Ryan Gulch Road", top: "Buffalo Mountain", facts: ["Not recommended for dogs, because of the rocks"], road: "https://www.cotrip.org", land: "https://www.recreation.gov/camping/poi/10082510", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.powderproject.com/trail/7000493/silver-couloir", "Silver Couloir, 9,720 to 12,736 ft"], report: ["https://snowbrains.com/buffalo-mountain-co-backcountry-report-silver-couloir", "April 2025"] },
  "ophir": { state: "CO", from: "Ophir town", top: "Waterfall Basin", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/gmug/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://peakvisor.com/en/ski-touring-articles/backcountry-telluride.html", "Telluride area article covering Ophir"], report: ["https://matadornetwork.com/read/57-hours-telluride-backcountry-ski-tour/", "Guided day from Ophir, February 2022"], group: ["San Juan Mountain Guides", "https://mtnguide.net"] },
  "grand-mesa": { state: "CO", start: ["Mesa Creek, Highway 65", 39.06895, -108.09019], park: "Sled hill lot", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/gmug/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.summitpost.org/grand-mesa-mesa-creek-backcountry-ski-area-guide/246148", "Sled hill lot, Jumbo Lake and Mesa Creek trees, about 1,000 ft climbs"], report: ["https://www.visitgrandjunction.com/blog/post/backcountry-skiing-on-the-grand-mesa/", "Local article, November 2024"] },
  "gash-point": { state: "MT", start: ["Gash Creek trailhead", 46.41431, -114.27186], top: "Gash Point", plowed: "only now and then", road: "https://www.511mt.net", land: "https://www.fs.usda.gov/r01/bitterroot/recreation/gash-creek-trailhead", classes: "https://missoulaavalanche.org/events/category/education/", guide: ["https://summitpost.org/gash-point/365951", "3,117 ft climb. Skiers usually take the ridge"], report: ["https://mt-adventures.blogspot.com/p/ski-route-descriptions.html", "Bitterroot ski route descriptions"] },
  "mount-thielsen": { state: "OR", start: ["Mount Thielsen Sno-Park", 43.14625, -122.1264], top: "Mount Thielsen", park: "Sno-Park permit needed November to April", road: "https://www.tripcheck.com", land: "https://www.fs.usda.gov/r06/umpqua/recreation/mount-thielsen-sno-park", guide: ["https://pages.uoregon.edu/dbelitz/db_virtual/db_climbing/peaks/mt_thielsen.html", "Ski trips to the saddle below the summit, latest May 2017"], report: ["https://tareef.tech/blog/mount-thielsen", "May 2024"] },
  "guanella-pass": { state: "CO", start: ["Winter gate, Georgetown side", 39.60962, -105.71728], top: "Mount Bierstadt", park: "Park at the winter gate on the Georgetown side", road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/arp/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://powderproject.com/trail/7001906/guanella-pass-north-approach", "From the winter gate to 11,663 ft"], group: ["Colorado Mountain School", "https://coloradomountainschool.com"] },
  "independence-pass": { state: "CO", from: "Pass summit, spring only", top: "Mountain Boy Peak", park: "The pass usually opens in late May", facts: ["A spring spot"], road: "https://www.cotrip.org", land: "https://www.fs.usda.gov/r02/whiteriver/recreation/opportunities/winter-sports", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.onxmaps.com/backcountry/skiing/independence-pass", "onX area list, 2 zones. Full maps need the app"], report: ["https://wildsnow.com/7472/independence-pass-backcountry-skiing/", "May 2012, Geissler area"], group: ["Aspen Expeditions", "https://aspenexpeditions.com"] },
  "ammonoosuc-ravine": { state: "NH", start: ["Ammonoosuc Ravine trailhead", 44.26695, -71.36132], top: "Upper Ammonoosuc Ravine", park: "$5 a day", road: "https://newengland511.org", land: "https://www.fs.usda.gov/r09/whitemountain/recreation/ammonoosuc-ravine-trailhead", classes: "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/", guide: ["https://outmap.pro/guidebooks/mount-washington/route/ammo-central-gully-kYB3wyAtNMyi5PNihjtRoF", "Central Gully route page"], group: ["Guides and courses listed by the avalanche center", "https://www.mountwashingtonavalanchecenter.org/course-providers-guide-services/"] },
  "mill-creek-canyon": { state: "UT", start: ["Winter gate, Mill Creek Canyon", 40.70042, -111.71242], top: "Gobblers Knob", park: "$5 fee. The winter gate is about 5 miles up", facts: ["Dogs allowed"], road: "https://udottraffic.utah.gov", classes: "https://utahavalanchecenter.org/education/on-snow-classes/all-classes", guide: ["https://summitpost.org/millcreek-canyon/595807", "Canyon overview. $5 fee, winter gate about 5 miles up"], report: ["https://utahavalanchecenter.org/route/porter-fork-gobblers-knob-route-rating", "Utah Avalanche Center route page"], group: ["Wasatch Backcountry Alliance", "https://wasatchbackcountryalliance.org"] },
  "snodgrass-mountain": { state: "CO", from: "Snodgrass trailhead, Gothic Road", top: "Snodgrass Mountain", park: "Roadside parking", facts: ["Private land is close by, so check the closure sign at the trailhead"], road: "https://www.cotrip.org", land: "https://trails.colorado.gov/trails/snodgrass-21331", classes: "https://avalanche.state.co.us/find-avalanche-course", guide: ["https://www.theoutbound.com/colorado/skiing/backcountry-ski-at-snodgrass-mountain", "Roadside parking about 3 miles northwest of the resort"], report: ["https://matadornetwork.com/read/crested-butte-backcountry/", "Crested Butte areas, February 2024"], group: ["Irwin Guides", "https://irwinguides.com"] },
  "chinook-pass": { state: "WA", from: "Pass summit, spring only", top: "Naches Peak", park: "The pass closed for the winter on November 18, 2026", facts: ["A late spring spot", "No pets on trails or snow"], road: "https://wsdot.wa.gov/travel/roads-bridges/mountain-pass-closure-and-opening-dates", land: "https://www.nps.gov/mora/planyourvisit/winter-recreation.htm", classes: "https://nwac.us/events", guide: ["https://www.mountaineers.org/activities/trip-reports/yakima-and-naches-peaks-ski-mo", "Yakima and Naches Peaks, June 2022"] },
  "alpental-valley": { state: "WA", start: ["Snow Lake trailhead, Alpental", 47.4454, -121.423], top: "Snow Lake divide", park: "Northwest Forest Pass needed", road: "https://wsdot.com/travel/real-time/mountainpasses", land: "https://www.fs.usda.gov/r06/mbs/recreation/opportunities/winter-sports", classes: "https://nwac.us/events", guide: ["https://mountaineers.org/activities/routes-places/source-lake", "Source Lake winter route, 3,100 to 4,100 ft. Northwest Forest Pass"], report: ["https://www.wta.org/go-hiking/trip-reports/trip_report-2025-12-31.180130526071", "Snow Lake and Source Lake, December 31, 2025"], group: ["The Mountaineers", "https://mountaineers.org/activities/routes-places/source-lake"] }
};
var spotsFile = (regions) => ({ checked: CHECKED, states: STATES, spots: Object.fromEntries(regions.filter((g) => g.touring).flatMap((g) => g.resorts.map(({ id, lat, lon, base: base2, summit }) => [id, { lat, lon, base: base2, summit, ...SPOTS[id] }]))) });

// ../snow-forecast/page.test.mjs
var playwright;
try {
  playwright = createRequire("http://127.0.0.1/x")("playwright");
} catch {
}
var skip = playwright ? false : "Playwright is not installed";
var TYPE = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", txt: "text/plain" };
var server;
var browser;
var base;
before(async () => {
  if (skip) return;
  server = createServer(async (q, s) => {
    const path = decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html");
    try {
      s.writeHead(200, { "Content-Type": (TYPE[path.split(".").pop()] ?? "text/plain") + "; charset=utf-8" }).end(await readFile(new URL("public" + path, "http://127.0.0.1/x")));
    } catch {
      if (!s.headersSent) s.writeHead(404);
      s.end();
    }
  }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await playwright.chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});
async function open(path = "", { prefs, data = {}, wait = {}, width = 390, accounts = { users: {}, docs: {} }, clock, at, chain } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, permissions: ["clipboard-read", "clipboard-write", ...at ? ["geolocation"] : []], geolocation: at, timezoneId: "America/Los_Angeles", serviceWorkers: "block" });
  if (prefs !== void 0) await context.addInitScript((p) => {
    if (!sessionStorage.seeded) {
      sessionStorage.seeded = 1;
      localStorage.setItem("snow-prefs", p);
    }
  }, typeof prefs === "string" ? prefs : JSON.stringify(prefs));
  const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  await context.route((u) => u.hostname !== "127.0.0.1", (route) => {
    const q = route.request(), url = q.url(), say = (status, body) => route.fulfill({ status, headers, contentType: "application/json", body: JSON.stringify(body) });
    if (q.url().startsWith("https://cwwp2.dot.ca.gov/") && chain?.rows) {
      chain.asked = (chain.asked ?? 0) + 1;
      return say(200, chains(chain.rows));
    }
    if (!/identitytoolkit|securetoken|firestore/.test(url)) return route.abort();
    if (url.includes("/widgets/")) {
      if (q.method() === "OPTIONS") return say(200, {});
      if (accounts.closed) return say(403, {});
      (accounts.widgets ??= {})[url.split("/").pop()] = JSON.parse(JSON.parse(q.postData()).fields.fav.stringValue);
      return say(200, {});
    }
    if (q.method() === "OPTIONS") return say(200, {});
    const d = JSON.parse(q.postData() || "{}"), uid2 = url.split("/users/")[1];
    if (url.includes("accounts:signUp")) accounts.users[d.email] = d.password;
    if (url.includes("accounts:sign")) return say(200, { localId: d.email, email: d.email, idToken: "t", refreshToken: "r", expiresIn: "3600" });
    if (url.includes("accounts:delete")) {
      accounts.deleted = true;
      return say(200, {});
    }
    if (url.includes("securetoken")) return say(200, { id_token: "t", refresh_token: "r", expires_in: "3600" });
    if (q.method() === "PATCH") accounts.docs[uid2] = d;
    if (q.method() === "DELETE") {
      delete accounts.docs[uid2];
      return say(200, {});
    }
    return accounts.docs[uid2] ? say(200, accounts.docs[uid2]) : say(404, {});
  });
  await context.route("**/data/*.json", async (route) => {
    const id = route.request().url().split("/").pop().replace(".json", ""), o = data[id];
    if (wait[id]) await new Promise((r) => setTimeout(r, wait[id]));
    if (typeof o === "number") return route.fulfill({ status: o }).catch(() => {
    });
    if (id.startsWith("hours-")) return route.fulfill(o === null ? { status: 404 } : { json: hours(id.slice(6), o) }).catch(() => {
    });
    if (o === "spot") return route.fulfill({ json: measured("donner-pass", clock?.getTime()) }).catch(() => {
    });
    if (id.startsWith("season-")) return route.fulfill(o ? { json: o } : { status: 404 }).catch(() => {
    });
    if (o === "fell") return route.fulfill({ json: measured("kirkwood") }).catch(() => {
    });
    if (id === "avalanche" && o) return route.fulfill({ json: o }).catch(() => {
    });
    if (id === "spots") return route.fulfill({ json: spotsFile(REGIONS) }).catch(() => {
    });
    if (/^(odds|scores|avalanche|push|alerts|fell)/.test(id)) return route.fulfill({ status: 404 });
    await route.fulfill({ json: id === "regions" ? index(data.all) : region(id, o ?? data.all) }).catch(() => {
    });
  });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4e3);
  if (clock) await page.clock.setFixedTime(clock);
  await page.goto(base + path);
  return Object.assign(page, { errors, h1: (text) => page.locator("h1", { hasText: text }).waitFor(), prefs: () => page.evaluate(() => JSON.parse(localStorage.getItem("snow-prefs"))) });
}
var unfold = (page, k) => page.click(`[data-row=${k}]`);
var whole = (page) => page.click("[data-all]");
var settings = async (page) => {
  await page.click("#cog");
  await page.h1("Settings");
};
var customize = async (page, k) => {
  await settings(page);
  await page.click(`[href="#settings/${k}"]`);
  await page.locator("[data-edit]").waitFor();
};
var done = async (page) => {
  if (await page.locator("[data-edit]").count()) await page.click("[data-edit]");
  await page.click("[data-done]");
};
var names = (page) => page.$$eval(".row h3", (a2) => a2.map((x) => x.textContent));
var run = (name, f) => shim_node_default(name, { skip }, async () => {
  const pages = [];
  try {
    await f(async (...a2) => {
      const p = await open(...a2);
      pages.push(p);
      return p;
    });
    for (const p of pages) shim_assert_default.deepEqual(p.errors, []);
  } finally {
    for (const p of pages) await p.context().close();
  }
});
run("a region that cannot be loaded does not lock the app", async (open2) => {
  const data = { utah: 500 }, p = await open2("", { data });
  await p.h1("Most at");
  await p.goto(base + "#utah");
  await p.h1("Utah forecast could not be loaded");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Tahoe" }).waitFor();
  shim_assert_default.equal((await p.prefs())?.region ?? "tahoe", "tahoe");
  await p.goBack();
  await p.h1("could not be loaded");
  delete data.utah;
  await p.click("[data-retry]");
  await p.locator(".pick", { hasText: "Utah" }).waitFor();
});
run("a slow region says so, and never replaces the page opened after it", async (open2) => {
  const wait = { utah: 900 }, data = { utah: 500 }, p = await open2("#regions", { wait, data });
  await p.click("[data-go=utah]");
  await p.h1("Loading Utah");
  await p.goBack();
  await p.click("[data-go=colorado]");
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
  await p.evaluate(() => scrollTo(0, 500));
  await p.waitForTimeout(1e3);
  shim_assert_default.ok(await p.locator(".pick", { hasText: "Colorado" }).count());
  shim_assert_default.equal(await p.evaluate(() => scrollY), 500);
});
run("without the list of regions, your own region still opens", async (open2) => {
  const p = await open2("", { data: { regions: 500 }, prefs: { region: "utah" } });
  await p.locator(".pick", { hasText: "Utah" }).waitFor();
  await whole(p);
  shim_assert_default.ok((await names(p)).includes("Alta"));
});
run("back goes where its label says, also after a reload", async (open2) => {
  const p = await open2("", { prefs: { fav: ["kirkwood"] } });
  await p.click(".row [data-go=kirkwood]");
  await p.h1("Kirkwood");
  await p.click('nav a[href="#favorites"]');
  await p.click(".row [data-go=kirkwood]");
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent("[data-back]"), /Favorites/);
  await p.reload();
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent("[data-back]"), /Favorites/);
  await p.click("[data-back]");
  await p.locator("h2", { hasText: /^Your favorites$/ }).waitFor();
  shim_assert_default.equal(new URL(p.url()).hash, "#favorites");
});
run("Forecast and Outlook stay with the ski area you looked at, and your own region is kept", async (open2) => {
  const p = await open2("#regions", { prefs: { region: "tahoe" } });
  await p.fill("#find", "vail");
  await p.click("[data-go=vail]");
  await p.h1("Vail");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
  await p.click('.rh [data-go="outlook/colorado"]');
  await p.h1("Colorado alerts and notes");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
  shim_assert_default.equal((await p.prefs()).region, "tahoe");
  await p.reload();
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
  await p.click('.pill:has-text("Your region is Tahoe")');
  await p.locator(".pick", { hasText: "Tahoe" }).waitFor();
  await p.goto(base + "#vail");
  await p.h1("Vail");
  await p.click('nav a[href="#favorites"]');
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Tahoe" }).waitFor();
  await p.goto(base + "#wolf-creek-pass-co");
  await p.h1("Wolf Creek Pass");
  await p.goto(base + "#outlook");
  await p.h1("Colorado and Southwest backcountry alerts and notes");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Tahoe" }).waitFor();
});
run("links with capitals or a slash still work", async (open2) => {
  const p = await open2("#Kirkwood/");
  await p.h1("Kirkwood");
});
run("a forecast from days ago starts today and says that it is old", async (open2) => {
  const p = await open2("", { prefs: { fav: ["alta"] }, data: { all: { first: -2 } } });
  shim_assert_default.match(await p.locator(".strip").first().textContent(), /Today/);
  await p.locator("text=2 days old").waitFor();
  await p.click('nav a[href="#favorites"]');
  await p.locator("text=2 days old").waitFor();
});
run("no numbers is not the same as no snow", async (open2) => {
  const p = await open2("", { data: { tahoe: { snow: () => NaN } } });
  await p.h1("No forecast");
  shim_assert_default.equal(await p.textContent(".big"), "\u2013");
});
run("damaged saved options never stop the app", async (open2) => {
  for (const prefs of ["{", "null", "7", "[]", { fav: null, elev: 3, win: null, home: null, page: "x", mine: [], regions: { order: 5 }, region: "regions" }, { sort: "mine", mine: { tahoe: "x" }, home: { order: [] }, fav: [1, null, "alta"] }]) {
    const p = await open2("#kirkwood", { prefs });
    await p.h1("Kirkwood");
    for (const h of ["regions", "favorites", "forecast"]) {
      await p.click(`nav a[href="#${h}"]`);
      await p.locator(`nav a[href="#${h}"][aria-current]`).waitFor();
    }
  }
});
run("starring keeps the row in place, and undo puts one favorite back", async (open2) => {
  const p = await open2("", { prefs: { fav: ["alta", "kirkwood", "vail"] } });
  await p.locator(".row").first().waitFor();
  const was = await names(p);
  await p.click(".row [data-fav=homewood]");
  shim_assert_default.deepEqual(await names(p), was);
  await p.click('nav a[href="#favorites"]');
  await p.locator(".row [data-go=alta]").waitFor();
  await customize(p, "favorites");
  await p.dblclick("[data-fav=kirkwood]", { delay: 20 });
  shim_assert_default.deepEqual((await p.prefs()).fav, ["alta", "vail", "homewood"]);
  await p.click("li[data-id=homewood] .grip");
  await p.click('li[data-id=homewood] [data-move="-1"]');
  shim_assert_default.equal(await p.locator("li[data-id=alta] > button").isVisible(), false, "Remove is out of reach while a row is moved");
  await p.click(".toast button");
  shim_assert_default.deepEqual((await p.prefs()).fav, ["alta", "kirkwood", "homewood", "vail"]);
});
run("favorites that cannot be loaded say so and keep their places", async (open2) => {
  const data = { utah: 500 }, p = await open2("#favorites", { prefs: { fav: ["kirkwood", "alta", "heavenly"] }, data });
  await p.locator("text=Alta could not be loaded").waitFor();
  await customize(p, "favorites");
  await p.click("li[data-id=heavenly] .grip");
  await p.click('li[data-id=heavenly] [data-move="-1"]');
  shim_assert_default.deepEqual((await p.prefs()).fav, ["heavenly", "alta", "kirkwood"]);
  await done(p);
  delete data.utah;
  await p.click("[data-again]");
  await p.locator(".row [data-go=alta]").waitFor();
});
run("two open tabs keep each other's favorites", async (open2) => {
  const a2 = await open2("#kirkwood");
  await a2.h1("Kirkwood");
  const b2 = await a2.context().newPage();
  await b2.goto(base + "#heavenly");
  await b2.click("[data-fav=heavenly]");
  await a2.waitForTimeout(200);
  await a2.click("[data-fav=kirkwood]");
  shim_assert_default.deepEqual((await a2.prefs()).fav, ["heavenly", "kirkwood"]);
});
run("resetting one region leaves the others arranged", async (open2) => {
  const p = await open2("#utah", { prefs: { sort: "mine", mine: { tahoe: ["homewood", "boreal"], utah: ["brighton"] } } });
  await customize(p, "forecast");
  await p.click("[data-reset=home]");
  const s = await p.prefs();
  shim_assert_default.equal(s.sort, "mine");
  shim_assert_default.deepEqual(s.mine, { tahoe: ["homewood", "boreal"] });
});
run("the keyboard keeps its place", async (open2) => {
  const p = await open2(), on = () => p.evaluate(() => document.activeElement.tagName + (document.activeElement.dataset.go ?? ""));
  await whole(p);
  await p.focus(".row [data-go=kirkwood]");
  await p.keyboard.press("Enter");
  await p.h1("Kirkwood");
  await p.waitForTimeout(50);
  shim_assert_default.equal(await on(), "H1");
  await p.focus("#cog");
  await p.keyboard.press("Enter");
  await p.h1("Settings");
  shim_assert_default.equal(await on(), "H1");
  await p.focus('[href="#settings/areas"]');
  await p.keyboard.press("Enter");
  await p.h1("Ski area pages");
  await p.keyboard.press("Escape");
  await p.h1("Settings");
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.hash), "#settings/areas");
  await p.keyboard.press("Escape");
  await p.h1("Kirkwood");
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.id), "cog");
});
run("no page scrolls sideways on a small phone", async (open2) => {
  const p = await open2("", { width: 320, prefs: { win: 15, fav: ["alta", "crystal-mountain-mi"] } });
  for (const h of ["tahoe", "kirkwood", "favorites", "regions", "new-england", "snowpack", "outlook", "sources", "backcountry", "donner-pass", "wolf-creek-pass-co", "bc-colorado", "settings", "settings/forecast", "settings/areas", "settings/favorites", "settings/regions", "settings/backcountry"]) {
    await p.goto(base + "#" + h);
    await p.waitForTimeout(150);
    shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320, h);
    const clash = await p.$$eval(".row", (rows) => rows.filter((r) => {
      const s = r.querySelector(".star").getBoundingClientRect(), x = document.createRange();
      x.selectNodeContents(r.querySelector(".n"));
      return x.getBoundingClientRect().left < s.right - 1;
    }).length);
    shim_assert_default.equal(clash, 0, `star over a total on ${h}`);
  }
});
run("an account takes two slow taps to delete, and signing out says what stays", async (open2) => {
  const accounts = { users: {}, docs: {} }, p = await open2("signup.html", { accounts, prefs: { fav: ["alta"] } });
  await p.fill("#username", "a@example.com");
  await p.fill("#password", "secret12");
  await p.click("button.main");
  await p.locator("text=Signed in as").waitFor();
  await p.dblclick("#delete");
  await p.waitForTimeout(100);
  shim_assert_default.ok(!accounts.deleted);
  await p.click("#leave");
  await p.locator("text=Your favorites stay on this device").waitFor();
  shim_assert_default.deepEqual((await p.prefs()).fav, ["alta"]);
});
var updates = (text) => JSON.parse(text.match(/```json\n([\s\S]*?)\n```/)[1]).updates.map((u) => u.kind);
run("the setup page copies what was picked and says what did not fit", async (open2) => {
  const p = await open2("widget/", { prefs: { fav: ["whistler-blackcomb", "palisades-tahoe", "mammoth-mountain", "mt-shasta-ski-park", "crystal-mountain-mi", "big-bear-mountain", "taos-ski-valley"] }, accounts: { users: {}, docs: {}, closed: true } }), clip = () => p.evaluate(() => navigator.clipboard.readText());
  await p.locator("option", { hasText: "My favorites (7)" }).waitFor({ state: "attached" });
  await p.click('[data-copy="snow-forecast.js"]');
  await p.locator("text=Copied for My favorites (7)").waitFor();
  shim_assert_default.match(await clip(), /const AREA = "Whistler Blackcomb, .*Taos Ski Valley";/);
  await p.click("input[value=claude]");
  await p.click('[data-copy="claude-request.txt"]');
  await p.locator("text=/your first \\d favorites/").waitFor();
  await p.goto(base + "widget/?area=alta#claude");
  await p.waitForTimeout(300);
  shim_assert_default.equal(await p.inputValue("#area"), "Alta");
  shim_assert_default.equal(await p.evaluate(() => scrollY), 0);
  await p.click('[data-copy="claude-request.txt"]');
  await p.locator("text=Copied for Alta").waitFor();
  shim_assert_default.match(await clip(), /title: "Location", type: "text", default: "Alta"/);
  shim_assert_default.deepEqual(updates(await clip()), ["clock", "poll"], "the days of a named ski area move on by the clock");
});
run("the setup page says when the list of ski areas is missing", async (open2) => {
  const p = await open2("widget/", { data: { regions: 500 } });
  await p.locator("text=could not be loaded").waitFor();
});
run("one favorite region that fails does not hold back the others", async (open2) => {
  const data = { utah: 500 }, p = await open2("", { data, prefs: { fav: ["alta"] }, clock: /* @__PURE__ */ new Date() });
  await p.h1("Most at");
  data.tahoe = { made: new Date(Date.now() + 36e5).toISOString(), snow: () => 0 };
  await p.clock.setFixedTime(Date.now() + 36e5);
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await p.h1("Little or no snow");
});
run("favorites elsewhere show when your own region or the list of regions is missing", async (open2) => {
  const p = await open2("#favorites", { data: { tahoe: 500 }, prefs: { fav: ["alta"] } });
  await p.locator(".row [data-go=alta]").waitFor();
  const q = await open2("#favorites", { data: { regions: 500 }, prefs: { fav: ["alta", "kirkwood"] } });
  await q.h1("could not all be loaded");
  await q.locator("[data-again]").waitFor();
});
run("a warning on a far-off ski area opens the outlook there", async (open2) => {
  const p = await open2("#alta", { prefs: { region: "tahoe" } });
  await p.h1("Alta");
  await p.goto(base + "#outlook/utah");
  await p.h1("Utah alerts and notes");
  await p.goto(base + "#outlook");
  await p.h1("Utah alerts and notes");
  await p.click('[data-go="outlook/tahoe"]');
  await p.h1("Tahoe alerts and notes");
});
run("favorites removed elsewhere during a drag stay removed, and none is lost", async (open2) => {
  const p = await open2("#favorites", { prefs: { fav: ["alta", "kirkwood", "heavenly"] } });
  await p.locator(".row [data-go=alta]").waitFor();
  await customize(p, "favorites");
  await p.evaluate(() => scrollTo(0, 300));
  const from = await p.locator("li[data-id=heavenly] .grip").boundingBox(), to = await p.locator("li[data-id=alta] .grip").boundingBox();
  await p.mouse.move(from.x + 20, from.y + 20);
  await p.mouse.down();
  await p.mouse.move(to.x + 20, to.y, { steps: 5 });
  await p.evaluate(() => {
    localStorage.setItem("snow-prefs", JSON.stringify({ fav: ["kirkwood", "heavenly"] }));
    dispatchEvent(new Event("snow-options"));
  });
  await p.mouse.up();
  shim_assert_default.deepEqual((await p.prefs()).fav, ["heavenly", "kirkwood"]);
  shim_assert_default.equal(await p.locator("li[data-id=alta]").count(), 0);
});
run("customizing keeps an order you made, and a reset can be undone", async (open2) => {
  const p = await open2("", { prefs: { sort: "name", mine: { tahoe: ["homewood", "boreal"] } } });
  await customize(p, "forecast");
  shim_assert_default.equal(await p.locator("[data-list=areas] li").first().getAttribute("data-id"), "homewood");
  await p.click("[data-reset=home]");
  await p.click(".toast button");
  shim_assert_default.deepEqual((await p.prefs()).mine.tahoe, ["homewood", "boreal"]);
});
run("unfolded details stay open when the page is drawn again", async (open2) => {
  const p = await open2("#kirkwood");
  await unfold(p, "weather");
  await p.click('summary:has-text("Day and night detail")');
  await p.click("[data-v=base]");
  shim_assert_default.ok(await p.locator("details[open]", { hasText: "Day and night detail" }).count());
});
run("periods are named after the days they really cover", async (open2) => {
  const p = await open2("#kirkwood", { data: { all: { first: -1 } } });
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent(".tot3"), /Days 11–14/);
});
run("search takes places, countries and slips", async (open2) => {
  const p = await open2("#regions"), first = () => p.locator("#found .ln b").first().textContent();
  for (const [q, name] of [["Vail, CO", "Vail"], ["brekenridge", "Breckenridge"], ["kirkwod", "Kirkwood"], ["Heavenly ski resort", "Heavenly"], ["usa", "Palisades Tahoe"], ["Girdwood", "Alyeska"], ["Les 3 Vall\xE9es", "Courchevel"]]) {
    await p.fill("#find", q);
    shim_assert_default.equal(await first(), name, q);
  }
});
run("a day has its own link, and back leads to the ski area, then to where you were", async (open2) => {
  const p = await open2("#favorites", { prefs: { fav: ["kirkwood"], region: "utah" } });
  await p.click(".row [data-go=kirkwood]");
  await p.h1("Kirkwood");
  await unfold(p, "weather");
  await p.click(`.wx[data-go="kirkwood/${day(1)}"]`);
  await p.locator("h2", { hasText: /Hour by hour|Through the day/ }).waitFor();
  shim_assert_default.equal(new URL(p.url()).hash, `#kirkwood/${day(1)}`);
  await p.click(`[data-day="kirkwood/${day(3)}"]`);
  shim_assert_default.equal(new URL(p.url()).hash, `#kirkwood/${day(3)}`);
  shim_assert_default.ok(await p.locator('nav a[href="#favorites"][aria-current]').count());
  await p.reload();
  await p.locator(`[data-day="kirkwood/${day(3)}"][aria-pressed=true]`).waitFor();
  await p.click("[data-back]");
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent("[data-back]"), /Favorites/);
  await p.click("[data-back]");
  await p.locator("h2", { hasText: /^Your favorites$/ }).waitFor();
  shim_assert_default.equal((await p.prefs()).region, "utah");
});
run("a day link opened from the widget leads on to the ski area; a day that is over opens the ski area", async (open2) => {
  const p = await open2(`#kirkwood/${day(2)}`);
  await p.locator(".dts").waitFor();
  await p.click("[data-go=kirkwood]");
  await p.h1("Kirkwood");
  for (const d of ["2020-01-01", day(40), "soon"]) {
    const q = await open2("#kirkwood/" + d);
    await q.h1("Kirkwood");
    shim_assert_default.equal(new URL(q.url()).hash, "#kirkwood");
  }
});
run("the next storm shows its times, and the chart reads out an hour", async (open2) => {
  const p = await open2("#kirkwood");
  await unfold(p, "line");
  await p.locator("text=The snow level drops from 7,000 ft to 4,000 ft").waitFor();
  shim_assert_default.match(await p.textContent("[data-row=storm]"), /^Next storm10/);
  await unfold(p, "storm");
  await p.locator(".bars").scrollIntoViewIfNeeded();
  const b2 = await p.locator(".bars").boundingBox();
  await p.mouse.click(b2.x + b2.width / 2, b2.y + 60);
  shim_assert_default.match(await p.textContent("#read"), /of snow, 25°/);
});
run("the type of snow shows with the storm and on its day, for the chosen height, and only where it was tested", async (open2) => {
  const p = await open2("#kirkwood", { width: 320 }), says = async (re) => {
    await p.waitForFunction((r) => new RegExp(r).test(document.querySelector("#p-storm")?.textContent), re);
  };
  await p.locator("[data-row=storm] .s", { hasText: "Dense powder" }).waitFor();
  await unfold(p, "storm");
  await p.locator("#p-storm h3", { hasText: "Dense powder" }).waitFor();
  await says("water made 8 to 13\u2033 of snow");
  shim_assert_default.equal(await p.locator("#p-storm .ts").count(), 1);
  shim_assert_default.equal(await p.locator(".tsl span").last().textContent(), "Blower");
  shim_assert_default.equal(await p.locator("h3, p, [data-row]").filter({ hasText: /blower/i }).count(), 0);
  shim_assert_default.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
  await p.getByRole("button", { name: "Base", exact: true }).click();
  await says("water made 7 to 11\u2033 of snow");
  await p.getByRole("button", { name: "Mid-mountain", exact: true }).click();
  await p.goto(base + `#kirkwood/${day(1)}`);
  await p.locator(".hero div", { hasText: /^Dense powder$/ }).waitFor();
  shim_assert_default.equal(await p.locator(".ts").count(), 1);
  await p.goto(base + `#kirkwood/${day(4)}`);
  await p.locator("text=Some snow is possible").first().waitFor();
  shim_assert_default.equal(await p.locator(".ts").count(), 0);
  for (const id of ["whistler-blackcomb", "niseko-united", "alyeska"]) {
    const r = REGIONS.flatMap((g) => g.resorts).find((x) => x.id === id);
    shim_assert_default.ok(r, id);
    await p.goto(base + "#" + id);
    await p.h1(r.name);
    await p.locator("[data-row=storm] .s", { hasText: "from" }).waitFor();
    shim_assert_default.equal(await p.locator("text=/powder|cement/i").count(), 0, id);
  }
});
run("without hourly data the pages still work", async (open2) => {
  const data = { "hours-tahoe": null }, p = await open2("#kirkwood", { data });
  await p.h1("Kirkwood");
  let asked = 0;
  p.on("request", (q) => {
    if (q.url().includes("hours-")) asked++;
  });
  await p.waitForTimeout(500);
  shim_assert_default.ok(asked <= 1, `asked ${asked} times`);
  await unfold(p, "weather");
  await p.locator(".wx").first().waitFor();
  shim_assert_default.equal(await p.locator("h2", { hasText: "Next storm" }).count(), 0);
  await p.goto(base + `#kirkwood/${day(1)}`);
  await p.locator("text=not available here").waitFor();
  await p.locator("h3", { hasText: "night" }).waitFor();
});
run("the storm section lands after the best day in a layout saved before it existed", async (open2) => {
  const p = await open2("#kirkwood", { prefs: { page: { order: ["weather", "best", "daynight", "ground", "nws", "changes", "chances", "agree", "compare"], off: ["ground"] } } });
  await p.locator("[data-row=storm]").waitFor();
  const at = await p.$$eval(".rows > .best, [data-row]", (a2) => a2.map((x) => x.dataset.row ?? "best"));
  shim_assert_default.ok(at[0] === "weather" && at[at.indexOf("best") + 1] === "storm" && !at.includes("ground"), at.join());
});
run("day pages fit a small phone", async (open2) => {
  const p = await open2(`#kirkwood/${day(1)}`, { width: 320 });
  await p.locator("[data-chart]").waitFor();
  shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320);
  await p.goto(base + "#kirkwood");
  for (const k of await p.locator("[data-row=storm]").waitFor().then(() => p.$$eval("[data-row]", (a2) => a2.map((x) => x.dataset.row)))) await unfold(p, k);
  await p.locator(".when").waitFor();
  shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320);
});
run("what fell shows measured snow beside the forecast, and nothing without a station", async (open2) => {
  const p = await open2("#kirkwood", { data: { "fell-tahoe": "fell" } });
  await p.h1("Kirkwood");
  await unfold(p, "fell");
  const rows = p.locator(".fell tr");
  await rows.nth(2).waitFor();
  shim_assert_default.match(await rows.nth(2).textContent(), /1 day12″24″1\.2″2\.4″/);
  shim_assert_default.match(await rows.nth(5).textContent(), /7 days84″–/);
  await p.goto(base + "#homewood");
  await p.h1("Homewood");
  shim_assert_default.equal(await p.locator(".fell").count(), 0);
});
run("this winter is drawn beside last winter and normal, and a day can be read", async (open2) => {
  const station = { name: "Test <Creek>", elevation: 8e3, depth: [["2026-12-26", 80]], water: 21.8, normal: 112 };
  const p = await open2("#kirkwood", { data: { tahoe: { station: "s", stations: { s: station } }, "season-tahoe": season("kirkwood") } });
  await p.h1("Kirkwood");
  await unfold(p, "ground");
  const box = p.locator(".sea");
  await box.waitFor();
  shim_assert_default.equal(await p.locator(".sea path").count(), 3);
  shim_assert_default.match(await box.textContent(), /Dec 27.*This winter21\.8″Last winter17\.4″Normal19\.3″/s);
  shim_assert_default.match(await p.locator("#p-ground").textContent(), /Test <Creek>, a government station at 8,000 ft, 3 miles away\. It is not the resort's own report/);
  await p.locator(".sea").scrollIntoViewIfNeeded();
  const b2 = await p.locator(".sea .in").boundingBox();
  await p.mouse.move(b2.x, b2.y + 50);
  shim_assert_default.match(await box.textContent(), /Oct 1.*This winter0\.0″/s);
  await p.mouse.move(b2.x + b2.width - 1, b2.y + 50);
  shim_assert_default.match(await box.textContent(), /Jun (29|30).*This winter–Last winter54\.\d″/s);
  shim_assert_default.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.goto(base + "#homewood");
  await p.h1("Homewood");
  shim_assert_default.equal(await p.locator(".sea").count(), 0);
});
run("the rain or snow line names the hours that are wet at the base", async (open2) => {
  const p = await open2("#kirkwood", { data: { "hours-tahoe": { from: 6, to: 40 } }, clock: new Date(Date.parse(day(0) + "T18:00Z")) });
  await p.h1("Kirkwood");
  await unfold(p, "line");
  await p.locator(".rlb").first().waitFor();
  shim_assert_default.equal(await p.locator(".rlb").count(), 3);
  shim_assert_default.match(await p.locator(".rlb").last().getAttribute("aria-label"), /^Base: Snow from [^,]*$/);
});
var zoneOf = (level, until) => ({ made: (/* @__PURE__ */ new Date()).toISOString(), places: { "donner-pass": 1 }, zones: { 1: { name: "Test Zone", center: "Test Center", id: "T", level, link: "https://example.com/", advice: "Dangerous conditions.", from: new Date(Date.now() - 36e5).toISOString(), until, notice: null } } });
run("a touring spot shows danger, this morning, the road, then the forecast, and its old morning link still opens it", async (open2) => {
  const p = await open2("#donner-pass/morning", { data: { "fell-bc-california": "spot" }, clock: new Date(Date.parse(day(0) + "T16:00Z")) });
  await p.h1("Donner Pass");
  shim_assert_default.equal(new URL(p.url()).hash, "#donner-pass");
  await p.locator("h3", { hasText: "Test Creek" }).waitFor();
  await p.locator("summary", { hasText: "Read more" }).waitFor();
  shim_assert_default.deepEqual(await p.$$eval("#app h2", (a2) => a2.slice(0, 6).map((x) => x.textContent)), ["Avalanche danger", "This morning", "Snowpack", "Road and parking", "Next days", "Today"]);
  shim_assert_default.match(await p.textContent("#app"), /from the southwest/);
  shim_assert_default.doesNotMatch(await p.textContent("#app"), /\b(safe to go|no-go|good to go)\b/i);
  shim_assert_default.match(await p.getAttribute('.acts a:has-text("Directions")', "href"), /39\.31637%2C-120\.32609/);
  shim_assert_default.match(await p.textContent("#app"), /Plowed: not stated\..*OpenStreetMap contributors/s);
  await p.goto(base + "#ebbetts-pass");
  await p.h1("Ebbetts Pass");
  shim_assert_default.match(await p.textContent("#app"), /12 miles in a straight line from the point this forecast is for.*Permit or fee: Sno-Park permit/s);
  await p.goto(base + "#tioga-pass");
  await p.h1("Tioga Pass");
  shim_assert_default.match(await p.textContent("#app"), /No checked winter lot.*Parking source/s);
  shim_assert_default.equal(await p.locator(".acts a", { hasText: "Directions" }).count(), 0, "no directions without a checked parking spot");
  await p.goto(base + "#kirkwood/morning");
  await p.h1("Kirkwood");
  await p.goto(base + "#mount-ellis");
  await p.h1("Mount Ellis");
  shim_assert_default.match(await p.getAttribute('.acts a:has-text("Directions")', "href"), /45\.60699/);
  shim_assert_default.match(await p.getAttribute('.acts a:has-text("Slope map")', "href"), /^https:\/\/caltopo\.com\/map\.html#ll=45\.592,-110\.939/);
});
run("a rating shows on its own spot only, and never after it expires", async (open2) => {
  const p = await open2("#backcountry", { data: { avalanche: zoneOf(3, new Date(Date.now() + 36e5).toISOString()) } }), line = (id) => p.locator(`.lnw:has([data-go="${id}"])`);
  await p.click('.st:has-text("California") summary');
  await line("donner-pass").locator(".av.a3").waitFor();
  shim_assert_default.equal(await line("castle-peak").locator(".av").count(), 0);
  shim_assert_default.match(await line("castle-peak").textContent(), /No avalanche center here/);
  const q = await open2("#donner-pass", { data: { avalanche: zoneOf(4, new Date(Date.now() - 6e4).toISOString()) } });
  await q.locator(".av", { hasText: "Expired" }).waitFor();
  shim_assert_default.doesNotMatch(await q.textContent(".avy"), /High\b|Dangerous/);
  await q.goto(base + "#mores-creek-summit");
  await q.locator(".avy", { hasText: "No avalanche center forecasts this spot" }).waitFor();
  shim_assert_default.equal(await q.locator(".avy .av").count(), 0);
});
run("a later day never shows the rating of today", async (open2) => {
  const clock = new Date(Date.parse(day(0) + "T18:00Z")), at = (h) => new Date(clock.getTime() + h * 36e5).toISOString(), now = zoneOf(3, at(18));
  now.zones[1].from = at(-3);
  const p = await open2(`#donner-pass/${day(0)}`, { clock, data: { avalanche: now } });
  await p.locator(".avy .av.a3").waitFor();
  await p.click(`[data-day="donner-pass/${day(3)}"]`);
  await p.locator(".avy", { hasText: "No rating for this day yet" }).waitFor();
  shim_assert_default.equal(await p.locator(".av").count(), 0);
  shim_assert_default.doesNotMatch(await p.textContent(".avy"), /Considerable|Dangerous/);
  const next = zoneOf(4, at(30));
  next.zones[1].from = at(6);
  const q = await open2(`#donner-pass/${day(1)}`, { clock, data: { avalanche: next } });
  await q.locator(".avy .av.a4").waitFor();
  shim_assert_default.ok((await q.textContent(".avy")).includes(" for " + (/* @__PURE__ */ new Date(day(1) + "T12:00Z")).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long" })));
});
run("the Backcountry tab: cat and heli skiing, British Columbia first", async (open2) => {
  for (const width of [320, 390, 1200]) {
    const p = await open2("#backcountry", { width });
    await p.h1("Find a touring spot");
    await p.click("[data-cats]");
    shim_assert_default.ok(await p.locator("#cats h2").evaluate((x) => x.getBoundingClientRect().top < 200));
    shim_assert_default.match(await p.locator("#cats .st").first().textContent(), /^Kootenays14 to choose from/);
    await p.click('.ops:has-text("Kootenays") summary');
    const lodge = p.locator(".op", { hasText: "Island Lake Lodge" });
    shim_assert_default.match(await lodge.textContent(), /Cat skiing, Fernie.*Dec 11 to Apr 5.*Forecast: Fernie, 3 miles away/);
    shim_assert_default.equal(await lodge.locator("a").getAttribute("href"), "https://www.islandlakelodge.com/catskiing");
    shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px`);
    await p.click("[data-kind=heli]");
    shim_assert_default.equal(await p.locator(".op", { hasText: "Island Lake Lodge" }).count(), 0);
    shim_assert_default.ok(await p.locator(".op", { hasText: "Stellar" }).isVisible(), "the area stays open");
    await p.fill("#find", "chatter");
    shim_assert_default.match(await p.locator("#found .op").textContent(), /^Chatter Creek/);
    await p.fill("#find", "fernie");
    await p.click(".op [data-go=fernie]");
    await p.h1("Fernie");
    shim_assert_default.deepEqual(p.errors, []);
  }
});
run("the Backcountry tab: states, search, stars, and back to the same state", async (open2) => {
  const p = await open2("#backcountry", { prefs: { fav: ["kirkwood", "tony-grove"], region: "tahoe" } });
  await p.h1("Find a touring spot");
  await p.locator(".row [data-go=tony-grove]").waitFor();
  shim_assert_default.equal(await p.locator(".row [data-go=kirkwood]").count(), 0);
  shim_assert_default.equal(await p.locator(".st:not(.ops)").count(), 17);
  await p.click('.st:has-text("Montana") summary');
  await p.click(".ln[data-go=mount-ellis]");
  await p.h1("Mount Ellis");
  shim_assert_default.ok(await p.locator('nav a[href="#backcountry"][aria-current]').count());
  await p.click("[data-back]");
  await p.locator(".st[open]", { hasText: "Montana" }).waitFor();
  shim_assert_default.ok(await p.locator(".ln[data-go=mount-ellis]").isVisible());
  await p.fill("#find", "MT");
  shim_assert_default.equal(await p.locator("#found .ln").count(), 12);
  await p.fill("#find", "moab");
  shim_assert_default.equal(await p.locator("#found .ln b").first().textContent(), "La Sal Mountains");
  await p.fill("#find", "tuckerman");
  shim_assert_default.equal(await p.locator("#found .ln b").first().textContent(), "Tuckerman Ravine");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Tahoe" }).waitFor();
  await p.goto(base + "#bc-utah");
  await p.locator(".pick", { hasText: "Utah backcountry" }).waitFor();
  shim_assert_default.equal((await p.prefs()).region, "tahoe");
});
run("Near me lists the closest spots, and says so when it is not allowed", async (open2) => {
  const p = await open2("#backcountry", { at: { latitude: 45.68, longitude: -111.04 } });
  await p.click("[data-near]");
  await p.locator("h2", { hasText: "Near you" }).waitFor();
  await p.locator("#found > .lnw").first().waitFor();
  shim_assert_default.match(await p.locator("#found > .lnw").first().textContent(), /Mount Ellis.*miles away, Montana/);
  shim_assert_default.equal(await p.evaluate(() => JSON.stringify(localStorage).includes("45.68")), false);
  const q = await open2("#backcountry");
  await q.click("[data-near]");
  await q.locator("text=not allowed to see your location").waitFor();
});
run("a pass shows only its ski areas, limits the search, and stays on this device", async (open2) => {
  const p = await open2("#regions"), names2 = () => p.locator("#found .ln b").allTextContents();
  await p.locator('[data-pass=""][aria-pressed=true]').waitFor();
  await p.click("[data-pass=indy]");
  await p.locator("h2", { hasText: /^\d+ Indy areas, most snow first$/ }).waitFor();
  const indy = await names2();
  shim_assert_default.ok(indy.includes("Loveland"));
  for (const n of ["Vail", "Alta", "Whiteface", "Truckee"]) shim_assert_default.ok(!indy.includes(n), n);
  shim_assert_default.equal(await p.locator("details.st").count(), 0);
  const snow = (await p.locator("#found .ln .n").allTextContents()).map(parseFloat);
  shim_assert_default.deepEqual(snow, [...snow].sort((a2, b2) => b2 - a2));
  await p.fill("#find", "colorado");
  shim_assert_default.deepEqual((await names2()).sort(), ["Loveland", "Powderhorn", "Sunlight"]);
  shim_assert_default.equal(await p.locator("[data-near]").count(), 0);
  await p.fill("#find", "vail");
  await p.locator("text=No Indy ski area matches").waitFor();
  await p.locator("button", { hasText: "Search all areas" }).click();
  shim_assert_default.equal((await names2())[0], "Vail");
  shim_assert_default.equal(await p.inputValue("#find"), "vail");
  shim_assert_default.equal(await p.locator("[data-pass]").count(), 0);
  await p.fill("#find", "");
  await p.click("[data-pass=epic]");
  shim_assert_default.ok((await names2()).includes("Vail"));
  await p.reload();
  await p.locator("[data-pass=epic][aria-pressed=true]").waitFor();
  shim_assert_default.equal(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("snow-") && localStorage[k].includes("epic"))), false);
});
run("a hidden region stays hidden with a pass, and an unknown saved pass shows everything", async (open2) => {
  const p = await open2("#regions", { prefs: { regions: { order: [], off: ["colorado"] } } });
  await p.click("[data-pass=indy]");
  await p.locator("text=3 more are in regions you hid").waitFor();
  shim_assert_default.ok(!(await p.locator("#found .ln b").allTextContents()).includes("Loveland"));
  await p.evaluate(() => localStorage.setItem("storm-pass", "constructor"));
  await p.reload();
  await p.locator('[data-pass=""][aria-pressed=true]').waitFor();
  await p.locator("details.st").first().waitFor();
});
run("the pass buttons fit one line on a small phone", async (open2) => {
  const p = await open2("#regions", { width: 320 });
  await p.locator("[data-pass]").first().waitFor();
  const top = await p.locator("[data-pass]").evaluateAll((b2) => b2.map((x) => [x.offsetTop, x.scrollWidth <= x.clientWidth]));
  shim_assert_default.equal(new Set(top.map((x) => x[0])).size, 1);
  shim_assert_default.ok(top.every((x) => x[1]));
  shim_assert_default.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
});
run("Near me on Regions lists the closest ski areas, and only those on the pass that is picked", async (open2) => {
  const p = await open2("#regions", { at: { latitude: 45.68, longitude: -111.04 } }), first = () => p.locator("#found > .lnw").first().textContent();
  await p.click("[data-near]");
  await p.locator("h2", { hasText: "Ski areas near you" }).waitFor();
  shim_assert_default.match(await first(), /Bridger Bowl.*miles away, Wyoming and Montana/);
  await p.click("[data-pass=ikon]");
  await p.locator("h2", { hasText: /Ikon areas, nearest first/ }).waitFor();
  shim_assert_default.match(await first(), /Big Sky/);
  shim_assert_default.equal(await p.evaluate(() => JSON.stringify(localStorage).includes("45.68")), false);
  await p.click("[data-near]");
  await p.locator("h2", { hasText: "most snow first" }).waitFor();
  const q = await open2("#regions");
  await q.click("[data-near]");
  const said = q.locator("text=not allowed to see your location");
  await said.waitFor();
  shim_assert_default.ok(await q.locator("details.st").count());
  await q.click("[data-pass=epic]");
  shim_assert_default.equal(await said.count(), 0);
  shim_assert_default.equal(await q.getAttribute("[data-near]", "aria-pressed"), "false");
  await q.click("[data-near]");
  await said.waitFor();
  await q.fill("#find", "vail");
  await q.fill("#find", "");
  shim_assert_default.equal(await said.count(), 0);
});
run("the map loads only when opened, groups close pins, and a pin opens its spot", async (open2) => {
  const p = await open2("#backcountry"), asked = [];
  p.on("request", (q) => asked.push(q.url()));
  await p.h1("Find a touring spot");
  shim_assert_default.equal(await p.locator('script[src="leaflet.js"]').count(), 0);
  await p.click('[data-go="backcountry/map"]');
  await p.locator(".pin.many").first().waitFor();
  await p.locator("text=background map could not be loaded").waitFor();
  shim_assert_default.ok(asked.some((u) => u.includes("basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/")));
  const single = p.locator(".pin:not(.many)");
  for (let i = 0; i < 6 && !await single.count(); i++) {
    await p.locator(".pin.many").first().click();
    await p.waitForTimeout(500);
  }
  await single.first().click();
  await p.click(".leaflet-popup-content a");
  await p.locator("h2", { hasText: "Road and parking" }).waitFor();
  await p.click("[data-back]");
  await p.locator("#topo .pin").first().waitFor();
  await p.click("[data-back]");
  await p.h1("Find a touring spot");
});
var png = (...rgb) => {
  const part = (t, b2) => {
    const x = Buffer.concat([Buffer.from(t), b2]), n = Buffer.alloc(4), c = Buffer.alloc(4);
    n.writeUInt32BE(b2.length);
    c.writeUInt32BE(crc32(x));
    return Buffer.concat([n, x, c]);
  };
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), part("IHDR", Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])), part("IDAT", deflateSync(Buffer.from([0, ...rgb]))), part("IEND", Buffer.alloc(0))]);
};
var opera = () => {
  const data = deflateSync(Buffer.from(new Float32Array([3, 1, 3, 1, 3, 1, 3, 1]).buffer)), tags = [[256, 2], [257, 2], [258, 32], [259, 8], [277, 2], [322, 2], [323, 2], [324, 200], [325, data.length]], b2 = Buffer.alloc(200 + data.length);
  b2.write("II");
  b2.writeUInt16LE(42, 2);
  b2.writeUInt32LE(8, 4);
  b2.writeUInt16LE(tags.length, 8);
  tags.forEach(([t, v], i) => {
    b2.writeUInt16LE(t, 10 + i * 12);
    b2.writeUInt16LE(4, 12 + i * 12);
    b2.writeUInt32LE(1, 14 + i * 12);
    b2.writeUInt32LE(v, 18 + i * 12);
  });
  data.copy(b2, 200);
  return b2;
};
var alert = (type, x, y, properties) => ({ type: "Feature", properties, geometry: { type, coordinates: [[[x - 3, y - 3], [x + 3, y - 3], [x + 3, y + 3], [x - 3, y + 3], [x - 3, y - 3]]] } });
async function abroad(p, say) {
  const at = (m) => new Date(Date.now() - m * 6e4).toISOString().replace(/\D/g, "").slice(0, 14), json = (r, x) => say(r, JSON.stringify(x), "application/json"), file = opera();
  await p.context().route(/openradar-24h/, (r) => {
    const u = decodeURIComponent(r.request().url()), hour = u.match(/prefix=\S*OPERA@(\d{8}T\d\d)$/)?.[1], part = r.request().headers().range?.match(/(\d+)-(\d+)/);
    return hour ? say(r, `<Key>x/OPERA@${hour}00@0@RATE.tiff</Key><Key>x/OPERA@${hour}00@0@DBZH.tiff</Key>`, "text/xml") : r.request().method() === "OPTIONS" ? r.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "range" } }) : r.fulfill({ status: 206, body: file.subarray(+part[1], +part[2] + 1), headers: { "access-control-allow-origin": "*" } });
  });
  await p.context().route(/www\.jma\.go\.jp/, (r) => {
    const u = r.request().url();
    return /N1\.json/.test(u) ? json(r, Array.from({ length: 37 }, (_, i) => ({ basetime: at(i * 5 + 3), validtime: at(i * 5 + 3), elements: ["hrpns"] }))) : /targetTimes/.test(u) ? json(r, [{ basetime: at(60), validtime: at(-60), elements: ["snowd"] }, { basetime: at(60), validtime: at(60), elements: ["snowd"] }]) : /\.png/.test(u) ? say(r, /snowd/.test(u) ? png(255, 153, 0) : png(33, 140, 255), "image/png") : /class10s/.test(u) ? json(r, { features: [alert("Polygon", 140.7, 42.8, { code: "016000" })] }) : /area\.json/.test(u) ? json(r, { class10s: { "016000": { enName: "Ishikari" } } }) : json(r, [{ reportDatetime: "2026-12-27T10:00:00+09:00", warning: { class10Items: [{ areaCode: "016000", kinds: [{ code: "06", status: "\u767A\u8868" }, { code: "12", status: "\u89E3\u9664" }] }] } }]);
  });
  await p.context().route(/api\.weather\.gc\.ca/, (r) => json(r, { features: [["snowfall warning", "issued"], ["snowfall warning", "ended"], ["wind warning", "issued"]].map(([n, s]) => alert("Polygon", -122.9, 50.1, { alert_type: "warning", alert_name_en: n, status_en: s, feature_name_en: "Sea to Sky" })) }));
  await p.context().route("**/data/warnings.json", (r) => json(r, { checked: new Date(Date.now() - 36e5).toISOString(), features: [alert("Polygon", 7.75, 46, { event: "Heavy snow", area: "Valais", level: 3, who: "Test Weather Office", link: "https://example.com/" }), alert("Polygon", 7.75, 46, { event: "Old ice", level: 3, to: "2020-01-01T00:00:00Z", who: "x", link: "" })] }));
}
async function services(p, down = {}) {
  const say = (r, body, contentType) => r.fulfill({ body, contentType, headers: { "access-control-allow-origin": "*" } }), hour = Math.floor(Date.now() / 36e5) * 36e5, asked = [];
  p.on("request", (q) => asked.push(q.url()));
  await p.context().route(/geo\.weather\.gc\.ca/, (r) => down.radar ? r.abort() : /GetCapabilities/.test(r.request().url()) ? say(r, `<Dimension name="time" units="ISO8601" default="${new Date(Date.now() - 6e5).toISOString().slice(0, 19)}Z">x</Dimension><Dimension name="reference_time" units="ISO8601" default="${new Date(hour - 6 * 36e5).toISOString().slice(0, 19)}Z">x</Dimension>`, "text/xml") : say(r, /SnowDepth/.test(r.request().url()) ? png(254, 127, 0) : /PrecipType-Sig/.test(r.request().url()) ? png(0, 119, 0) : /SNMM/.test(r.request().url()) ? png(253, 63, 0) : png(71, 165, 241), "image/png"));
  await abroad(p, say);
  await p.context().route(/mesonet\.agron/, (r) => down.next ? r.abort() : /json/.test(r.request().url()) ? say(r, JSON.stringify({ model_init_utc: new Date(hour - 36e5).toISOString() }), "application/json") : say(r, png(255, 183, 0), "image/png"));
  await p.context().route(/mapservices\.weather/, (r) => /NOHRSC/.test(r.request().url()) ? say(r, png(60, 63, 194), "image/png") : say(r, JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", properties: { prod_type: "Winter Storm Warning", sig: "W", wfo: "KREV", url: "https://api.weather.gov/alerts/x", onset: "2026-12-29T10:00:00-08:00", ends: "2026-12-30T10:00:00-08:00" }, geometry: { type: "Polygon", coordinates: [[[-123, 36], [-108, 36], [-108, 45], [-123, 45], [-123, 36]]] } }] }), "application/json"));
  return asked;
}
var tapMap = async (p, down = 0.5) => {
  const b2 = await p.locator(".mmap").boundingBox();
  await p.mouse.click(b2.x + 12, b2.y + b2.height * down);
};
run("the map of layers: radar, its next hours, snow on the ground, warnings, and no danger colors", async (open2) => {
  const p = await open2("#regions"), asked = await services(p);
  await p.locator("#find").waitFor();
  shim_assert_default.equal(await p.locator('script[src^="maps.js"]').count(), 0);
  await p.click('nav a[href="#map"]');
  await p.h1("Map");
  await p.locator(".mimg").waitFor();
  shim_assert_default.match(await p.textContent(".mwhen"), /Latest, 1\d min ago/);
  await tapMap(p);
  await p.locator(".leaflet-popup-content", { hasText: "Steady snow" }).waitFor();
  await p.locator(".mslide input").evaluate((x) => {
    x.value = 20;
    x.dispatchEvent(new Event("input"));
  });
  await p.locator(".next").waitFor();
  await p.waitForTimeout(400);
  await tapMap(p);
  await p.locator(".leaflet-popup-content", { hasText: "Heavy rain" }).waitFor();
  shim_assert_default.match(await p.textContent(".mnote"), /one model/);
  await p.click("[data-layer=depth]");
  await p.locator(".mscale").waitFor();
  await p.locator(".mimg").waitFor();
  await tapMap(p);
  await p.locator(".leaflet-popup-content", { hasText: "20 to 39 inches" }).waitFor();
  await p.click("[data-layer=warn]");
  await p.locator(".mkey", { hasText: "Advisory" }).waitFor();
  await p.locator(".mmap path.leaflet-interactive").click();
  await p.locator('.leaflet-popup-content a[href*="cwa=rev&wwa=winter%20storm%20warning"]').waitFor();
  shim_assert_default.ok(asked.length < 60, `${asked.length} requests`);
  shim_assert_default.equal(await p.locator(".mpick button").count(), 6);
  shim_assert_default.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
});
run("the map shows the chance of a big storm by day and size, and the satellite picture by day", async (open2) => {
  const p = await open2("#map", { width: 320 }), asked = await services(p);
  await p.context().route(/wpc_prob_winter_precip/, (r) => {
    const id = r.request().url().match(/MapServer\/(\d+)/)[1];
    return r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { type: "FeatureCollection", features: id === "8" ? [] : [{ type: "Feature", properties: { outlook: "High (70-100%)", start_time: "2026-12-28 12:00:00", end_time: "2026-12-29 12:00:00" }, geometry: { type: "Polygon", coordinates: [[[-123, 36], [-108, 36], [-108, 45], [-123, 36]]] } }] } });
  });
  await p.click("[data-west]");
  await p.click("[data-layer=odds]");
  await p.locator(".mnote", { hasText: "Mon 4:00 AM to Tue 4:00 AM" }).waitFor();
  await p.locator('.mmap path[fill="#2a2a86"]').waitFor();
  await p.click('[data-ahead="2"]');
  await p.click('[data-least="12"]');
  await p.locator(".mnote", { hasText: "No area has a 10% chance" }).waitFor();
  shim_assert_default.equal(await p.locator('.mmap path[fill="#2a2a86"]').count(), 0);
  await p.click("[data-layer=sat]");
  await p.click('[data-ago="3"]');
  const day2 = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  await p.waitForTimeout(300);
  shim_assert_default.ok(asked.some((u) => u.includes("gibs.earthdata.nasa.gov") && u.includes(`/${day2}/`)));
  shim_assert_default.equal(await p.locator("[data-layer=runs]").count(), 0);
  shim_assert_default.ok(!asked.some((u) => u.includes("opensnowmap")));
  shim_assert_default.equal(await p.evaluate(() => [...document.querySelectorAll(".mpick b")].filter((b2) => b2.offsetWidth > b2.parentElement.clientWidth).length), 0);
});
run("the map shows forecast snow, opens a place, and comes back to where it was", async (open2) => {
  const p = await open2("#alta", { prefs: { region: "tahoe" } });
  await services(p);
  await p.click('[data-go="map/alta"]');
  await p.click("[data-layer=snow]");
  await p.locator(".mpin[title=Alta]").waitFor({ state: "attached" });
  const all = await p.locator(".mtop").textContent();
  await p.click('[data-span="1,2"]');
  shim_assert_default.notEqual(await p.locator(".mtop").textContent(), all);
  await p.click("[data-see] >> nth=0");
  await p.click(".leaflet-popup-content a");
  await p.locator(".pick[data-back]", { hasText: "Map" }).waitFor();
  shim_assert_default.equal((await p.prefs())?.region ?? "tahoe", "tahoe");
  await p.click(".pick[data-back]");
  await p.locator("[data-layer=snow][aria-pressed=true]").waitFor();
  shim_assert_default.equal(new URL(p.url()).hash, "#map/alta");
  await settings(p);
  await p.click("[data-units=metric]");
  await p.click("[data-done]");
  await p.locator(".mtop b", { hasText: "cm" }).first().waitFor();
});
run("the map never calls missing data no snow, or places without radar clear", async (open2) => {
  const p = await open2("#map/alta");
  await services(p);
  const old = (await p.evaluate(() => fetch("data/regions.json").then((r) => r.json()))).map((g) => ({ ...g, resorts: g.resorts.map(({ lat, lon, ...r }) => r) }));
  await p.context().route("**/data/regions.json", (x) => x.fulfill({ json: old }));
  await p.reload();
  await p.click("[data-layer=snow]");
  await p.locator(".mtop", { hasText: "could not be shown" }).waitFor();
  shim_assert_default.equal(await p.locator("text=No snow").count(), 0);
  const d = await open2("#map/alta");
  await services(d);
  await d.click("[data-layer=depth]");
  await d.locator(".mimg").waitFor();
  await d.locator(".mpin.here i").click();
  await d.locator(".leaflet-popup-content", { hasText: "Snow on the ground" }).waitFor();
  shim_assert_default.doesNotMatch(await d.textContent(".leaflet-popup-content"), /5 days/);
});
run("each layer picks its own source for the part of the world on the map", async (open2) => {
  const look = async (p2, layer, key, popup) => {
    await p2.click(`[data-layer=${layer}]`);
    await p2.locator(layer === "warn" ? ".mmap path.leaflet-interactive" : ".mimg").waitFor();
    await p2.locator(".mcard", { hasText: key }).waitFor();
    if (popup) {
      await p2.waitForTimeout(350);
      await tapMap(p2, 0.3);
      await p2.locator(".leaflet-popup-content", { hasText: popup }).waitFor();
    }
  };
  const warn = async (p2, say) => {
    await p2.click("[data-layer=warn]");
    await p2.locator('.mmap path[fill="#cb2f22"]:not([d="M0 0"])').waitFor();
    await p2.waitForTimeout(600);
    await tapMap(p2, 0.3);
    await p2.locator(".leaflet-popup-content", { hasText: say }).waitFor();
  };
  const p = await open2("#map/zermatt");
  await services(p);
  await p.reload();
  await look(p, "radar", "can\u2019t tell snow from rain", "Steady snow or rain");
  shim_assert_default.match(await p.textContent(".mwhen"), /Latest/);
  await p.locator(".leaflet-control-attribution", { hasText: "EUMETNET OPERA" }).waitFor();
  await p.locator(".mslide input").evaluate((x) => {
    x.value = x.max;
    x.dispatchEvent(new Event("input"));
  });
  await p.locator(".next").waitFor();
  await p.waitForTimeout(900);
  await tapMap(p, 0.3);
  await p.locator(".leaflet-popup-content", { hasText: /Steady rain|Light rain/ }).waitFor();
  await look(p, "depth", "world model", "world model, too low in mountains");
  shim_assert_default.match(await p.textContent(".mtell"), /rough model/);
  await p.locator(".mpin.here i").click();
  await p.locator(".leaflet-popup-content", { hasText: "Zermatt" }).waitFor();
  shim_assert_default.doesNotMatch(await p.locator(".leaflet-popup-content", { hasText: "Zermatt" }).textContent(), /on the ground/);
  await look(p, "odds", "world model");
  await p.locator(".mnote", { hasText: " to " }).waitFor();
  await warn(p, /Heavy snow.*Valais.*Test Weather Office/);
  shim_assert_default.match(await p.textContent(".mcard"), /last 60 minutes ago/);
  const j = await open2("#map/niseko-united");
  await services(j);
  await j.reload();
  await look(j, "radar", "can\u2019t tell snow from rain", "Heavy snow or rain");
  await look(j, "depth", "3 miles wide", "39 to 59 inches");
  await warn(j, /Heavy snow warning.*Ishikari/);
  const c = await open2("#map/whistler-blackcomb");
  await services(c);
  await c.reload();
  await look(c, "radar", "6 miles wide", "Steady snow");
  await look(c, "depth", "Environment Canada", "20 to 37 inches");
  await look(c, "odds", "6 miles wide");
  await warn(c, /Snowfall warning.*Sea to Sky/);
});
run("the map says when a part of the world has no radar, and changes source when it moves", async (open2) => {
  const p = await open2("#map/niseko-united");
  await services(p);
  await p.reload();
  await p.locator(".mcard", { hasText: "can\u2019t tell snow from rain" }).waitFor();
  for (let i = 0; i < 5; i++) await p.locator(".mmap").press("-");
  await p.waitForTimeout(300);
  for (let i = 0; i < 5; i++) {
    await p.locator(".mmap").press("ArrowLeft");
    await p.waitForTimeout(300);
  }
  await p.locator(".mtell", { hasText: "No radar here" }).waitFor();
  shim_assert_default.match(await p.textContent(".mwhen"), /Model estimate/);
  await p.locator(".mimg").waitFor();
  shim_assert_default.equal(await p.locator(".mkey", { hasText: "Snow or rain" }).count(), 0);
});
run("the map asks again when a radar request stalls or fails", async (open2) => {
  const p = await open2("#regions");
  let stalled = 0;
  await services(p);
  await p.context().route(/GetCapabilities/, (x) => {
    if (stalled++) return x.fallback();
  });
  await p.evaluate(() => {
    location.hash = "map";
  });
  await p.waitForTimeout(3500);
  await p.locator(".mimg").waitFor();
  shim_assert_default.equal(stalled, 2);
  const q = await open2("#regions");
  let failed = 0;
  await services(q);
  await q.context().route(/GetCapabilities/, (x) => failed++ ? x.fallback() : x.abort());
  await q.evaluate(() => {
    location.hash = "map";
  });
  await q.locator(".mimg").waitFor();
  shim_assert_default.equal(failed, 2);
});
run("the map keeps the place in the middle, keeps a popup that slides the map, and says when nothing is falling", async (open2) => {
  const p = await open2("#map/alta");
  await services(p);
  await p.context().route(/geo\.weather\.gc\.ca.*GetMap/, (x) => x.fulfill({ body: png(0, 0, 0, 0), contentType: "image/png", headers: { "access-control-allow-origin": "*" } }));
  await p.reload();
  await p.locator(".mtell", { hasText: "Nothing showing on radar" }).waitFor();
  await p.waitForTimeout(400);
  const m = await p.locator(".mmap").boundingBox(), i = await p.locator(".mpin.here i").boundingBox();
  shim_assert_default.ok(Math.abs(i.y + i.height / 2 - m.y - m.height / 2) < 6, "centered after the card grows");
  await p.mouse.move(m.x + 195, m.y + 250);
  await p.mouse.down();
  await p.mouse.move(m.x + 195, m.y + 100, { steps: 6 });
  await p.waitForTimeout(200);
  await p.mouse.up();
  await p.waitForTimeout(700);
  await p.locator(".mpin.here i").click();
  await p.waitForTimeout(900);
  shim_assert_default.equal(await p.locator(".leaflet-popup-content", { hasText: "Alta" }).count(), 1);
});
run("the map waits out an empty list of warnings, and says none only when the list is really there", async (open2) => {
  const p = await open2("#map");
  await services(p);
  const answer = (x, body) => x.fulfill({ body: JSON.stringify(body), contentType: "application/json", headers: { "access-control-allow-origin": "*" } });
  let blank = 2, all = 0, asked = 0;
  await p.context().route(/watch_warn_adv/, (x) => /returnCountOnly/.test(x.request().url()) ? answer(x, { count: all }) : (asked++, blank-- > 0 ? answer(x, { type: "FeatureCollection", features: [] }) : x.fallback()));
  await p.click("[data-layer=warn]");
  await p.locator("text=Loading the warnings").waitFor();
  await p.waitForTimeout(4e3);
  shim_assert_default.equal(await p.locator("text=No winter warnings").count(), 0);
  await p.locator('.mmap path[fill="#cb2f22"]').waitFor();
  shim_assert_default.equal(asked, 3);
  blank = 99;
  all = 5;
  asked = 0;
  await p.click("[data-layer=sat]");
  await p.click("[data-layer=warn]");
  await p.locator(".mtell", { hasText: "No winter warnings found" }).waitFor();
  shim_assert_default.equal(asked, 2);
});
run("the map opens at a touring spot, on the radar in Europe too, and says when the radar is down", async (open2) => {
  const p = await open2("#map/mount-ellis");
  await services(p, { next: true });
  await p.reload();
  await p.locator(".mpin.own em", { hasText: "Mount Ellis" }).waitFor();
  await p.locator(".mimg").waitFor();
  shim_assert_default.equal(await p.getAttribute(".mslide input", "max"), "15");
  const q = await open2("#map/zermatt", { width: 1280 });
  await q.locator("[data-layer=radar][aria-pressed=true]").waitFor();
  shim_assert_default.ok((await q.locator(".mmap").boundingBox()).x > 300);
  const s = await open2("#regions");
  await s.context().route(/geo\.weather\.gc\.ca/, async (x) => {
    await new Promise((ok) => setTimeout(ok, 700));
    await x.abort().catch(() => {
    });
  });
  await s.evaluate(() => {
    location.hash = "map";
  });
  await s.click("[data-layer=snow]");
  await s.waitForTimeout(1e3);
  shim_assert_default.equal(await s.locator(".mdays").count(), 1, "a radar that fails late does not replace the layer opened after it");
  const d = await open2("#map");
  let depth = 0, up = true;
  await services(d);
  await d.context().route(/NOHRSC/, async (x) => {
    depth++;
    await new Promise((ok) => setTimeout(ok, up ? 2500 : 100));
    await (up ? x.fallback() : x.abort()).catch(() => {
    });
  });
  await d.click("[data-layer=depth]");
  await d.locator(".mtell", { hasText: "Loading" }).waitFor();
  await d.locator(".mimg").waitFor();
  shim_assert_default.equal(await d.textContent(".mtell"), "");
  up = false;
  await d.locator(".mmap").press("+");
  await d.locator(".mtell", { hasText: "could not be loaded" }).waitFor();
  const n = depth;
  await d.waitForTimeout(1500);
  shim_assert_default.equal(depth, n, "a message does not resize the map and ask again");
  await d.click("[data-layer=sat]");
  shim_assert_default.equal(await d.textContent(".mtell"), "");
  const r = await open2("#map");
  await r.locator("text=radar could not be loaded").waitFor();
  await services(r);
  await r.click("[data-reload]");
  await r.locator(".mimg").waitFor();
});
run("old Snowpack links open the outlook at the snow on the ground", async (open2) => {
  const p = await open2("#snowpack");
  await p.h1("Tahoe alerts and notes");
  await p.locator("#ground").waitFor();
  shim_assert_default.ok(await p.locator('nav a[href="#forecast"][aria-current]').count());
  await p.goto(base + "#snowpack/utah");
  await p.h1("Utah alerts and notes");
});
run("Backcountry regions keep their own order and hiding, and ski regions keep theirs", async (open2) => {
  const p = await open2("#regions", { prefs: { regions: { order: ["utah", "bc-utah", "tahoe"], off: ["bc-alaska", "midwest"] } } });
  await customize(p, "regions");
  shim_assert_default.equal(await p.locator('li[data-id^="bc-"]').count(), 0);
  await p.click("[data-reset=regions]");
  shim_assert_default.deepEqual((await p.prefs()).regions, { order: ["bc-utah"], off: ["bc-alaska"] });
  await p.goto(base + "#backcountry");
  await p.locator(".st:not(.ops)").first().waitFor();
  shim_assert_default.match(await p.locator(".st:not(.ops)").first().textContent(), /^Utah/);
  shim_assert_default.equal(await p.locator('.st:not(.ops):has-text("Alaska")').count(), 0);
});
run("a tap on the widget connects it, and later stars follow by themselves", async (open2) => {
  const accounts = { users: {}, docs: {} }, code = "k".repeat(28), p = await open2("#widget/" + code, { prefs: { fav: ["alta", "kirkwood"] }, accounts });
  await p.locator(".toast", { hasText: "Connected" }).waitFor();
  shim_assert_default.equal(await p.evaluate(() => location.hash), "#favorites");
  shim_assert_default.deepEqual(accounts.widgets[code], ["alta", "kirkwood"]);
  await p.goto(base + "#vail");
  await p.click("[data-fav=vail]");
  await p.waitForTimeout(1400);
  shim_assert_default.deepEqual(accounts.widgets[code], ["alta", "kirkwood", "vail"]);
  const q = await open2("#widget/" + code, { accounts: { users: {}, docs: {}, closed: true } });
  await q.locator(".toast", { hasText: "could not be connected" }).waitFor();
  await q.h1("No favorites yet");
});
run("a widget connected before signing in stays connected, and signing out lets go of it", async (open2) => {
  const accounts = { users: { "a@example.com": "secret1" }, docs: { "a@example.com": { fields: { options: { stringValue: JSON.stringify({ widgets: ["b".repeat(26)], prefs: { fav: ["vail"] } }) } } } } }, code = "c".repeat(26);
  const p = await open2("#widget/" + code, { accounts });
  await p.locator(".toast", { hasText: "Connected" }).waitFor();
  await p.goto(base + "account.html");
  await p.fill("[name=username]", "a@example.com");
  await p.fill("[name=password]", "secret1");
  await p.click("form button");
  await p.locator(".row [data-go=vail]").waitFor();
  await p.waitForTimeout(300);
  shim_assert_default.deepEqual(accounts.widgets[code], ["vail"]);
  shim_assert_default.deepEqual(accounts.widgets["b".repeat(26)], ["vail"]);
  await p.goto(base + "account.html");
  await p.click("#leave");
  await p.locator("text=Signed out").waitFor();
  shim_assert_default.equal(await p.evaluate(() => localStorage.getItem("snow-widgets")), null);
});
run("the setup page copies a widget that is already connected", async (open2) => {
  const accounts = { users: {}, docs: {} }, p = await open2("widget/", { prefs: { fav: ["alta"] }, accounts });
  await p.locator("option", { hasText: "My favorites" }).waitFor({ state: "attached" });
  await p.waitForTimeout(300);
  shim_assert_default.equal(accounts.widgets, void 0, "looking at the page saves nothing");
  shim_assert_default.equal(await p.evaluate(() => localStorage.getItem("snow-widgets")), null);
  await p.click('[data-copy="snow-forecast.js"]');
  await p.locator("text=Copied for").waitFor();
  const [code] = Object.keys(accounts.widgets);
  shim_assert_default.deepEqual(accounts.widgets[code], ["alta"]);
  shim_assert_default.ok((await p.evaluate(() => navigator.clipboard.readText())).includes(`const LINK = "${code}";`));
  await p.click("[value=claude]");
  await p.click('[data-copy="claude-request.txt"]');
  await p.locator("text=Now open Claude").waitFor();
  shim_assert_default.equal(Object.keys(accounts.widgets).length, 1);
  const request = await p.evaluate(() => navigator.clipboard.readText());
  shim_assert_default.ok(request.includes(`const CODE = "${code}"`));
  shim_assert_default.deepEqual(updates(request), ["poll"], "Claude's check refuses a clock row for a widget that asks for stars");
});
run("European ski areas show their service's own rating with its credit, or only a link", async (open2) => {
  const now = Date.now(), at = (h) => new Date(now + h * 36e5).toISOString(), one = (id, level, from, to) => ({ regions: [{ regionID: id }], publicationTime: at(from), validTime: { startTime: at(from), endTime: at(to) }, dangerRatings: [{ mainValue: level }] });
  const files = { CH: [one("CH-4222", "very_high", -3, 2), one("CH-4222", "low", 2, 26), one("CH-4115", "high", -30, -6)] };
  const avalanche = { made: at(0), ...await europe(REGIONS, null, now, async (url) => {
    const s = url.match(/\d-([A-Z][\w-]*)\.json$/)[1];
    if (!files[s]) throw new Error("down");
    return { bulletins: files[s] };
  }) };
  const p = await open2("#zermatt", { data: { avalanche } }), box = async (path, name) => {
    await p.goto(base + path);
    await p.h1(name);
    return await p.locator(".avy").count() ? p.textContent(".avy") : "";
  };
  await p.h1("Zermatt");
  await p.locator(".av.a5").waitFor();
  const text = await p.textContent(".avy");
  shim_assert_default.match(text, /5 Very high/);
  shim_assert_default.doesNotMatch(text, /Extreme/);
  shim_assert_default.match(text, /WSL Institute for Snow and Avalanche Research SLF.*CC BY 4\.0.*Simplified/);
  shim_assert_default.match(await p.getAttribute(".avy .get", "href"), /^https:\/\/www\.slf\.ch\//);
  const expired = await box("#verbier", "Verbier");
  shim_assert_default.match(expired, /Expired/);
  shim_assert_default.doesNotMatch(expired, /High/);
  shim_assert_default.match(await box("#zugspitze", "Zugspitze"), /does not have permission/);
  shim_assert_default.match(await box("#chamonix", "Chamonix"), /could not be loaded/);
  shim_assert_default.match(await box("#trysil", "Trysil"), /No avalanche service forecasts/);
  shim_assert_default.equal(await box("#niseko-united", "Niseko"), "");
  shim_assert_default.equal(await box("#kirkwood", "Kirkwood"), "");
});
run("Back and Done close Customize, and leads to the row that was tapped", async (open2) => {
  const p = await open2("#idaho");
  await p.locator(".row").first().waitFor();
  await customize(p, "forecast");
  await p.goBack();
  await p.h1("Settings");
  await p.goBack();
  await p.locator(".pick", { hasText: "Idaho" }).waitFor();
  await customize(p, "forecast");
  await done(p);
  await p.locator(".pick", { hasText: "Idaho" }).waitFor();
  await whole(p);
  await p.click(".row [data-go=brundage]");
  await p.h1("Brundage");
  await p.goBack();
  await p.locator(".row").first().waitFor();
  await p.waitForTimeout(50);
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.dataset.go), "brundage");
});
run("units switch to metric everywhere, and stay out of the synced options", async (open2) => {
  const p = await open2("#kirkwood");
  await p.h1("Kirkwood");
  await settings(p);
  await p.click("[data-units=metric]");
  await p.click("[data-done]");
  await p.h1("Kirkwood");
  await unfold(p, "storm");
  await p.locator(".when").waitFor();
  const text = await p.textContent("#app");
  shim_assert_default.doesNotMatch(text, /″|\bmph\b|°F|\d ft\b/);
  shim_assert_default.match(text, /km\/h/);
  await p.goto(base + `#kirkwood/${day(1)}`);
  await p.locator(".when, .hr").first().waitFor();
  shim_assert_default.doesNotMatch(await p.textContent("#app"), /″|\bmph\b|°F|\d ft\b/);
  shim_assert_default.equal(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("snow-") && localStorage[k].includes("metric"))), false);
  await p.reload();
  await settings(p);
  await p.locator("[data-units=metric][aria-pressed=true]").waitFor();
  shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390);
});
run("a shared comparison shows its ski areas without changing stars", async (open2) => {
  const p = await open2("#compare/alta,vail,nothing", { prefs: { fav: ["kirkwood"] } });
  await p.locator(".row [data-go=vail]").waitFor();
  await p.locator(".row [data-go=alta]").waitFor();
  shim_assert_default.equal(await p.locator(".row").count(), 2);
  shim_assert_default.deepEqual((await p.prefs()).fav, ["kirkwood"]);
  await p.click(".row [data-go=alta]");
  await p.h1("Alta");
  shim_assert_default.match(await p.textContent("[data-back]"), /Comparison/);
  await p.click("[data-back]");
  await p.locator(".row [data-go=vail]").waitFor();
  const q = await open2("#compare/nothing");
  await q.h1("Nothing to compare");
});
run("Weekend shows Saturday and Sunday, and tapping a day bar opens the ski area", async (open2) => {
  const p = await open2("");
  await p.click("[data-wknd]");
  await p.locator("h1", { hasText: "weekend" }).waitFor();
  const n = (/* @__PURE__ */ new Date(day(0) + "T12:00Z")).getUTCDay();
  shim_assert_default.equal(await p.locator(".row").first().locator(".strip>span").count(), 2);
  shim_assert_default.equal((await p.prefs())?.win ?? 5, 5);
  await p.locator(".row .strip b").first().click();
  await p.waitForTimeout(50);
  shim_assert_default.match(await p.evaluate(() => location.hash), /^#[\w-]+$/);
});
run("a ski area opens as short answers, and what you unfold stays unfolded", async (open2) => {
  const p = await open2("#kirkwood"), shut = () => p.locator(".pan:visible").count();
  await p.locator("[data-row=storm]").waitFor();
  shim_assert_default.equal(await shut(), 0);
  shim_assert_default.equal(await p.locator(".w > .dts button").count(), 10);
  shim_assert_default.match(await p.textContent("[data-row=weather]"), /Today .*°.* to .*°F/);
  shim_assert_default.doesNotMatch((await p.$$eval("[data-row]", (a2) => a2.map((x) => x.textContent))).join(), /undefined|NaN|null/);
  await unfold(p, "weather");
  await unfold(p, "sure");
  shim_assert_default.equal(await shut(), 2);
  shim_assert_default.ok(await p.locator("h2", { hasText: "Every forecast compared" }).isVisible());
  shim_assert_default.equal(await p.getAttribute("[data-row=weather]", "aria-expanded"), "true");
  await p.goto(base + "#heavenly");
  await p.h1("Heavenly");
  shim_assert_default.equal(await shut(), 0);
  await p.goBack();
  await p.h1("Kirkwood");
  shim_assert_default.equal(await shut(), 2);
  await unfold(p, "weather");
  shim_assert_default.equal(await shut(), 1);
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.dataset.row), "weather");
});
run("on a wide screen one section is open beside the rows, and starts at its top", async (open2) => {
  const p = await open2("#kirkwood", { width: 1280 }), shown = () => p.$$eval(".pan", (a2) => a2.filter((x) => x.offsetHeight).map((x) => x.id).join());
  await p.locator("#p-storm [data-chart]").waitFor();
  shim_assert_default.equal(await shown(), "p-storm");
  await unfold(p, "sure");
  shim_assert_default.equal(await shown(), "p-sure");
  await unfold(p, "sure");
  shim_assert_default.equal(await shown(), "p-sure");
  shim_assert_default.ok(await p.evaluate(() => {
    const y = document.getElementById("p-sure").getBoundingClientRect().top;
    return y >= 0 && y < innerHeight;
  }));
  shim_assert_default.ok(await p.evaluate(() => document.querySelector("nav").getBoundingClientRect().top === 0 && document.documentElement.scrollWidth <= innerWidth));
});
run("long lists start short but never leave out a favorite", async (open2) => {
  const fav = ["truckee", "homewood", "diamond-peak"], p = await open2("", { prefs: { fav, region: "tahoe" } });
  await p.locator(".row").first().waitFor();
  shim_assert_default.equal(await p.locator(".row").count(), 6);
  for (const id of fav) shim_assert_default.equal(await p.locator(`.row [data-go=${id}]`).count(), 1);
  await whole(p);
  shim_assert_default.equal(await p.locator(".row").count(), 16);
  shim_assert_default.equal(await p.locator("[data-all]").count(), 0);
  await p.click('nav a[href="#regions"]');
  await p.locator("summary", { hasText: "Japan" }).waitFor();
  shim_assert_default.equal(await p.locator("[data-go=hokkaido]").isVisible(), false);
  await p.click('summary:has-text("Japan")');
  await p.click("[data-go=hokkaido]");
  await p.goBack();
  await p.locator("[data-go=hokkaido]").waitFor();
});
run("alerts say whom they are for, and a place without any says so", async (open2) => {
  const at = 36e5, until = new Date(Date.now() + 48 * at).toISOString(), text = "AREA FORECAST\n\n.KEY MESSAGES...\n\n* Snow is on the\n  way.\n\n* Roads may close.\n\n&&\n\n.DISCUSSION...\n\nA long story.";
  const p = await open2();
  await p.locator(".row").first().waitFor();
  const file = await p.evaluate(() => fetch("data/tahoe.json").then((r) => r.json()));
  file.resorts.forEach((r) => {
    r.zones = [r.id === "kirkwood" ? "A" : "B"];
  });
  file.alerts = [{ event: "Winter Storm Watch", area: "Somewhere", zones: ["A"], ends: until, text: "Snow." }];
  file.discussions = [{ office: "REV", issued: (/* @__PURE__ */ new Date()).toISOString(), text }];
  await p.context().route("**/data/tahoe.json", (r) => r.fulfill({ json: file }));
  await p.reload();
  await p.locator(".warn", { hasText: /^Winter Storm Watch at Kirkwood$/ }).waitFor();
  await p.goto(base + "#heavenly");
  await p.h1("Heavenly");
  shim_assert_default.equal(await p.locator(".warn").count(), 0);
  shim_assert_default.match(await p.textContent(".rh.to"), /No weather alerts here right now/);
  await p.goto(base + "#kirkwood");
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent(".rh.to"), /Winter Storm Watch/);
  await p.click(".rh.to button");
  await p.h1("Tahoe alerts and notes");
  shim_assert_default.deepEqual(await p.$$eval(".keym li", (a2) => a2.map((x) => x.textContent)), ["Snow is on the way.", "Roads may close."]);
  shim_assert_default.match(await p.textContent("details.item"), /Ski areas in it: Kirkwood\./);
});
run("a place's own alerts come first, an alert is said once, and the best day tells of it", async (open2) => {
  const until = new Date(Date.now() + 9 * 864e5).toISOString(), text = "* WHAT...Snow.\n\n* WHEN...From tonight\nto Friday.\n\n* IMPACTS...Slow roads.", al = (event, zone2) => ({ event, area: "Zone " + zone2, zones: [zone2], ends: until, text });
  const p = await open2();
  await p.locator(".row").first().waitFor();
  const file = await p.evaluate(() => fetch("data/tahoe.json").then((r) => r.json()));
  file.resorts.forEach((r) => {
    r.zones = [r.id === "kirkwood" ? "A" : r.id === "heavenly" ? "B" : "C"];
  });
  file.alerts = [al("Winter Weather Advisory", "B"), al("Winter Weather Advisory", "C"), al("Winter Storm Watch", "A")];
  await p.context().route("**/data/tahoe.json", (r) => r.fulfill({ json: file }));
  await p.reload();
  await p.locator(".warn").waitFor();
  shim_assert_default.equal(await p.textContent(".warn"), `Winter Weather Advisory for ${file.resorts.length - 1} of ${file.resorts.length} ski areas, Winter Storm Watch at Kirkwood`);
  shim_assert_default.match(await p.textContent(".best .al1"), /^Winter (Storm Watch|Weather Advisory) until /);
  await p.goto(base + "#kirkwood");
  await p.h1("Kirkwood");
  await p.click(".rh.to button");
  await p.h1("Tahoe alerts and notes");
  shim_assert_default.deepEqual(await p.$$eval(".grp", (a2) => a2.map((x) => x.textContent)), ["At Kirkwood", "Other areas"]);
  shim_assert_default.match(await p.textContent("details.item"), /Winter Storm Watch.*From tonight to Friday\./);
  await p.click(".pick[data-back]");
  await p.h1("Kirkwood");
});
run("the map tab opens on your ski areas, with the whole West one tap away", async (open2) => {
  const p = await open2("#vermont", { prefs: { region: "vermont" } });
  await services(p);
  await p.locator(".row").first().waitFor();
  await p.click('nav a[href="#map"]');
  await p.click("[data-layer=snow]");
  await p.locator(".mtop button").first().waitFor();
  const names2 = () => p.textContent(".mtop"), here = await names2();
  await p.click("[data-west]");
  await p.waitForFunction((x) => document.querySelector(".mtop").textContent !== x, here);
  shim_assert_default.doesNotMatch(here, /Palisades|Alta/);
});
run("a much stronger Weather Service gust shows beside the average, and says which was closer", async (open2) => {
  const p = await open2("#kirkwood");
  await p.h1("Kirkwood");
  const f = await p.evaluate(() => fetch("data/hours-tahoe.json").then((r) => r.json())), w = f.areas.kirkwood;
  w.nws = { ...w.nws, gust: Array.from({ length: f.hours }, () => 150) };
  await p.context().route("**/data/hours-tahoe.json", (r) => r.fulfill({ json: f }));
  await p.reload();
  await p.locator("[data-row=weather]", { hasText: "Weather Service 150" }).waitFor();
  await p.click("[data-row=weather]");
  const t = await p.textContent("#p-weather");
  shim_assert_default.match(t, /\d+ mph NWS 150/);
  shim_assert_default.match(t, /average of the models was usually closer/);
  shim_assert_default.doesNotMatch(t, /\$\{/);
});
run("strong gusts by day say that lifts may go on hold, where that was checked", async (open2) => {
  const p = await open2();
  await p.locator(".row").first().waitFor();
  const f = await p.evaluate(() => fetch("data/tahoe.json").then((r) => r.json()));
  f.resorts.forEach((r) => {
    r.wx.gust = r.wx.gust.map((_, k) => k === 2 ? 40 : k === 5 ? 90 : 20);
  });
  await p.context().route("**/data/tahoe.json", (r) => r.fulfill({ json: f }));
  await p.goto(base + "#kirkwood");
  await p.reload();
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent("[data-row=weather]"), /gusts 40 mph, lifts may go on hold$/);
  await p.goto(base + `#kirkwood/${day(1)}`);
  await p.getByText("went on hold about 6 times in 10").waitFor();
  shim_assert_default.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await p.goto(base + `#kirkwood/${day(2)}`);
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent(".hero"), /gusts 90 mph/);
  shim_assert_default.equal(await p.getByText("Lifts may go on hold").count(), 0);
  await p.goto(base + `#homewood/${day(1)}`);
  await p.h1("Homewood");
  shim_assert_default.equal(await p.getByText("Lifts may go on hold").count(), 0);
});
run("new alerts come straight from the Weather Service, and the page says when it checked", async (open2) => {
  const p = await open2();
  await p.locator(".row").first().waitFor();
  const file = await p.evaluate(() => fetch("data/tahoe.json").then((r) => r.json())), ends = new Date(Date.now() + 2 * 864e5).toISOString();
  let down = true, asked = "";
  file.resorts.forEach((r) => {
    r.zones = [r.id === "kirkwood" ? "CAZ133" : "CAZ072", "CAC003"];
  });
  file.alerts = [];
  file.alertsAt = new Date(Date.now() - 5 * 36e5).toISOString();
  await p.context().route("**/data/tahoe.json", (r) => r.fulfill({ json: file }));
  await p.context().route("https://api.weather.gov/**", (r) => {
    asked = r.request().url();
    return down ? r.abort() : r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { features: [{ properties: { event: "Winter Storm Warning", areaDesc: "West Slope", description: "Snow.", ends, geocode: { UGC: ["CAZ133"] } } }] } });
  });
  await p.goto(base + "#kirkwood");
  await p.reload();
  await p.h1("Kirkwood");
  await p.locator(".rh.to", { hasText: /No weather alerts here when last checked.*Checked 5 hours ago/ }).waitFor();
  shim_assert_default.equal(await p.locator(".warn").count(), 0);
  down = false;
  await p.reload();
  await p.locator(".warn", { hasText: "Winter Storm Warning" }).waitFor();
  shim_assert_default.match(asked, /zone=(CAZ\d{3},?)+$/);
  shim_assert_default.match(await p.textContent(".rh.to"), /Checked just now/);
  await p.goto(base + "#heavenly");
  await p.locator(".rh.to", { hasText: "No weather alerts here right now" }).waitFor();
});
run("the map follows the region you looked at, and its wide view is your half of the country", async (open2) => {
  const p = await open2("#tahoe");
  await services(p);
  await p.locator(".row").first().waitFor();
  await p.goto(base + "#stowe");
  await p.h1("Stowe");
  await p.click('nav a[href="#map"]');
  await p.locator("[data-west]", { hasText: "Whole East" }).waitFor();
  await p.click("[data-layer=snow]");
  await p.locator(".mtop button").first().waitFor();
  shim_assert_default.doesNotMatch(await p.textContent(".mtop"), /Palisades|Kirkwood/);
  shim_assert_default.equal((await p.prefs())?.region ?? "tahoe", "tahoe");
});
run("back is named after the region it returns to", async (open2) => {
  const p = await open2("#regions", { prefs: { region: "tahoe" } });
  await p.fill("#find", "vail");
  await p.click("[data-go=vail]");
  await p.h1("Vail");
  await p.click('nav a[href="#forecast"]');
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
  await p.click(".row [data-go] >> nth=0");
  await p.locator("[data-back]").waitFor();
  shim_assert_default.match(await p.textContent("[data-back]"), /Colorado/);
  await p.click("[data-back]");
  await p.locator(".pick", { hasText: "Colorado" }).waitFor();
});
run("a day gives its temperature and wind beside the snow, and Weekend picks a weekend day", async (open2) => {
  const p = await open2(`#kirkwood/${day(1)}`);
  await p.h1("Kirkwood");
  shim_assert_default.match(await p.textContent(".hero"), /°.* to .*°F, gusts \d+ mph/);
  await p.goto(base + "#tahoe");
  await p.locator(".best").waitFor();
  await p.click("[data-wknd]");
  if (await p.locator(".best").count()) shim_assert_default.match(await p.textContent(".best"), /weekend.*(Saturday|Sunday)/);
});
run("the snowpack section draws a station from bare ground, splits it at a day, and names only problems the center lists now", async (open2) => {
  const clock = new Date(Date.parse(day(0) + "T20:00Z")), at = (h) => new Date(clock.getTime() + h * 36e5).toISOString(), back = (n) => day(-n);
  const near = { "donner-pass": [{ id: "1:CA:SNTL", miles: 3 }] }, stations = { "1:CA:SNTL": { name: "Test Lab", elevation: 6900, depth: [8, 7, 6, 5, 4, 3, 2, 1].map((n) => [back(n), n > 3 ? 20 : 45]), water: null, normal: null } };
  const live = zoneOf(3, at(20));
  live.zones[1].from = at(-2);
  live.zones[1].detail = { now: null, next: null, parts: [], problems: [{ name: "Persistent Slab", likely: "possible", size: ["1", "2"], where: ["north upper"] }, { name: "Odd <i>One</i>", likely: "possible", size: [], where: [] }] };
  const p = await open2("#donner-pass", { clock, data: { "bc-california": { stations, near }, avalanche: live } });
  await p.locator("#pack .pp").first().waitFor();
  shim_assert_default.match(await p.textContent("#pack"), /45″ deep at Test Lab.*At least 25″.*At most 20″.*not a snow pit.*lists a buried weak layer.*does not say how deep/s);
  shim_assert_default.doesNotMatch(await p.textContent("#pack"), /ground was last bare/);
  shim_assert_default.equal(await p.locator("#pack .pp").count(), 2);
  shim_assert_default.equal(await p.locator("#pack .pp svg").count(), 1, "an unknown problem gets its name and no sketch");
  shim_assert_default.equal(await p.locator("#pack .pp i").count(), 0);
  await p.route(/awdbRestApi/, (r) => r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: r.request().url().includes("DAILY") ? [{ stationTriplet: "1:CA:SNTL", data: [{ stationElement: { elementCode: "SNWD" }, values: Array.from({ length: 40 }, (_, i) => ({ date: back(40 - i), value: i < 10 ? 0 : i < 37 ? 20 : 45 })) }] }] : [] }));
  await p.reload();
  await p.locator("#pack", { hasText: "when the ground was last bare" }).waitFor();
  await p.$eval("#pkday", (e) => {
    e.value = 0;
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  shim_assert_default.match(await p.textContent("#pkt"), /At least 45″.*ground was bare/s);
  for (const [name, z] of [["expired", zoneOf(3, at(-1))], ["no list", zoneOf(3, at(20))]]) {
    if (name === "expired") z.zones[1].detail = live.zones[1].detail;
    const q = await open2("#donner-pass", { clock, data: { "bc-california": { stations, near }, avalanche: z } });
    await q.locator("#pack .pkr").waitFor();
    shim_assert_default.doesNotMatch(await q.textContent("#pack"), /Persistent Slab|buried weak/, name);
  }
  const code = (k, f) => ({ stationElement: { elementCode: k }, values: Array.from({ length: 40 }, (_, i) => ({ date: back(40 - i), value: f(i) })) }), wet = (i) => 0.8 * (Math.min(i, 5) + Math.max(0, i - 35));
  await p.unroute(/awdbRestApi/);
  await p.route(/awdbRestApi/, (r) => r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: r.request().url().includes("DAILY") ? [{ stationTriplet: "1:CA:SNTL", data: [code("SNWD", (i) => i <= 5 ? i * 6 : i < 36 ? 26 : 26 + (i - 35) * 5), code("WTEQ", wet), code("PREC", wet), code("TMAX", (i) => i > 5 && i < 36 ? 50 : 28), code("TMIN", () => 20), code("TAVG", () => 28)] }] : [] }));
  await p.reload();
  await p.locator(".est li").first().waitFor();
  shim_assert_default.match(await p.textContent(".est"), /not an observation.*melt-freeze crust.*may have formed.*Do not use this to decide.*trust the center/s);
  shim_assert_default.equal(await p.getAttribute(".est a.get", "href"), "https://example.com/");
  shim_assert_default.doesNotMatch(await p.textContent(".est"), /undefined|NaN/);
  const none = await open2("#donner-pass", { clock });
  shim_assert_default.match(await none.textContent("#pack"), /No station within 20 miles has reported its snow depth/);
  shim_assert_default.equal(await none.locator("#pkday").count(), 0);
});
run("a ski area links to the people who write its forecast, and has no row where nobody does", async (open2) => {
  const p = await open2("#kirkwood");
  await p.locator("[data-row=people]").waitFor();
  shim_assert_default.match(await p.textContent("[data-row=people]"), /Local forecasters.*Tahoe Mountain Weather, Weather West/s);
  await unfold(p, "people");
  shim_assert_default.equal(await p.getAttribute("#p-people .lk a", "href"), "https://www.tahoemountainweather.com/");
  await p.goto(base + "#aspen-mountain");
  await p.h1("Aspen Mountain");
  shim_assert_default.match(await p.textContent("#p-people"), /Needs a paid subscription/);
  await p.goto(base + "#taos-ski-valley");
  await p.h1("Taos Ski Valley");
  await p.locator("[data-row=nws]").waitFor();
  shim_assert_default.equal(await p.locator("[data-row=people]").count(), 0);
  await p.goto(base + "#donner-pass");
  await p.h1("Donner Pass");
  const more = p.locator(".fold details", { hasText: "Read more" });
  await more.locator("summary").click();
  shim_assert_default.equal(await more.locator('a[href="https://www.tahoemountainweather.com/"]').count(), 1);
  shim_assert_default.equal(await p.locator("[data-row=people]").count(), 0);
});
run("chain controls have a row at California ski areas only, and say so when Caltrans does not answer", async (open2) => {
  const chain = { rows: [["I-80", 180, "Donner Lake", "R-0"], ["SR-267", 5, "Northstar Rd", "R-2"], ["SR-267", 2, "Truckee Airport Rd", "R-0"]] }, p = await open2("#northstar", { chain }), row = p.locator("[data-row=roads]");
  await row.locator("text=SR-267: chains, or 4WD with snow tires (R-2)").waitFor();
  shim_assert_default.match(await row.textContent(), /Confirm with Caltrans$/);
  await unfold(p, "storm");
  await p.locator(".when").waitFor();
  shim_assert_default.doesNotMatch(await p.textContent("#p-storm"), /does not cover roads/);
  await unfold(p, "roads");
  await p.click("#p-roads summary >> text=SR-267 checkpoint at R-0");
  shim_assert_default.ok(await p.locator("#p-roads >> text=Truckee Airport Rd").isVisible());
  chain.rows[1][3] = "RC";
  await p.evaluate(() => {
    Roads.GOT[3].tried = 0;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await row.locator("text=closed at Northstar Rd").waitFor();
  shim_assert_default.ok(await p.locator("#p-roads >> text=Truckee Airport Rd").isVisible());
  shim_assert_default.equal(chain.asked, 2);
  shim_assert_default.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.goto(base + "#alta");
  await p.h1("Alta");
  shim_assert_default.equal(await p.locator("[data-row=roads]").count(), 0);
  shim_assert_default.equal(chain.asked, 2);
  await p.goto(base + "#donner-pass");
  await p.h1("Donner Pass");
  shim_assert_default.equal(await p.locator("[data-row=roads]").count(), 0);
  const q = await open2("#northstar");
  await q.locator("[data-row=roads] >> text=Could not be loaded. Check Caltrans").waitFor();
  await unfold(q, "roads");
  shim_assert_default.ok(await q.locator('#p-roads a[href="https://quickmap.dot.ca.gov/"]').first().isVisible());
  shim_assert_default.doesNotMatch(await q.textContent("#p-roads"), /\bR-[123]\b|“/);
});
run("with the chain control row hidden, the storm section still says who knows the roads", async (open2) => {
  const p = await open2("#northstar", { prefs: { page: { order: [], off: ["roads"] } } });
  await p.locator("[data-row=storm]").waitFor();
  shim_assert_default.equal(await p.locator("[data-row=roads]").count(), 0);
  await unfold(p, "storm");
  await p.locator("#p-storm >> text=This site does not cover roads").waitFor();
});
run("the cog is in the same corner of every page, and what moved behind it is on no other page", async (open2) => {
  const p = await open2("", { prefs: { fav: ["alta", "donner-pass"] } });
  await p.h1("Most at");
  for (const h of ["forecast", "kirkwood", `kirkwood/${day(1)}`, "favorites", "regions", "backcountry", "bc-california", "donner-pass", "outlook", "compare/alta,vail", "sources", "map", "backcountry/map"]) {
    await p.goto(base + "#" + h);
    await p.waitForTimeout(150);
    const b2 = await p.locator("#cog").boundingBox();
    shim_assert_default.equal(await p.locator("#cog").count(), 1, h);
    shim_assert_default.ok(b2.width >= 44 && b2.height >= 44, h);
    shim_assert_default.equal(Math.round(b2.x + b2.width), 374, h);
    shim_assert_default.ok(b2.y < 90, `${h} at ${b2.y}`);
    shim_assert_default.equal(await p.locator('[data-units], [data-account], [href="alerts.html"], [href="account.html"], [href^="widget/"], [data-set=start], [href^="#settings/"]').count(), 0, h);
    shim_assert_default.equal(await p.locator("footer a").count(), 1, h);
  }
});
run("Done leads back to the page and the control you came from", async (open2) => {
  const p = await open2("#alta", { prefs: { region: "tahoe" } });
  await p.h1("Alta");
  await customize(p, "forecast");
  shim_assert_default.match(await p.textContent("#app"), /Ski areas in Utah/);
  await done(p);
  await p.h1("Alta");
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.id), "cog");
  shim_assert_default.equal((await p.prefs())?.region ?? "tahoe", "tahoe");
  await settings(p);
  await p.click('[href="#sources"]');
  await p.h1("How this forecast is made");
  shim_assert_default.match(await p.textContent("[data-back]"), /Settings/);
  await p.click("#cog");
  await p.h1("Settings");
  await p.click("[data-done]");
  await p.h1("Alta");
  const q = await open2("#settings/areas");
  await q.h1("Ski area pages");
  await q.click("[data-edit]");
  await q.h1("Settings");
  await q.click("[data-done]");
  await q.h1("Most at");
});
run("every Customize screen has an address, and a wrong one shows the settings", async (open2) => {
  const p = await open2("#settings/nothing", { prefs: { fav: ["alta"] } });
  await p.h1("Settings");
  for (const [k, title] of [["forecast", "Forecast page"], ["areas", "Ski area pages"], ["favorites", "Favorites"], ["regions", "Regions"], ["backcountry", "Backcountry"]]) {
    await p.goto(base + "#settings/" + k);
    await p.h1(title);
    shim_assert_default.ok(await p.locator(".drag li").count(), k);
  }
  await p.click('nav a[href="#regions"]');
  await p.h1("Find a ski area");
  await p.reload();
  await p.h1("Find a ski area");
});
run("the widget is folded away, and its link knows the ski area you came from", async (open2) => {
  const p = await open2("#kirkwood");
  await p.h1("Kirkwood");
  await settings(p);
  shim_assert_default.equal(await p.locator("#widget .get").isVisible(), false);
  await p.click("#widget summary");
  shim_assert_default.equal(await p.locator("#widget .get").isVisible(), true);
  shim_assert_default.equal(await p.getAttribute("#widget .get", "href"), "widget/?area=kirkwood");
  await p.click("[data-units=metric]");
  shim_assert_default.equal(await p.locator("#widget .get").isVisible(), true);
  await p.click('[href="#settings/areas"]');
  await p.h1("Ski area pages");
  await p.click("[data-edit]");
  await p.h1("Settings");
  shim_assert_default.equal(await p.locator("#widget .get").isVisible(), true, "open while you look around the settings");
  await done(p);
  await p.h1("Kirkwood");
  await settings(p);
  shim_assert_default.equal(await p.locator("#widget .get").isVisible(), false, "closed the next time");
  const q = await open2("#kirkwood", { prefs: { fav: ["alta"] } });
  await q.h1("Kirkwood");
  await settings(q);
  shim_assert_default.equal(await q.getAttribute("#widget .get", "href"), "widget/");
});
run("the settings open and save when no forecast can be loaded", async (open2) => {
  const p = await open2("", { data: { regions: 500, tahoe: 500 } });
  await p.h1("could not be loaded");
  await settings(p);
  await p.click("[data-done]");
  await p.h1("could not be loaded");
  await settings(p);
  await p.click("[data-units=metric]");
  await p.locator("[data-units=metric][aria-pressed=true]").waitFor();
  await p.click("[data-set=start][data-v=fav]");
  await p.locator("[data-v=fav][aria-pressed=true]").waitFor();
  shim_assert_default.equal((await p.prefs()).start, "fav");
  await p.reload();
  await p.h1("Settings");
  await p.waitForTimeout(1200);
  await p.h1("Settings");
});
run("the account and alerts pages lead back to the settings, and from there to the page", async (open2) => {
  const p = await open2("#kirkwood");
  await p.h1("Kirkwood");
  await settings(p);
  await p.click("[data-account]");
  await p.locator("text=Back to settings").waitFor();
  await p.click('a[href="./#settings"]');
  await p.h1("Settings");
  await p.click("[data-done]");
  await p.h1("Kirkwood");
  await settings(p);
  await p.goto(base + "alerts.html");
  await p.locator("#back", { hasText: "Back to settings" }).waitFor();
  await p.click("#back");
  await p.h1("Settings");
  await p.click("[data-done]");
  await p.h1("Kirkwood");
  const q = await open2("#kirkwood");
  await q.h1("Kirkwood");
  await q.click("[data-row=storm]");
  await q.locator("#p-storm").waitFor();
  await settings(q);
  await q.goto(base + "account.html");
  await q.click('a[href="./#settings"]');
  await q.h1("Settings");
  await q.click("[data-done]");
  await q.h1("Kirkwood");
  await q.locator("#p-storm").waitFor();
});
run("moving a row says where it is now", async (open2) => {
  const p = await open2("#settings/areas");
  await p.h1("Ski area pages");
  await p.click("li[data-id=roads] .grip");
  await p.click('li[data-id=roads] [data-move="-1"]');
  shim_assert_default.equal(await p.textContent("#count"), "Chain controls, 2 of 10");
  await p.click('li[data-id=roads] [data-move="-1"]');
  shim_assert_default.equal(await p.textContent("#count"), "Chain controls, 1 of 10");
  shim_assert_default.equal(await p.evaluate(() => document.activeElement.className), "grip", "the next tap does not move it back");
});
run("a tap on the handle opens the arrows and changes no order", async (open2) => {
  const p = await open2("#settings/forecast");
  await p.h1("Forecast page");
  const g = p.locator("li[data-id=kirkwood] .grip");
  shim_assert_default.equal(await g.getAttribute("aria-expanded"), "false");
  await g.click();
  shim_assert_default.equal(await g.getAttribute("aria-expanded"), "true");
  shim_assert_default.equal((await p.prefs())?.mine?.tahoe, void 0);
  shim_assert_default.notEqual((await p.prefs())?.sort, "mine");
  await g.click();
  shim_assert_default.equal(await g.getAttribute("aria-expanded"), "false");
  await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector("li[data-id=kirkwood] .grip").click());
  shim_assert_default.equal(await g.getAttribute("aria-expanded"), "true", "a click with no pointer works too");
});
run("Customize opened straight from a page closes back to it", async (open2) => {
  const p = await open2("#regions", { prefs: { regions: { order: [], off: ["utah", "tahoe"] } } });
  await p.h1("Find a ski area");
  await p.click("[data-pass=ikon]");
  await p.click('a[href="#settings/regions"]');
  await p.h1("Regions");
  shim_assert_default.equal(await p.textContent("[data-edit]"), "Done");
  await p.click("[data-edit]");
  await p.h1("Find a ski area");
  await customize(p, "regions");
  shim_assert_default.match(await p.textContent("[data-edit]"), /Settings/);
});
run("the forecast settings follow the backcountry region on screen", async (open2) => {
  const p = await open2("#bc-california");
  await p.h1("Most at");
  await customize(p, "forecast");
  shim_assert_default.match(await p.textContent("#app"), /Ski areas in California/);
  await done(p);
  shim_assert_default.equal(await p.evaluate(() => location.hash), "#bc-california");
});
run("a new order for your favorites shows on the Favorites page", async (open2) => {
  const p = await open2("#favorites", { prefs: { fav: ["alta", "kirkwood"] } });
  await p.h1("Most at");
  await p.selectOption("#fsort", "name");
  await customize(p, "favorites");
  await p.click("li[data-id=kirkwood] .grip");
  await p.click('li[data-id=kirkwood] [data-move="-1"]');
  await done(p);
  await p.h1("Most at");
  shim_assert_default.equal(await p.inputValue("#fsort"), "mine");
  shim_assert_default.match(await p.locator(".list .go").first().textContent(), /Kirkwood/);
});
run("no tab is lit in the settings", async (open2) => {
  const p = await open2("#kirkwood");
  await p.h1("Kirkwood");
  shim_assert_default.equal(await p.locator("nav [aria-current]").count(), 1);
  await settings(p);
  shim_assert_default.equal(await p.locator("nav [aria-current]").count(), 0);
  await p.click('[href="#settings/areas"]');
  await p.h1("Ski area pages");
  shim_assert_default.equal(await p.locator("nav [aria-current]").count(), 0);
});
