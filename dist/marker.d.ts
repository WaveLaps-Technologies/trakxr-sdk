// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
// Type definitions for @wavelaps/trakxr-sdk/marker.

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

export type CameraFacing = 'back' | 'front' | 'any'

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
  /** Camera position (origin for camera-space marker tracking). */
  position: Vec3
  /** Camera orientation quaternion (camera looks down -Z). */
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

/**
 * Load a marker target from a base URL or `.mkt` URL.
 * Automatically fetches `<base>.mkt`, optional `<base>_luminance.jpg` (stored `.mkt` orientation)
 * for aspect auto-unstretch and image alignment, and optional `<base>.json` for `isRotated` metadata.
 */
export interface MarkerTargetUrlSpec {
  id: string
  src: string
  mkt?: never
  width?: never
  height?: never
  /** Optional alignment reference image in stored `.mkt` orientation (defaults to `<base>_luminance.jpg`). */
  image?: string | HTMLImageElement | ImageBitmap
  /** Optional override when the stored `.mkt` image is rotated 90 degrees clockwise relative to upright viewing (defaults to `.json` metadata or `false`). */
  rotated?: boolean
  /** Enable direct image alignment when a reference image is available (default `true`). Does not disable aspect auto-unstretch. */
  align?: boolean
}

/**
 * Load a marker target directly from `.mkt` bytes and the stored target image's true pixel dimensions.
 * Automatically unstretches stretched `.mkt` targets using `width` and `height`.
 */
export interface MarkerTargetBytesSpec {
  id: string
  src?: never
  mkt: Uint8Array | ArrayBuffer
  /** True pixel width of the source image in the stored `.mkt` orientation (before any upright `rotated` turn). */
  width: number
  /** True pixel height of the source image in the stored `.mkt` orientation (before any upright `rotated` turn). */
  height: number
  /** Optional alignment reference image in the stored `.mkt` orientation for sub-pixel refinement. */
  image?: string | HTMLImageElement | ImageBitmap
  /** True when the stored `.mkt` image is rotated 90 degrees clockwise relative to upright viewing (default `false`). */
  rotated?: boolean
  /** Enable direct image alignment when `image` is provided (default `true`). Does not disable aspect auto-unstretch. */
  align?: boolean
}

export type MarkerTargetSpec = MarkerTargetUrlSpec | MarkerTargetBytesSpec

export interface MarkerTargetInfo {
  id: string
  /** Upright target width in pose units (poster spans `[-width / 2, +width / 2]` on X). */
  width: number
  /** Upright target height in pose units (poster spans `[-height / 2, +height / 2]` on Y). */
  height: number
  /** True when the underlying `.mkt` was stored rotated 90 degrees clockwise (poses are always emitted upright). */
  rotated: boolean
  /** True when direct image alignment is bound and active for this target. */
  aligned: boolean
}

export interface MarkerPoseEvent {
  id: string
  /** Target center in camera space (right-handed, camera looks down -Z). */
  position: Vec3
  /** Upright target orientation in camera space (+X right, +Y up, +Z out of poster toward the viewer). */
  rotation: Quat
  /** Column-major 4x4 local-to-camera transform matrix (16 floats). */
  matrix: Float32Array
  /** Upright target width in pose units. */
  width: number
  /** Upright target height in pose units. */
  height: number
  /** Monotonic timestamp in milliseconds. */
  timestamp: number
  /** Per-frame marker solve duration in milliseconds. */
  ms: number
}

export interface MarkerLostEvent {
  id: string
  timestamp: number
}

export interface MarkerSessionOptions {
  apiKey: string
  /** WebGL2 canvas where the camera feed (and optional 3D content) renders. */
  canvas: HTMLCanvasElement
  /** Initial image targets to load before starting. Additional targets can be added later with `addTarget()`. */
  targets?: MarkerTargetSpec[]
  /** Camera lens direction (default `'back'`). */
  camera?: CameraFacing
  /** Allow running on desktop webcams as well as phones and tablets (default `true`). */
  allowDesktop?: boolean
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

export interface MarkerSessionEvents extends LoadingEvents {
  lock: LockEvent
  frame: FrameEvent
  render: RenderEvent
  tracking: TrackingEvent
  found: MarkerPoseEvent
  update: MarkerPoseEvent
  lost: MarkerLostEvent
}

export interface MarkerSession {
  readonly mode: 'marker'
  readonly canvas: HTMLCanvasElement
  /**
   * Open the camera and begin tracking.
   * Create the session ahead of time and call `start()` directly inside a user tap handler on mobile browsers.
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
  status(): LicenceStatus
  isLocked(): boolean
  loading(): LoadingState
  addTarget(target: MarkerTargetSpec): Promise<MarkerTargetInfo>
  removeTarget(id: string): Promise<void>
  targets(): readonly MarkerTargetInfo[]
  on<K extends keyof MarkerSessionEvents>(
    event: K,
    listener: (detail: MarkerSessionEvents[K]) => void,
  ): () => void
}

export declare function createMarkerSession(options: MarkerSessionOptions): Promise<MarkerSession>

export interface TrakXRMarkerNamespace {
  createMarkerSession: typeof createMarkerSession
  create: typeof createMarkerSession
}

export declare const TrakXRMarker: TrakXRMarkerNamespace
export default TrakXRMarker

declare global {
  interface TrakXRGlobalNamespace {
    marker?: TrakXRMarkerNamespace
  }
  interface Window {
    TrakXRMarker?: TrakXRMarkerNamespace
    TrakXR?: TrakXRGlobalNamespace
  }
  interface WindowEventMap {
    'trakxr:stage': CustomEvent<{ stage: LoadingStage; ms: number }>
    'trakxr:progress': CustomEvent<{ stage: 'engine'; file: string; loaded: number; total: number | null; progress: number | null; ms: number }>
    'trakxr:ready': CustomEvent<{ ms: number }>
    'trakxr:error': CustomEvent<{ stage: LoadingStage | null; reason: ErrorReason; message: string; ms: number }>
  }
}
