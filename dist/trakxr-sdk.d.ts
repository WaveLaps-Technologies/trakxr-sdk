// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
export interface InitOptions {
  /** Your TrakXR key. Write it in your code; it works only on the hosts and products it was issued for. */
  apiKey: string
  /** Licence server; the production server when left out. */
  server?: string
  /** 'marker' or 'world': which engines this page runs (default: what the key allows, world first). */
  product?: 'marker' | 'world'
  /** A sentence shown over the whole page while the licence is refused; no connection shows a small note with Retry
   *  instead. Without it, init fails when no token comes. */
  lockScreen?: string
  /** false: this page runs no tracking (only the licence); no engine is downloaded. */
  slam?: boolean
  /** Also set window.SLAM and fire 'slamloaded' on window once SLAM is ready, as the slam.js script tag does (default true). */
  slamGlobal?: boolean
}

/** A camera pipeline module: onStart, onUpdate({processCpuResult}), onCameraStatusChange, onException, ... */
export type PipelineModule = {name: string, [hook: string]: unknown}

/** Where a point on the view lands in the world (WorldTracking.hitTest). */
export interface WorldHit {
  /** 'ground': the floor plane y = 0. 'surface', 'edge', 'point': a part of the map (not part of the first release:
   *  treat them like the floor). */
  type: 'ground' | 'surface' | 'edge' | 'point'
  position: {x: number, y: number, z: number}
  normal: {x: number, y: number, z: number}
  /** From the camera, world units. */
  distance: number
  confidence: number
  mapId: number
}

/** World tracking (floor): SLAM.WorldTracking. */
export interface WorldTracking {
  /** The camera pipeline module. Its frame result is processCpuResult.reality: trackingStatus 'NORMAL' while the floor
   *  is tracked, 'LIMITED' or 'NOT_AVAILABLE' (lost) otherwise, with trackingReason. */
  pipelineModule(): PipelineModule
  /** Where a point at x, y (0..1 from the top left of the view) lands on the floor; null while not tracking. */
  hitTest(x: number, y: number): WorldHit | null
  /** Start over: the camera goes back to its start place (the Reset button of the demos). */
  reset(): void
  /** The camera's start place in your scene (default: 2 units above the floor at the origin). */
  setCameraStart(start: {origin?: {x: number, y: number, z: number}, facing?: {x: number, y: number, z: number, w: number}}): void
  configure(options: object): void
  /** @deprecated Use reset(). */
  recenter(): void
  /** @deprecated Use setCameraStart(). */
  updateCameraProjectionMatrix(start: {origin?: {x: number, y: number, z: number}, facing?: {x: number, y: number, z: number, w: number}}): void
  [k: string]: any
}

/** The SLAM API (the same as window.SLAM of the demo pages' slam.js). */
export interface Slam {
  version(): string
  run(o: {canvas: HTMLCanvasElement, allowedDevices?: string, [k: string]: unknown}): void
  stop(): void
  pause(): void
  resume(): void
  addCameraPipelineModule(m: PipelineModule): void
  addCameraPipelineModules(m: PipelineModule[]): void
  removeCameraPipelineModule(name: string): void
  clearCameraPipelineModules(): void
  loadChunk(name: 'slam'): Promise<void>
  /** World tracking: pipelineModule(), hitTest(x, y), reset(), setCameraStart({origin, facing}). Set by loadChunk('slam')
   *  (trakxr.slam() resolves after it). */
  WorldTracking: WorldTracking
  /** @deprecated Use WorldTracking (the same object). */
  XrController: WorldTracking
  GlTextureRenderer: {pipelineModule(): PipelineModule}
  FullWindowCanvas: {pipelineModule(): PipelineModule}
  /** three.js scene and camera driven by the tracker (needs window.THREE): pipelineModule(), xrScene(). */
  Threejs: {pipelineModule(): PipelineModule, xrScene(): {scene: any, camera: any, renderer: any}}
  [k: string]: any
}

/** The marker tracker. locate(record) gives the hits of one SLAM feature record. */
export interface MarkerTracker {
  addTarget(name: string, mkt: Uint8Array): number
  locate(record: Uint8Array, grab?: (roi: number[]) => unknown): any[]
  keypoints(): number
  refineScore(): number
  refined: number
  lastGrabMs: number
  lastAlignMs: number
  [k: string]: any
}

