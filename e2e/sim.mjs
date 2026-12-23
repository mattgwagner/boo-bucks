// Plays whole games with scripted owners, no browser. Good owners must win in a sensible number of nights,
// careless ones must be clearly slower, and nobody can ever get stuck. Usage: node e2e/sim.mjs
import { readFileSync } from "node:fs";
(0, eval)(readFileSync(new URL("../public/core.js", import.meta.url), "utf8"));
const { BB } = globalThis, { ITEMS } = BB;
const ok = (c, m) => { if (!c) throw new Error(m); };

// Each owner: price(item, forecast), how much to stock as a share of the crowd, seconds per action.
const OWNERS = {
  sharp: { pace: 2.0, stock: 1.0, price: (k, f) => ITEMS[k].value + (ITEMS[k].temp && f.weather === "cold" ? (ITEMS[k].temp === "hot" ? 2 : -2) : ITEMS[k].temp && f.weather === "warm" ? (ITEMS[k].temp === "cold" ? 2 : -2) : 0), helper: true, flyers: true },
  kid: { pace: 3.2, stock: 1.1, price: k => ITEMS[k].value, helper: true },
  simple: { pace: 3.2, stock: 1.1, price: k => ITEMS[k].value, helper: true, even: true }, // never reads the forecast
  slow: { pace: 5, stock: 1.1, price: k => ITEMS[k].value, helper: true },
  cheap: { pace: 3.2, stock: 1.1, price: k => ITEMS[k].cost + 1, helper: true },
  greedy: { pace: 3.2, stock: 1.0, price: k => ITEMS[k].value + 3 },
  hoarder: { pace: 3.2, stock: 2.6, price: k => ITEMS[k].value },
  giveaway: { pace: 3.2, stock: 1.0, price: () => 1 },
};
function play(name, seed, cap = 150) {
  const o = OWNERS[name], s = BB.newSave(seed); let rescues = 0; const at = [0, 0, 0, 0]; let worst = 0, longest = 0;
  while (!s.done && s.night < cap) {
    if (BB.rescue(s)) rescues++;
    const f = BB.forecast(s), have = BB.recipes(s), plan = { qty: {}, helper: !!o.helper && BB.canHelper(s) && s.spot > 0 && f.crowd >= 13, flyers: !!o.flyers && BB.canFlyers(s) };
    if (BB.fixedCosts(s, plan) + 12 > s.money) plan.helper = plan.flyers = false;
    const w = k => o.even ? 1 : 1 + (BB.TYPES[f.star].fave === k ? 1 : 0) + (f.weather === "cold" && ITEMS[k].temp === "hot" || f.weather === "warm" && ITEMS[k].temp === "cold" ? 1.5 : 0);
    const sum = have.reduce((a, k) => a + w(k), 0);
    for (const k of have) { s.prices[k] = BB.clamp(o.price(k, f), 1, 20); plan.qty[k] = 0; }
    for (let go = true; go;) { go = false; for (const k of have) { if ((s.stock[k] || 0) + plan.qty[k] < Math.ceil(f.crowd * o.stock * 0.85 * w(k) / sum) + 0 && plan.qty[k] < 40) { plan.qty[k]++; if (BB.spend(s, plan) > s.money) plan.qty[k]--; else go = true; } } }
    const before = s.money, n = new BB.Night(s, plan); let cool = 0;
    while (!n.closed) {
      n.step(0.1); cool -= 0.1;
      if (cool <= 0 && n.line.length) { if (n.serve(n.line[0].item) === "pay") n.giveChange(n.paying.due); cool = o.pace; }
      if (n.soldOut && !n.line.length) n.closeEarly();
      ok(n.t < 300, "night never ends");
    }
    longest = Math.max(longest, n.t); worst = Math.min(worst, n.profit);
    ok(s.money === before + n.profit - n.booPaid, `money adds up (${name} night ${s.night})`);
    ok(s.money >= 0 && Number.isInteger(s.money), "money is whole and not negative");
    for (const k in n.stock) ok(n.stock[k] >= 0, "stock not negative");
    ok(JSON.stringify(BB.cleanSave(JSON.parse(JSON.stringify(s)))) === JSON.stringify(BB.cleanSave(BB.cleanSave(s))), "save survives a round trip");
    // spend: recipes first, then gear, then the next spot, keeping some cash back to stock up
    const back = 14 + 14 * s.spot;
    for (const k of Object.keys(BB.GEAR)) if (BB.canBuy(s, k) && s.money - BB.GEAR[k].price >= back) BB.buyGear(s, k);
    const nx = BB.SPOTS[s.spot + 1]; if (nx && s.money >= nx.price + back) { BB.moveUp(s); at[s.spot] = s.night; }
  }
  return { nights: s.night, done: s.done, rescues, at, worst, longest, hearts: s.hearts };
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], res = {};
for (const name of Object.keys(OWNERS)) {
  const r = Array.from({ length: 200 }, (_, i) => play(name, i * 977 + 3));
  res[name] = { won: r.filter(x => x.done).length / r.length, nights: med(r.map(x => x.nights)), at: [1, 2, 3].map(i => med(r.map(x => x.at[i]))), rescues: +(r.reduce((a, x) => a + x.rescues, 0) / r.length).toFixed(1), worst: Math.min(...r.map(x => x.worst)), longest: Math.round(Math.max(...r.map(x => x.longest))), hearts: +med(r.map(x => x.hearts)).toFixed(1) };
}
console.table(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { ...v, at: v.at.join("/") }])));
if (!process.argv.includes("--report")) {
  ok(res.sharp.won === 1 && res.kid.won === 1 && res.slow.won === 1, "good and slow owners always get the shop");
  ok(res.simple.won === 1 && res.simple.nights <= 32 && res.simple.nights > res.kid.nights, "ignoring the forecast still gets there, later: " + res.simple.nights);
  ok(res.sharp.nights <= res.kid.nights, "reading the forecast pays");
  ok(res.kid.nights >= 14 && res.kid.nights <= 32, "a careful kid needs 14 to 32 nights, got " + res.kid.nights);
  // Overstocking hurts less than bad prices on purpose: cookies keep, and the Ice Box saves the cold stuff.
  for (const [bad, x] of [["cheap", 1.25], ["greedy", 1.25], ["hoarder", 1.1]]) ok(res[bad].nights >= res.kid.nights * x, `${bad} is clearly slower (${res[bad].nights} vs ${res.kid.nights})`);
  ok(res.giveaway.won === 0, "selling at $1 never wins");
  ok(res.sharp.longest < 100, "no night runs past 100 seconds");
}
console.log("sim: ok");
