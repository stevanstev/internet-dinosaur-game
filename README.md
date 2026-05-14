# Internet Dinosaur Game

A browser-based dinosaur runner game built with vanilla HTML, CSS, and JavaScript — no dependencies or frameworks.

## Play

Open `index.html` directly in a browser, or serve locally:

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

## Controls

| Action | Keys |
|--------|------|
| Jump | `Space` / `↑` / Tap |
| Duck | `↓` |
| Fast-fall | `↓` while airborne |

## Features

- Procedurally generated cacti (4 variants) and birds
- Speed ramps up over time
- High score tracked per session
- Frame-rate independent physics (dt-scaled)
- Fully drawn with Canvas 2D API — no images

## Project Structure

```
index.html   — canvas, overlay, scoreboard
style.css    — layout and overlay visibility
game.js      — all game logic
```
