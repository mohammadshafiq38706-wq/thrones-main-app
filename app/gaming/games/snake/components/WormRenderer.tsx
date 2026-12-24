"use client";

// =====================================================
// THRONES WORMS ARENA
// ADVANCED WORM RENDERER
// MIDNIGHT ROYAL EDITION
// =====================================================

import type {
  Worm,
  Camera,
} from "../config/gameTypes";

import {
  GAME_CONFIG,
} from "../config/gameConfig";

// =====================================================
// HELPERS
// =====================================================

function screenX(
  x: number,
  camera: Camera,
  width: number
) {
  return (
    (x - camera.x) * camera.zoom +
    width / 2
  );
}

function screenY(
  y: number,
  camera: Camera,
  height: number
) {
  return (
    (y - camera.y) * camera.zoom +
    height / 2
  );
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(
    radius,
    width / 2,
    height / 2
  );

  ctx.beginPath();

  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(
    x + width,
    y,
    x + width,
    y + r
  );

  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(
    x + width,
    y + height,
    x + width - r,
    y + height
  );

  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(
    x,
    y + height,
    x,
    y + height - r
  );

  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(
    x,
    y,
    x + r,
    y
  );

  ctx.closePath();
}

// =====================================================
// SMOOTH BODY PATH
// =====================================================

function drawSmoothBodyPath(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  const segments = worm.segments;

  if (segments.length === 0) return;

  ctx.beginPath();

  const firstX = screenX(
    segments[0].x,
    camera,
    viewportWidth
  );

  const firstY = screenY(
    segments[0].y,
    camera,
    viewportHeight
  );

  ctx.moveTo(firstX, firstY);

  for (let i = 1; i < segments.length; i++) {
    const current = segments[i];

    const currentX = screenX(
      current.x,
      camera,
      viewportWidth
    );

    const currentY = screenY(
      current.y,
      camera,
      viewportHeight
    );

    if (i < segments.length - 1) {
      const next = segments[i + 1];

      const nextX = screenX(
        next.x,
        camera,
        viewportWidth
      );

      const nextY = screenY(
        next.y,
        camera,
        viewportHeight
      );

      ctx.quadraticCurveTo(
        currentX,
        currentY,
        (currentX + nextX) / 2,
        (currentY + nextY) / 2
      );
    } else {
      ctx.lineTo(currentX, currentY);
    }
  }
}

// =====================================================
// DRAW BODY
// =====================================================

function drawBody(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  width: number,
  height: number,
  radius: number
) {
  if (worm.segments.length < 2) return;

  drawSmoothBodyPath(
    ctx,
    worm,
    camera,
    width,
    height
  );

  // BODY SHADOW

  ctx.save();

  ctx.strokeStyle = "rgba(0,0,0,0.38)";
  ctx.lineWidth = radius * 2.45;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.stroke();

  ctx.restore();

  // BOOST GLOW

  if (
    worm.boosting &&
    GAME_CONFIG.boost.enabled
  ) {
    drawSmoothBodyPath(
      ctx,
      worm,
      camera,
      width,
      height
    );

    ctx.save();

    ctx.strokeStyle = worm.skin.trailColor;

    ctx.lineWidth = radius * 2.5;

    ctx.lineCap = "round";

    ctx.shadowColor = worm.skin.headColor;

    ctx.shadowBlur = radius * 2;

    ctx.globalAlpha = 0.75;

    ctx.stroke();

    ctx.restore();
  }

  // MAIN BODY GRADIENT

  const headX = screenX(
    worm.x,
    camera,
    width
  );

  const headY = screenY(
    worm.y,
    camera,
    height
  );

  const gradient = ctx.createLinearGradient(
    headX - radius * 2,
    headY - radius * 2,
    headX + radius * 3,
    headY + radius * 3
  );

  gradient.addColorStop(
    0,
    worm.skin.secondaryColor
  );

  gradient.addColorStop(
    0.45,
    worm.skin.bodyColor
  );

  gradient.addColorStop(
    1,
    worm.skin.headColor
  );

  drawSmoothBodyPath(
    ctx,
    worm,
    camera,
    width,
    height
  );

  ctx.save();

  ctx.strokeStyle = gradient;

  ctx.lineWidth = radius * 2;

  ctx.lineCap = "round";

  ctx.lineJoin = "round";

  ctx.stroke();

  ctx.restore();

  // TOP BODY HIGHLIGHT

  drawSmoothBodyPath(
    ctx,
    worm,
    camera,
    width,
    height
  );

  ctx.save();

  ctx.strokeStyle = "rgba(255,255,255,0.22)";

  ctx.lineWidth = radius * 0.55;

  ctx.lineCap = "round";

  ctx.lineJoin = "round";

  ctx.stroke();

  ctx.restore();

  // BODY SEGMENT DETAILS

  ctx.save();

  const spacing = Math.max(
    3,
    Math.floor(
      4 * camera.zoom
    )
  );

  for (
    let i = spacing;
    i < worm.segments.length;
    i += spacing
  ) {
    const segment = worm.segments[i];

    const x = screenX(
      segment.x,
      camera,
      width
    );

    const y = screenY(
      segment.y,
      camera,
      height
    );

    const segmentRadius = Math.max(
      1,
      radius * 0.11
    );

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      segmentRadius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255,0.15)";

    ctx.fill();
  }

  ctx.restore();
}

// =====================================================
// DRAW HEAD
// =====================================================

