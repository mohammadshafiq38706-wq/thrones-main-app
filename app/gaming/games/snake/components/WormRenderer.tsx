import type {
  Worm,
  Camera,
} from "../config/gameTypes";

export function drawWorm(
  ctx: CanvasRenderingContext2D,
  worm: Worm,
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  if (!worm.alive || worm.segments.length === 0) {
    return;
  }

  const screenX = (x: number) =>
    (x - camera.x) * camera.zoom +
    viewportWidth / 2;

  const screenY = (y: number) =>
    (y - camera.y) * camera.zoom +
    viewportHeight / 2;

  const radius = worm.radius * camera.zoom;

  const segments = worm.segments;

  // Worm body shadow
  ctx.save();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  segments.forEach((segment, index) => {
    const x = screenX(segment.x);
    const y = screenY(segment.y);

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = radius * 2.5;
  ctx.stroke();

  // Main body
  ctx.beginPath();

  segments.forEach((segment, index) => {
    const x = screenX(segment.x);
    const y = screenY(segment.y);

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.strokeStyle = worm.skin.bodyColor;
  ctx.lineWidth = radius * 2;
  ctx.stroke();

  // Body highlight
  ctx.beginPath();

  segments.forEach((segment, index) => {
    const x = screenX(segment.x);
    const y = screenY(segment.y);

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.strokeStyle = worm.skin.secondaryColor;
  ctx.lineWidth = radius * 0.7;
  ctx.stroke();

  // Head
  const headX = screenX(worm.x);
  const headY = screenY(worm.y);

  ctx.beginPath();

  ctx.arc(
    headX,
    headY,
    radius * 1.2,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = worm.skin.headColor;
  ctx.fill();

  // Head outline
  ctx.strokeStyle = worm.skin.bodyColor;
  ctx.lineWidth = Math.max(1, radius * 0.15);
  ctx.stroke();

  // Eyes
  const eyeDistance = radius * 0.65;

  const eyeForward = radius * 0.55;

  const perpendicularX = -Math.sin(worm.angle);
  const perpendicularY = Math.cos(worm.angle);

  const forwardX = Math.cos(worm.angle);
  const forwardY = Math.sin(worm.angle);

  const eyePositions = [-1, 1];

  eyePositions.forEach(side => {
    const eyeX =
      headX +
      forwardX * eyeForward +
      perpendicularX * eyeDistance * side;

    const eyeY =
      headY +
      forwardY * eyeForward +
      perpendicularY * eyeDistance * side;

    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      radius * 0.32,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = worm.skin.eyeColor;
    ctx.fill();

    ctx.beginPath();

    ctx.arc(
      eyeX + forwardX * radius * 0.08,
      eyeY + forwardY * radius * 0.08,
      radius * 0.14,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#151F31";
    ctx.fill();
  });

  // Player name
  ctx.font = `bold ${Math.max(11, radius * 0.9)}px Arial`;

  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";

  ctx.fillStyle = "#FFFFFF";

  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 5;

  ctx.fillText(
    worm.name,
    headX,
    headY - radius * 1.8
  );

  ctx.restore();
}