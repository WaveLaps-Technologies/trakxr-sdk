// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
// Type definitions for @wavelaps/trakxr-sdk/image-world.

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

/**
 * Load an image target from a base URL or `.mkt` URL.
 * Automatically fetches `<base>.mkt`, optional `<base>_luminance.jpg` (stored `.mkt` orientation), and optional `<base>.json`.
 */
export interface MarkerTargetUrlSpec {
  id: string
  src: string
  mkt?: never
  width?: never
  height?: never
  image?: string | HTMLImageElement | ImageBitmap
  rotated?: boolean
  align?: boolean
}

/**
 * Load an image target directly from `.mkt` bytes and true pixel dimensions in the stored `.mkt` orientation.
 */
export interface MarkerTargetBytesSpec {
  id: string
  src?: never
  mkt: Uint8Array | ArrayBuffer
  /** True pixel width of the source image in the stored `.mkt` orientation (before any upright `rotated` turn). */
  width: number
  /** True pixel height of the source image in the stored `.mkt` orientation (before any upright `rotated` turn). */
  height: number
  image?: string | HTMLImageElement | ImageBitmap
  rotated?: boolean
  align?: boolean
}

export type MarkerTargetSpec = MarkerTargetUrlSpec | MarkerTargetBytesSpec

export interface MarkerTargetInfo {
  id: string
  /** Upright target width in local target units (multiply by `scale` for world units). */
  width: number
  /** Upright target height in local target units (multiply by `scale` for world units). */
  height: number
  rotated: boolean
  aligned: boolean
}

export interface ImageWorldPoseEvent {
  id: string
  /** World-space position of the target center. */
  position: Vec3
  /** World-space upright orientation (+X right, +Y up, +Z out of poster toward the viewer). */
  rotation: Quat
  /** World units per local target unit (estimated from camera motion once `anchored` is `true`). */
  scale: number
  /** Column-major 4x4 local-to-world transform matrix including `scale` (16 floats). */
  matrix: Float32Array
  /** Upright target width in local target units. */
  width: number
  /** Upright target height in local target units. */
  height: number
  /** True when the image target is directly visible in this frame; false when held by world tracking. */
  seen: boolean
  /** True once real-world scale is established so the pose persists when the target leaves view. */
  anchored: boolean
  /** Monotonic timestamp in milliseconds. */
  timestamp: number
  /** Per-frame marker solve duration in milliseconds. */
  ms: number
}

/**
 * Emitted when a target leaves camera view (`anchored: true` means world tracking continues holding its pose)
 * OR when a held target is invalidated (`anchored: false`: tracking lost, reset, target removed, or session locked).
 */
export interface ImageWorldLostEvent {
  id: string
  seen: false
  /** True when world tracking continues holding the target pose in world space; false on terminal invalidation. */
  anchored: boolean
  position?: Vec3
  rotation?: Quat
  scale?: number
  matrix?: Float32Array
  width?: number
  height?: number
  timestamp: number
  ms?: number
}

export interface ImageWorldSessionOptions {
  apiKey: string
  /** WebGL2 canvas where the camera feed (and optional 3D content) renders. */
  canvas: HTMLCanvasElement
  /** Initial image targets to track alongside world/floor tracking. */
  targets?: MarkerTargetSpec[]
  /** Image+world tracking uses the back camera on phones and tablets (default `'back'`). */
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

export interface ImageWorldSessionEvents extends LoadingEvents {
  lock: LockEvent
  frame: FrameEvent
  render: RenderEvent
  tracking: TrackingEvent
  found: ImageWorldPoseEvent
  update: ImageWorldPoseEvent
  lost: ImageWorldLostEvent
}

export interface ImageWorldSession {
  readonly mode: 'image-world'
  readonly canvas: HTMLCanvasElement
  /**
   * Open the camera and begin combined image + world tracking.
   * Create the session ahead of time and call `start()` directly inside a user tap handler on mobile browsers.
   */
  start(): Promise<void>
  pause(): void
  resume(): void
  isPaused(): boolean
  stop(): void
  /** Reset world tracking and invalidate all anchored image target poses. */
  reset(): void
  /** Reset the world-anchored scale and held pose for a specific target (or all targets when `id` is omitted). */
  resetTarget(id?: string): void
  /** Advance one frame manually when `ownLoop` is `false`. */
  step(timestampMs?: number): void
  dispose(): void
  hitTest(nx: number, ny: number): HitTestResult | null
  setCameraStart(options: CameraStartOptions): void
  addTarget(target: MarkerTargetSpec): Promise<MarkerTargetInfo>
  removeTarget(id: string): Promise<void>
  targets(): readonly MarkerTargetInfo[]
  status(): LicenceStatus
  isLocked(): boolean
  loading(): LoadingState
  on<K extends keyof ImageWorldSessionEvents>(
    event: K,
    listener: (detail: ImageWorldSessionEvents[K]) => void,
  ): () => void
}

export declare function createImageWorldSession(
  options: ImageWorldSessionOptions,
): Promise<ImageWorldSession>

export interface TrakXRImageWorldNamespace {
  createImageWorldSession: typeof createImageWorldSession
  create: typeof createImageWorldSession
}

export declare const TrakXRImageWorld: TrakXRImageWorldNamespace
export default TrakXRImageWorld

declare global {
  interface TrakXRGlobalNamespace {
    imageWorld?: TrakXRImageWorldNamespace
  }
  interface Window {
    TrakXRImageWorld?: TrakXRImageWorldNamespace
    TrakXR?: TrakXRGlobalNamespace
  }
  interface WindowEventMap {
    'trakxr:stage': CustomEvent<{ stage: LoadingStage; ms: number }>
    'trakxr:progress': CustomEvent<{ stage: 'engine'; file: string; loaded: number; total: number | null; progress: number | null; ms: number }>
    'trakxr:ready': CustomEvent<{ ms: number }>
    'trakxr:error': CustomEvent<{ stage: LoadingStage | null; reason: ErrorReason; message: string; ms: number }>
  }
}
