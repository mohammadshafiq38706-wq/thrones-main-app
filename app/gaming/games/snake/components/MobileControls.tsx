"use client";

import { useRef, useState } from "react";

type MobileControlsProps = {
  onDirection: (angle: number | null) => void;
  onBoost: (boosting: boolean) => void;
  joystickSide?: "left" | "right";
};

export default function MobileControls({
  onDirection,
  onBoost,
  joystickSide = "left",
}: MobileControlsProps) {
  const joystickRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef<number | null>(null);

  const [stick, setStick] = useState({
    x: 0,
    y: 0,
  });

  const [boosting, setBoosting] = useState(false);

  function handleJoystick(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    if (event.pointerType !== "touch") return;

    const element = joystickRef.current;

    if (!element) return;

    const rect = element.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;

    const centerY = rect.top + rect.height / 2;

    const dx = event.clientX - centerX;

    const dy = event.clientY - centerY;

    const distance = Math.hypot(dx, dy);

    const maxDistance = rect.width * 0.32;

    const ratio = distance > maxDistance
      ? maxDistance / distance
      : 1;

    const x = dx * ratio;

    const y = dy * ratio;

    setStick({ x, y });

    if (distance > 8) {
      onDirection(Math.atan2(dy, dx));
    } else {
      onDirection(null);
    }
  }

  function startJoystick(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    if (event.pointerType !== "touch") return;

    event.preventDefault();

    if (pointerRef.current !== null) return;

    pointerRef.current = event.pointerId;

    event.currentTarget.setPointerCapture(event.pointerId);

    handleJoystick(event);
  }

  function moveJoystick(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    if (pointerRef.current !== event.pointerId) return;

    handleJoystick(event);
  }

  function stopJoystick(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    if (pointerRef.current !== event.pointerId) return;

    pointerRef.current = null;

    setStick({ x: 0, y: 0 });

    onDirection(null);
  }

  function startBoost(
    event: React.PointerEvent<HTMLButtonElement>
  ) {
    if (event.pointerType !== "touch") return;

    event.preventDefault();

    event.currentTarget.setPointerCapture(event.pointerId);

    setBoosting(true);

    onBoost(true);
  }

  function stopBoost() {
    setBoosting(false);

    onBoost(false);
  }

  return (
    <div className="mobile-controls">

      <div
        ref={joystickRef}
        className={`mobile-joystick joystick-${joystickSide}`}
        onPointerDown={startJoystick}
        onPointerMove={moveJoystick}
        onPointerUp={stopJoystick}
        onPointerCancel={stopJoystick}
      >
        <div className="joystick-ring">

          <div
            className="joystick-stick"
            style={{
              transform: `translate(${stick.x}px, ${stick.y}px)`,
            }}
          />

        </div>
      </div>

      <button
        className={`boost-button ${boosting ? "boost-active" : ""}`}
        onPointerDown={startBoost}
        onPointerUp={stopBoost}
        onPointerCancel={stopBoost}
        onLostPointerCapture={stopBoost}
      >
        <span>⚡</span>
        BOOST
      </button>

    </div>
  );
}