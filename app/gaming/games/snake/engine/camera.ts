import type {
  Camera,
  Worm,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

export function createCamera(
  player: Worm,
  isMobile: boolean
): Camera {
  const zoom = isMobile
    ? GAME_CONFIG.camera.mobileZoom
    : GAME_CONFIG.camera.desktopZoom;

  return {
    x: player.x,
    y: player.y,
    zoom,
    targetZoom: zoom,
  };
}

export function updateCamera(
  camera: Camera,
  player: Worm,
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): Camera {
  const targetZoom = isMobile
    ? GAME_CONFIG.camera.mobileZoom
    : GAME_CONFIG.camera.desktopZoom;

  const smoothness =
    GAME_CONFIG.camera.smoothness;

  const zoomSmoothness =
    GAME_CONFIG.camera.zoomSmoothness;

  const targetX = player.x;
  const targetY = player.y;

  const x = camera.x +
    (targetX - camera.x) * smoothness;

  const y = camera.y +
    (targetY - camera.y) * smoothness;

  const zoom = camera.zoom +
    (targetZoom - camera.zoom) * zoomSmoothness;

  const minimumZoom =
    GAME_CONFIG.camera.minimumZoom;

  const maximumZoom =
    GAME_CONFIG.camera.maximumZoom;

  return {
    x,
    y,
    zoom: Math.max(
      minimumZoom,
      Math.min(maximumZoom, zoom)
    ),
    targetZoom,
  };
}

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

export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  return {
    x:
      (screenX - viewportWidth / 2) /
        camera.zoom +
      camera.x,

    y:
      (screenY - viewportHeight / 2) /
        camera.zoom +
      camera.y,
  };
}