const test = require("node:test");
const assert = require("node:assert");
const E = require("../docs/evenly.js");

test("toMinor parses amounts and rejects junk", () => {
  assert.strictEqual(E.toMinor("12.5"), 1250);
  assert.strictEqual(E.toMinor("1,234"), 123400);
  assert.strictEqual(E.toMinor("0.07"), 7);
  assert.ok(Number.isNaN(E.toMinor("12.345")));
  assert.ok(Number.isNaN(E.toMinor("-5")));
  assert.ok(Number.isNaN(E.toMinor("abc")));
});

test("formatMinor", () => {
  assert.strictEqual(E.formatMinor(123456, "₹"), "₹1,234.56");
  assert.strictEqual(E.formatMinor(-5), "-0.05");
});

test("splits always add up exactly", () => {
  for (let a = 0; a < 500; a += 7) for (let n = 1; n < 9; n++) {
    assert.strictEqual(E.splitEqual(a, n).reduce((x, y) => x + y, 0), a);
    const w = Array.from({ length: n }, (_, i) => i + 1);
    assert.strictEqual(E.splitShares(a, w).reduce((x, y) => x + y, 0), a);
  }
  assert.deepStrictEqual(E.splitEqual(100, 3), [34, 33, 33]);
  assert.deepStrictEqual(E.splitShares(1000, [1, 1, 2]), [250, 250, 500]);
});

test("balances sum to zero", () => {
  const b = E.balances(["A", "B", "C"], [
    { payer: "A", amount: 9000 },
    { payer: "B", amount: 3000, among: ["B", "C"] },
    { payer: "C", amount: 1000, among: ["A", "B", "C"], shares: [2, 1, 1] },
  ]);
  assert.deepStrictEqual(b, { A: 5500, B: -1750, C: -3750 });
  assert.strictEqual(Object.values(b).reduce((x, y) => x + y, 0), 0);
});

test("unknown names throw", () => {
  assert.throws(() => E.balances(["A"], [{ payer: "Z", amount: 1 }]));
});

// Reference: exhaustive search for the fewest payments (small groups only).
function bruteMin(values) {
  const v = values.filter((x) => x !== 0);
  function go(i) {
    while (i < v.length && v[i] === 0) i++;
    if (i === v.length) return 0;
    let best = Infinity;
    for (let j = i + 1; j < v.length; j++) {
      if (v[j] * v[i] < 0) {
        v[j] += v[i];
        best = Math.min(best, 1 + go(i + 1));
        v[j] -= v[i];
      }
    }
    return best;
  }
  return go(0);
}

function rng(seed) { return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; }

function randomBalances(r, n) {
  const names = Array.from({ length: n }, (_, i) => "P" + i), bal = {};
  let total = 0;
  names.forEach((p, i) => {
    if (i === n - 1) { bal[p] = -total; return; }
    const x = Math.round((r() - 0.5) * 20) * 100; // round amounts make zero-sum groups common
    bal[p] = x; total += x;
  });
  return bal;
}

test("settle clears every balance and matches the exhaustive minimum", () => {
  const r = rng(7);
  for (let t = 0; t < 400; t++) {
    const bal = randomBalances(r, 2 + (t % 6));
    const plan = E.settle(bal);
    assert.ok(Object.values(E.apply(bal, plan)).every((x) => x === 0));
    assert.ok(plan.every((p) => p.amount > 0));
    assert.strictEqual(plan.length, bruteMin(Object.values(bal)), JSON.stringify(bal));
  }
});

test("greedy also clears balances", () => {
  const r = rng(11);
  for (let t = 0; t < 200; t++) {
    const bal = randomBalances(r, 2 + (t % 10));
    assert.ok(Object.values(E.apply(bal, E.settleGreedy(bal))).every((x) => x === 0));
  }
});

test("share links round-trip unicode names", () => {
  const g = { people: ["Ānya", "Ravi"], currency: "₹", expenses: [{ payer: "Ravi", amount: 500, note: "चाय" }] };
  assert.deepStrictEqual(E.decodeGroup(E.encodeGroup(g)), g);
});
