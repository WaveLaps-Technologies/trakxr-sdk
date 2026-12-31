// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
// Type definitions for @wavelaps/trakxr-sdk/world.

export type LoadingStage =
  | 'licence'
  | 'engine'
  | 'engine-start'
  | 'targets'
  | 'camera'
  | 'first-frame'
  | 'running'

export type ErrorReason =
  | 'no-key'
  | 'licence-refused'
  | 'network'
  | `http-${number}`
  | 'no-product'
  | 'engine'
  | 'no-target'
  | 'camera-denied'
  | 'no-camera'
  | 'camera'
  | 'motion-denied'
  | 'unsupported'
  | 'context-lost'
  | 'dev-licence'
  | 'no-mediapipe'

export interface StageEvent {
  stage: LoadingStage
  ms: number
}

export interface LoadingProgressEvent {
  stage: 'engine'
  file: string
  loaded: number
  total: number | null
  progress: number | null
  ms: number
}

export interface ReadyEvent {
  ms: number
}

export interface TrakXRErrorEvent {
  stage: LoadingStage | null
  reason: ErrorReason
  message: string
  ms: number
}

export interface LockEvent {
  locked: boolean
}

export interface LoadingEvents {
  stage: StageEvent
  progress: LoadingProgressEvent
  ready: ReadyEvent
  error: TrakXRErrorEvent
}

export interface LoadingState {
  stage: LoadingStage | null
  ready: boolean
  error: { stage: LoadingStage | null; reason: ErrorReason; message: string } | null
  ms: number
}

export interface LicenceStatus {
  state: number
  dev: boolean
  unlockKeys: number
  locked: boolean
  answered: boolean
  attached: number
  states: number[]
  renewals: number
  products: number | null
  lastError: string | null
  sinceTokenS: number | null
}

export interface TrakXRError extends Error {
  code: ErrorReason
}

/** Right-handed 3D vector (+X right, +Y up, camera looks down -Z). */
export interface Vec3 {
  x: number
  y: number
  z: number
}

/** Unit quaternion (x, y, z, w). */
export interface Quat {
  x: number
  y: number
  z: number
  w: number
}

export interface Size2D {
  width: number
  height: number
}

export type TrackingState = 'initializing' | 'tracking' | 'limited' | 'lost'

export type TrackingReason =
  | 'none'
  | 'initializing'
  | 'relocalizing'
  | 'too-much-motion'
  | 'not-enough-texture'
  | 'unsure'

export interface TrackingEvent {
  state: TrackingState
  reason: TrackingReason
}

export interface CameraPose {
  /** Camera world position (right-handed, +Y up). */
  position: Vec3
  /** Camera world orientation quaternion (camera looks down -Z). */
  rotation: Quat
  /** Column-major 4x4 right-handed projection matrix (16 floats, OpenGL clip depth [-1, 1]). */
  projection: Float32Array
}

export interface FrameEvent {
  camera: CameraPose
  /** Camera video frame dimensions in pixels. */
  videoSize: Size2D
  /** Drawing-buffer dimensions in pixels (`canvas.width` x `canvas.height`). */
  canvasSize: Size2D
  /** Smoothed camera pipeline frame rate. */
  fps: number
  /** Monotonic frame timestamp in milliseconds (`performance.now()` timeline). */
  timestamp: number
  /** True when no new camera frame arrived since the previous tick. */
  repeatFrame: boolean
  tracking: TrackingState
}

export interface RenderEvent {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  /** Drawing-buffer dimensions in pixels (`canvas.width` x `canvas.height`). */
  canvasSize: Size2D
  videoSize: Size2D
  camera: CameraPose
  timestamp: number
}

export type HitTestType = 'surface' | 'edge' | 'point' | 'ground'

export interface HitTestResult {
  type: HitTestType
  position: Vec3
  normal: Vec3
  distance: number
  confidence: number
  mapId: number
}

