/* evenly core: balances and the fewest payments that settle a group.
   All amounts are integers in minor units (paise, cents). Browser global or Node module. */
(function (root) {
  "use strict";

  /** Parse "12.50" or "1,234" into minor units. Returns NaN when it is not a valid amount. */
  function toMinor(text) {
    var s = String(text).replace(/[,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
    var parts = s.split(".");
    var frac = (parts[1] || "").padEnd(2, "0");
    return parseInt(parts[0], 10) * 100 + parseInt(frac, 10);
  }

  function formatMinor(n, symbol) {
    var sign = n < 0 ? "-" : "";
    var a = Math.abs(n);
    var whole = Math.floor(a / 100).toLocaleString("en-IN");
    var frac = String(a % 100).padStart(2, "0");
    return sign + (symbol || "") + whole + "." + frac;
  }

  /** Split amount among n people as evenly as possible; the first `amount % n` get one unit more. */
  function splitEqual(amount, n) {
    var base = Math.floor(amount / n), extra = amount - base * n, out = [];
    for (var i = 0; i < n; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }

  /** Split by integer weights (shares). Largest-remainder method, so the parts add up exactly. */
  function splitShares(amount, weights) {
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    if (total <= 0) throw new Error("shares must add up to more than zero");
    var raw = weights.map(function (w) { return amount * w / total; });
    var parts = raw.map(Math.floor);
    var left = amount - parts.reduce(function (a, b) { return a + b; }, 0);
    var order = raw.map(function (r, i) { return [r - Math.floor(r), i]; })
      .sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    for (var k = 0; k < left; k++) parts[order[k][1]] += 1;
    return parts;
  }

  /**
   * expenses: [{payer, amount, among: [names], shares?: [ints]}]
   * returns {name: balance} where positive means the group owes them.
   */
  function balances(people, expenses) {
    var bal = {};
    people.forEach(function (p) { bal[p] = 0; });
    expenses.forEach(function (e) {
      if (!(e.payer in bal)) throw new Error("unknown payer " + e.payer);
      var among = e.among && e.among.length ? e.among : people;
      var parts = e.shares ? splitShares(e.amount, e.shares) : splitEqual(e.amount, among.length);
      bal[e.payer] += e.amount;
      among.forEach(function (p, i) {
        if (!(p in bal)) throw new Error("unknown person " + p);
        bal[p] -= parts[i];
      });
    });
    return bal;
  }

  /** Greedy settlement: largest debtor pays largest creditor. At most n-1 payments. */
  function settleGreedy(bal) {
    var cred = [], debt = [];
    Object.keys(bal).forEach(function (p) {
      if (bal[p] > 0) cred.push([p, bal[p]]);
      else if (bal[p] < 0) debt.push([p, -bal[p]]);
    });
    var out = [];
    while (cred.length && debt.length) {
      cred.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
      debt.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
      var c = cred[0], d = debt[0], x = Math.min(c[1], d[1]);
      out.push({ from: d[0], to: c[0], amount: x });
      c[1] -= x; d[1] -= x;
      if (!c[1]) cred.shift();
      if (!d[1]) debt.shift();
    }
    return out;
  }

  /**
   * Fewest payments. The minimum equals (people with a non-zero balance) minus (the largest
   * number of disjoint groups whose balances each sum to zero). Exact bitmask search for up to
   * MAX_EXACT people with a non-zero balance; greedy above that.
   */
  var MAX_EXACT = 16;
  function settle(bal) {
    var names = Object.keys(bal).filter(function (p) { return bal[p] !== 0; }).sort();
    var n = names.length;
    if (n === 0) return [];
    if (n > MAX_EXACT) return settleGreedy(bal);
    var full = (1 << n) - 1, sum = new Array(full + 1).fill(0);
    for (var m = 1; m <= full; m++) {
      var low = m & -m, i = 31 - Math.clz32(low);
      sum[m] = sum[m ^ low] + bal[names[i]];
    }
    // dp[m] = most zero-sum groups that m can be cut into (m itself sums to zero)
    var dp = new Int8Array(full + 1).fill(-1), from = new Int32Array(full + 1);
    dp[0] = 0;
    for (var mask = 1; mask <= full; mask++) {
      if (sum[mask] !== 0) continue;
      var lowBit = mask & -mask, best = -1, arg = 0;
      // the group containing the lowest member: iterate sub-masks containing lowBit
      for (var sub = mask; sub; sub = (sub - 1) & mask) {
        if (!(sub & lowBit) || sum[sub] !== 0) continue;
        var rest = mask ^ sub;
        if (dp[rest] < 0) continue;
        if (dp[rest] + 1 > best) { best = dp[rest] + 1; arg = sub; }
      }
      dp[mask] = best; from[mask] = arg;
    }
    var out = [], cur = full;
    while (cur) {
      var g = from[cur], part = {};
      for (var j = 0; j < n; j++) if (g & (1 << j)) part[names[j]] = bal[names[j]];
      out = out.concat(settleGreedy(part));
      cur ^= g;
    }
    return out;
  }

  /** Apply payments to balances; settles to all zeros when the plan is right. */
  function apply(bal, payments) {
    var b = Object.assign({}, bal);
    payments.forEach(function (t) { b[t.from] += t.amount; b[t.to] -= t.amount; });
    return b;
  }

  function encodeGroup(group) {
    var json = JSON.stringify(group);
    var bytes = new TextEncoder().encode(json), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeGroup(s) {
    var b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  var api = { toMinor: toMinor, formatMinor: formatMinor, splitEqual: splitEqual,
    splitShares: splitShares, balances: balances, settle: settle, settleGreedy: settleGreedy,
    apply: apply, encodeGroup: encodeGroup, decodeGroup: decodeGroup, MAX_EXACT: MAX_EXACT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Evenly = api;
})(this);
