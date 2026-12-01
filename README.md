<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
    <img alt="evenly: split shared costs and settle them in the fewest payments" src="docs/assets/banner-light.png" width="100%">
  </picture>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2F6B4F"></a>
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-none-2F6B4F">
  <img alt="Tests: 8 passed" src="https://img.shields.io/badge/node%20--test-8%20passed-2F6B4F">
  <a href="docs/RESULTS.md"><img alt="Exact up to 16 people" src="https://img.shields.io/badge/fewest%20payments-exact%20up%20to%2016-2F6B4F"></a>
  <img alt="Static page, no account" src="https://img.shields.io/badge/static%20page-no%20account-2F6B4F">
</p>

# evenly: a bill splitter and expense sharing app that settles a group in the fewest payments

**evenly** splits shared costs between flatmates, friends on a trip or a project team. Add
who paid for what, and it shows each person's balance and the fewest payments that settle
the group. It is one static web page: no account, no server, no tracking. The group is saved
in your browser and can be sent to others as a link.

**Try it:** [prafullj0shi.github.io/evenly](https://prafullj0shi.github.io/evenly/)

![The settle-up list for a four-person trip](docs/assets/demo-settle.png)

## Why

Most splitting apps want everyone to sign up before they will add up a dinner bill. For a
weekend trip that is too much. evenly works in a browser tab, keeps money in whole paise or
cents so totals never drift, and proves its payment list is as short as possible.

## Status

Version 0.1.0. What is true today ([full results](docs/RESULTS.md)):

- The payment count matched an exhaustive search in all 400 random test groups.
- In 2,000 random 12-person groups with round balances, evenly needed fewer payments than the
  common largest-first method in 370 groups (18.5%). With everyday uneven splits the two
  methods almost always tie (7 of 2,000 groups differed).
- The exact search covers up to 16 people with a non-zero balance and takes under 0.1 ms for
  12. Larger groups use the largest-first method (at most one payment fewer than the number of
  people).
- Splits are equal among any subset of the group. Splits by exact amount or percentage are on
  the [roadmap](docs/ROADMAP.md).

## Use it

Open the [live page](https://prafullj0shi.github.io/evenly/), or run it locally.

Windows (PowerShell or Command Prompt), with [Node.js 18+](https://nodejs.org) installed:

```powershell
git clone https://github.com/PrafullJ0shi/evenly
cd evenly
npm start
```

Then open http://localhost:8000. On macOS and Linux the same commands work. There is nothing to
install: `npm start` runs a small static server from `scripts/serve.js`. You can also open
`docs/index.html` directly in a browser.

1. Add each person's name.
2. Add each expense: what it was, the amount, who paid, and who it is split between.
3. Read the **Settle up** list. **Copy as text** gives a list you can paste into a chat;
   **Copy share link** gives a link that opens the same group on another phone.

## Use the core in your own code

```js
const E = require("./docs/evenly.js");
const bal = E.balances(["Asha", "Ben", "Dev"], [
  { payer: "Asha", amount: E.toMinor("900"), among: ["Asha", "Ben", "Dev"] },
  { payer: "Ben", amount: E.toMinor("300"), among: ["Ben", "Dev"] },
]);
E.settle(bal); // [{ from: "Dev", to: "Asha", amount: 45000 }, { from: "Ben", to: "Asha", amount: 15000 }]
```

## How it works

Balances are summed in whole minor units. The fewest payments equal the number of people with
a balance minus the largest number of groups that cancel out among themselves; a dynamic
programme over subsets finds those groups exactly. Details and the proof sketch:
[docs/METHOD.md](docs/METHOD.md).

```mermaid
flowchart LR
  X["expenses:<br/>who paid, who shares"] --> B["balances<br/>in whole minor units"]
  B --> D["subset search:<br/>most groups that cancel out"]
  D --> P["fewest payments"]
  B -.->|"more than 16 people"| G["largest-first fallback"]
```

## Tests

```bash
npm test         # 8 tests, including 400 groups checked against an exhaustive search
npm run bench    # the numbers in docs/RESULTS.md
```

Result on 1 December 2026: `npm test` 8 passed, 0 failed.

## Project layout

```text
docs/index.html, app.js, style.css   the web page (served by GitHub Pages)
docs/evenly.js                       the core: splitting, balances, settlement, share links
docs/*.md                            method, results, roadmap
scripts/serve.js                     local static server
tests/                               node:test suite and benchmark
```

## Documentation

[Method](docs/METHOD.md) · [Results](docs/RESULTS.md) · [Roadmap](docs/ROADMAP.md) ·
[Changelog](CHANGELOG.md) · [Design notes](DESIGN.md)

## Roadmap

- Split by exact amounts and percentages, not only equally or by shares.
- Mark a payment as done and keep a history.
- Install as an app (PWA) so it works with no network after the first visit.

Full list: [docs/ROADMAP.md](docs/ROADMAP.md).

## Limits

- The exact fewest-payments search covers up to 16 people with a non-zero balance; larger groups use the largest-first method.
- One currency per group.
- The group lives in one browser and in the share link; there is no sync between devices.

## Credits

Fonts: Gabarito and Atkinson Hyperlegible (SIL Open Font License). This project was built with
AI-assisted coding. Every number in it comes from a script in this repository and can be
re-run.

## Licence

MIT. See [LICENSE](LICENSE).
