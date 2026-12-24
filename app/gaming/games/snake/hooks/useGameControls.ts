"use client";

import { useEffect } from "react";

type GameControlsOptions = {
  enabled: boolean;

  onDirection: (angle: number | null) => void;

  onBoost: (boosting: boolean) => void;

  onPause: () => void;
};

export function useGameControls({
  enabled,
  onDirection,
  onBoost,
  onPause,
}: GameControlsOptions) {
  useEffect(() => {
    if (!enabled) return;

    const keys = new Set<string>();

    let boostActive = false;

    function updateControls() {
      let dx = 0;
      let dy = 0;

      if (
        keys.has("arrowup") ||
        keys.has("w")
      ) dy -= 1;

      if (
        keys.has("arrowdown") ||
        keys.has("s")
      ) dy += 1;

      if (
        keys.has("arrowleft") ||
        keys.has("a")
      ) dx -= 1;

      if (
        keys.has("arrowright") ||
        keys.has("d")
      ) dx += 1;

      if (dx !== 0 || dy !== 0) {
        onDirection(Math.atan2(dy, dx));
      }

      const shouldBoost = keys.has(" ");

      if (shouldBoost !== boostActive) {
        boostActive = shouldBoost;

        onBoost(shouldBoost);
      }
    }

    function keyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();

      if (
        key.startsWith("arrow") ||
        key === " "
      ) {
        event.preventDefault();
      }

      if (
        key === "escape" ||
        key === "p"
      ) {
        if (!event.repeat) {
          onPause();
        }

        return;
      }

      keys.add(key);

      updateControls();
    }

    function keyUp(event: KeyboardEvent) {
      keys.delete(event.key.toLowerCase());

      updateControls();

      if (!keys.has(" ")) {
        boostActive = false;

        onBoost(false);
      }
    }

    function blur() {
      keys.clear();

      boostActive = false;

      onDirection(null);

      onBoost(false);
    }

    window.addEventListener("keydown", keyDown);

    window.addEventListener("keyup", keyUp);

    window.addEventListener("blur", blur);

    return () => {
      window.removeEventListener("keydown", keyDown);

      window.removeEventListener("keyup", keyUp);

      window.removeEventListener("blur", blur);

      blur();
    };
  }, [
    enabled,
    onDirection,
    onBoost,
    onPause,
  ]);
}