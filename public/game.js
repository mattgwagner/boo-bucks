// Boo Bucks: drawing, sound and buttons. All the rules live in core.js.
"use strict";
const { ITEMS, ITEM_KEYS, TYPES, TYPE_KEYS, SPOTS, GEAR, FLYERS, HELPER, LOAN, clamp } = BB;
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), TEST = Q.has("test");
const KEY = TEST ? "boobucks.test." : "boobucks.", W = 1600, H = 900, GROUND = 700;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem(KEY + k); } catch { } } };
let players = store.get("players", { list: [], cur: null }), S = null, plan = null, night = null, screen = "title", T = 0, given = 0, givenBills = [], bookFrom = "plan", muted = store.get("muted", false);
if (!players || !Array.isArray(players.list)) players = { list: [], cur: null };
const save = () => { if (S && players.cur) store.set("v1." + players.cur, S); };
const loadPlayer = () => { const raw = players.cur && store.get("v1." + players.cur, null); S = raw ? BB.cleanSave(raw) : null; };

/* ---------- sound ---------- */
let AC = null;
function tone(f, at = 0, d = 0.12, type = "triangle", v = 0.14, to = f) {
  if (muted || TEST) return;
  try {
    AC ||= new AudioContext(); if (AC.state === "suspended") AC.resume();
    const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.03);
  } catch { }
}
const SFX = {
  tap: () => tone(520, 0, 0.05), bell: () => { tone(1050, 0, 0.5, "sine"); tone(1400, 0.16, 0.6, "sine"); }, coin: () => { tone(990, 0, 0.07, "square", 0.05); tone(1320, 0.07, 0.16, "square", 0.05); },
  no: () => tone(210, 0, 0.18, "sawtooth", 0.06, 150), aw: () => tone(340, 0, 0.25, "triangle", 0.09, 230), buy: () => { tone(660); tone(880, 0.08); },
  green: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2)), sad: () => [392, 349, 311].forEach((f, i) => tone(f, i * 0.2, 0.25)), win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.26)),
};

