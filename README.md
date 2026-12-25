# @wavelaps/trakxr-sdk

Add augmented reality (AR) to mobile web pages — no app install needed. Recognize printed posters and cards (**marker tracking**), or let users tap the floor to place 3D objects (**world tracking**), right in the phone's browser.

- **Docs:** [trakxrdocs.wavelaps.com](https://trakxrdocs.wavelaps.com)
- **Get an API key & build targets:** [console.trakxr.wavelaps.com](https://console.trakxr.wavelaps.com)
- **Public build files:** [github.com/WaveLaps-Technologies/trakxr-sdk](https://github.com/WaveLaps-Technologies/trakxr-sdk)
- **Support / commercial licence:** [tech@wavelaps.com](mailto:tech@wavelaps.com)

## Install

```sh
npm install @wavelaps/trakxr-sdk
```

Or drop one self-contained **script tag** into plain HTML (no npm or build step — creates `window.TrakXR`):

```html
<script src="https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.1.6/dist/trakxr.global.js"></script>
<script>
TrakXR.init({apiKey: 'YOUR_API_KEY', product: 'world'}).then(async trakxr => {
  const SLAM = await trakxr.slam()
})
</script>
```

A complete working script-tag page is included at `examples/script-tag.html`.

Your page must be served over **HTTPS** (phone browsers require HTTPS for camera access; `http://localhost` works for desktop testing). You bring your own 3D library (three.js, A-Frame, Babylon.js, or Unity WebGL) and 3D models.

## Start

```html
<script type="module">
import {TrakXR} from '@wavelaps/trakxr-sdk'

const trakxr = await TrakXR.init({
  apiKey: 'YOUR_API_KEY',                          // approved for your website's domain (keep in code, not the URL)
  product: 'world',                                // 'world' (floor) or 'marker' (printed images)
  lockScreen: 'This demo has been switched off',   // optional full-screen message if your key is disabled
})
// SLAM is the camera & tracking engine (also set on window.SLAM, and fires 'slamloaded')
const SLAM = await trakxr.slam()
</script>
```

Add **pipeline modules** (small plug-in objects with `onStart` / `onUpdate` hooks) to `SLAM`, then call `SLAM.run({canvas})` directly inside a user button tap.

## World tracking (floor)

Find the floor and let users tap to place 3D objects in the real room:

```js
SLAM.addCameraPipelineModules([
  SLAM.FullWindowCanvas.pipelineModule(),   // fills the entire browser window with the canvas
  SLAM.GlTextureRenderer.pipelineModule(),  // draws the live camera video behind your 3D scene
  SLAM.Threejs.pipelineModule(),            // syncs your window.THREE scene and camera to phone motion
  SLAM.WorldTracking.pipelineModule(),      // finds and tracks the floor
  {
    name: 'my-scene',
    onStart: () => { const {scene, camera} = SLAM.Threejs.xrScene() /* add your 3D models */ },
    onUpdate: ({processCpuResult}) => {
      // trackingStatus is 'NORMAL' once the floor is locked on ('LIMITED' / 'NOT_AVAILABLE' while searching or lost)
    },
  },
])
SLAM.run({canvas: document.getElementById('cam')})

// Tap to place: hitTest shoots a ray from screen x, y (0..1 from top-left) onto the floor
// Returns {type, position, normal, distance} or null when tracking isn't ready
const hit = SLAM.WorldTracking.hitTest(0.5, 0.5)
```

World units: the floor is at `y = 0` and the camera starts `2` units above it. Use `SLAM.WorldTracking.reset()` to start over, `SLAM.WorldTracking.setCameraStart({origin, facing, cam})` to set the start pose and clip planes, and `SLAM.WorldTracking.configure({disableWorldTracking, leftHandedAxes, mirroredDisplay})` for setup options. Pass `cameraConfig: {direction: 'back'}` (default), `allowedDevices`, `ownRunLoop`, or `verbose` to `SLAM.run(...)`. World tracking requires the back camera on a phone or tablet unless `disableWorldTracking: true`.

Release `0.1.6` tracks the floor only (table tops, saved room maps / VPS, and face tracking are not in `0.1.6` yet — face tracking is approved for the upcoming release line). Older names `SLAM.XrController`, `recenter()`, and `updateCameraProjectionMatrix()` still work as aliases.

On phones, TrakXR picks the main 1× back camera automatically (avoiding multi-lens ultra-wide auto-switch on iPhone) and falls back cleanly on desktop webcams. Full camera/intrinsics notes, lifecycle hooks, and limits: [API reference](https://trakxrdocs.wavelaps.com/api-reference.html).

## Marker tracking (printed poster)

Generate target files from your poster image in the [TrakXR Console](https://console.trakxr.wavelaps.com): `poster.mkt` (visual landmarks), `poster_luminance.jpg` (grayscale alignment image), and `poster.json` (dimensions/rotation info).

```js
const tracker = await trakxr.loadMarker()
// Adjust .mkt bytes to match the real aspect ratio of your poster picture
tracker.addTarget('poster', trakxr.MarkerAlign.unstretch(mktBytes, picW, picH).bytes)
// Load poster_luminance.jpg to tighten the 3D overlay onto the printed image
const align = trakxr.MarkerAlign.create(tracker, 'poster', '/targets/')
await align.loadTemplate()
// Temporary hook required for standalone marker tracking: shares per-frame image features with align.locate()
window.__slamRec = true
window.__slamRecChunks = []
// In your pipeline module's onUpdate(args):
// const hits = align.locate(record, args); hits.find(h => h.shown).pose
```

Each hit's `pose` is the poster's position and rotation relative to the camera as a **4×4 row-major matrix** (16 numbers: X right, Y up, Z forward; `1` unit = poster height).

## Image and world tracking together

Track a printed poster **and** keep its 3D content locked in place even after the poster leaves the camera view. Requires a key with both `marker` and `world` enabled (one image target per page for now). No `window.__slamRec` setup is needed here.

```js
const trakxr = await TrakXR.init({apiKey: 'YOUR_API_KEY', product: 'world'})
const poster = await trakxr.imageTarget({
  path: './image-targets/', target: 'poster',     // loads poster.mkt, poster_luminance.jpg, poster.json
  onUpdate: e => {                                // content is a three.js group in your scene
    content.visible = true
    content.position.copy(e.position)
    content.quaternion.copy(e.rotation)
    content.scale.setScalar(e.scale)              // 1 unit inside = one poster height
  },
  onLost: e => { if (!e.anchored) content.visible = false }, // stays visible once real-world scale is measured
})
const SLAM = await trakxr.slam()
SLAM.addCameraPipelineModules([/* canvas, texture, three.js, */ SLAM.WorldTracking.pipelineModule(), poster.pipelineModule(), myScene])
SLAM.run({canvas})
```

## Loading events (0.1.5+)

Show a progress bar and status text between page open and AR starting. Events fire on `trakxr.on(type, fn)` and on `window` as `trakxr:<type>` (listen on `window` to catch events before `init()` resolves). Every detail includes `ms` (time since `init()`).

| Event | Detail | Plain-English meaning |
| --- | --- | --- |
| `stage` | `{stage, ms}` | Current step: `licence` (key check), `engine` (WASM download), `engine-start`, `targets`, `camera`, `first-frame`, `running` |
| `progress` | `{file, loaded, total, progress, ms}` | Engine download progress (`progress` is `0..1`, or `null` until file size is known) |
| `ready` | `{ms}` | First camera frame finished tracking — AR is live, hide your loader here |
| `error` | `{stage, reason, message, ms}` | Failure reason (`no-key`, `licence-refused`, `network`, `http-<n>`, `no-product`, `engine`, `no-target`, `camera-denied`, `no-camera`, `camera`, `motion-denied`, `unsupported`, `context-lost`) |

Key checks and engine downloads retry 3 times (2 s apart) on brief network drops. Call `trakxr.loading()` anytime to see `{stage, ready, error, ms}`. Always call `SLAM.run({canvas})` directly inside the button tap (no `await` beforehand) so iPhone Safari prompts for camera and motion sensors properly.

```js
const bar = document.getElementById('bar'), start = document.getElementById('start'), text = document.getElementById('text')
let engine = 0, models = 0
const show = () => { bar.style.width = Math.round(100 * (0.6 * engine + 0.4 * models)) + '%' }
addEventListener('trakxr:progress', e => { if (e.detail.progress !== null) { engine = e.detail.progress; show() } })
addEventListener('trakxr:stage', e => { text.textContent = {camera: 'Allow the camera', 'first-frame': 'Starting…'}[e.detail.stage] || 'Loading…' })
addEventListener('trakxr:error', e => { text.textContent = 'Could not start (' + e.detail.reason + ')'; retry.hidden = false })
addEventListener('trakxr:ready', () => { loader.hidden = true })

const manager = new THREE.LoadingManager()
manager.onProgress = (url, done, total) => { models = done / total; show() }
const gltf = new GLTFLoader(manager)

const trakxr = await TrakXR.init({apiKey: 'YOUR_API_KEY', product: 'world'})
const [SLAM, fox] = await Promise.all([trakxr.slam(), gltf.loadAsync('fox.glb')])
SLAM.addCameraPipelineModules([/* canvas, texture, three.js, world tracking, your scene */])
start.disabled = false
start.onclick = () => SLAM.run({canvas})          // must run straight inside the tap
retry.onclick = () => location.reload()
```

## Key terms

| Term | Plain-English meaning |
| --- | --- |
| **SLAM** | Camera engine that watches video and motion sensors to track phone movement and sync your 3D scene. |
| **World tracking vs marker tracking** | **World tracking** detects the floor with no printed image. **Marker tracking** recognizes a specific printed poster or card (**image target**). |
| **Pipeline module** | Small JS object (`{name, onStart, onUpdate, ...}`) plugged into `SLAM.addCameraPipelineModules([...])`. |
| **`FullWindowCanvas` / `GlTextureRenderer`** | Built-in modules that stretch the canvas to fill the screen and draw the live camera feed behind your 3D scene. |
| **`hitTest` & `normal`** | `hitTest(x, y)` finds where a screen tap hits the floor (`{type, position, normal, distance}`). `normal` is the arrow pointing straight out of that surface (straight up `{0, 1, 0}` on a flat floor). |
| **`trackingStatus`** | `'NORMAL'` (floor locked on), `'LIMITED'` (still scanning), or `'NOT_AVAILABLE'` (lost). |
| **`pose` / 4×4 row-major** | Object position + rotation packed into 16 numbers in row-by-row order. |
| **`.mkt` / `mktBytes` / `MarkerAlign.unstretch`** | Target landmark file, its raw bytes in memory, and the helper that fixes its aspect ratio to match the real poster shape. |
| **`_luminance.jpg` / `poster.json`** | Grayscale reference copy of the poster (for tight alignment) and metadata file (dimensions/rotation). |
| **`window.__slamRec` / feature record** | Per-frame visual spot summary. Temporary global hook needed only for standalone `loadMarker()` tracking (`imageTarget()` sets it automatically). |
| **`anchored`** | In `imageTarget()`, turns `true` once phone movement measures real-world size so content stays put when the poster leaves view. |
| **`reset()` / `recenter()` / `setCameraStart()`** | `reset()` (alias `recenter()`) restarts tracking to the start spot; `setCameraStart()` sets where the camera begins in your scene. |
| **`apiKey` & allowed domains** | Ties your app to approved website hostnames and features (`marker`, `world`, or both). |
| **`lockScreen`** | Optional full-screen message shown when a key is refused or disabled. Offline drops show a small “No connection” bar with Retry instead. |
| **WASM (WebAssembly)** | Fast compiled tracking code downloaded securely after your key is verified. |

Full glossary: [trakxrdocs.wavelaps.com/glossary.html](https://trakxrdocs.wavelaps.com/glossary.html).

## Licence & starters

- Demo keys display a small “Powered by TrakXR” watermark. Email [tech@wavelaps.com](mailto:tech@wavelaps.com?subject=TrakXR%20commercial%20licence) with your domain for a commercial key.
- `trakxr.status()` reports `{locked, state, products, lastError}`; `trakxr.onLock(fn)` notifies on changes. A disabled key locks within 3 minutes and unlocks within ~15 seconds once re-enabled.
- Starter repos: [three.js](https://github.com/WaveLaps-Technologies/trakxr-samples) · [A-Frame](https://github.com/WaveLaps-Technologies/trakxr-aframe) · [Babylon.js](https://github.com/WaveLaps-Technologies/trakxr-babylon) · [Unity WebGL](https://github.com/WaveLaps-Technologies/trakxr-unity)

See `LICENSE`.
