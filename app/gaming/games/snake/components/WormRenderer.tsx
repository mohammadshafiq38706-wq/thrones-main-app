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

  const radius = Math.max(
    2,
    worm.radius * camera.zoom
  );

  const segments = worm.segments;

  const headX = screenX(worm.x);
  const headY = screenY(worm.y);

  ctx.save();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // BODY PATH
  const drawBodyPath = () => {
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
  };

  // BODY SHADOW
  drawBodyPath();

  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = radius * 2.6;
  ctx.stroke();

  // BOOST GLOW
  if (worm.boosting) {
    drawBodyPath();

    ctx.strokeStyle = worm.skin.secondaryColor;
    ctx.lineWidth = radius * 2.5;

    ctx.shadowColor = worm.skin.headColor;
    ctx.shadowBlur = radius * 1.8;

    ctx.stroke();

    ctx.shadowBlur = 0;
  }

  // MAIN BODY GRADIENT
  drawBodyPath();

  const bodyGradient = ctx.createLinearGradient(
    headX - radius * 2,
    headY - radius * 2,
    headX + radius * 2,
    headY + radius * 2
  );

  bodyGradient.addColorStop(
    0,
    worm.skin.secondaryColor
  );

  bodyGradient.addColorStop(
    0.5,
    worm.skin.bodyColor
  );

  bodyGradient.addColorStop(
    1,
    worm.skin.headColor
  );

  ctx.strokeStyle = bodyGradient;
  ctx.lineWidth = radius * 2;
  ctx.stroke();

  // BODY HIGHLIGHT
  drawBodyPath();

  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = radius * 0.55;
  ctx.stroke();

  // HEAD GLOW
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
    ? radius * 2
    : radius * 0.8;

  ctx.fill();

  ctx.shadowBlur = 0;

  // HEAD GRADIENT
  const headGradient = ctx.createRadialGradient(
    headX - radius * 0.4,
    headY - radius * 0.5,
    radius * 0.1,
    headX,
    headY,
    radius * 1.3
  );

  headGradient.addColorStop(
    0,
    worm.skin.secondaryColor
  );

  headGradient.addColorStop(
    1,
    worm.skin.headColor
  );

  ctx.beginPath();

  ctx.arc(
    headX,
    headY,
    radius * 1.2,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = headGradient;
  ctx.fill();

  // HEAD OUTLINE
  ctx.strokeStyle = worm.skin.bodyColor;

  ctx.lineWidth = Math.max(
    1,
    radius * 0.16
  );

  ctx.stroke();

  // EYE DIRECTIONS
  const eyeDistance = radius * 0.65;
  const eyeForward = radius * 0.55;

  const perpendicularX = -Math.sin(worm.angle);
  const perpendicularY = Math.cos(worm.angle);

  const forwardX = Math.cos(worm.angle);
  const forwardY = Math.sin(worm.angle);

  // EYES
  [-1, 1].forEach((side) => {
    const eyeX =
      headX +
      forwardX * eyeForward +
      perpendicularX * eyeDistance * side;

    const eyeY =
      headY +
      forwardY * eyeForward +
      perpendicularY * eyeDistance * side;

    // White eye
    ctx.beginPath();

    ctx.arc(
      eyeX,
      eyeY,
      radius * 0.34,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = worm.skin.eyeColor;
    ctx.fill();

    // Pupil
    ctx.beginPath();

    ctx.arc(
      eyeX + forwardX * radius * 0.09,
      eyeY + forwardY * radius * 0.09,
      radius * 0.16,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#151F31";
    ctx.fill();

    // Eye shine
    ctx.beginPath();

    ctx.arc(
      eyeX + forwardX * radius * 0.06,
      eyeY + forwardY * radius * 0.06,
      radius * 0.065,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  });

  // PLAYER NAME LABEL
  const name = worm.name || "Player";

  const fontSize = Math.max(
    11,
    radius * 0.9
  );

  ctx.font = `bold ${fontSize}px Arial`;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(name).width;

  const labelWidth = textWidth + 16;
  const labelHeight = fontSize + 9;

  const labelX = headX - labelWidth / 2;

  const labelY =
    headY - radius * 2.7 - labelHeight / 2;

  // Glass background
  ctx.beginPath();

  ctx.roundRect(
    labelX,
    labelY,
    labelWidth,
    labelHeight,
    7
  );

  ctx.fillStyle = "rgba(9,13,24,0.88)";
  ctx.fill();

  // Label border
  ctx.strokeStyle = "rgba(139,124,255,0.7)";
  ctx.lineWidth = 1;

  ctx.stroke();

  // Player name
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