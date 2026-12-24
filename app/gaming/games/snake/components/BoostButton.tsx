"use client";

type Props = {
  boosting: boolean;
  onBoostChange: (value: boolean) => void;
};

export default function BoostButton({
  boosting,
  onBoostChange,
}: Props) {
  return (
    <button
      className={`worm-boost-button ${
        boosting ? "boost-active" : ""
      }`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onBoostChange(true);
      }}
      onPointerUp={() => onBoostChange(false)}
      onPointerCancel={() => onBoostChange(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span>⚡</span>
      <strong>BOOST</strong>
    </button>
  );
}