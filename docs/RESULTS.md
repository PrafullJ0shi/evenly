# Results

From `npm run bench` (`tests/bench.js`, fixed seed 2026, Node 24), saved in
[bench.txt](bench.txt). 2,000 random groups per size.

## Scenario 1: everyday spending

Each group has *n* people and *3n* expenses of 50 to 2,000 in steps of 50, each split among a
random subset of the group.

| People | Payments, largest-first | Payments, evenly | Groups where evenly needed fewer |
|---|---|---|---|
| 4 | 2.997 | 2.997 | 0 |
| 6 | 5.000 | 4.999 | 1 |
| 8 | 7.000 | 7.000 | 0 |
| 10 | 9.000 | 8.999 | 1 |
| 12 | 11.000 | 10.996 | 7 |

With uneven splits, small groups that cancel out almost never happen, so the usual method is
already optimal nearly every time. The exact search costs under 0.07 ms per group here.

## Scenario 2: round balances

Balances are whole multiples of 100 (for example, friends who settle round amounts or split a
few big bills evenly). Here groups that cancel out are common.

| People | Payments, largest-first | Payments, evenly | Groups where evenly needed fewer |
|---|---|---|---|
| 4 | 2.432 | 2.432 | 0 of 2,000 |
| 6 | 3.688 | 3.642 | 94 of 2,000 |
| 8 | 4.888 | 4.801 | 174 of 2,000 |
| 10 | 6.040 | 5.902 | 271 of 2,000 |
| 12 | 7.171 | 6.982 | 370 of 2,000 (18.5%) |

## Correctness

`npm test`: 8 tests pass. The payment count matched an exhaustive search in all 400 random
groups tested, and every plan cleared every balance to exactly zero.
