// Boo Bucks rules. No DOM in here: the page and the tests both run this file.
// Money is whole dollars. Every night is seeded from the save, so reloading can't reroll the customers.
(function (root) {
  const ITEMS = {
    cocoa: { name: "Cauldron Cocoa", e: "☕", cost: 2, value: 5, temp: "hot" },
    cookie: { name: "Bone Cookies", e: "🍪", cost: 1, value: 3, keeps: true },
    milk: { name: "Moon Milk", e: "🥛", cost: 1, value: 4, temp: "cold" },
    slush: { name: "Goo Slush", e: "🍧", cost: 2, value: 6, temp: "cold" },
    soup: { name: "Red Soup", e: "🍲", cost: 3, value: 8, temp: "hot" },
    pie: { name: "Pumpkin Pie", e: "🥧", cost: 4, value: 11 },
  };
  const ITEM_KEYS = Object.keys(ITEMS);
  const TYPES = {
    boo: { name: "Boo", fave: "cookie", many: "ghosts" },
    rattle: { name: "Rattle", fave: "milk", many: "skeletons" },
    jack: { name: "Jack", fave: "cocoa", many: "pumpkin heads" },
    gloop: { name: "Gloop", fave: "slush", many: "slimes" },
    fang: { name: "Fang", fave: "soup", many: "vampires" },
    batsy: { name: "Batsy", fave: "pie", many: "bats" },
  };
  const TYPE_KEYS = Object.keys(TYPES);
  const SPOTS = [
    { name: "Graveyard Gate", rent: 0, crowd: 8, gap: 3.4, types: ["boo", "rattle", "jack"], items: ["cocoa", "cookie", "milk"] },
    { name: "Ghost Train Station", rent: 6, crowd: 14, gap: 2.8, price: 50, types: ["boo", "rattle", "jack", "gloop", "fang"], items: ["cocoa", "cookie", "milk", "slush", "soup"] },
    { name: "Midnight Fair", rent: 12, crowd: 18, gap: 2.5, price: 120, types: TYPE_KEYS, items: ITEM_KEYS },
    { name: "Your Own Shop", rent: 0, crowd: 20, gap: 2.6, price: 250, types: TYPE_KEYS, items: ITEM_KEYS },
  ];
  // Things you buy once and keep.
  const GEAR = {
    cookie: { recipe: true, price: 10, spot: 0 },
    milk: { recipe: true, price: 12, spot: 0 },
    sign: { name: "Glowing Sign", e: "💡", price: 20, spot: 0, blurb: "2 more customers every night" },
    slush: { recipe: true, price: 30, spot: 1 },
    soup: { recipe: true, price: 40, spot: 1 },
    icebox: { name: "Ice Box", e: "🧊", price: 25, spot: 1, blurb: "Leftover Moon Milk and Goo Slush keep until tomorrow" },
    bench: { name: "Comfy Bench", e: "🪑", price: 30, spot: 1, blurb: "Customers wait a lot longer before they give up" },
    pie: { recipe: true, price: 50, spot: 2 },
    register: { name: "Cash Register", e: "🧮", price: 60, spot: 2, blurb: "Gives the right change for you" },
  };
  const FLYERS = { price: 5, crowd: 4 };
  const HELPER = { wage: 7, every: 4.2 };
  const LOAN = { get: 40, pay: 10, nights: 5 };
  const START_MONEY = 20, MAX_QTY = 40, MAX_PRICE = 20, LINE = 5, PATIENCE = 17;

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const int = (v, d, a, b) => (Number.isFinite(v) ? clamp(Math.round(v), a, b) : d);

  function newSave(seed) {
    return { v: 1, seed: seed >>> 0, cart: "", color: 0, money: START_MONEY, night: 1, spot: 0, spotNight: 1, hearts: 3, own: { cocoa: true }, stock: {}, prices: {}, lastQty: {}, book: {}, loan: null, booOwed: 0, best: 0, total: 0, done: false };
  }
  // Fix up anything odd in a stored save. Never resets: unknown keys drop, missing ones get defaults.
  function cleanSave(raw) {
    const s = newSave(1), r = raw && typeof raw === "object" ? raw : {};
    s.seed = int(r.seed, 1, 0, 4294967295); s.cart = String(r.cart || "").slice(0, 18); s.color = int(r.color, 0, 0, 5);
    s.money = int(r.money, START_MONEY, 0, 999999); s.night = int(r.night, 1, 1, 99999); s.spot = int(r.spot, 0, 0, SPOTS.length - 1);
    s.spotNight = int(r.spotNight, 1, 1, 99999); s.hearts = Number.isFinite(r.hearts) ? clamp(r.hearts, 1, 5) : 3;
    for (const k of Object.keys(GEAR)) if (r.own && r.own[k]) s.own[k] = true;
    for (const k of ITEM_KEYS) {
      if (r.stock) { const n = int(r.stock[k], 0, 0, 999); if (n) s.stock[k] = n; }
      if (r.prices && r.prices[k]) s.prices[k] = int(r.prices[k], ITEMS[k].value, 1, MAX_PRICE);
      if (r.lastQty) s.lastQty[k] = int(r.lastQty[k], 0, 0, MAX_QTY);
    }
    for (const t of TYPE_KEYS) for (const k of ITEM_KEYS) {
      const b = r.book && r.book[t] && r.book[t][k];
      if (b) { (s.book[t] ||= {})[k] = {}; if (b.yes) s.book[t][k].yes = int(b.yes, 1, 1, MAX_PRICE); if (b.no) s.book[t][k].no = int(b.no, 1, 1, MAX_PRICE); }
    }
    if (r.loan && r.loan.nights > 0) s.loan = { pay: LOAN.pay, nights: int(r.loan.nights, 1, 1, LOAN.nights) };
    s.booOwed = int(r.booOwed, 0, 0, 999); s.best = int(r.best, 0, 0, 999999); s.total = int(r.total, 0, -999999, 9999999); s.done = !!r.done;
    return s;
  }

  const recipes = s => ITEM_KEYS.filter(k => s.own[k]);
  const priceOf = (s, k) => s.prices[k] || ITEMS[k].value - 1;
  const loyalty = h => (h >= 4.3 ? 2 : h >= 2.9 ? 1 : 0);

  // What the owl knows about tonight.
  function forecast(s) {
    const r = rng(s.seed + s.night * 7919), spot = SPOTS[s.spot];
    let weather = "clear";
    if (s.night > 2) { const k = r(); weather = k < 0.3 ? "cold" : k < 0.58 ? "warm" : k < 0.72 ? "rain" : "clear"; } else r();
    const party = r() < 0.14 && s.night > 4 && weather !== "rain";
    const star = spot.types[Math.floor(r() * spot.types.length)];
    const crowd = Math.max(4, Math.round(spot.crowd * (0.55 + s.hearts * 0.15)) + (s.own.sign ? 2 : 0) + (weather === "rain" ? -3 : 0) + (party ? 6 : 0));
    let rival = null; const rr = r(), ri = r(), have = recipes(s);
    if (s.spot >= 1 && s.spot < 3 && s.spotNight >= 3 && rr < 0.6) { const item = have[Math.floor(ri * have.length)]; rival = { item, price: ITEMS[item].value - 1 }; }
    return { weather, party, star, crowd, rival };
  }
  function customers(s, fc, flyers) {
    const r = rng(s.seed * 31 + s.night * 104729 + 7), spot = SPOTS[s.spot], out = [];
    const n = Math.max(3, fc.crowd + Math.floor(r() * 3) - 1) + (flyers ? FLYERS.crowd : 0);
    const pick = (keys, w) => { let sum = 0; for (const k of keys) sum += w(k); let x = r() * sum; for (const k of keys) { x -= w(k); if (x <= 0) return k; } return keys[keys.length - 1]; };
    const tempW = k => (fc.weather === "cold" && ITEMS[k].temp === "hot") || (fc.weather === "warm" && ITEMS[k].temp === "cold") ? 3 : 0;
    let t = 1;
    for (let i = 0; i < n; i++) {
      const type = pick(spot.types, k => (k === fc.star ? 3 : 1));
      const want = pick(spot.items, k => 1 + (TYPES[type].fave === k ? 4 : 0) + tempW(k));
      out.push({ id: i, type, want, at: t, jit: [-1, 0, 0, 1][Math.floor(r() * 4)], swap: r() < 0.65, swapR: r(), payR: r(), tipR: r() });
      t += spot.gap * (0.7 + r() * 0.6);
    }
    return out;
  }
  // The most this customer will pay for this item tonight.
  function mostPay(c, k, weather) {
    const it = ITEMS[k]; let v = it.value + c.jit + (TYPES[c.type].fave === k ? 2 : 0);
    if (it.temp && (weather === "cold" || weather === "warm")) v += (weather === "cold") === (it.temp === "hot") ? 2 : -2;
    return Math.max(1, v);
  }

  const fixedCosts = (s, plan) => SPOTS[s.spot].rent + (s.loan ? s.loan.pay : 0) + (plan && plan.flyers ? FLYERS.price : 0) + (plan && plan.helper ? HELPER.wage : 0);
  const supplies = plan => ITEM_KEYS.reduce((a, k) => a + (plan.qty[k] || 0) * ITEMS[k].cost, 0);
  const spend = (s, plan) => supplies(plan) + fixedCosts(s, plan);
  const canFlyers = s => s.night >= 4;
  const canHelper = s => s.spot >= 1;
  // Out of cash? Boo tops the box up so there is always a next night. It gets paid back.
  function rescue(s) {
    const need = fixedCosts(s) + 12; if (s.money >= need) return 0;
    const n = need + 3 - s.money; s.money += n; s.booOwed += n; return n;
  }
  function canBuy(s, k) { const g = GEAR[k]; return !!g && !s.own[k] && s.spot >= g.spot && s.money >= g.price; }
  function buyGear(s, k) { if (!canBuy(s, k)) return false; s.money -= GEAR[k].price; s.own[k] = true; return true; }
  function takeLoan(s) { if (s.loan || s.spot < 1 || s.spot > 2) return false; s.money += LOAN.get; s.loan = { pay: LOAN.pay, nights: LOAN.nights }; return true; }
  function moveUp(s) { const n = SPOTS[s.spot + 1]; if (!n || s.money < n.price) return false; s.money -= n.price; s.spot++; s.spotNight = 1; if (s.spot === SPOTS.length - 1) s.done = true; return true; }

  // One night, stepped by the clock. serve() hands food over, giveChange() settles the bill.
  class Night {
    constructor(s, plan) {
      const cost = spend(s, plan); if (cost > s.money) throw new Error("can't afford the plan");
      this.s = s; this.plan = plan; this.fc = forecast(s); this.list = customers(s, this.fc, plan.flyers);
      this.stock = {}; this.price = {};
      for (const k of recipes(s)) { this.stock[k] = (s.stock[k] || 0) + (plan.qty[k] || 0); this.price[k] = priceOf(s, k); s.lastQty[k] = plan.qty[k] || 0; }
      this.menu = recipes(s).filter(k => this.stock[k] > 0);
      s.money -= cost; this.spent = cost;
      this.bill = { supplies: supplies(plan), rent: SPOTS[s.spot].rent, loan: s.loan ? s.loan.pay : 0, flyers: plan.flyers ? FLYERS.price : 0, helper: plan.helper ? HELPER.wage : 0 };
      this.t = 0; this.next = 0; this.line = []; this.paying = null; this.help = 0; this.ev = []; this.closed = false;
      this.log = { sales: 0, tips: 0, oops: 0, served: 0, deals: 0, dear: {}, out: {}, none: {}, slow: 0, full: 0, rival: 0 };
    }
    get made() { return this.log.sales + this.log.tips - this.log.oops; }
    get left() { return this.list.length - this.next; }
    get soldOut() { return this.menu.every(k => this.stock[k] <= 0); }
    heart(d) { this.s.hearts = clamp(this.s.hearts + d, 1, 5); }
    note(c, k, yes) { const b = ((this.s.book[c.type] ||= {})[k] ||= {}), p = this.price[k]; if (yes) b.yes = Math.max(b.yes || 0, p); else b.no = Math.min(b.no || 99, p); }
    leave(c, why, k) { this.ev.push({ e: "leave", c, why, item: k }); }
    arrive(c) {
      const free = k => this.stock[k] - this.line.filter(x => x.item === k).length;
      let k = c.want; c.item = k;
      const why = !this.menu.includes(k) ? "none" : free(k) <= 0 ? "out" : "";
      if (why) {
        this.log[why][k] = (this.log[why][k] || 0) + 1; if (why === "out") this.heart(-0.04);
        const o = this.menu.filter(m => free(m) > 0);
        if (!c.swap || !o.length) return this.leave(c, why, k);
        k = c.item = o[Math.floor(c.swapR * o.length)]; c.swapped = true;
      }
      const p = this.price[k], max = mostPay(c, k, this.fc.weather), rv = this.fc.rival;
      if (p > max) { this.log.dear[k] = (this.log.dear[k] || 0) + 1; this.note(c, k, false); this.heart(-0.04); return this.leave(c, "dear", k); }
      if (rv && rv.item === k && p > rv.price + loyalty(this.s.hearts)) { this.log.rival++; return this.leave(c, "rival", k); }
      if (this.line.length >= LINE) { this.log.full++; this.heart(-0.05); return this.leave(c, "full", k); }
      c.deal = p <= max - 2; c.wait = 0; this.line.push(c); this.ev.push({ e: "join", c });
    }
    step(dt) {
      if (this.closed || this.paying) return; // the clock stops while you count change
      this.t += dt;
      while (this.next < this.list.length && this.list[this.next].at <= this.t) this.arrive(this.list[this.next++]);
      const max = PATIENCE * (this.s.own.bench ? 1.6 : 1);
      for (const c of [...this.line]) { c.wait += dt; c.mood = 1 - c.wait / max; if (c.wait > max) { this.line.splice(this.line.indexOf(c), 1); this.log.slow++; this.heart(-0.12); this.leave(c, "slow", c.item); } }
      if (this.plan.helper && this.line.length) { this.help += dt; if (this.help >= HELPER.every) { this.help = 0; const c = this.line[0]; this.ev.push({ e: "helper", c }); this.sell(c); } }
      if (this.next >= this.list.length && !this.line.length) this.close();
    }
    // Hand an item to the front of the line. Returns "ok", "pay" (they need change), "wrong" or "" (nobody there).
    serve(k) {
      const c = this.line[0]; if (!c || this.paying || this.closed) return "";
      if (c.item !== k) { this.heart(-0.02); this.ev.push({ e: "wrong", c }); return "wrong"; }
      const p = this.price[k];
      if (this.s.night > 1 && !this.s.own.register && c.payR > 0.5) {
        const bill = [5, 10, 20].find(b => b > p);
        if (bill) { this.paying = { c, bill, price: p, due: bill - p }; return "pay"; }
      }
      this.sell(c); return "ok";
    }
    sell(c, extra = 0) {
      const p = this.price[c.item]; this.line.splice(this.line.indexOf(c), 1); this.stock[c.item]--;
      const tip = c.wait < 6 && c.tipR < 0.3 && !extra ? 1 : 0;
      this.log.sales += p; this.log.tips += tip; this.log.oops += extra; this.log.served++; this.s.money += p + tip - extra;
      if (c.deal) this.log.deals++;
      this.note(c, c.item, true); this.heart(c.deal ? 0.09 : 0.05); this.ev.push({ e: "sold", c, item: c.item, got: p, tip, extra });
    }
    // Too little: they say so and you try again. Too much: they keep it, and it comes out of your box.
    giveChange(n) {
      const q = this.paying; if (!q) return "";
      if (n < q.due) { this.heart(-0.05); return "short"; }
      this.paying = null; this.sell(q.c, n - q.due); return n > q.due ? "over" : "ok";
    }
    closeEarly() {
      if (this.closed || this.paying || this.line.length || !this.soldOut) return false;
      for (; this.next < this.list.length; this.next++) { const k = this.list[this.next].want; const l = this.menu.includes(k) ? this.log.out : this.log.none; l[k] = (l[k] || 0) + 1; }
      this.close(); return true;
    }
    close() {
      const s = this.s; this.closed = true; this.trash = {}; this.kept = {}; s.stock = {};
      for (const k in this.stock) {
        const n = this.stock[k]; if (!n) continue;
        if (ITEMS[k].keeps || (s.own.icebox && ITEMS[k].temp === "cold")) { this.kept[k] = n; s.stock[k] = n; } else this.trash[k] = n;
      }
      if (s.loan && --s.loan.nights <= 0) s.loan = null;
      this.profit = this.made - this.spent; s.best = Math.max(s.best, this.profit); s.total += this.profit;
      this.booPaid = this.profit > 0 ? Math.min(s.booOwed, Math.ceil(this.profit / 2)) : 0; s.booOwed -= this.booPaid; s.money -= this.booPaid;
      s.night++; s.spotNight++; this.ev.push({ e: "closed" });
    }
  }

  root.BB = { ITEMS, ITEM_KEYS, TYPES, TYPE_KEYS, SPOTS, GEAR, FLYERS, HELPER, LOAN, MAX_QTY, MAX_PRICE, LINE, rng, clamp, newSave, cleanSave, recipes, priceOf, loyalty, forecast, customers, mostPay, fixedCosts, supplies, spend, canFlyers, canHelper, rescue, canBuy, buyGear, takeLoan, moveUp, Night };
})(typeof window === "undefined" ? globalThis : window);
