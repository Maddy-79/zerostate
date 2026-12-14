# Ketbox by Zero State

A floating retro alien computer (the *void* menu) that boots into a space-XP desktop for learning quantum circuits.

## Files
- `index.html` markup for both the void menu and the hidden desktop (`#os`)
- `styles/void.css` menu styles; `styles/desktop.css` desktop, windows, relic theme
- `script.js` void: three.js scene, glyphs, audio, stickers, secret button
- `os.js` desktop: window manager, mini state-vector simulator, apps, Qlippy (exposes `window.OS`)
- `model.js` the 3D model as base64 (`window.KETBOX_GLB`), so it also works from `file://`
- `assets/wallpapers/wp1.jpg` normal wallpaper, `wp2.jpg` relic wallpaper

## Run
Open `index.html` (internet needed for three.js and Google Fonts), or serve the folder with any static server.

## Secrets
Click the screen to boot. Flip the box (drag) to find the back: carved word, a note, a red button. Press the orange front button to DECODE the glyphs.

## Desktop apps
Circuit Composer (H X Y Z S T, Rx/Ry/Rz with angle, CNOT up/down), State Inspector, Bloch Sphere, Transpiler (gate to hardware pulses), Measurement Lab (with predicted ticks), Experiments (guess first), and the hidden Relic. Hover anything underlined or any gate for a plain-English explanation. The taskbar "tour" button starts Qlippy's guided tour.
