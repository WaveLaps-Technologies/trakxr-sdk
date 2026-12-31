// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
// Type definitions for @wavelaps/trakxr-sdk/face.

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

export type FaceEngineKind = 'trakxr' | 'mediapipe'
export type FaceDelegate = 'WebGPU' | 'WebGL2' | 'CPU'

export type FaceInputSource =
  | HTMLVideoElement
  | HTMLCanvasElement
  | HTMLImageElement
  | ImageBitmap
  | VideoFrame

export interface FaceLandmark {
  x: number
  y: number
  z: number
}

export interface FaceBlendshapeCategory {
  index: number
  score: number
  categoryName: string
  displayName: string
}

export interface FaceBlendshapes {
  categories: FaceBlendshapeCategory[]
}

/** Column-major 4x4 head transformation matrix (16 numbers), or `null` when pose is unavailable for that face slot. */
export type FaceHeadMatrix = Float32Array | number[] | null

export interface FaceResult {
  /** Per-face array of normalized 3D landmarks (478 points including iris). */
  landmarks: FaceLandmark[][]
  /** Per-face 52 expression blendshape scores (empty when `expressions` is `false` or warming up). */
  blendshapes: FaceBlendshapes[]
  /**
   * Per-face column-major 4x4 head transformation matrices aligned 1:1 with `landmarks` and `faceIds`.
   * A `null` slot means no finite pose was produced for that face on this frame.
   * Empty array when `headPose` is `false`.
   */
  headMatrices: FaceHeadMatrix[]
  /** Stable per-face tracking IDs aligned 1:1 with `landmarks`. */
  faceIds: number[]
  /** Monotonic timestamp in milliseconds of the camera frame this result represents. */
  timestamp: number
  /** Monotonic frame sequence identifier, when supplied by the active delegate. */
  frameId?: number
}

export interface FaceFoundEvent {
  faceId: number
  index: number
  result: FaceResult
}

export interface FaceLostEvent {
  faceId: number
  timestamp: number
}

interface FaceSessionOptionsBase {
  apiKey: string
  /** Compute 52 expression blendshapes per face (default `false`). */
  expressions?: boolean
  /** Compute 4x4 head transformation matrix per face (default `false`). */
  headPose?: boolean
  /** Multi-FPS image-motion face stabilizer (default `true` on WebGPU and CPU; WebGL2 runs unstabilized). Works even when `headPose` is `false`. */
  stabilize?: boolean
  /** Pace GPU submissions automatically under load (default `true`; ignored on CPU delegate). */
  autoSkip?: boolean
  /** Force a specific TrakXR delegate instead of automatic selection. */
  delegate?: FaceDelegate
  /** Override CPU worker count (defaults to 1 on iOS, 2 on 6+ core Android). */
  workers?: number
  /** Maximum tracked faces, clamped to `1..4` (default `1`). Values > 1 prefer the CPU delegate (WebGPU/WebGL2 track 1 face). */
  maxFaces?: number
  /**
   * Optional `<video>` element for managed camera + detection mode.
   * Call `start()` to open the camera (unless `video.srcObject` is already set) and emit `'frame'`, `'found'`, `'update'`, and `'lost'`.
   */
  video?: HTMLVideoElement
  /** Camera lens direction when managed `start()` opens a stream (default `'front'`). */
  camera?: 'front' | 'back'
  /** Enable `exposureGuard` automatically in managed `start()` mode (default `false`). */
  exposureGuard?: boolean
  server?: string
  lockScreen?: string
  devLicence?: string
  engineBase?: string
}

export interface TrakXRFaceSessionOptions extends FaceSessionOptionsBase {
  /** Use the TrakXR native face engine (default). */
  engine?: 'trakxr'
  /** Optional MediaPipe fallback asset base URL if no TrakXR delegate is available. */
  mediapipeBase?: string
  cpu?: boolean
}

