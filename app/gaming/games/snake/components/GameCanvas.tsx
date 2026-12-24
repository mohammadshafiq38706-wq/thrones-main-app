"use client";

type Props = {
  running: boolean;
};

export default function GameCanvas({ running }: Props) {
  return (
    <div className="worm-arena">
      <div className="worm-arena-grid" />

      <div className="worm-arena-glow" />

      <div className="worm-arena-center">
        {!running && (
          <div className="worm-arena-watermark">
            THRONES
          </div>
        )}
      </div>

      <div className="worm-arena-status">
        {running ? "ARENA ACTIVE" : "ARENA READY"}
      </div>
    </div>
  );
}