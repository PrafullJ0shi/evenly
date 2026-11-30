(function () {
  "use strict";
  var E = window.Evenly, KEY = "evenly.group.v1";
  var group = load();
  var $ = function (id) { return document.getElementById(id); };

  function blank() { return { people: [], currency: "₹", expenses: [] }; }
  function load() {
    try {
      if (location.hash.length > 3) {
        var g = E.decodeGroup(location.hash.slice(1));
        history.replaceState(null, "", location.pathname);
        return g;
      }
      return JSON.parse(localStorage.getItem(KEY)) || blank();
    } catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(group)); } catch (e) {} }
  function money(n) { return E.formatMinor(n, group.currency); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }

  function render() {
    $("currency").value = group.currency;
    var ul = $("people"); ul.innerHTML = "";
    group.people.forEach(function (p) {
      var li = el("li", p), b = el("button", "×");
      b.type = "button"; b.setAttribute("aria-label", "Remove " + p);
      b.disabled = group.expenses.some(function (e) { return e.payer === p || (e.among || []).indexOf(p) >= 0; });
      b.title = b.disabled ? "Remove their expenses first" : "Remove";
      b.onclick = function () { group.people = group.people.filter(function (x) { return x !== p; }); update(); };
      li.appendChild(b); ul.appendChild(li);
    });
    var payer = $("exPayer"), keep = payer.value; payer.innerHTML = "";
    group.people.forEach(function (p) { var o = el("option", p); o.value = p; payer.appendChild(o); });
    if (group.people.indexOf(keep) >= 0) payer.value = keep;
    var among = $("exAmong"); among.innerHTML = "";
    group.people.forEach(function (p) {
      var l = el("label"), c = el("input"); c.type = "checkbox"; c.checked = true; c.value = p;
      l.appendChild(c); l.appendChild(document.createTextNode(" " + p)); among.appendChild(l);
    });
    var tb = $("expenses").querySelector("tbody"); tb.innerHTML = "";
    group.expenses.forEach(function (e, i) {
      var tr = el("tr");
      tr.appendChild(el("td", e.note || "—"));
      tr.appendChild(el("td", e.payer));
      tr.appendChild(el("td", e.among.length === group.people.length ? "everyone" : e.among.join(", ")));
      tr.appendChild(el("td", money(e.amount), "num"));
      var td = el("td"), b = el("button", "Remove"); b.type = "button";
      b.onclick = function () { group.expenses.splice(i, 1); update(); };
      td.appendChild(b); tr.appendChild(td); tb.appendChild(tr);
    });
    renderResult();
  }

  function renderResult() {
    var ol = $("payments"); ol.innerHTML = "";
    var bt = $("balances").querySelector("tbody"); bt.innerHTML = "";
    if (!group.expenses.length) { $("paymentNote").textContent = "Add people and at least one expense."; return; }
    var bal = E.balances(group.people, group.expenses), plan = E.settle(bal);
    plan.forEach(function (t) {
      var li = el("li");
      li.appendChild(el("span", t.from));
      li.appendChild(el("span", "→", "arrow"));
      li.appendChild(el("span", t.to + " "));
      li.appendChild(el("span", money(t.amount), "amt"));
      ol.appendChild(li);
    });
    var nonzero = Object.keys(bal).filter(function (p) { return bal[p] !== 0; }).length;
    var greedy = E.settleGreedy(bal).length;
    $("paymentNote").textContent = !plan.length ? "Everyone is already even." :
      plan.length + " payment" + (plan.length === 1 ? "" : "s") + " settle everything" +
      (greedy > plan.length ? " (the usual largest-first method needs " + greedy + ")." :
        nonzero > 1 ? ". No shorter plan exists." : ".");
    var paid = {}, share = {};
    group.people.forEach(function (p) { paid[p] = 0; });
    group.expenses.forEach(function (e) { paid[e.payer] += e.amount; });
    group.people.forEach(function (p) {
      share[p] = paid[p] - bal[p];
      var tr = el("tr");
      tr.appendChild(el("td", p));
      tr.appendChild(el("td", money(paid[p]), "num"));
      tr.appendChild(el("td", money(share[p]), "num"));
      tr.appendChild(el("td", (bal[p] > 0 ? "+" : "") + money(bal[p]), "num"));
      bt.appendChild(tr);
    });
  }

  function update() { save(); render(); }

  $("addPerson").onsubmit = function (ev) {
    ev.preventDefault();
    var n = $("personName").value.trim();
    if (n && group.people.indexOf(n) < 0) group.people.push(n);
    $("personName").value = ""; update();
  };
  $("currency").onchange = function () { group.currency = this.value; update(); };
  $("addExpense").onsubmit = function (ev) {
    ev.preventDefault();
    var amt = E.toMinor($("exAmount").value), err = $("exError");
    var among = Array.prototype.filter.call($("exAmong").querySelectorAll("input"), function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (!group.people.length) { err.textContent = "Add at least one person first."; return; }
    if (!(amt > 0)) { err.textContent = "Enter an amount like 450 or 120.50."; return; }
    if (!among.length) { err.textContent = "Pick at least one person to split between."; return; }
    err.textContent = "";
    group.expenses.push({ note: $("exNote").value.trim(), payer: $("exPayer").value, amount: amt, among: among });
    $("exNote").value = ""; $("exAmount").value = ""; update();
  };
  function flash(msg) { $("copied").textContent = msg; setTimeout(function () { $("copied").textContent = ""; }, 2500); }
  function copy(text, msg) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { flash(msg); }, function () { prompt("Copy this:", text); });
  }
  $("copyText").onclick = function () {
    if (!group.expenses.length) return;
    var plan = E.settle(E.balances(group.people, group.expenses));
    var lines = ["Settle up (evenly):"].concat(plan.map(function (t) { return t.from + " pays " + t.to + " " + money(t.amount); }));
    copy(lines.join("\n"), "Copied the payment list.");
  };
  $("copyLink").onclick = function () { copy(location.origin + location.pathname + "#" + E.encodeGroup(group), "Copied a link with this group."); };
  $("clear").onclick = function () { if (confirm("Remove all people and expenses?")) { group = blank(); update(); } };
  $("example").onclick = function () {
    group = { currency: "₹", people: ["Asha", "Ben", "Chitra", "Dev"], expenses: [
      { note: "Hostel rooms", payer: "Asha", amount: 480000, among: ["Asha", "Ben", "Chitra", "Dev"] },
      { note: "Train tickets", payer: "Ben", amount: 236000, among: ["Asha", "Ben", "Chitra", "Dev"] },
      { note: "Dinner", payer: "Chitra", amount: 184050, among: ["Asha", "Ben", "Chitra", "Dev"] },
      { note: "Museum (two of us)", payer: "Dev", amount: 60000, among: ["Ben", "Dev"] } ] };
    update();
  };
  render();
})();
