// Copyright 2026 Wavelaps. All rights reserved.
// Proprietary and confidential: use only with a valid TrakXR licence key.
// No copying, reverse-engineering, or use to build or benchmark a competing product. See LICENSE.
// Type definitions for @wavelaps/trakxr-sdk/three.
// Zero hard dependency on `three` or `@types/three`, and zero global `window.THREE` access.

export interface ThreeMatrix4Like {
  elements: ArrayLike<number>
  fromArray(array: ArrayLike<number>, offset?: number): unknown
  copy(m: any): unknown
  invert(): unknown
}

export interface ThreeVector3Like {
  x: number
  y: number
  z: number
  set(x: number, y: number, z: number): unknown
  setScalar?(s: number): unknown
}

export interface ThreeQuaternionLike {
  x: number
  y: number
  z: number
  w: number
  set(x: number, y: number, z: number, w: number): unknown
}

export interface ThreeObject3DLike {
  visible: boolean
  position: ThreeVector3Like
  quaternion: ThreeQuaternionLike
  scale: ThreeVector3Like
  parent?: ThreeObject3DLike | null
  add(...objects: any[]): unknown
  remove?(...objects: any[]): unknown
  updateMatrixWorld(force?: boolean): void
}

export interface ThreeSceneLike extends ThreeObject3DLike {}

export interface ThreeGroupLike extends ThreeObject3DLike {}

export interface ThreePerspectiveCameraLike extends ThreeObject3DLike {
  aspect: number
  projectionMatrix: ThreeMatrix4Like
  projectionMatrixInverse: ThreeMatrix4Like
  updateProjectionMatrix(): void
}

export interface ThreeWebGLRendererLike<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
> {
  autoClear: boolean
  domElement?: HTMLCanvasElement
  getContext?(): WebGLRenderingContext | WebGL2RenderingContext
  resetState?(): void
  getPixelRatio?(): number
  setPixelRatio?(value: number): void
  setViewport?(x: number, y: number, width: number, height: number): void
  setSize(width: number, height: number, updateStyle?: boolean): void
  clearDepth(): void
  render(scene: TScene, camera: TCamera): void
  dispose(): void
}

export interface ThreeNamespaceLike<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  Scene: new () => TScene
  PerspectiveCamera: new (fov?: number, aspect?: number, near?: number, far?: number) => TCamera
  WebGLRenderer: new (params?: {
    canvas?: HTMLCanvasElement
    context?: WebGL2RenderingContext | WebGLRenderingContext
    antialias?: boolean
    alpha?: boolean
    preserveDrawingBuffer?: boolean
  }) => TRenderer
  Group: new () => TGroup
}

export interface ThreeFramePayload {
  camera: {
    position: { x: number; y: number; z: number }
    rotation: { x: number; y: number; z: number; w: number }
    projection: Float32Array
  }
  canvasSize: { width: number; height: number }
}

export interface ThreeRenderPayload {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  canvasSize: { width: number; height: number }
}

export interface ThreeTargetPosePayload {
  id: string
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number; w: number }
  scale?: number
  width: number
  height: number
  seen?: boolean
  anchored?: boolean
}

export interface ThreeTargetLostPayload {
  id: string
  anchored?: boolean
}

/** Any TrakXR camera session (`WorldSession`, `MarkerSession`, or `ImageWorldSession`). */
export interface ThreeRenderSession {
  readonly mode: 'marker' | 'world' | 'image-world'
  readonly canvas: HTMLCanvasElement
  on(event: 'frame', listener: (detail: ThreeFramePayload) => void): () => void
  on(event: 'render', listener: (detail: ThreeRenderPayload) => void): () => void
}

/** A TrakXR session that emits image target poses (`MarkerSession` or `ImageWorldSession`). */
export interface ThreeTargetSession extends ThreeRenderSession {
  readonly mode: 'marker' | 'image-world'
  on(event: 'frame', listener: (detail: ThreeFramePayload) => void): () => void
  on(event: 'render', listener: (detail: ThreeRenderPayload) => void): () => void
  on(event: 'found', listener: (detail: ThreeTargetPosePayload) => void): () => void
  on(event: 'update', listener: (detail: ThreeTargetPosePayload) => void): () => void
  on(event: 'lost', listener: (detail: ThreeTargetLostPayload) => void): () => void
}

export interface AttachThreeSceneWithNamespaceOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  /** Developer-supplied Three.js module namespace (`import * as THREE from 'three'`). */
  THREE: ThreeNamespaceLike<TScene, TCamera, TRenderer, TGroup>
  scene?: TScene
  camera?: TCamera
  renderer?: TRenderer
  target?: undefined
  group?: undefined
  /** Apply tracked camera position and rotation every frame (default `false` for `marker`, `true` for `world`/`image-world`). */
  followCamera?: boolean
  /** Antialias flag when `attachThree` creates the `WebGLRenderer` (default `true`). */
  antialias?: boolean
}

export interface AttachThreeScenePrebuiltOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  THREE?: ThreeNamespaceLike<TScene, TCamera, TRenderer, TGroup>
  scene: TScene
  camera: TCamera
  renderer: TRenderer
  target?: undefined
  group?: undefined
  followCamera?: boolean
  antialias?: boolean
}

export type AttachThreeSceneOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> =
  | AttachThreeSceneWithNamespaceOptions<TScene, TCamera, TRenderer, TGroup>
  | AttachThreeScenePrebuiltOptions<TScene, TCamera, TRenderer, TGroup>

export interface AttachThreeTargetWithNamespaceOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  THREE: ThreeNamespaceLike<TScene, TCamera, TRenderer, TGroup>
  scene?: TScene
  camera?: TCamera
  renderer?: TRenderer
  /** Target ID to bind to an upright target-aligned `group` (requires a marker or image-world session). */
  target: string
  /** Optional custom group to drive for `target` (created automatically via `THREE.Group` when omitted). */
  group?: TGroup
  followCamera?: boolean
  antialias?: boolean
}

export interface AttachThreeTargetPrebuiltOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  THREE?: ThreeNamespaceLike<TScene, TCamera, TRenderer, TGroup>
  scene: TScene
  camera: TCamera
  renderer: TRenderer
  target: string
  group: TGroup
  followCamera?: boolean
  antialias?: boolean
}

export type AttachThreeTargetOptions<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> =
  | AttachThreeTargetWithNamespaceOptions<TScene, TCamera, TRenderer, TGroup>
  | AttachThreeTargetPrebuiltOptions<TScene, TCamera, TRenderer, TGroup>

export interface ThreeAttachment<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> {
  scene: TScene
  camera: TCamera
  renderer: TRenderer
  /** Upright target-aligned group (+X right, +Y up, +Z out of poster), present when `options.target` is specified. */
  group?: TGroup
  /** Detach all listeners, restore caller-owned renderer `autoClear` and camera/group transforms and parenting, and dispose any internally created renderer or group. */
  dispose(): void
}

export interface ThreeTargetAttachment<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
> extends ThreeAttachment<TScene, TCamera, TRenderer, TGroup> {
  group: TGroup
}

export declare function attachThree<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
>(
  session: ThreeTargetSession,
  options: AttachThreeTargetOptions<TScene, TCamera, TRenderer, TGroup>,
): ThreeTargetAttachment<TScene, TCamera, TRenderer, TGroup>

export declare function attachThree<
  TScene extends ThreeSceneLike = ThreeSceneLike,
  TCamera extends ThreePerspectiveCameraLike = ThreePerspectiveCameraLike,
  TRenderer extends ThreeWebGLRendererLike<TScene, TCamera> = ThreeWebGLRendererLike<TScene, TCamera>,
  TGroup extends ThreeGroupLike = ThreeGroupLike,
>(
  session: ThreeRenderSession,
  options: AttachThreeSceneOptions<TScene, TCamera, TRenderer, TGroup>,
): ThreeAttachment<TScene, TCamera, TRenderer, TGroup>

export interface TrakXRThreeNamespace {
  attachThree: typeof attachThree
}

export declare const TrakXRThree: TrakXRThreeNamespace
export default TrakXRThree

declare global {
  interface TrakXRGlobalNamespace {
    three?: TrakXRThreeNamespace
  }
  interface Window {
    TrakXRThree?: TrakXRThreeNamespace
    TrakXR?: TrakXRGlobalNamespace
  }
}
