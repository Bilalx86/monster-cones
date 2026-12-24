# Monster Cones

A 3D first-person phone game. You are locked in a warehouse with 100,000 grams and the door opens when it is all smoked. A full game takes about 5 hours.

It is plain HTML and JavaScript with three.js, and has no build step. Serve this folder with any static web server and open `index.html`.

| File | What it holds |
| --- | --- |
| `js/econ.js` | All balance: cone sizes, prices, tolerances, crew. Run `ECON.simulate()` in the console to estimate the game length. |
| `js/bongs.js` | The 50 bongs |
| `js/world.js` | Warehouse, weed pile, fridge, crew, smoke |
| `js/hands.js` | First-person hands and animations |
| `js/sound.js` | Sound effects |
| `js/main.js` | Controls, upgrade computer, saving, game loop |
| `sw.js`, `manifest.webmanifest` | Home screen install and offline play |

Saves live in the browser on each device. Menu > Move your save copies one to another address or device.