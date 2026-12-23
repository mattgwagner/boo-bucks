// Part "story" plays the whole game through its buttons. Part "WxH" checks every screen at that size.
// Usage: node e2e/play.mjs [story|1920x1080|...]. With no part it runs them all, a few at a time.
import { launch, pageUrl } from "./pw.mjs";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
const SIZES = [[1920, 1080], [1366, 768], [1180, 820, 1], [820, 1180, 1], [1024, 768, 1], [768, 1024, 1]];
const PART = process.argv[2], PARTS = ["story", ...SIZES.map(z => z[0] + "x" + z[1])];
if (!PART) {
  const todo = [...PARTS], bad = [], me = new URL(import.meta.url).pathname;
  const worker = async () => { for (let p; (p = todo.shift());) await new Promise(done => spawn(process.execPath, [me, p], { stdio: "inherit" }).on("exit", c => { if (c) bad.push(p); done(); })); };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (bad.length) console.error("play FAILED: " + bad.join(", ")); process.exit(bad.length ? 1 : 0);
}
if (!PARTS.includes(PART)) { console.error("no such part: " + PART); process.exit(1); }
mkdirSync(new URL("../shots/", import.meta.url), { recursive: true });
const browser = await launch(), errors = []; let step = "start";
const ok = (c, m) => { if (!c) throw new Error(`[${step}] ${m}`); };
const watch = p => { p.on("pageerror", e => errors.push(`${step}: ${e.message}`)); p.on("console", m => { if (m.type() === "error") errors.push(`${step}: ${m.text()}`); }); return p; };
const URLQ = "?test&freeze&seed=4242";
try {
  if (PART === "story") {
  const page = watch(await browser.newPage({ viewport: { width: 1366, height: 768 } })); page.setDefaultTimeout(8000);
  const ev = (f, a) => page.evaluate(f, a), scr = () => ev(() => __bb.screen);
  await page.goto(pageUrl(URLQ));

  step = "new player"; await page.click("#playBtn"); await page.fill("#plName", "<b>Tess"); await page.click("#plAdd");
  await page.fill("#cartName", "Fright Bites"); await page.click("#cartOk"); ok(await scr() === "plan", "planning"); ok(await page.isDisabled("#openBtn"), "can't open with nothing to sell"); ok(await page.isDisabled("#up-cocoa"), "price is fixed on night 1");
  step = "night 1"; await page.click("#add5-cocoa"); await page.click("#add-cocoa"); ok(await ev(() => __bb.plan.qty.cocoa) === 6, "6 cocoas"); await page.click("#openBtn");
  ok(await ev(() => __bb.S.money) === 8, "paid $12 for supplies");
  step = "reload mid-night"; await page.reload(); ok(await ev(() => { document.getElementById("playBtn").click(); return __bb.S.money; }) === 20, "the plan replays with all the money back");
  await page.click("#add5-cocoa"); await page.click("#add-cocoa"); await page.click("#openBtn");

  // One night by clicking. change: how to settle the first bill that needs change.
  let sawChange = 0, sawWrong = 0;
  const runNight = async real => {
    for (let i = 0; i < 900 && await scr() === "night"; i++) {
      const st = await ev(() => { __bb.pump(400, 0); const n = __bb.night; return { item: n && n.line[0] && n.line[0].item, closed: !n || n.closed, up: !document.getElementById("closeUp").hidden, menu: n ? n.menu.filter(k => n.stock[k] > 0) : [] }; });
      if (st.closed) { await ev(() => __bb.pump(2500, 1)); continue; }
      if (st.up) { await ev(() => document.getElementById("closeUp").click()); continue; }
      if (!st.item) continue;
      const other = st.menu.find(k => k !== st.item);
      if (other && !sawWrong) { const before = await ev(k => __bb.night.stock[k], other); await page.click("#s-" + other); ok(await ev(k => __bb.night.stock[k], other) === before, "a wrong snack isn't used up"); sawWrong = 1; }
      real ? await page.click("#s-" + st.item) : await ev(k => document.getElementById("s-" + k).click(), st.item);
      const due = await ev(() => __bb.night.paying && { due: __bb.night.paying.due, bill: __bb.night.paying.bill, money: __bb.S.money, price: __bb.night.paying.price });
      if (due) {
        if (sawChange === 0 && due.due > 1) { await page.click("#bill1"); await page.click("#chGive"); ok(await ev(() => !!__bb.night.paying), "too little: try again"); ok(await ev(() => __bb.S.money) === due.money, "no money moved"); sawChange = 1; }
        else if (sawChange === 1) { for (let j = 0; j < due.due + 1; j++) await page.click("#bill1"); await page.click("#chGive"); ok(await ev(() => __bb.night.log.oops) === 1, "a dollar too much is gone"); sawChange = 2; continue; }
        const t0 = await ev(() => { const t = __bb.night.t; __bb.pump(3000, 0); return [t, __bb.night.t]; }); ok(t0[0] === t0[1], "the clock stops while counting change");
        await ev(d => { for (const b of [10, 5, 1]) while (d >= b && document.getElementById("bill" + b)) { document.getElementById("bill" + b).click(); d -= b; } document.getElementById("chGive").click(); }, due.due);
        ok(await ev(() => !__bb.night.paying), "exact change settles it");
      }
    }
    ok(await scr() === "count", "counts up at the end"); const m = await ev(() => ({ p: __bb.night.profit, txt: document.getElementById("cntT").textContent })); ok(m.txt.includes(String(Math.abs(m.p))) || m.p === 0, "headline matches the profit"); if (process.argv.includes("--log")) console.log(await ev(() => { const n = __bb.night; return `n${n.n} spot${__bb.S.spot} $${__bb.S.money} spent${n.spent} made${n.made} profit${n.profit} hearts${__bb.S.hearts.toFixed(1)} ${JSON.stringify(n.log)} ${JSON.stringify(n.trash)}`; }));
    return m.p;
  };
  await runNight(true); ok(await ev(() => __bb.S.night) === 2, "night 2 next");
  step = "book"; await page.click("#bookBtn2"); await page.click("#bookOk"); ok(await scr() === "count", "book goes back"); await page.click("#toShop");

  step = "whole game"; let nights = 1, moved = 0, loan = false;
  for (; nights < 45 && !(await ev(() => __bb.S.done)); nights++) {
    step = "night " + (nights + 1); if (await scr() === "shop") await page.click("#nextNight"); ok(await scr() === "plan", "planning");
    await ev(() => {
      const c = id => document.getElementById(id).click(), S = __bb.S, f = BB.forecast(S), have = BB.recipes(S); if (S.spot && f.crowd > 12 && !document.getElementById("x-helper").disabled) c("x-helper");
      for (const k of have) for (let i = 0; i < 20 && BB.priceOf(S, k) !== BB.ITEMS[k].value; i++) c((BB.priceOf(S, k) < BB.ITEMS[k].value ? "up-" : "dn-") + k);
      const want = Math.ceil(f.crowd * 0.95 / have.length); for (let i = 0; i < want; i++) for (const k of have) if ((S.stock[k] || 0) + __bb.plan.qty[k] < want) c("add-" + k);
    });
    await page.click("#openBtn"); await runNight(false); await page.click("#toShop");
    if (await ev(() => __bb.S.spot) === 1 && !loan) { const m = await ev(() => __bb.S.money); await page.click("#loan"); ok(await ev(() => __bb.S.money) === m + 40, "borrowed $40"); loan = true; }
    await ev(() => { for (const k of Object.keys(BB.GEAR)) { const b = document.getElementById("buy-" + k); if (b && !b.disabled && __bb.S.money - BB.GEAR[k].price >= 14 + 14 * __bb.S.spot) b.click(); } });
    if (await ev(() => { const b = document.getElementById("moveUp"), n = BB.SPOTS[__bb.S.spot + 1]; return !!b && !b.disabled && __bb.S.money - n.price >= 14; })) { await page.click("#moveUp"); ok(await scr() === "move", "moved"); moved++; if (moved < 3) { await page.click("#moveOk"); } }
  }
  step = "finale"; ok(moved === 3 && await ev(() => __bb.S.done), `got the shop (${moved} moves, ${nights} nights)`); ok(sawChange === 2 && sawWrong, "tried short, extra and wrong"); await page.click("#moveOk"); ok(await scr() === "plan", "the shop keeps going");
  step = "reload"; const m = await ev(() => __bb.S.money); await page.reload(); await page.click("#playBtn"); ok(await ev(() => __bb.S.money) === m, "progress kept"); ok(await scr() === "shop", "comes back to the shop, not past it");
  step = "old save"; await ev(() => { const p = JSON.parse(localStorage["boobucks.test.players"]).cur; localStorage["boobucks.test.v1." + p] = JSON.stringify({ cart: "Old", money: 55, own: { cocoa: true, laser: true }, stock: { cookie: 4, x: 9 }, spot: 99, hearts: "no" }); });
  await page.reload(); await page.click("#playBtn"); ok(await ev(() => __bb.S.money === 55 && !__bb.S.own.laser && __bb.S.hearts === 3), "odd save cleaned, not wiped");
  step = "delete"; await page.click("#homeBtn"); await page.click("#whoBtn"); const del = page.locator("#plList button.alt").first(); await del.click(); ok(await page.locator(".pick").count() === 1, "one tap doesn't delete"); await del.click(); ok(await page.locator(".pick").count() === 0, "deleted"); await page.close();
  console.log(`  played to the shop in ${nights} nights`);

  } else {
  // Layout: every screen, busiest case.
  const setup = {
    title: () => { }, who: () => document.getElementById("whoBtn").click(), name: () => { __bb.S = null; for (const k of Object.keys(localStorage)) if (k.includes("v1.")) localStorage.removeItem(k); document.getElementById("playBtn").click(); },
    plan1: () => __bb.beginNight(), plan: () => { full(2); __bb.beginNight(); document.getElementById("add5-cocoa").click(); document.getElementById("add5-pie").click(); },
    night0: () => open(0), night1: () => open(1), night2: () => open(2), night3: () => open(3),
    change: () => { open(2); for (let i = 0; i < 60 && !__bb.night.paying; i++) { __bb.pump(400); const c = __bb.night.line[0]; if (c) document.getElementById("s-" + c.item).click(); } },
    count: () => { open(2, 9); while (__bb.screen === "night") { __bb.pump(1000); } },
    shop: () => { full(1); __bb.S.own = { cocoa: true }; __bb.S.money = 60; __bb.shop(); }, shop2: () => { full(2); __bb.S.own = { cocoa: true }; __bb.S.money = 500; __bb.shop(); },
    move: () => { full(2); __bb.S.money = 500; __bb.shop(); document.getElementById("moveUp").click(); }, book: () => { full(3); for (const t of BB.TYPE_KEYS) { __bb.S.book[t] = {}; for (const k of BB.ITEM_KEYS) __bb.S.book[t][k] = { yes: 7, no: 12 }; } __bb.beginNight(); document.getElementById("bookBtn").click(); },
  };
  const helpers = `window.full = sp => { const S = __bb.S; S.spot = sp; S.spotNight = 4; S.night = 16; S.money = 180; for (const k in BB.GEAR) if (BB.GEAR[k].spot <= sp && k !== "register") S.own[k] = true; S.stock = { cookie: 3 }; for (let i = 0; i < 200 && !(BB.forecast(S).rival && BB.forecast(S).weather === "cold") && sp > 0 && sp < 3; i++) S.night++; };
    window.open = (sp, price) => { full(sp); __bb.beginNight(); if (price) for (const k of BB.recipes(__bb.S)) __bb.S.prices[k] = price; for (const k of BB.recipes(__bb.S)) document.getElementById("add5-" + k).click(); const h = document.getElementById("x-helper"); if (h) h.click(); document.getElementById("openBtn").click(); __bb.pump(price ? 0 : 9000); };`;
  for (const [w, h, touch] of SIZES.filter(z => z[0] + "x" + z[1] === PART)) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
    for (const name of Object.keys(setup)) {
      step = `${w}x${h} ${name}`; const p = watch(await ctx.newPage()); await p.goto(pageUrl(URLQ));
      await p.evaluate(() => { localStorage.clear(); localStorage["boobucks.test.players"] = JSON.stringify({ list: [{ id: "a", name: "Tess" }, { id: "b", name: "Max" }], cur: "a" }); localStorage["boobucks.test.v1.a"] = JSON.stringify({ ...BB.newSave(12345), cart: "The Hungry Ghost", color: 1 }); });
      await p.reload(); await p.evaluate(helpers); await p.evaluate(`(${setup[name].toString()})()`); await p.evaluate(() => __bb.pump(50));
      const bad = await p.evaluate(touch => {
        const out = [], bs = [...document.querySelectorAll("button,input")].filter(b => !b.closest("[hidden]") && b.getBoundingClientRect().width > 1), under = [...document.querySelectorAll(".card")].some(c => !c.hidden);
        for (const b of bs) {
          const r = b.getBoundingClientRect(), id = b.id || b.textContent; if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push("outside: " + id);
          if (touch && (r.width < 44 || r.height < 44)) out.push(`small: ${id} ${r.width | 0}x${r.height | 0}`); if (touch && innerHeight - r.bottom < 20) out.push("too low: " + id);
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || !b.contains(hit)) out.push("covered: " + id);
        }
        for (const c of document.querySelectorAll(".card")) if (!c.hidden && c.scrollHeight > c.clientHeight + 2) out.push(`scrolls: ${c.id} by ${c.scrollHeight - c.clientHeight}`); return out;
      }, !!touch);
      await p.screenshot({ path: new URL(`../shots/${w}x${h}-${name}.png`, import.meta.url).pathname });
      if (bad.length) errors.push(`${step}: ${bad.join("; ")}`); await p.close();
    }
    await ctx.close();
  }
  }
  if (errors.length) throw new Error("\n  " + errors.join("\n  "));
  console.log(`play ${PART}: ok`);
} catch (e) { console.error(`play ${PART} FAILED:`, e.message, errors.length ? "\n" + errors.slice(0, 40).join("\n") : ""); process.exitCode = 1; } finally { await browser.close(); }