export interface MediaPipeFaceSessionOptions extends FaceSessionOptionsBase {
  /** Explicitly select the MediaPipe face engine backend. */
  engine: 'mediapipe'
  /** Required base URL hosting MediaPipe face task assets (`vision_bundle.mjs`, `wasm/`, `face_landmarker.task`). */
  mediapipeBase: string
  /** Prefer CPU delegate for MediaPipe (default `false`). */
  cpu?: boolean
}

export type FaceSessionOptions = TrakXRFaceSessionOptions | MediaPipeFaceSessionOptions

export interface FaceStartOptions {
  /** Override or supply the `<video>` element to drive in managed mode. */
  video?: HTMLVideoElement
  /** Camera lens direction if opening a new stream (default `'front'`). */
  camera?: 'front' | 'back'
}

export interface FaceSessionEvents extends LoadingEvents {
  lock: LockEvent
  frame: FaceResult
  found: FaceFoundEvent
  update: FaceResult
  lost: FaceLostEvent
}

export interface FaceSession {
  readonly mode: 'face'
  readonly engine: FaceEngineKind
  readonly delegate: string
  /** Effective max faces tracked by the active delegate (`1..4`; `1` on WebGPU/WebGL2). */
  readonly maxFaces: number
  /** Reason a preferred delegate was skipped or fell back, if any. */
  readonly fallbackReason?: string
  /**
   * Submit a frame synchronously and return the newest available face tracking result.
   * `timestampMs` is in milliseconds (defaults to `performance.now()`; if passing `VideoFrame.timestamp`, divide by `1000` or omit to let the SDK normalize it).
   */
  detect(source: FaceInputSource, timestampMs?: number): FaceResult
  /** Return the most recently produced result without submitting a new frame. */
  current(): FaceResult
  /** Start the managed camera and detection loop (requires `options.video` or `start({ video })`). */
  start(options?: FaceStartOptions): Promise<void>
  pause(): void
  resume(): void
  isPaused(): boolean
  stop(): void
  reset(): void
  dispose(): void
  status(): LicenceStatus
  isLocked(): boolean
  loading(): LoadingState
  on<K extends keyof FaceSessionEvents>(
    event: K,
    listener: (detail: FaceSessionEvents[K]) => void,
  ): () => void
}

export interface FaceMesh {
  triangles: Uint16Array
  uvs: Float32Array
  uvCount: number
  credit: string
}

export interface ExposureGuard {
  state(): { on: boolean; why: string; iso: number; target: number; autoFps: number }
  stop(): void
}

export declare function createFaceSession(options: FaceSessionOptions): Promise<FaceSession>
export declare const faceMesh: FaceMesh
export declare function exposureGuard(
  stream: MediaStream,
  video: HTMLVideoElement,
  options?: { force?: boolean },
): ExposureGuard

export interface TrakXRFaceNamespace {
  createFaceSession: typeof createFaceSession
  create: typeof createFaceSession
  faceMesh: FaceMesh
  exposureGuard: typeof exposureGuard
}

export declare const TrakXRFace: TrakXRFaceNamespace
export default TrakXRFace

declare global {
  interface TrakXRGlobalNamespace {
    face?: TrakXRFaceNamespace
    faceMesh?: FaceMesh
    exposureGuard?: typeof exposureGuard
  }
  interface Window {
    TrakXRFace?: TrakXRFaceNamespace
    TrakXR?: TrakXRGlobalNamespace
  }
  interface WindowEventMap {
    'trakxr:stage': CustomEvent<{ stage: LoadingStage; ms: number }>
    'trakxr:progress': CustomEvent<{ stage: 'engine'; file: string; loaded: number; total: number | null; progress: number | null; ms: number }>
    'trakxr:ready': CustomEvent<{ ms: number }>
    'trakxr:error': CustomEvent<{ stage: LoadingStage | null; reason: ErrorReason; message: string; ms: number }>
  }
}
