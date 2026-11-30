# Method

## Money

Every amount is an integer number of minor units (paise or cents). `toMinor("120.50")`
returns `12050`; inputs with more than two decimals are rejected. There is no floating-point
arithmetic on money anywhere.

## Splitting

- **Equal split.** `amount` among `n` people: everyone gets `floor(amount / n)` and the first
  `amount mod n` people get one more unit, so the parts always add up to the amount.
- **Shares.** `splitShares(amount, weights)` uses the largest-remainder method, which also
  adds up exactly.

## Balances

For each expense the payer is credited the full amount and each person in the split is debited
their part. A positive balance means the group owes that person. Balances always sum to zero.

## Fewest payments

Let *k* be the number of people with a non-zero balance. Any plan needs at least *k − g*
payments, where *g* is the largest number of disjoint groups of people whose balances each
add up to zero: each such group can be settled inside itself with one payment fewer than its
size, and no plan can do better.

`settle()` finds *g* exactly with a dynamic programme over subsets (bitmasks) when *k* ≤ 16,
then settles each group with the largest-debtor-pays-largest-creditor rule. Above 16 people
with a non-zero balance it falls back to that rule alone, which needs at most *k − 1* payments.

## Checks

`tests/core.test.js` compares the payment count from `settle()` with an exhaustive search on
400 random groups of 2 to 7 people, checks that every plan clears every balance, and checks
that every split adds up. `tests/bench.js` measures how often the exact search beats the
largest-first rule ([RESULTS.md](RESULTS.md)).
