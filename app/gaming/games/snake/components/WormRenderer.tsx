"use client";

import type { Worm, Camera } from "../config/gameTypes";
import { GAME_CONFIG } from "../config/gameConfig";

function screenX(x: number, camera: Camera, width: number) {
  return (x - camera.x) * camera.zoom + width / 2;
}

function screenY(y: number, camera: Camera, height: number) {
  return (y - camera.y) * camera.zoom + height / 2;
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  width: number,
  height: number,
  radius: number
) {
  const segments = worm.segments;
  if (segments.length < 2) return;

  const step = camera.zoom < 0.65 ? 3 : 1;

  const points: { x: number; y: number; index: number }[] = [];

  for (let i = 0; i < segments.length; i += step) {
    points.push({
      x: screenX(segments[i].x, camera, width),
      y: screenY(segments[i].y, camera, height),
      index: i,
    });
  }

  const last = segments[segments.length - 1];

  points.push({
    x: screenX(last.x, camera, width),
    y: screenY(last.y, camera, height),
    index: segments.length - 1,
  });

  if (points.length < 2) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Outer soft shadow
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }

  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = radius * 2.65;
  ctx.stroke();

  // Boost glow
  if (worm.boosting && GAME_CONFIG.boost.enabled) {
    ctx.save();
    ctx.shadowColor = worm.skin.trailColor;
    ctx.shadowBlur = radius * 2.8;
    ctx.strokeStyle = worm.skin.trailColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = radius * 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // Main smooth body
  const gradient = ctx.createLinearGradient(
    points[0].x - radius,
    points[0].y - radius,
    points[0].x + radius * 2,
    points[0].y + radius * 2
  );

  gradient.addColorStop(0, worm.skin.secondaryColor);
  gradient.addColorStop(0.35, worm.skin.bodyColor);
  gradient.addColorStop(0.75, worm.skin.headColor);
  gradient.addColorStop(1, worm.skin.secondaryColor);

  ctx.strokeStyle = gradient;
  ctx.lineWidth = radius * 2.12;
  ctx.stroke();

  // Body highlight
  ctx.beginPath();
  ctx.moveTo(points[0].x - radius * 0.12, points[0].y - radius * 0.35);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(
      points[i].x - radius * 0.12,
      points[i].y - radius * 0.35
    );
  }

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = radius * 0.38;
  ctx.stroke();

  // Individual glossy body segments
  const segmentStep = camera.zoom < 0.7 ? 5 : 2;

  for (let i = 0; i < points.length; i += segmentStep) {
    const point = points[i];

    const segmentGradient = ctx.createRadialGradient(
      point.x - radius * 0.35,
      point.y - radius * 0.42,
      radius * 0.05,
      point.x,
      point.y,
      radius * 1.15
    );

    segmentGradient.addColorStop(0, worm.skin.secondaryColor);
    segmentGradient.addColorStop(0.42, worm.skin.bodyColor);
    segmentGradient.addColorStop(1, worm.skin.headColor);

    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * 0.91, 0, Math.PI * 2);
    ctx.fillStyle = segmentGradient;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      point.x - radius * 0.25,
      point.y - radius * 0.32,
      radius * 0.17,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255,0.27)";
    ctx.fill();
  }

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  x: number,
  y: number,
  radius: number
) {
  ctx.save();

  // Outer glow
  ctx.shadowColor = worm.skin.headColor;
  ctx.shadowBlur = worm.boosting ? radius * 3 : radius * 1.2;

  const headGradient = ctx.createRadialGradient(
    x - radius * 0.42,
    y - radius * 0.48,
    radius * 0.08,
    x,
    y,
    radius * 1.25
  );

  headGradient.addColorStop(0, worm.skin.secondaryColor);
  headGradient.addColorStop(0.4, worm.skin.bodyColor);
  headGradient.addColorStop(1, worm.skin.headColor);

  ctx.beginPath();
  ctx.arc(x, y, radius * 1.19, 0, Math.PI * 2);
  ctx.fillStyle = headGradient;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = worm.skin.secondaryColor;
  ctx.lineWidth = Math.max(1, radius * 0.13);
  ctx.stroke();

  // Head reflection
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.28,
    y - radius * 0.48,
    radius * 0.42,
    radius * 0.19,
    -0.5,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "rgba(255,255,255,0.30)";
  ctx.fill();

  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  x: number,
  y: number,
  radius: number
) {
  const fx = Math.cos(worm.angle);
  const fy = Math.sin(worm.angle);

  const px = -fy;
  const py = fx;

  const eyeForward = radius * 0.42;
  const eyeSide = radius * 0.53;
  const eyeRadius = radius * 0.36;

  for (const side of [-1, 1]) {
    const ex = x + fx * eyeForward + px * eyeSide * side;
    const ey = y + fy * eyeForward + py * eyeSide * side;

    // Eye socket
    ctx.beginPath();
    ctx.arc(ex, ey, eyeRadius * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fill();

    // White eye
    ctx.beginPath();
    ctx.arc(ex, ey, eyeRadius, 0, Math.PI * 2);
    ctx.fillStyle = worm.skin.eyeColor;
    ctx.fill();

    // Pupil
    const pupilX = ex + fx * radius * 0.11;
    const pupilY = ey + fy * radius * 0.11;

    ctx.beginPath();
    ctx.arc(pupilX, pupilY, radius * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = "#101827";
    ctx.fill();

    // Eye reflection
    ctx.beginPath();
    ctx.arc(
      pupilX - radius * 0.065,
      pupilY - radius * 0.07,
      radius * 0.075,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  }
}

function drawPlayerLabel(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  x: number,
  y: number,
  radius: number
) {
  if (!GAME_CONFIG.rendering.showPlayerNames) return;

  const name = worm.name || "Player";
  const fontSize = Math.max(10, radius * 0.8);

  ctx.save();

  ctx.font = `bold ${fontSize}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(name).width;
  const boxWidth = textWidth + 20;
  const boxHeight = fontSize + 10;

  const bx = x - boxWidth / 2;
  const by = y - radius * 2.4 - boxHeight;

  ctx.beginPath();
  ctx.roundRect(bx, by, boxWidth, boxHeight, 8);

  ctx.fillStyle = "rgba(9,13,24,0.88)";
  ctx.fill();

  ctx.strokeStyle = "rgba(139,124,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#F4F7FF";
  ctx.fillText(name, x, by + boxHeight / 2);

  ctx.restore();
}

export function drawWorm(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  if (!worm.alive || worm.segments.length === 0) return;

  const radius = Math.max(2, worm.radius * camera.zoom);

  const headX = screenX(worm.x, camera, viewportWidth);
  const headY = screenY(worm.y, camera, viewportHeight);

  ctx.save();

  drawBody(
    ctx,
    worm,
    camera,
    viewportWidth,
    viewportHeight,
    radius
  );

  drawHead(ctx, worm, headX, headY, radius);

  if (GAME_CONFIG.rendering.showWormEyes) {
    drawEyes(ctx, worm, headX, headY, radius);
  }

  drawPlayerLabel(ctx, worm, headX, headY, radius);

  ctx.restore();
}