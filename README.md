# Hogwarts After Dark

Explore Hogwarts and the surrounding Highlands on foot or by broom. The scene uses Three.js, procedural models and textures, and music synthesized in web workers. Vite builds the static site.

## Run locally

Use Node.js 22.12 or newer and a WebGL 2 browser.

    npm ci --ignore-scripts
    npm run dev

## Controls

- Choose Vigil for the short film, Tour for the full route or Broom for a first-person flight.
- Press M to travel, L to change the lighting, and B to toggle sound.
- Use WASD and drag to move and look around. Hold Shift to move faster. F switches between walking and flying. Q and E change altitude.
- Press Enter at a doorway or when an interaction appears. Space pauses playback and the bracket keys move between shots.

## Static build

    npm run build -- --base=/experiments/hogwarts-after-dark/live/ --manifest

Serve the contents of dist over HTTP at the selected base path. The application needs no API. The development time, frame count, token counts and estimated API cost are a snapshot of the build. FPS and triangle counts reflect the current view.

Three.js is distributed under the MIT license in THREE-LICENSE.txt.
