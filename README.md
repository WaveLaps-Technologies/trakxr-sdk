# @wavelaps/trakxr-sdk

Marker tracking and world tracking for the web, on phone browsers.

Add AR to any phone browser: track printed images, or place 3D objects in the real world. No app needed. You need
a TrakXR licence key, which works only on the sites and features it was issued for.

```sh
npm install @wavelaps/trakxr-sdk
```

Or one script tag, no build step - the same SDK as a global (`window.TrakXR`, everything in one file):

```html
<script src="https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk/dist/trakxr.global.js"></script>
<script>
TrakXR.init({apiKey: 'trx-0123456789abcdef0123456789abcdef', product: 'world'}).then(async trakxr => {
  const SLAM = await trakxr.slam()
})
</script>
```

A whole page with just the script tag: `examples/script-tag.html` in this package.

The page must be served over https (the camera needs it). three.js, your models and your scene are your page's own.

## Start

```html
<script type="module">
import {TrakXR} from '@wavelaps/trakxr-sdk'

const trakxr = await TrakXR.init({
  apiKey: 'trx-0123456789abcdef0123456789abcdef',   // your key, written in your code
  product: 'world',                                // or 'marker'
  lockScreen: 'This demo has been switched off',   // shown over the page while the licence is locked
})
const SLAM = await trakxr.slam()                   // also window.SLAM, and 'slamloaded' fires on window
</script>
```

`SLAM` is the camera pipeline: add modules (`SLAM.FullWindowCanvas`, `SLAM.GlTextureRenderer`, `SLAM.Threejs`,
`SLAM.WorldTracking` and your own `{name, onStart, onUpdate, ...}`), then `SLAM.run({canvas})` from a tap.

## World tracking

```js
SLAM.addCameraPipelineModules([
  SLAM.FullWindowCanvas.pipelineModule(),
  SLAM.GlTextureRenderer.pipelineModule(),
  SLAM.Threejs.pipelineModule(),          // needs window.THREE
  SLAM.WorldTracking.pipelineModule(),
  {name: 'my-scene', onStart: () => { const {scene, camera} = SLAM.Threejs.xrScene() /* add your content */ },
   onUpdate: ({processCpuResult}) => { /* processCpuResult.reality.trackingStatus: NORMAL once the floor is found */ }},
])
SLAM.run({canvas: document.getElementById('cam')})
// Tap to place: SLAM.WorldTracking.hitTest(x, y) with x, y 0..1 from the top left -> {type, position, normal, distance}
```

World units: the floor is y = 0 and the camera starts 2 units above it. `SLAM.WorldTracking.reset()` starts over;
`SLAM.WorldTracking.setCameraStart({origin, facing})` sets where the camera starts in your scene. This release tracks
the floor only (table tops and other surfaces come later). The 0.1.0 names `SLAM.XrController`, `recenter()` and
`updateCameraProjectionMatrix()` still work.

## Marker tracking

```js
const tracker = await trakxr.loadMarker()                  // the marker engine, attached to the licence
tracker.addTarget('poster', trakxr.MarkerAlign.unstretch(mktBytes, picW, picH).bytes)
const align = trakxr.MarkerAlign.create(tracker, 'poster', '/targets/')   // loads /targets/poster_luminance.jpg
await align.loadTemplate()
window.__slamRec = true                                    // SLAM hands out one feature record per picture
// in a pipeline module's onUpdate(args): const hits = align.locate(record, args); hits.find(h => h.shown).pose
```

A hit's `pose` is the target in the camera frame, 4x4 row major (x right, y up, z forward; one unit = the target's
height).

## Image and world tracking together

One camera, both trackers: a printed picture gets a place in the world, and content stays there when the picture
leaves the view. Needs a key with both marker and world, and one image target per page for now.

```js
const trakxr = await TrakXR.init({apiKey: 'YOUR_API_KEY', product: 'world'})
const poster = await trakxr.imageTarget({
  path: './image-targets/', target: 'poster',     // poster.mkt, poster_luminance.jpg, poster.json
  onUpdate: e => {                                // content is a three.js group in the scene
    content.visible = true
    content.position.copy(e.position)
    content.quaternion.copy(e.rotation)
    content.scale.setScalar(e.scale)              // 1 unit inside = one picture height
  },
  onLost: e => { if (!e.anchored) content.visible = false },
})
const SLAM = await trakxr.slam()
SLAM.addCameraPipelineModules([/* canvas, texture, three.js, */ SLAM.WorldTracking.pipelineModule(), poster.pipelineModule(), myScene])
SLAM.run({canvas})
```

## Loading events

Tell your users what is happening between page open and AR running, so Start never looks dead. Every event is
given to `trakxr.on(type, fn)` and also fired on `window` as `trakxr:<type>` (listen there to see the events from
before `init()` resolves, such as the key check). Each detail has `ms`, the time since `init()` was called.

| Event | Detail | When |
| --- | --- | --- |
| `stage` | `{stage}` | each step, in order: `licence` (key check), `engine` (engine download), `engine-start`, `targets` (image target files, `imageTarget()`), `camera` (motion and camera access, from `SLAM.run`), `first-frame`, `running` |
| `progress` | `{file, loaded, total, progress}` | engine download bytes; `total` and `progress` (0..1) are `null` while the size is not known |
| `ready` | `{}` | the first camera frame went through tracking: AR is running |
| `error` | `{stage, reason, message}` | `reason`: `no-key`, `licence-refused`, `network`, `http-<n>`, `no-product`, `engine`, `no-target`, `camera-denied`, `no-camera`, `camera`, `motion-denied`, `unsupported`, `context-lost` |

Your own pipeline module also gets `onCameraStatusChange({status})` with `status` one of `requesting` (asking for
the camera), `hasStream` (the camera opened), `hasVideo` (its first picture is in: the `first-frame` stage) and
`failed` (with `reason`: `DENY_CAMERA`, `NO_CAMERA` or `UNSPECIFIED`). `onStart` runs once the first picture is in
and the canvas is set up; `ready` comes one frame later, when tracking has run on it.

The key check is tried 3 times (2 s apart) on a network error before `error` fires, so a short drop is not a failure.
Without `lockScreen`, `init()` rejects when no token comes (`code`: `refused`, `network`, `http <n>`); with it, `init()`
resolves and the SDK keeps asking every 15 s. A refused key locks the page, and a key switched on again unlocks it.
No connection (`network`, `http <n>`) shows a small "No connection" note with Retry instead, and the page stays usable.

A start never ends in silence: if `SLAM.run` throws, or the camera opened but no frame went through tracking 20 s later,
`error` fires (with the reason, `engine` for the second).

`trakxr.loading()` says where loading is now: `{stage, ready, error, ms}`. A failed engine download is tried 3
times, then gives `error` with `network`; after any error, a reload (or a new `SLAM.run` for camera errors) is your
Retry.

A loader for a three.js page: the engine and your models in one bar, Start enabled when both are in, the loader up
until AR runs. Call `SLAM.run` straight from the tap, with nothing awaited before it, so iPhone Safari asks for the
camera and motion sensors.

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
start.onclick = () => SLAM.run({canvas})          // the camera is asked for inside the tap
retry.onclick = () => location.reload()
```

## Licence

`trakxr.status()` says whether tracking is locked (`locked`) and the engines' states; `trakxr.onLock(fn)` tells you
when that changes. A key that is switched off locks the page within the life of its last token (at most 3 minutes);
switched on again, the page unlocks within about 15 seconds. Without a valid token the engines find nothing.
See LICENSE.
