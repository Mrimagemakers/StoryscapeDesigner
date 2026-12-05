# Hologram Studio

Hologram Studio makes content for the 3D holographic LED fan and exports the `.bin` file the fan plays.
Open it from **Hologram Studio** in the sidebar (or go to `/hologram-studio`).

## What it makes

- **Character / 3D model**: PenGame characters, products and client models (`.glb`, `.obj`, `.stl`). The picker lists the app's 3D Library, so characters uploaded there show up here, and models added from the studio are saved to the 3D Library. `.stl` files, and uploads made while offline, are kept on that device instead. Rigged `.glb` characters keep their animations; pick one and press *Match loop length to the animation* for a seamless loop.
- **Logo / image**: a floating cut-out (keeps PNG transparency) or a spinning coin.
- **3D text**, **shapes**, and a **test pattern** for calibration.
- **Brand ad builder**: brand name, tagline, call to action, colours, logo and a spotlight model become a three-scene ad (logo reveal, spotlight, call to action). Scenes can be edited, reordered, copied and removed.

## Converting videos, GIFs and pictures

The **Convert** tab turns media into a fan file:

- Add videos (.mp4, .webm, .mov), animated GIFs or WebP, pictures, and existing `.bin` files. Several clips play one after another in one `.bin`, so this also joins fan files into a playlist.
- For each clip: fit (whole picture inside the circle, or fill it), zoom, position, rotation, spin, speed, start and end times, and background removal (dark, white, green screen or any colour).
- Animated GIFs need Chrome or Edge. Videos need a format the browser plays (H.264 .mp4 or .webm).

## Picture quality

The fan shows 112 LEDs × 455 lines per turn with 64 levels per colour; that is fixed by the hardware. The studio gets the most out of it:

- 3D is rendered at 896 × 896 (about 8 pixels per LED at the rim).
- **High** quality averages 16 samples across each LED's wedge in linear light, so edges are smooth and don't shimmer as the blade turns.
- Colours are reduced to 64 levels with ordered dithering that shifts every frame, so gradients don't band.
- **Colour boost** keeps colours vivid on the LEDs; **Black cut-off** removes faint haze.

**Fast** quality skips the averaging and dithering for quicker exports.

## Getting it onto the fan

1. Export the **Test pattern** once and play it. TOP should be at the top, the R readable, red left, blue right, green bottom. If not, use *Fan calibration* (saved on the device).
2. Build the hologram, then **Export fan file (.bin)** and copy it to the fan's memory card or send it with the fan's app.
3. **Record preview video** gives a client a proof to approve. **Open a .bin** plays any existing fan file.
4. **View in VR / AR** opens a Three.js showroom with the hologram on a virtual fan. Drag to walk around it; on a Meta Quest press Enter VR, and on an AR phone or headset press Enter AR to stand the fan in your real space.

## File format

Worked out from the sample files that came with the fan and checked byte for byte against them
(see `src/hologram/fanFormat.js`): a 4096-byte header, then frames of 114,688 bytes. Each frame is
455 angular lines × 112 LEDs, 6 bit-planes per colour (64 levels), wired Blue-Green-Red, LED 0 at the rim.
Files from other fan models (for example `Cola.bin`) use a different or encrypted format and are not supported.
