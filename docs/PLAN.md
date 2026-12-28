# Roadmap

| Phase | Goal | Tickets |
|---|---|---|
| 0 Walk | Map, character, click to move, online | T-001 move, T-002 deploy, T-003 PWA |
| 1 World | Grid map, obstacles, pathfinding, camera controls | T-004 to T-006 |
| 2 Learn | Stations, quiz, info cards, coins, local save | T-007 to T-010 |
| 3 Build | Place, remove, name IT boxes and walls; shop and skins | T-011 to T-014 |
| 4 Look | Low-poly models, animations, sound | later |
| 5 Online | Accounts, server-side coins, see other players, challenges | later |

## Decisions
- Start with simple shapes; low-poly art comes after the gameplay works.
- Game logic is separate from rendering, so a server can reuse it later.
- The map is a grid: easier building, saving and pathfinding.
- Hosting: Cloudflare free plan. Multiplayer later: Workers + Durable Objects.
- Coins must be checked by the server once multiplayer exists (anti-cheat).

## Definition of done
Acceptance criteria pass, build and tests pass, I tested it, I read the diff,
committed with the ticket id, ticket marked Done.
