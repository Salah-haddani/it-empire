# Tech City: art, map and assets
Replaces the "Sky Kingdom" theme in ART.md. The performance budget, CC0 rule and
feedback rules in ART.md still apply.

## Look
A bright, modern, friendly tech city at golden hour. Roads, pavements, towers,
houses, factories, small parks. Warm light, cyan tech glow (#35f2e0).

## Packs in assets-src/ (all CC0)
| Pack | Use |
|---|---|
| city-kit-roads | streets, crossings, lamps |
| city-kit-commercial | downtown towers, shops |
| city-kit-suburban | houses, fences, player district |
| city-kit-industrial, factory | factory district, machines |
| space | rocket and tech structures |
| train | futuristic train invention |
| car | traffic |
| kenney-nature, kaykit-forest | parks only, sparingly |
| kaykit-adventurers, KayKit_Character_Animations | player character and animations |
Never guess a filename: list the folder first. Copy only used files to public/models/.

## Map
- 160 x 160 cells, split in chunks of 16 x 16. Generated in `src/game/city/` from a
  fixed seed, so every player gets the same city. No Three.js in the generator.
- Road grid with blocks between, a river with bridges, a central plaza (spawn).
- Cell types: road, pavement, lot (buildable), park, water, bridge, blocked.

| District | Level | Games | Look |
|---|---|---|---|
| Downtown | beginner | Quiz, Data Sorter | towers, plaza |
| Tech Park | beginner | Binary Match, Logic Gates | glass offices, lawns |
| Factory Zone | intermediate | Robot Maze, Code Blocks | factories, conveyors |
| Power Quarter | intermediate | Circuit Builder, Pattern Factory | industry, pylons |
| Network Harbor | advanced | Packet Router, Cyber Detective | water, antennas |
| Data Center | advanced | Bug Detective, SQL Query, Crossword | dark halls, glow |

8 stations per district (48 total), harder the farther you go inside it. A district
opens when 5 stations of the previous one are solved. Also one Home district
(suburban, buildable lots) next to the plaza, with no stations.
