# @wavelaps/trakxr-sdk

Browser AR tracking SDK by Wavelaps — **face tracking**, **image marker tracking**, **world tracking**, **combined poster + floor tracking**, and an optional zero-dependency **Three.js adapter**.

Each tracker ships as its own **isolated subpath loader**, so your app downloads only the code for the tracker you use. The compiled WebAssembly engines download automatically with your licence key.

- **Live public demos:** [trakxrdemo.wavelaps.com](https://trakxrdemo.wavelaps.com/)
- **Documentation:** [trakxrdocs.wavelaps.com](https://trakxrdocs.wavelaps.com/)
- **Licence keys & target studio:** [console.trakxr.wavelaps.com](https://console.trakxr.wavelaps.com/)

---

## Install

```bash
npm install @wavelaps/trakxr-sdk
```

| Subpath | ES module import | Script-tag CDN URL | Global |
|---|---|---|---|
| **Face tracking** | `@wavelaps/trakxr-sdk/face` | `https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.2.2/dist/trakxr-face.global.js` | `window.TrakXRFace` |
| **Marker tracking** | `@wavelaps/trakxr-sdk/marker` | `https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.2.2/dist/trakxr-marker.global.js` | `window.TrakXRMarker` |
| **World tracking** | `@wavelaps/trakxr-sdk/world` | `https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.2.2/dist/trakxr-world.global.js` | `window.TrakXRWorld` |
| **Poster + floor** | `@wavelaps/trakxr-sdk/image-world` | `https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.2.2/dist/trakxr-image-world.global.js` | `window.TrakXRImageWorld` |
| **Three.js adapter** | `@wavelaps/trakxr-sdk/three` | `https://cdn.jsdelivr.net/npm/@wavelaps/trakxr-sdk@0.2.2/dist/trakxr-three.global.js` | `window.TrakXRThree` |

> **No monolithic root entry:** importing `@wavelaps/trakxr-sdk` directly is intentionally disabled so bundlers never pull unused trackers into your app.

---

## Quick start: Marker tracking + Three.js

```js
import * as THREE from 'three'
import {createMarkerSession} from '@wavelaps/trakxr-sdk/marker'
import {attachThree} from '@wavelaps/trakxr-sdk/three'

const session = await createMarkerSession({
  apiKey: 'YOUR_API_KEY',
  canvas: document.getElementById('cam'),
  targets: [{id: 'poster', src: './targets/poster'}],
})
const {group} = attachThree(session, {THREE, target: 'poster'})
group.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshNormalMaterial()))

startButton.onclick = () => session.start()
```

---

## Quick start: World tracking

```js
import * as THREE from 'three'
import {createWorldSession} from '@wavelaps/trakxr-sdk/world'
import {attachThree} from '@wavelaps/trakxr-sdk/three'

const session = await createWorldSession({
  apiKey: 'YOUR_API_KEY',
  canvas: document.getElementById('cam'),
  lockScreen: 'This AR experience is not active on this site.',
})
const {scene} = attachThree(session, {THREE})
session.on('tracking', ({state}) => console.log('tracking:', state))

startButton.onclick = () => session.start()
```

---

## Quick start: Combined image + world tracking

```js
import {createImageWorldSession} from '@wavelaps/trakxr-sdk/image-world'

const session = await createImageWorldSession({
  apiKey: 'YOUR_API_KEY',
  canvas: document.getElementById('cam'),
  targets: [{id: 'poster', src: './targets/poster'}],
})
session.on('found', pose => console.log('found', pose.id, pose.scale))
session.on('lost', ev => console.log('lost', ev.id, ev.anchored))
startButton.onclick = () => session.start()
```

---

## Quick start: Face tracking

```js
import {createFaceSession, faceMesh, exposureGuard} from '@wavelaps/trakxr-sdk/face'

const session = await createFaceSession({
  apiKey: 'YOUR_API_KEY',
  video: document.getElementById('cam'),
  expressions: true,
  headPose: true,
  maxFaces: 1,
})

session.on('frame', res => {
  if (res.landmarks.length) {
    // res.landmarks[0]: 478 normalized points {x, y, z}
    // res.headMatrices[0]: Float32Array(16) or null
    // res.blendshapes[0].categories: 52 expression scores (0..1)
  }
})

startButton.onclick = () => session.start()
// Manual frame mode: const res = session.detect(video, performance.now())
// Cleanup: session.dispose()
```

### Face developer kit assets

Included under `@wavelaps/trakxr-sdk/assets/<file>`:

- `canonical-face.obj` — 468-vertex canonical face mesh matching `faceMesh.triangles` and `faceMesh.uvs`
- `face-uv-template.png` — 1024x1024 UV paint guide
- `face-landmark-map.svg` / `face-landmark-map.png` / `face-landmarks.json` — landmark index reference and 20 named anchor points
- `head-occluder.obj` & `head-occluder-hat.obj` — 3D head occlusion meshes for glasses and hats

---

## Loading events & error codes

Listen via `session.on(type, fn)` or `window.addEventListener('trakxr:<type>', ...)`:

- `stage`: `licence` -> `engine` -> `engine-start` -> `targets` -> `camera` -> `first-frame` -> `running`
- `progress`: `{stage: 'engine', file, loaded, total, progress, ms}`
- `ready`: `{ms}`
- `error`: `{stage, reason, message, ms}`

Error codes: `no-key`, `licence-refused`, `no-product`, `network`, `http-<status>`, `engine`, `no-target`, `camera-denied`, `no-camera`, `camera`, `motion-denied`, `unsupported`, `context-lost`, `dev-licence`, `no-mediapipe`.

---

## Support & licensing

Proprietary software by Wavelaps — see `LICENSE`. Canonical face mesh/UV kit assets are derived from MediaPipe under Apache License 2.0 — see `NOTICE` and `licenses/Apache-2.0.txt`. For commercial keys without the watermark, contact [tech@wavelaps.com](mailto:tech@wavelaps.com).