export interface LicenceStatus {
  /** Worst engine state: 0 no token, 1 ok, 2 grace, 3 expired, 4 bad token, 5 wrong host, 7 wrong product. */
  state: number
  locked: boolean
  answered: boolean
  attached: number
  states: number[]
  renewals: number
  products: number | null
  lastError: string | null
  sinceTokenS: number | null
}

/** An image target's place in the world, as given to onFound / onUpdate / onLost. */
export interface ImageEvent {
  name: string
  /** The picture is in the camera view now. false: the place is remembered. */
  seen: boolean
  /** The size in the world is measured (the phone has moved a little), so the place can be remembered. */
  anchored: boolean
  /** For a content group: the picture lies in its x-y plane, width x height around (0, 0), +z out of the picture.
   *  Missing in onLost when nothing is remembered: hide the content. */
  position?: {x: number, y: number, z: number}
  rotation?: {x: number, y: number, z: number, w: number}
  /** World units per picture height. */
  scale?: number
  width?: number
  height?: number
  /** Time the image tracker took on this frame, milliseconds. */
  ms?: number
}

export interface ImageTargetOptions {
  /** Folder with <target>.mkt, <target>_luminance.jpg and <target>.json (default './'). */
  path?: string
  target: string
  onFound?: (e: ImageEvent) => void
  onUpdate?: (e: ImageEvent) => void
  onLost?: (e: ImageEvent) => void
}

/** Loading stages, in order (README "Loading events"). */
export type LoadingStage = 'licence' | 'engine' | 'engine-start' | 'targets' | 'camera' | 'first-frame' | 'running'
export type LoadingErrorReason = 'no-key' | 'licence-refused' | 'network' | `http-${number}` | 'no-product' | 'engine' |
  'no-target' | 'camera-denied' | 'no-camera' | 'camera' | 'motion-denied' | 'unsupported' | 'context-lost'
export interface LoadingEvents {
  stage: {stage: LoadingStage, ms: number}
  /** Engine download bytes; total and progress (0..1) are null while the size is not known. */
  progress: {stage: 'engine', file: string, loaded: number, total: number | null, progress: number | null, ms: number}
  /** The first camera frame went through tracking: AR is running. */
  ready: {ms: number}
  error: {stage: LoadingStage | null, reason: LoadingErrorReason, message: string, ms: number}
}

export interface TrakXRInstance {
  /** Loading events; returns a function that stops listening. Also fired on window as 'trakxr:<type>'. */
  on<T extends keyof LoadingEvents>(type: T, f: (e: LoadingEvents[T]) => void): () => void
  /** Where loading is now. */
  loading(): {stage: LoadingStage | null, ready: boolean, error: LoadingEvents['error'] | null, ms: number}
  /** An image target together with world tracking (world product, key with marker too). One per page for now. */
  imageTarget(o: ImageTargetOptions): Promise<{width: number, height: number, pipelineModule(): PipelineModule, reset(): void}>
  SLAM: Slam
  /** Resolves when SLAM's tracking Wasm is loaded (window.SLAM is set then). */
  slam(): Promise<Slam>
  /** The marker tracker (its Wasm downloaded with the token), attached to the licence. */
  loadMarker(): Promise<MarkerTracker>
  /** Image alignment: unstretch(mkt, w, h), create(tracker, name, dir) -> {loadTemplate, setVideo, locate, stats}. */
  MarkerAlign: any
  /** The bytes of an engine file as downloaded from the licence server. */
  wasm(name: string): Promise<Uint8Array>
  attach(engine: {licence(token: string, host: string, flags: number): number}): void
  status(): LicenceStatus
  isLocked(): boolean
  onLock(f: (locked: boolean) => void): void
  close(): void
}

export declare const TrakXR: {
  init(options: InitOptions): Promise<TrakXRInstance>
}
export default TrakXR

declare global {
  interface WindowEventMap {
    'trakxr:stage': CustomEvent<LoadingEvents['stage']>
    'trakxr:progress': CustomEvent<LoadingEvents['progress']>
    'trakxr:ready': CustomEvent<LoadingEvents['ready']>
    'trakxr:error': CustomEvent<LoadingEvents['error']>
  }
}
