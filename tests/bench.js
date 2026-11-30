// How many payments does the exact search save over the greedy method?
// node tests/bench.js  -> prints a JSON summary used in docs/RESULTS.md
const E = require("../docs/evenly.js");
function rng(seed) { return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; }
const r = rng(2026);
const out = [];
for (const n of [4, 6, 8, 10, 12]) {
  let groups = 0, saved = 0, better = 0, g = 0, x = 0, ms = 0;
  for (let t = 0; t < 2000; t++) {
    // a realistic group: n people, 3n expenses, each paid by one person and split among 2..n
    const people = Array.from({ length: n }, (_, i) => "P" + i);
    const ex = [];
    for (let k = 0; k < 3 * n; k++) {
      const payer = people[Math.floor(r() * n)];
      const among = people.filter(() => r() < 0.6);
      if (!among.length) among.push(payer);
      ex.push({ payer, amount: (1 + Math.floor(r() * 40)) * 50 * 100, among });
    }
    const bal = E.balances(people, ex);
    const t0 = process.hrtime.bigint();
    const exact = E.settle(bal).length;
    ms += Number(process.hrtime.bigint() - t0) / 1e6;
    const greedy = E.settleGreedy(bal).length;
    groups++; g += greedy; x += exact; saved += greedy - exact; if (exact < greedy) better++;
  }
  out.push({ people: n, groups, mean_greedy: +(g / groups).toFixed(3), mean_exact: +(x / groups).toFixed(3),
    groups_with_fewer_payments: better, payments_saved: saved, mean_exact_ms: +(ms / groups).toFixed(3) });
}
console.log(JSON.stringify(out, null, 2));

// Scenario 2: balances that are whole multiples of 100 (people settling round amounts),
// where groups that cancel out among themselves are common.
const out2 = [];
for (const n of [4, 6, 8, 10, 12]) {
  let groups = 0, better = 0, g = 0, x = 0;
  for (let t = 0; t < 2000; t++) {
    const bal = {}; let total = 0;
    for (let i = 0; i < n; i++) {
      if (i === n - 1) { bal["P" + i] = -total; break; }
      const v = Math.round((r() - 0.5) * 10) * 10000; bal["P" + i] = v; total += v;
    }
    const exact = E.settle(bal).length, greedy = E.settleGreedy(bal).length;
    groups++; g += greedy; x += exact; if (exact < greedy) better++;
  }
  out2.push({ people: n, groups, mean_greedy: +(g / groups).toFixed(3), mean_exact: +(x / groups).toFixed(3), groups_with_fewer_payments: better });
}
console.log(JSON.stringify(out2, null, 2));
