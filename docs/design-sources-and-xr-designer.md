# Design Sources and the WebXR Designer

## Design Sources (`/design-sources`)

Everything imported here goes into the **3D Library**, so the Scene Builder, Hologram Studio and the WebXR Designer can use it.

| Source | How it connects | Setup |
| --- | --- | --- |
| **Meshy AI** | Backend function `meshy` calls the Meshy API to turn text or a picture into a textured `.glb`, then saves it to the 3D Library (tag `meshy`). | Add the secret `MESHY_API_KEY` in Base44 (app Settings → Secrets). Admins only, because it spends Meshy credits. |
| **Canva** | Backend function `canva` uses Canva Connect: sign in once, browse designs, export as transparent PNG or MP4, save to the 3D Library (tag `canva`). | 1. Create an integration at canva.com/developers/integrations. 2. Turn on scopes `design:meta:read` and `design:content:read`. 3. Add the redirect URL `https://<your app address>/design-sources`. 4. Add secrets `CANVA_CLIENT_ID` and `CANVA_CLIENT_SECRET`. 5. Press **Connect Canva** on the page. Admins only. |
| **Envato Elements** | No public API exists for Elements, so the tab searches Elements and imports the files you download (tag `envato-elements`, plus the license note). | None. |
| **Fab** | Epic has no public download API for Fab, so the tab searches Fab and imports downloaded `.glb` / `.fbx` / `.obj` files (tag `fab`, plus the license note). | None. |

The Canva sign-in is stored in the `IntegrationToken` entity, readable only by admins and the backend.

## WebXR Designer (`/xr-designer`)

Build 3D/VR **websites**, **games** and **interactive apps** from templates (showroom, gallery, collect-the-gems, target practice, quiz trail, product viewer, trade-show booth) or a blank space.

- Add 3D Library models (including animated characters), picture frames, video screens, images, text, neon signs and banners; building pieces (walls, columns, arches, stages, pedestals, counters, bookshelves, benches, rugs, plants and trees); portals and links, buttons, info points, collectibles, targets, quiz answers; spotlights and glow lights.
- Settings: gradient sky with horizon colour, floor styles (polished, wood, tiles, concrete, grass, sand) and real-time shadows.
- Templates look finished before you add anything: models show a sample sculpture and frames show generated artwork until you choose your own. Swap them for your Meshy, Envato, Fab or exported Unity models from the 3D Library.
- Click to select; **W** move, **E** turn, **R** resize, **Delete** removes.
- Each object can open a web link, show information, move the visitor somewhere, or count toward the game (collect, hit, answer).
- **Play** tests it with mouse and keyboard or touch (drag to look, WASD or tap the floor to move).
- **Export** downloads one self-contained `.html` file that works on any web host. It plays on computers and phones, in VR on Meta Quest (Enter VR, point and pull the trigger), and in AR, where the scene appears at tabletop size.
- **Publish** uploads that page to Base44 file storage and saves the link on the experience.

Designs are saved in the `XRExperience` entity; each person sees only their own.

The player (`src/xrdesigner/runtime.js`) is embedded unchanged in exported pages, so it may only import from `three` and `three/examples/jsm/…`.
