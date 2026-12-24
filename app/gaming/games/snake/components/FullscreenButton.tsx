"use client";

type Props = {
  onFullscreen: () => void;
};

export default function FullscreenButton({
  onFullscreen,
}: Props) {
  return (
    <button
      className="worm-fullscreen-button"
      onClick={onFullscreen}
      aria-label="Toggle fullscreen"
      title="Fullscreen"
    >
      ⛶
    </button>
  );
}