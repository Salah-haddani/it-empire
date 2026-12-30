# Station games

## Common contract (every game)
- `generate(seed, level 1-8) -> puzzle`, `check(puzzle, answer) -> result`, `hint(puzzle)`.
- Pure logic in `src/game/minigames/<name>/`; UI in `src/ui/minigames/<name>.ts`.
- Plain 2D panel over the city. Touch and mouse, usable at 360 px. Drag games also
  work by tap-to-select then tap-to-place.
- Same seed gives the same puzzle. Tests generate 200 puzzles per level and prove
  each one is solvable.
- Unlimited retries, hint after 1 failure, short explanation after success.
- Stars: 3 first try without hint, 2 within three tries, 1 otherwise.

## Rewards
| Event | Coins |
|---|---|
| First solve, beginner / intermediate / advanced district | 10 / 15 / 25 |
| Solved first try without hint (once per station) | +5 |
| Daily challenge (once per day) | 30 |
| Replay | 0, XP only |

## Games
| Game | Play | Level 1 -> 8 | Check |
|---|---|---|---|
| Tech Quiz | 4 choices, 5 questions | facts -> scenarios | 4 of 5 correct |
| Data Sorter | cards into bins, or order numbers | 4 cards, 2 bins -> 10 cards, 4 bins | exact placement |
| Binary Match | toggle bits | 4 bits -> 8 bits, decode and add | value equals target |
| Logic Gates | set switches to light the output | 1 gate -> 4 gates with NOT, XOR | evaluate circuit |
| Robot Maze | queue forward/left/right | 5x5 -> 9x9, repeat block, command limit | simulate, reaches exit |
| Code Blocks | order blocks to collect items | sequence -> loops and conditions | simulate target state |
| Circuit Builder | connect battery, switch, lamp | one loop -> series and parallel, 3 lamps | graph has required closed loops, no short |
| Pattern Factory | fill the missing item | one rule -> two combined rules | matches the rule; only one option fits |
| Packet Router | pick a path through routers | 4 nodes -> 12 nodes, costs, broken links | reaches target at minimum cost |
| Cyber Detective | spot phishing and weak passwords | obvious -> subtle | all risks marked, no false alarms |
| Bug Detective | select the wrong line | syntax slip -> logic and off-by-one | selected line is the injected one |
| SQL Query | assemble a query from blocks | SELECT -> WHERE, ORDER BY, COUNT | result rows equal expected rows |
| Tech Crossword | fill words from clues | 5 words -> 12 words | all letters correct |

That is 13 games. The first five districts have 2 games, 4 stations each.
Data Center has 3 games: 3 + 3 + 2 stations.

## Content
Quiz, cyber, bug and crossword content lives in `src/content/*.json`, with an
explanation per item and at least 40 quiz questions per quiz station group.
The developer reviews all content before merging. Use example domains only.
