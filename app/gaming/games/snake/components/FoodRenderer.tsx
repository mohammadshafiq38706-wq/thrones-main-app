"use client";

import type {
  Food,
  Camera,
} from "../config/gameTypes";

import { GAME_CONFIG } from "../config/gameConfig";

const FOOD_EMOJIS: Record<string, string> = {
  burger: "🍔",
  pizza: "🍕",
  hotdog: "🌭",
  donut: "🍩",
  cake: "🍰",
  strawberry: "🍓",
  orange: "🍊",
  watermelon: "🍉",
  grapes: "🍇",
  candy: "🍬",
  lollipop: "🍭",
  pellet: "●",
};

export function drawFoods(
  ctx: CanvasRenderingContext2D,
  foods: Food[],
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  const zoom = Math.max(0.1, camera.zoom);

  const pixelPadding = 60;

  for (const food of foods) {
    const x =
      (food.x - camera.x) * zoom +
      viewportWidth / 2;

    const y =
      (food.y - camera.y) * zoom +
      viewportHeight / 2;

    const radius = Math.max(
      2,
      food.radius * zoom
    );

    // Skip foods outside visible screen.
    if (
      x < -pixelPadding ||
      y < -pixelPadding ||
      x > viewportWidth + pixelPadding ||
      y > viewportHeight + pixelPadding
    ) {
      continue;
    }

    const pulse =
      GAME_CONFIG.food.pulse
        ? 1 + Math.sin(food.pulse) * 0.08
        : 1;

    const emoji =
      FOOD_EMOJIS[food.type] || "🍬";

    ctx.save();

    ctx.translate(x, y);

    ctx.rotate(food.rotation);

    ctx.scale(pulse, pulse);

    // Food glow.
    ctx.shadowColor = food.color;

    ctx.shadowBlur = Math.min(
      18,
      8 * zoom
    );

    if (food.type === "pellet") {
      // Pellet outer glow.
      ctx.beginPath();

      ctx.arc(
        0,
        0,
        radius * 1.25,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = `${food.color}44`;

      ctx.fill();

      // Pellet center.
      ctx.beginPath();

      ctx.arc(
        0,
        0,
        radius,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = food.color;

      ctx.fill();

      // Small highlight.
      ctx.beginPath();

      ctx.arc(
        -radius * 0.3,
        -radius * 0.3,
        Math.max(1, radius * 0.25),
        0,
        Math.PI * 2
      );

      ctx.fillStyle = "#FFFFFF";

      ctx.fill();

      ctx.restore();

      continue;
    }

    // Emoji rendering.
    const fontSize = Math.max(
      10,
      Math.min(48, radius * 2.2)
    );

    ctx.font =
      ` ${fontSize}px "Apple Color Emoji", ` +
      `"Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

    ctx.textAlign = "center";

    ctx.textBaseline = "middle";

    ctx.fillText(
      emoji,
      0,
      0
    );

    ctx.restore();
  }
}