# Design

evenly settles shared costs between friends, flatmates or a trip group. The screen should feel
like a tidy ledger: numbers aligned, names easy to scan, and the final list of payments
impossible to misread.

## Principles

1. The answer is the list of payments. It sits at the top of the results and uses the
   largest type on the page.
2. Money is stored in whole minor units (paise, cents). No floating-point amounts anywhere.
3. One accent colour, used only for "who pays whom". Everything else is ink and rules.
4. No account and no server. The group lives in the browser and in the share link.

## Tokens

| Role | Light | Dark | Use |
|---|---|---|---|
| paper | `#FAF9F6` | `#14161A` | background |
| ink | `#1B1D22` | `#ECEAE5` | text, primary button |
| muted | `#5B606B` | `#A2A6AF` | labels, secondary text |
| rule | `#DAD7CF` | `#2C2F36` | table lines, input borders |
| accent | `#2F6B4F` | `#7FC4A0` | payment arrows and amounts |

No gradients, shadows, glows or emoji. Corners are 4 px. Spacing steps are 4, 8, 16, 24, 40 px.

## Type

- **Gabarito** (OFL) for the name, section titles and payment lines.
- **Atkinson Hyperlegible** (OFL) for everything else. It was designed for low-vision
  readers and keeps 1, l and I distinct, which matters for amounts.

Amounts use tabular figures (`font-variant-numeric: tabular-nums`) and are right-aligned.
