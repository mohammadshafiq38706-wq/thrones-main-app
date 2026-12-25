import type {
  Camera,
  Worm,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

// =====================================
// CAMERA CONFIGURATION
// =====================================

const MIN_ZOOM = GAME_CONFIG.camera.minimumZoom;

const MAX_ZOOM = GAME_CONFIG.camera.maximumZoom;

const FOLLOW_SMOOTHNESS = GAME_CONFIG.camera.smoothness;

const ZOOM_SMOOTHNESS = GAME_CONFIG.camera.zoomSmoothness;

// =====================================
// HELPERS
// =====================================

function clamp(
  value: number,
  min: number,
  max: number
): number {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function getTargetZoom(
  isMobile: boolean
): number {
  return clamp(
    isMobile
      ? GAME_CONFIG.camera.mobileZoom
      : GAME_CONFIG.camera.desktopZoom,
    MIN_ZOOM,
    MAX_ZOOM
  );
}

// =====================================
// CREATE CAMERA
// =====================================

export function createCamera(
  player: Worm,
  isMobile: boolean
): Camera {
  const zoom = getTargetZoom(isMobile);

  return {
    x: player.x,
    y: player.y,
    zoom,
    targetZoom: zoom,
  };
}

// =====================================
// UPDATE CAMERA
// =====================================

export function updateCamera(
  camera: Camera,
  player: Worm,
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): Camera {
  const targetZoom = getTargetZoom(isMobile);

  const followEnabled =
    GAME_CONFIG.camera.followPlayer;

  const smoothness = clamp(
    FOLLOW_SMOOTHNESS,
    0.001,
    1
  );

  const zoomSmoothness = clamp(
    ZOOM_SMOOTHNESS,
    0.001,
    1
  );

  // Smooth player follow
  const x = followEnabled
    ? camera.x +
      (player.x - camera.x) * smoothness
    : camera.x;

  const y = followEnabled
    ? camera.y +
      (player.y - camera.y) * smoothness
    : camera.y;

  // Smooth zoom
  const zoom =
    camera.zoom +
    (targetZoom - camera.zoom) *
      zoomSmoothness;

  return {
    x,
    y,
    zoom: clamp(
      zoom,
      MIN_ZOOM,
      MAX_ZOOM
    ),
    targetZoom,
  };
}

// =====================================
// WORLD TO SCREEN
// =====================================

export function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  return {
    x:
      (worldX - camera.x) * camera.zoom +
      viewportWidth / 2,

    y:
      (worldY - camera.y) * camera.zoom +
      viewportHeight / 2,
  };
}

// =====================================
// SCREEN TO WORLD
// =====================================

export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  const zoom = Math.max(
    0.001,
    camera.zoom
  );

  return {
    x:
      (screenX - viewportWidth / 2) /
        zoom +
      camera.x,

    y:
      (screenY - viewportHeight / 2) /
        zoom +
      camera.y,
  };
}

// =====================================
// CAMERA VIEWPORT BOUNDS
// =====================================

export function getCameraBounds(
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  const zoom = Math.max(
    0.001,
    camera.zoom
  );

  const halfWidth =
    viewportWidth / (2 * zoom);

  const halfHeight =
    viewportHeight / (2 * zoom);

  return {
    left: camera.x - halfWidth,
    right: camera.x + halfWidth,
    top: camera.y - halfHeight,
    bottom: camera.y + halfHeight,
  };
}