function drawHead(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  headX: number,
  headY: number,
  radius: number
) {
  // HEAD OUTER GLOW

  ctx.save();

  ctx.beginPath();

  ctx.arc(
    headX,
    headY,
    radius * 1.55,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = worm.skin.headColor;

  ctx.shadowColor = worm.skin.headColor;

  ctx.shadowBlur = worm.boosting
    ? radius * 2.5
    : radius * 0.9;

  ctx.fill();

  ctx.restore();

  // HEAD GRADIENT

  const gradient = ctx.createRadialGradient(
    headX - radius * 0.4,
    headY - radius * 0.5,
    radius * 0.1,
    headX,
    headY,
    radius * 1.3
  );

  gradient.addColorStop(
    0,
    worm.skin.secondaryColor
  );

  gradient.addColorStop(
    0.55,
    worm.skin.bodyColor
  );

  gradient.addColorStop(
    1,
    worm.skin.headColor
  );

  ctx.beginPath();

  ctx.arc(
    headX,
    headY,
    radius * 1.22,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = gradient;

  ctx.fill();

  // HEAD OUTLINE

  ctx.strokeStyle = worm.skin.secondaryColor;

  ctx.lineWidth = Math.max(
    1,
    radius * 0.16
  );

  ctx.stroke();

  // HEAD HIGHLIGHT

  ctx.beginPath();

  ctx.ellipse(
    headX - radius * 0.3,
    headY - radius * 0.45,
    radius * 0.35,
    radius * 0.16,
    -Math.PI / 4,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "rgba(255,255,255,0.24)";

  ctx.fill();
}

// =====================================================
// DRAW EYES
// =====================================================

function drawEyes(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  headX: number,
  headY: number,
  radius: number
) {
  const forwardX = Math.cos(worm.angle);

  const forwardY = Math.sin(worm.angle);

  const perpendicularX = -Math.sin(worm.angle);

  const perpendicularY = Math.cos(worm.angle);

  const eyeDistance = radius * 0.64;

  const eyeForward = radius * 0.48;

  const eyeRadius = radius * 0.34;

  for (const side of [-1, 1]) {
    const eyeX =
      headX +
      forwardX * eyeForward +
      perpendicularX * eyeDistance * side;

    const eyeY =
      headY +
      forwardY * eyeForward +
      perpendicularY * eyeDistance * side;

    // EYE SHADOW

    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      eyeRadius * 1.12,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(0,0,0,0.22)";

    ctx.fill();

    // WHITE EYE

    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      eyeRadius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = worm.skin.eyeColor;

    ctx.fill();

    // PUPIL

    const pupilX =
      eyeX + forwardX * radius * 0.09;

    const pupilY =
      eyeY + forwardY * radius * 0.09;

    ctx.beginPath();

    ctx.arc(
      pupilX,
      pupilY,
      radius * 0.17,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#151F31";

    ctx.fill();

    // EYE SHINE

    ctx.beginPath();

    ctx.arc(
      pupilX - radius * 0.045,
      pupilY - radius * 0.055,
      radius * 0.065,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#FFFFFF";

    ctx.fill();
  }
}

// =====================================================
// PLAYER NAME LABEL
// =====================================================

function drawPlayerLabel(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  headX: number,
  headY: number,
  radius: number
) {
  if (!GAME_CONFIG.rendering.showPlayerNames) {
    return;
  }

  const name = worm.name || "Player";

  const fontSize = Math.max(
    11,
    radius * 0.9
  );

  ctx.save();

  ctx.font = `bold ${fontSize}px Arial`;

  ctx.textAlign = "center";

  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(name).width;

  const paddingX = 9;

  const labelWidth = textWidth + paddingX * 2;

  const labelHeight = fontSize + 8;

  const labelX = headX - labelWidth / 2;

  const labelY =
    headY - radius * 2.8 - labelHeight / 2;

  // GLASS BACKGROUND

  roundedRect(
    ctx,
    labelX,
    labelY,
    labelWidth,
    labelHeight,
    7
  );

  ctx.fillStyle = "rgba(9,13,24,0.88)";

  ctx.fill();

  // BORDER

  ctx.strokeStyle = "rgba(139,124,255,0.75)";

  ctx.lineWidth = 1;

  ctx.stroke();

  // PLAYER NAME

  ctx.fillStyle = "#F4F7FF";

  ctx.shadowColor = "rgba(0,0,0,0.8)";

  ctx.shadowBlur = 4;

  ctx.fillText(
    name,
    headX,
    labelY + labelHeight / 2
  );

  ctx.restore();
}

// =====================================================
// MAIN WORM RENDERER
// =====================================================

export function drawWorm(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  if (
    !worm.alive ||
    worm.segments.length === 0
  ) {
    return;
  }

  const radius = Math.max(
    2,
    worm.radius * camera.zoom
  );

  const headX = screenX(
    worm.x,
    camera,
    viewportWidth
  );

  const headY = screenY(
    worm.y,
    camera,
    viewportHeight
  );

  ctx.save();

  ctx.lineCap = "round";

  ctx.lineJoin = "round";

  // =====================================
  // BODY
  // =====================================

  drawBody(
    ctx,
    worm,
    camera,
    viewportWidth,
    viewportHeight,
    radius
  );

  // =====================================
  // HEAD
  // =====================================

  drawHead(
    ctx,
    worm,
    headX,
    headY,
    radius
  );

  // =====================================
  // EYES
  // =====================================

  if (GAME_CONFIG.rendering.showWormEyes) {
    drawEyes(
      ctx,
      worm,
      headX,
      headY,
      radius
    );
  }

  // =====================================
  // PLAYER NAME
  // =====================================

  drawPlayerLabel(
    ctx,
    worm,
    headX,
    headY,
    radius
  );

  ctx.restore();
}

// =====================================================
// END OF WORM RENDERER
// =====================================================