export interface CameraStartOptions {
  /** Starting camera position in world units (default `{ x: 0, y: 2, z: 0 }`; `y` sets floor distance). */
  origin?: Vec3
  /** Starting camera orientation quaternion (default identity). */
  facing?: Quat
  /** Near clip plane distance, must satisfy `0 < near < far` (default `0.01`). */
  near?: number
  /** Far clip plane distance, must satisfy `0 < near < far` (default `1000`). */
  far?: number
  /** Also update the pose that `reset()` returns to (default `true`). */
  updateResetPoint?: boolean
}

export interface WorldSessionOptions {
  apiKey: string
  /** WebGL2 canvas where the camera feed (and optional 3D content) renders. */
  canvas: HTMLCanvasElement
  /** World tracking uses the back camera on phones and tablets (default `'back'`). */
  camera?: 'back'
  /** Optional initial camera pose and clip planes. */
  cameraStart?: CameraStartOptions
  /** Automatically resize canvas to fill the browser viewport (default `true`). */
  fullWindow?: boolean
  /** Render the live camera feed onto the canvas every frame (default `true`). */
  renderCamera?: boolean
  /** Mirror the rendered camera view horizontally (default `false`). */
  mirrored?: boolean
  /** WebGL2 context attributes passed when opening the canvas context. */
  glContextAttributes?: WebGLContextAttributes
  /** Drive the frame loop automatically via `requestAnimationFrame` (default `true`). Set `false` to drive manually with `step()`. */
  ownLoop?: boolean
  server?: string
  lockScreen?: string
  devLicence?: string
  engineBase?: string
}

export interface WorldSessionEvents extends LoadingEvents {
  lock: LockEvent
  frame: FrameEvent
  render: RenderEvent
  tracking: TrackingEvent
}

export interface WorldSession {
  readonly mode: 'world'
  readonly canvas: HTMLCanvasElement
  /**
   * Open the camera and begin world tracking.
   * Create the session ahead of time and call `start()` directly inside a user tap handler on mobile browsers
   * so iOS Safari motion-permission and camera prompts receive live user activation.
   */
  start(): Promise<void>
  pause(): void
  resume(): void
  isPaused(): boolean
  stop(): void
  reset(): void
  /** Advance one frame manually when `ownLoop` is `false`. */
  step(timestampMs?: number): void
  dispose(): void
  /**
   * Intersect a normalized canvas coordinate (`nx`, `ny` in `0..1` from top-left of the displayed canvas)
   * against tracked surfaces or the floor plane (`y = 0`). Returns `null` while not tracking.
   */
  hitTest(nx: number, ny: number): HitTestResult | null
  /** Set the starting camera origin, facing quaternion, or clip planes (`0 < near < far`). */
  setCameraStart(options: CameraStartOptions): void
  status(): LicenceStatus
  isLocked(): boolean
  loading(): LoadingState
  on<K extends keyof WorldSessionEvents>(
    event: K,
    listener: (detail: WorldSessionEvents[K]) => void,
  ): () => void
}

export declare function createWorldSession(options: WorldSessionOptions): Promise<WorldSession>

export interface TrakXRWorldNamespace {
  createWorldSession: typeof createWorldSession
  create: typeof createWorldSession
}

export declare const TrakXRWorld: TrakXRWorldNamespace
export default TrakXRWorld

declare global {
  interface TrakXRGlobalNamespace {
    world?: TrakXRWorldNamespace
  }
  interface Window {
    TrakXRWorld?: TrakXRWorldNamespace
    TrakXR?: TrakXRGlobalNamespace
  }
  interface WindowEventMap {
    'trakxr:stage': CustomEvent<{ stage: LoadingStage; ms: number }>
    'trakxr:progress': CustomEvent<{ stage: 'engine'; file: string; loaded: number; total: number | null; progress: number | null; ms: number }>
    'trakxr:ready': CustomEvent<{ ms: number }>
    'trakxr:error': CustomEvent<{ stage: LoadingStage | null; reason: ErrorReason; message: string; ms: number }>
  }
}
