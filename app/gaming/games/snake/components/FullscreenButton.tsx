"use client";

import { useState } from "react";

export default function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();

        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();

        setIsFullscreen(false);
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }

  return (
    <button
      className="fullscreen-button"
      onClick={toggleFullscreen}
      aria-label="Toggle fullscreen"
    >
      {isFullscreen ? "⛶ Exit" : "⛶ Fullscreen"}
    </button>
  );
}