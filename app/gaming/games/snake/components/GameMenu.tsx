"use client";

type Props = {
  onStart: () => void;
};

export default function GameMenu({ onStart }: Props) {
  return (
    <div className="worm-overlay">
      <div className="worm-menu-card">
        <div className="worm-menu-logo">THRONES</div>

        <div className="worm-menu-subtitle">
          WORMS ARENA
        </div>

        <div className="worm-menu-orb">🐍</div>

        <h1>CREATE YOUR WORLD</h1>

        <p>
          Enter the arena. Eat, grow and become the
          ultimate worm champion.
        </p>

        <button
          className="worm-primary-button"
          onClick={onStart}
        >
          PLAY NOW
          <span> →</span>
        </button>

        <div className="worm-menu-footer">
          FREE TO PLAY · THRONES ARENA
        </div>
      </div>
    </div>
  );
}