/* ---------- screens ---------- */
const CARDS = { title: "sTitle", who: "sWho", name: "sName", plan: "sPlan", count: "sCount", shop: "sShop", book: "sBook", move: "sMove" };
function show(name) {
  screen = name; for (const k in CARDS) $(CARDS[k]).hidden = k !== name;
  const open = name === "night"; $("serve").hidden = !open; $("meter").hidden = !open; $("sChange").hidden = true;
  $("homeBtn").hidden = ["title", "who", "name"].includes(name); hud();
}
function hud() {
  const on = S && S.cart && !["title", "who", "name"].includes(screen);
  for (const id of ["hudMoney", "hudHearts", "hudNight"]) $(id).hidden = !on; if (!on) return;
  $("hudMoney").textContent = "💵 $" + S.money; const h = Math.round(S.hearts); $("hudHearts").textContent = "❤️".repeat(h) + "🖤".repeat(5 - h);
  const n = night && (screen === "night" || screen === "count") ? night.n : S.night; $("hudNight").textContent = `🌙 Night ${n} · ${SPOTS[S.spot].name}`;
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (txt, cls, fn, label) => { const b = el("button", cls, txt); if (label) b.setAttribute("aria-label", label); b.onclick = () => { fn(b); }; return b; };
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

function title() {
  loadPlayer(); const p = players.list.find(x => x.id === players.cur);
  $("titleWho").textContent = p ? `Playing as ${p.name}` + (S && S.cart ? `, owner of ${S.cart}` : "") : ""; show("title");
}
$("playBtn").onclick = () => { SFX.bell(); if (!players.cur) return who(); start(); };
$("whoBtn").onclick = () => who(); $("whoBack").onclick = () => title(); $("homeBtn").onclick = () => { night = null; title(); };
$("soundBtn").onclick = () => { muted = !muted; store.set("muted", muted); $("soundBtn").textContent = muted ? "🔇" : "🔊"; }; $("soundBtn").textContent = muted ? "🔇" : "🔊";
function who() {
  $("plList").replaceChildren(...players.list.map(p => {
    const d = el("div"); d.append(btn(p.name, "pick" + (p.id === players.cur ? " green" : ""), () => { players.cur = p.id; store.set("players", players); start(); }));
    d.append(btn("✖", "alt", b => { if (b.textContent === "✖") { b.textContent = "Delete?"; return; } store.del("v1." + p.id); players.list = players.list.filter(x => x !== p); if (players.cur === p.id) players.cur = null; store.set("players", players); who(); }, "Delete " + p.name)); return d;
  })); $("plAdd").disabled = players.list.length >= 5; show("who");
}
function addPlayer() {
  const name = $("plName").value.trim(); if (!name || players.list.length >= 5) return;
  const id = "p" + Date.now().toString(36); players.list.push({ id, name }); players.cur = id; $("plName").value = ""; store.set("players", players); start();
}
$("plAdd").onclick = addPlayer; $("plName").onkeydown = e => { if (e.key === "Enter") addPlayer(); };
const COLORS = ["#e2483d", "#8a4fd3", "#2f8fd6", "#2fa866", "#f08a24", "#e0559a"], NAMES = ["Spooky Snacks", "The Hungry Ghost", "Midnight Munchies", "Fright Bites", "Boo's Best", "Creepy Treats", "Snack O'Lantern", "The Goo Spot"];
let color = 0;
function start() {
  loadPlayer(); if (S && S.cart) { return S.night > 1 ? shop() : beginNight(); }
  color = 0; $("cartName").value = ""; $("cartName").placeholder = NAMES[Math.floor(Math.random() * NAMES.length)]; swatches(); show("name");
}
function swatches() { $("swatches").replaceChildren(...COLORS.map((c, i) => { const b = btn("", i === color ? "on" : "", () => { color = i; swatches(); }, "Cart color " + (i + 1)); b.style.background = c; return b; })); }
$("cartRoll").onclick = () => { const r = NAMES.filter(n => n !== $("cartName").value); $("cartName").value = r[Math.floor(Math.random() * r.length)]; SFX.tap(); };
$("cartOk").onclick = () => { S = BB.newSave(TEST && Q.has("seed") ? Number(Q.get("seed")) : Math.floor(Math.random() * 4294967295)); S.cart = $("cartName").value.trim() || $("cartName").placeholder; S.color = color; save(); SFX.win(); beginNight(); };

/* ---------- planning ---------- */
let boo = 0;
function beginNight() {
  night = null; boo = BB.rescue(S); const fc = BB.forecast(S);
  plan = { qty: {}, flyers: false, helper: false };
  for (const k of BB.recipes(S)) plan.qty[k] = 0;
  save(); drawPlan(fc); show("plan");
}
function news(fc) {
  const out = [];
  if (boo) out.push(`👻 Boo put $${boo} in your cash box so you can open. Pay it back when you make money.`);
  out.push(`🦉 About ${fc.crowd} customers will walk by.` + (fc.party ? " Full moon party tonight!" : ""));
  if (S.night === 1) out.push("Each cocoa costs you $2 to make. Leftovers go in the trash, so don't buy too many!");
  else if (S.night === 2) out.push("You pick the price now. Too high and they walk away. Too low and you hardly keep anything.");
  else {
    const w = { cold: "🥶 Brrr! Cold tonight. Everybody wants something hot.", warm: "🥵 Sticky and warm. Cold stuff will go fast. Hot stuff won't.", rain: "🌧️ Rain. Some monsters will stay home." }[fc.weather];
    if (w) out.push(w); out.push(`Lots of ${TYPES[fc.star].many} out tonight.`);
  }
  if (fc.rival) out.push(`🥧 Wedge is open across the path, selling ${ITEMS[fc.rival.item].name} for $${fc.rival.price}.`);
  if (S.spotNight === 1 && S.spot && SPOTS[S.spot].rent) out.push(`Rent here is $${SPOTS[S.spot].rent} a night, busy or not.`);
  if (S.spot === 3 && S.spotNight === 1) out.push("No rent tonight. Or ever. You own the place!");
  return out;
}
function drawPlan(fc = BB.forecast(S)) {
  $("newsT").replaceChildren(...news(fc).map(t => el("li", "", t)));
  const room = S.money - BB.spend(S, plan);
  $("items").replaceChildren(...BB.recipes(S).map(k => {
    const it = ITEMS[k], p = BB.priceOf(S, k), row = el("div", "item"), nm = el("div", "nm", `${it.e} ${it.name}`), left = S.stock[k] || 0;
    nm.append(el("small", "", `costs you $${it.cost} each` + (left ? ` · ${left} left from last night` : it.keeps ? " · leftovers keep" : "")));
    const set = n => { const add = clamp(n, 0, BB.MAX_QTY) - plan.qty[k], can = Math.floor((S.money - BB.spend(S, plan)) / it.cost); plan.qty[k] += Math.min(add, Math.max(0, can)); SFX.tap(); drawPlan(fc); };
    const step = (label, val, minus, plus, more) => { const d = el("div", "step"); d.append(el("span", "lab", label), minus, el("b", "", val), plus); if (more) d.append(more); return d; };
    const less = btn("−", "alt", () => set(plan.qty[k] - 1), "Fewer " + it.name), add = btn("+", "alt", () => set(plan.qty[k] + 1), "More " + it.name), add5 = btn("+5", "alt", () => set(plan.qty[k] + 5), "5 more " + it.name);
    less.disabled = !plan.qty[k]; add.disabled = add5.disabled = room < it.cost || plan.qty[k] >= BB.MAX_QTY; less.id = "less-" + k; add.id = "add-" + k; add5.id = "add5-" + k;
    const price = n => { S.prices[k] = clamp(n, 1, BB.MAX_PRICE); SFX.tap(); drawPlan(fc); }, dn = btn("−", "alt", () => price(p - 1), "Lower price"), up = btn("+", "alt", () => price(p + 1), "Higher price"); dn.id = "dn-" + k; up.id = "up-" + k;
    dn.disabled = S.night === 1 || p <= 1; up.disabled = S.night === 1 || p >= BB.MAX_PRICE;
    const m = p - it.cost, keep = el("div", "keep " + (m > 0 ? "good" : "bad"), m > 0 ? `You keep $${m} each` : m ? `You lose $${-m} each!` : "You keep nothing!");
    row.append(nm, step("Make", plan.qty[k], less, add, add5), step("Price", "$" + p, dn, up), keep); return row;
  }));
  const ex = []; const tog = (key, txt, cost) => { const b = btn(`${plan[key] ? "✅" : "⬜"} ${txt} ($${cost})`, plan[key] ? "on" : "alt", () => { plan[key] = !plan[key]; SFX.tap(); drawPlan(fc); }); b.id = "x-" + key; b.disabled = !plan[key] && room < cost; ex.push(b); };
  if (BB.canFlyers(S)) tog("flyers", `📜 Hand out flyers: ${FLYERS.crowd} more customers`, FLYERS.price);
  if (BB.canHelper(S)) tog("helper", "🧱 Clonk helps you serve tonight", HELPER.wage);
  $("extras").replaceChildren(...ex); $("extras").hidden = !ex.length;
  const cost = BB.spend(S, plan), parts = [`supplies $${BB.supplies(plan)}`]; if (SPOTS[S.spot].rent) parts.push(`rent $${SPOTS[S.spot].rent}`); if (S.loan) parts.push(`loan $${S.loan.pay}`); if (plan.flyers) parts.push(`flyers $${FLYERS.price}`); if (plan.helper) parts.push(`Clonk $${HELPER.wage}`);
  const stocked = BB.recipes(S).some(k => plan.qty[k] + (S.stock[k] || 0) > 0);
  $("planSum").replaceChildren(el("div", "", `Spending $${cost} (${parts.join(", ")})`), el("div", "", stocked ? `$${S.money - cost} stays in your cash box` : "Make something to sell first."));
  $("openBtn").disabled = !stocked;
}
$("openBtn").onclick = () => {
  if (screen !== "plan") return;
  // The save on disk stays at "before opening", so quitting mid-night just replays the plan.
  save(); night = new BB.Night(S, plan); night.n = S.night; night.green = false; actors = []; floats = []; helperHop = 0; endWait = 0; SFX.bell(); buildServe(); show("night"); meter();
};

/* ---------- the night ---------- */
let actors = [], floats = [], helperHop = 0, endWait = 0;
function buildServe() {
  $("serve").replaceChildren(...night.menu.map(k => { const b = btn("", "", () => serve(k)); b.id = "s-" + k; b.append(el("span", "e", ITEMS[k].e), el("span", "", "$" + night.price[k]), el("small")); return b; }));
  const c = btn("🔒 Sold out! Close up", "alt", () => { if (night.closeEarly()) handle(); }); c.id = "closeUp"; c.hidden = true; $("serve").append(c); serveState();
}
function serveState() {
  for (const k of night.menu) { const b = $("s-" + k); b.lastChild.textContent = night.stock[k] ? night.stock[k] + " left" : "all gone"; b.disabled = !night.stock[k]; }
  $("closeUp").hidden = !(night.soldOut && !night.line.length && night.left > 0);
}
function meter() {
  const m = night.made, up = m > night.spent, left = night.spent - m;
  $("meter").classList.toggle("up", up); $("meterFill").style.width = clamp(night.spent ? m / night.spent : 1, 0, 1) * 100 + "%";
  $("meterText").textContent = up ? `You're $${m - night.spent} ahead!` : left ? `$${left} more to earn back what you spent` : "Even! Everything from here is yours";
  if (up && !night.green) { night.green = true; SFX.green(); floats.push({ x: 800, y: 230, t: 0, txt: "PROFIT!", big: true }); }
}
const actor = c => { let a = actors.find(a => a.c === c); if (!a) { a = { c, x: 1720, say: null, sayT: 0, out: null, face: 0 }; actors.push(a); } return a; };
const WHY = { out: k => `No more ${ITEMS[k].e}?`, none: k => `No ${ITEMS[k].e}? Aw.`, dear: k => `$${night.price[k]}? Too much!`, slow: () => "Too slow!", full: () => "That line is long!", rival: k => `Wedge has ${ITEMS[k].e} for $${night.fc.rival.price}` };
function serve(k) {
  if (screen !== "night" || !night) return; const r = night.serve(k);
  if (r === "pay") { given = 0; givenBills = []; drawChange(); $("serve").hidden = true; $("sChange").hidden = false; SFX.tap(); } handle();
}
function drawChange(msg) {
  const q = night.paying; $("chAsk").textContent = msg || `${TYPES[q.c.type].name} hands you $${q.bill}. The ${ITEMS[q.c.item].e} is $${q.price}. Give back:`;
  const bs = [1, 5, 10].filter(b => b < q.bill).map(b => { const x = btn("$" + b, "bill", () => { given += b; givenBills.push(b); SFX.tap(); drawChange(); }); x.id = "bill" + b; x.disabled = given + b > 20; return x; });
  $("chBtns").replaceChildren(...bs); $("given").textContent = given ? "In your hand: $" + given : "In your hand: nothing"; $("chGive").disabled = !given; $("chClear").disabled = !given;
}
$("chClear").onclick = () => { given = 0; givenBills = []; drawChange(); };
$("chGive").onclick = () => {
  if (!night || !night.paying || !given) return; const q = night.paying, r = night.giveChange(given);
  if (r === "short") { SFX.no(); const g = given; given = 0; givenBills = []; drawChange(`"Hey! I gave you $${q.bill}. $${g} isn't enough back." The ${ITEMS[q.c.item].e} is $${q.price}.`); hud(); return; }
  $("sChange").hidden = true; $("serve").hidden = false; handle();
};
function handle() {
  for (const e of night.ev.splice(0)) {
    if (e.e === "join") { const a = actor(e.c); if (e.c.swapped) { a.say = `No ${ITEMS[e.c.want].e}? OK, ${ITEMS[e.c.item].e}`; a.sayT = 2; } }
    if (e.e === "leave") { const a = actor(e.c); a.say = WHY[e.why](e.item); a.sayT = 2.6; a.out = e.why === "rival" ? "rival" : "away"; a.hold = 1.7; a.x = Math.min(a.x, e.why === "slow" ? a.x : 1480); SFX.aw(); }
    if (e.e === "wrong") { const a = actor(e.c); a.say = `I want ${ITEMS[e.c.item].e}!`; a.sayT = 1.4; a.shake = 0.4; SFX.no(); }
    if (e.e === "helper") helperHop = 1;
    if (e.e === "sold") { const a = actor(e.c); a.out = "happy"; a.hold = 0.35; a.got = e.item; a.say = e.extra ? `$${e.extra} extra? Thanks! 😈` : e.c.deal ? "What a deal! ❤️" : e.tip ? "So fast! Keep $1" : null; a.sayT = 2; floats.push({ x: 600, y: 400, t: 0, txt: `+$${e.got + e.tip}` }); if (e.extra) floats.push({ x: 700, y: 440, t: 0, txt: `-$${e.extra}`, red: true }); SFX.coin(); }
    if (e.e === "closed") { endWait = 1.8; save(); }
  }
  serveState(); meter(); hud();
}

/* ---------- count up ---------- */
function countUp() {
  const n = night, L = n.log, P = n.profit, led = [];
  const line = (a, b, cls = "") => led.push(el("span", cls, a), el("span", cls, b));
  line(`Sold ${many(L.served, "snack", "snacks")}`, "+$" + L.sales, "good"); if (L.tips) line("Tips for being fast", "+$" + L.tips, "good"); if (L.oops) line("Extra change you gave away", "−$" + L.oops, "bad");
  line("Supplies", "−$" + n.bill.supplies, "bad"); if (n.bill.rent) line("Rent", "−$" + n.bill.rent, "bad"); if (n.bill.helper) line("Clonk's pay", "−$" + n.bill.helper, "bad"); if (n.bill.flyers) line("Flyers", "−$" + n.bill.flyers, "bad"); if (n.bill.loan) line("Loan payment", "−$" + n.bill.loan, "bad");
  line(P >= 0 ? "Profit" : "You lost", "$" + Math.abs(P), "t " + (P >= 0 ? "good" : "bad"));
  if (n.booPaid) line("Paid back to Boo", "−$" + n.booPaid);
  $("led").replaceChildren(...led);
  $("cntT").textContent = P > 0 ? (P === S.best && n.n > 1 ? `Best night yet! You made $${P}.` : `You made $${P} tonight!`) : P === 0 ? "You broke even." : `Ouch. You lost $${-P} tonight.`;
  const said = [], put = (c, t) => said.push([c, t]);
  for (const k in L.dear) put(L.dear[k] * 2, `"$${n.price[k]} for ${ITEMS[k].e}? Too much!" (${L.dear[k]} left)`);
  for (const k in L.out) put(L.out[k] * 2, `"You ran out of ${ITEMS[k].e}!" (${L.out[k]} wanted one)`);
  for (const k in n.trash) put(n.trash[k] * 1.5, `🗑️ ${n.trash[k]} ${ITEMS[k].e} went in the trash. That's $${n.trash[k] * ITEMS[k].cost}.`);
  if (L.rival) put(L.rival * 2.5, `"Wedge is cheaper." (${L.rival} went to Wedge)`); if (L.slow) put(L.slow * 3, `"I got tired of waiting." (${L.slow} left)`); if (L.full) put(L.full * 2, `"That line was too long." (${L.full} kept walking)`);
  for (const k in L.none) if (L.none[k] > 1) put(L.none[k], `"Got any ${ITEMS[k].e}?" (${L.none[k]} asked)`);
  if (L.deals) put(L.deals * 0.9, `"What a deal!" (${L.deals} said they'd have paid more)`);
  for (const k in n.kept) put(0.5, `📦 ${n.kept[k]} ${ITEMS[k].e} saved for tomorrow.`);
  said.sort((a, b) => b[0] - a[0]); $("saidH").textContent = said.length ? "What happened" : "Nobody complained. Not one monster.";
  $("said").replaceChildren(...said.slice(0, 5).map(x => el("li", "", x[1]))); P > 0 ? SFX.win() : SFX.sad(); show("count");
}
$("toShop").onclick = () => { shop(); };

/* ---------- shop ---------- */
let say = "";
function shop(msg) {
  say = msg || (S.spot === 3 ? "You own the building, so there's no rent to pay. Pick anything you're missing." : S.money < 15 ? "Low on cash? Keep it. You need money to make money." : "Spend it and grow, or save it for something bigger. Keep enough to buy tomorrow's supplies.");
  $("shopSay").textContent = say; $("shopMoney").textContent = `💵 $${S.money}`; const tiles = [];
  const tile = (e, name, text, price, id, can, fn, cls = "") => { const d = el("div", "tile " + cls); d.append(el("div", "nm", `${e} ${name}`), el("div", "tx", text)); const b = btn(price, can ? "green" : "alt", fn); b.id = id; b.disabled = !can; d.append(b); tiles.push(d); };
  const nx = SPOTS[S.spot + 1];
  if (nx) tile("📍", nx.name, S.spot === 2 ? "Buy the building. No more rent!" : `Busier spot, about ${nx.crowd} customers. Rent is $${nx.rent} a night.`, S.money >= nx.price ? `Move in $${nx.price}` : `$${nx.price} ($${nx.price - S.money} to go)`, "moveUp", S.money >= nx.price, () => { if (BB.moveUp(S)) { save(); moved(); } }, "next");
  for (const k in GEAR) {
    const g = GEAR[k]; if (S.own[k] || g.spot > S.spot) continue; const it = ITEMS[k];
    tile(g.recipe ? it.e : g.e, g.recipe ? it.name : g.name, g.recipe ? `New recipe. Costs $${it.cost} to make.` + (it.keeps ? " Leftovers keep." : "") : g.blurb, "$" + g.price, "buy-" + k, S.money >= g.price, () => { if (BB.buyGear(S, k)) { SFX.buy(); save(); shop(g.recipe ? `${it.name} is on your menu. Find out what they'll pay for it!` : `${g.name}: sold! It's yours for good.`); } });
  }
  if (S.spot === 1 || S.spot === 2) {
    if (S.loan) tile("🏦", "Your loan", `${many(S.loan.nights, "more payment", "more payments")} of $${S.loan.pay}.`, "Paying it back", "loan", false, () => { });
    else tile("🏦", `Borrow $${LOAN.get}`, `Get $${LOAN.get} now. Pay $${LOAN.pay} a night for ${LOAN.nights} nights. That's $${LOAN.pay * LOAN.nights}, so it costs you $${LOAN.pay * LOAN.nights - LOAN.get}.`, "Borrow it", "loan", true, () => { if (BB.takeLoan(S)) { SFX.buy(); save(); shop("Here's your $" + LOAN.get + ". Make it earn more than it costs you."); } });
  }
  if (!tiles.length) tiles.push(el("p", "", "You've got everything I sell. Now go beat your best night: $" + S.best + "!"));
  $("tiles").replaceChildren(...tiles); show("shop");
}
$("nextNight").onclick = () => beginNight();
function moved() {
  SFX.win(); const last = S.spot === 3;
  $("moveT").textContent = last ? `🎉 ${S.cart} is a real shop! 🎉` : `Welcome to the ${SPOTS[S.spot].name}!`;
  $("moveP").textContent = last ? `${S.night - 1} nights ago you had a cart and $20. Now you own the building, and every monster in town knows your name. The doors open tomorrow. How big can one night get?`
    : S.spot === 1 ? "New faces: Gloop and Fang. There's more money here, but you pay rent even on a slow night. Clonk is looking for work, too." : "Bright lights and big crowds! Batsy flies in for dessert, and the rent is higher.";
  $("moveOk").textContent = last ? "Open my shop!" : "Let's go!"; show("move");
}
$("moveOk").onclick = () => (S.spot === 3 ? beginNight() : shop());

/* ---------- customer book ---------- */
function book(from) {
  bookFrom = from; const items = SPOTS[S.spot].items, types = SPOTS[S.spot].types, t = $("bookT"), hr = el("tr"); hr.append(el("th"), ...items.map(k => el("th", "", ITEMS[k].e)));
  t.replaceChildren(hr, ...types.map(y => { const r = el("tr"), b = S.book[y] || {}; r.append(el("th", "", TYPES[y].name)); for (const k of items) { const x = b[k] || {}, c = el("td", x.yes || x.no ? (TYPES[y].fave === k ? "fav" : "") : "", ""); if (x.yes) c.append(el("div", "good", "✅ $" + x.yes)); if (x.no) c.append(el("div", "bad", "❌ $" + x.no)); if (!x.yes && !x.no) c.textContent = "?"; r.append(c); } return r; })); show("book");
}
$("bookBtn").onclick = () => book("plan"); $("bookBtn2").onclick = () => book("count"); $("bookOk").onclick = () => show(bookFrom);

/* ---------- drawing ---------- */
const cv = $("c"), g = cv.getContext("2d"); let vw = 0, vh = 0, sc = 1, ox = 0, oy = 0;
function size() { const r = document.documentElement, d = Math.min(window.devicePixelRatio || 1, 1.5); vw = r.clientWidth; vh = r.clientHeight; cv.width = vw * d; cv.height = vh * d; sc = Math.min(vw / W, vh / H) * d; ox = (cv.width - W * sc) / 2; oy = (cv.height - H * sc) / 2; }
addEventListener("resize", size); if (window.visualViewport) visualViewport.addEventListener("resize", size); size();
const box = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (x, y, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const tri = (p, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const text = (t, x, y, px, f, al = "center") => { g.font = `900 ${px}px ui-rounded, Nunito, "Trebuchet MS", sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = f; g.fillText(t, x, y); };
const SKY = [["#1b1440", "#4a2c6e", "#26351f"], ["#101b38", "#2f4a6e", "#33343f"], ["#2a1145", "#8a3566", "#3a2b2b"], ["#161b45", "#5a4a8a", "#38343f"]];
function scene(spot, weather) {
  const [a, b, gr] = SKY[spot], x0 = -ox / sc, x1 = x0 + cv.width / sc, y0 = -oy / sc, y1 = y0 + cv.height / sc, sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, a); sky.addColorStop(1, b); g.fillStyle = sky; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 46; i++) { const tw = 0.35 + 0.3 * Math.sin(T * 1.3 + i * 2.1); g.globalAlpha = tw; dot((i * 397) % 1600, (i * 211) % 380, 2.4, 2.4, "#fff"); } g.globalAlpha = 1;
  dot(1330, 150, 74, 74, "#fff1c4"); dot(1308, 132, 13, 13, "#eddca6"); dot(1356, 172, 19, 19, "#eddca6");
  g.fillStyle = gr; g.fillRect(x0, GROUND - 60, x1 - x0, y1 - GROUND + 60);
  if (spot === 0) {
    for (const [x, h] of [[90, 100], [700, 80], [900, 110], [1120, 78], [1500, 96]]) { box(x, GROUND - 58 - h, 74, h + 6, [36, 36, 0, 0], "#5b5a76"); text("R.I.P.", x + 37, GROUND - 24 - h, 18, "#35344d"); }
    g.strokeStyle = "#15112b"; g.lineWidth = 7; for (let x = 0; x < 1600; x += 44) { g.beginPath(); g.moveTo(x, GROUND - 58); g.lineTo(x, GROUND - 172); g.stroke(); tri([x - 9, GROUND - 170, x + 9, GROUND - 170, x, GROUND - 194], "#15112b"); } g.beginPath(); g.moveTo(x0, GROUND - 145); g.lineTo(x1, GROUND - 145); g.moveTo(x0, GROUND - 82); g.lineTo(x1, GROUND - 82); g.stroke();
  } else if (spot === 1) {
    const p = (T * 90) % 3600 - 900, rail = GROUND - 92; g.fillStyle = "#1a1f2e"; g.fillRect(x0, rail, x1 - x0, 14);
    CAST.drawWith(g, () => { CAST.drawExpress(p, rail, 1.1, T); for (let i = 0; i < 3; i++) CAST.drawCoach(p - 352 - i * 246, rail, 1.1, T, i); });
    g.fillStyle = "#565766"; g.fillRect(x0, GROUND - 74, x1 - x0, 30); g.fillStyle = "#e8c23a"; g.fillRect(x0, GROUND - 48, x1 - x0, 7);
  } else if (spot === 2) {
    g.save(); g.translate(1010, 330); g.strokeStyle = "#f0a5c8"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(-110, 312); g.moveTo(0, 0); g.lineTo(110, 312); g.stroke(); g.beginPath(); g.arc(0, 0, 200, 0, 7); g.stroke();
    for (let i = 0; i < 8; i++) { const q = T * 0.25 + i * Math.PI / 4, x = Math.cos(q) * 200, y = Math.sin(q) * 200; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); box(x - 24, y, 48, 34, 9, COLORS[i % 6]); } g.restore();
    for (const x of [30, 1290]) { tri([x, GROUND - 200, x + 130, GROUND - 330, x + 260, GROUND - 200], "#e2483d"); for (let i = 0; i < 6; i++) box(x + 10 + i * 40, GROUND - 200, 40, 142, 0, i % 2 ? "#fff4d9" : "#e2483d"); }
  } else {
    box(560, 200, 1000, GROUND - 258, 8, "#6d4a7f"); box(530, 150, 1060, 70, 8, "#4b2d6b"); if (S && S.cart) text(S.cart, 1060, 186, 50, "#ffcf4a"); for (const x of [620, 850, 1240, 1440]) { box(x, 270, 100, 120, 10, "#ffe9a6"); g.fillStyle = "#4b2d6b"; g.fillRect(x + 46, 270, 8, 120); }
    box(1010, 400, 150, GROUND - 458, [70, 70, 0, 0], "#ffcf4a"); box(1030, 424, 110, GROUND - 482, [55, 55, 0, 0], "#7a4a2a"); text("OPEN", 1085, 540, 28, "#ffe9a6");
  }
  if (weather === "rain") { g.strokeStyle = "#a9c9ff88"; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 173 + T * -160) % 1700, y = (i * 97 + T * 900) % 900; g.moveTo((x + 1700) % 1700, y); g.lineTo((x + 1700) % 1700 - 7, y + 30); } g.stroke(); }
  if (weather === "cold") for (let i = 0; i < 60; i++) dot((i * 263 + Math.sin(T + i) * 30) % 1600, (i * 131 + T * 60) % 900, 4, 4, "#ffffffcc");
  if (weather === "warm") for (let i = 0; i < 16; i++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(T * 2 + i * 1.7); dot((i * 211 + Math.sin(T * 0.6 + i) * 60 + 80) % 1600, 420 + (i * 83) % 240, 6, 6, "#ffe66d"); } g.globalAlpha = 1;
}
function cart(x, y, col, name, goods, big) {
  g.save(); g.translate(x, y);
  if (S && S.own.sign && big) { g.shadowColor = "#ffe66d"; g.shadowBlur = 40; }
  g.fillStyle = "#5a3d27"; g.fillRect(-168, -330, 14, 230); g.fillRect(154, -330, 14, 230);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#fff4d9" : col; g.beginPath(); g.moveTo(-200 + i * 50, -330); g.lineTo(-150 + i * 50, -330); g.lineTo(-150 + i * 50, -290); g.arc(-175 + i * 50, -290, 25, 0, Math.PI); g.closePath(); g.fill(); }
  box(-206, -392, 412, 66, 14, "#2a1b2e"); g.shadowBlur = 0; let px = 38; g.font = `900 ${px}px ui-rounded, Nunito, "Trebuchet MS", sans-serif`; px = Math.min(38, 38 * 380 / Math.max(1, g.measureText(name).width)); text(name, 0, -358, px, "#ffcf4a");
  box(-190, -160, 380, 130, 14, col); g.fillStyle = "#0002"; g.fillRect(-190, -66, 380, 14); box(-204, -178, 408, 24, 8, "#8a5a33");
  goods.forEach((k, i) => { const gx = (i - (goods.length - 1) / 2) * Math.min(76, 380 / goods.length); g.font = "50px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff"; g.fillText(ITEMS[k].e, gx, -182); box(gx - 26, -132, 52, 40, 8, "#fff4d9"); text("$" + (night ? night.price[k] : BB.priceOf(S, k)), gx, -111, 24, "#2a1b2e"); });
  for (const w of [-120, 120]) { dot(w, -16, 42, 42, "#2a1b2e"); dot(w, -16, 30, 30, "#c99a5b"); dot(w, -16, 9, 9, "#2a1b2e"); }
  g.restore();
}
const DRAW = { boo: "drawBoo", rattle: "drawRattle", jack: "drawJack", gloop: "drawGloop", fang: "drawFang", batsy: "drawBatsy" };
const TALL = { boo: 190, rattle: 220, jack: 200, gloop: 135, fang: 225, batsy: 150 };
function bubble(t, x, y, px = 27) {
  g.font = `900 ${px}px ui-rounded, Nunito, "Trebuchet MS", sans-serif`; const w = g.measureText(t).width + 32, bx = clamp(x - w / 2, 10, W - w - 10);
  box(bx, y - 52, w, 50, 18, "#fffdf5"); tri([x - 9, y - 4, x + 11, y - 4, x, y + 12], "#fffdf5"); text(t, bx + w / 2, y - 26, px, "#2a1b2e");
}
function world(dt) {
  const fc = S && S.cart ? (night ? night.fc : BB.forecast(S)) : null, spot = S ? S.spot : 0;
  scene(spot, fc ? fc.weather : "clear");
  const lively = screen === "night";
  if (!S || !S.cart) { CAST.drawWith(g, () => { ["drawBoo", "drawRattle", "drawJack", "drawGloop", "drawFang"].forEach((f, i) => CAST[f]([110, 270, 1330, 1470, 1200][i], GROUND + 60, 1.05, T + i)); }); return; }
  if (fc.rival && lively) { g.save(); g.translate(1475, GROUND - 34); g.scale(0.55, 0.55); CAST.drawWith(g, () => CAST.drawWedge(0, -235, 0.85, T, 0)); cartRival(fc.rival); g.restore(); }
  cart(300, GROUND + 40, COLORS[S.color], S.cart, night ? night.menu.filter(k => night.stock[k] > 0) : BB.recipes(S), true);
  CAST.drawWith(g, () => CAST.drawHoot(430, GROUND - 402, 0.6, T));
  if (night && night.plan.helper) { helperHop = Math.max(0, helperHop - dt * 2.5); CAST.drawWith(g, () => CAST.drawClonk(58, GROUND - 30 - Math.sin(helperHop * Math.PI) * 40, 0.42, T, helperHop)); }
  if (!lively && screen !== "count") return;
  for (const a of actors) {
    const c = a.c, i = night.line.indexOf(c); a.sayT -= dt; if (a.shake > 0) a.shake -= dt;
    if (a.out) { if ((a.hold -= dt) < 0) { const to = a.out === "rival" ? 1475 : 1800; a.x += Math.sign(to - a.x) * dt * (a.out === "rival" ? 260 : 420); if (a.x > 1790 || (a.out === "rival" && Math.abs(a.x - 1475) < 8)) a.gone = true; } }
    else if (i >= 0) a.x += (610 + i * 178 - a.x) * Math.min(1, dt * 3.4);
    const y = GROUND + (a.out && a.hold < 0 ? 84 : 46); a.y = y;
  }
  actors = actors.filter(a => !a.gone);
  for (const a of [...actors].sort((p, q) => p.y - q.y)) {
    const x = a.x + (a.shake > 0 ? Math.sin(T * 50) * 9 : 0), top = a.y - TALL[a.c.type] * 1.08;
    dot(x, a.y + 4, 56, 10, "#0005"); CAST.drawWith(g, () => CAST[DRAW[a.c.type]](x, a.y, 1.08, T + a.c.id));
    if (a.got) { g.font = "44px sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(ITEMS[a.got].e, x + 40, a.y - 60); }
    if (a.say && a.sayT > 0) bubble(a.say, x, top - 8); else if (!a.out) { bubble(ITEMS[a.c.item].e, x, top - 8, 38); const m = clamp(a.c.mood ?? 1, 0, 1); box(x - 42, a.y + 14, 84, 11, 6, "#120d24"); box(x - 42, a.y + 14, 84 * m, 11, 6, m > 0.5 ? "#6fe39a" : m > 0.25 ? "#ffcf4a" : "#ff6a5a"); }
  }
  for (const f of floats) { f.t += dt; g.globalAlpha = clamp(1.6 - f.t, 0, 1); const y = f.y - f.t * 60; g.lineWidth = 10; g.strokeStyle = "#120d24"; g.font = `900 ${f.big ? 110 : 52}px ui-rounded, Nunito, "Trebuchet MS", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeText(f.txt, f.x, y); g.fillStyle = f.red ? "#ff6a5a" : "#7dffa6"; g.fillText(f.txt, f.x, y); } g.globalAlpha = 1; floats = floats.filter(f => f.t < 1.6);
}
function cartRival(rv) { const s = S.own.sign; S.own.sign = false; box(-206, -392, 412, 66, 14, "#2a1b2e"); text("WEDGE'S", 0, -358, 40, "#c084fc"); g.fillStyle = "#5a3d27"; g.fillRect(-168, -330, 14, 230); g.fillRect(154, -330, 14, 230); box(-190, -160, 380, 130, 14, "#7b3fa0"); box(-150, -145, 300, 90, 12, "#fff4d9"); text(`${ITEMS[rv.item].e} $${rv.price}`, 0, -98, 62, "#2a1b2e"); for (const w of [-120, 120]) dot(w, -16, 42, 42, "#2a1b2e"); if (s) S.own.sign = true; }

function tick(dt, draw = true) {
  T += dt;
  if (screen === "night" && night) { if (!night.closed) { night.step(dt); if (night.ev.length) handle(); } else if ((endWait -= dt) <= 0) { countUp(); } }
  if (!draw) return;
  g.setTransform(sc, 0, 0, sc, ox, oy); world(dt);
  if (screen === "plan") { const h = $("hoot").getContext("2d"); h.clearRect(0, 0, 200, 200); CAST.drawWith(h, () => CAST.drawHoot(100, 105, 0.98, T)); }
}
let last = 0; const frame = now => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; tick(dt); if (!Q.has("freeze")) requestAnimationFrame(frame); };
title(); requestAnimationFrame(frame);
if (TEST) window.__bb = { get S() { return S; }, set S(v) { S = v; }, get night() { return night; }, get plan() { return plan; }, get screen() { return screen; }, save, beginNight, shop, pump(ms, paint = 14) { const n = Math.ceil(ms / 50); for (let i = 0; i < n; i++) tick(0.05, n - i <= paint); }, line: () => (night ? night.line.map(c => c.item) : []) };
