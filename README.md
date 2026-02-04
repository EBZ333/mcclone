# MCClone

A basic Minecraft clone using Three.js with first-person controls, block placement/removal, and simple terrain generation.

## Features

- First-person camera with mouse look (pointer lock)
- WASD movement with sprint (Shift) and jump (Space)
- Block placement (right-click) and removal (left-click)
- Simple procedural terrain generation with sine wave heightmap
- Basic trees scattered throughout the world
- Block types: Grass, Dirt, Stone, Wood, Leaves
- Simple physics with gravity and collision detection

## Controls

| Key | Action |
|-----|--------|
| W | Move forward |
| A | Move left |
| S | Move backward |
| D | Move right |
| Space | Jump |
| Shift | Sprint |
| Mouse | Look around |
| Left Click | Break block |
| Right Click | Place block |
| Click screen | Lock pointer (required for controls) |

## Running

Open `index.html` in a web browser.

## Tech Stack

- Three.js (r160)
- ES6 Modules
- Pointer Lock API for first-person controls
