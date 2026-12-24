import type {
  Food,
  Camera,
} from "../config/gameTypes";

export function drawFoods(
  ctx: CanvasRenderingContext2D,
  foods: Food[],
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number
) {
  const emojis: Record<string, string> = {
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

  for (const food of foods) {
    const x =
      (food.x - camera.x) * camera.zoom +
      viewportWidth / 2;

    const y =
      (food.y - camera.y) * camera.zoom +
      viewportHeight / 2;

    const radius = food.radius * camera.zoom;

    // Don't draw food outside visible viewport.
    if (
      x < -40 ||
      y < -40 ||
      x > viewportWidth + 40 ||
      y > viewportHeight + 40
    ) {
      continue;
    }

    const pulse =
      1 + Math.sin(food.pulse) * 0.08;

    ctx.save();

    ctx.translate(x, y);

    ctx.rotate(food.rotation);

    ctx.scale(pulse, pulse);

    // Food glow
    ctx.shadowColor = food.color;
    ctx.shadowBlur = 8 * camera.zoom;

    if (food.type === "pellet") {
      ctx.beginPath();

      ctx.arc(
        0,
        0,
        Math.max(2, radius),
        0,
        Math.PI * 2
      );

      ctx.fillStyle = food.color;
      ctx.fill();

      ctx.restore();

      continue;
    }

    // Emoji food
    ctx.font = `${Math.max(
      10,
      radius * 2.2
    )}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
      emojis[food.type] || "🍬",
      0,
      0
    );

    ctx.restore();
  }
}