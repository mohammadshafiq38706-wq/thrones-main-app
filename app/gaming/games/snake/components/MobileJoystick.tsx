"use client";

import { useRef, useState } from "react";

interface Props {
  onMove: (angle: number | null) => void;
}

export default function MobileJoystick({
  onMove,
}: Props) {
  const [active, setActive] = useState(false);

  const joystickRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef<number | null>(null);

  const updateDirection = (
    clientX: number,
    clientY: number
  ) => {
    const element = joystickRef.current;

    if (!element) return;

    const rect = element.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;

    if (Math.hypot(dx, dy) < 8) return;

    const angle = Math.atan2(dy, dx);

    onMove(angle);
  };

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.pointerType === "mouse") return;

    event.preventDefault();

    pointerRef.current = event.pointerId;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    setActive(true);

    updateDirection(
      event.clientX,
      event.clientY
    );
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (pointerRef.current !== event.pointerId) {
      return;
    }

    event.preventDefault();

    updateDirection(
      event.clientX,
      event.clientY
    );
  };

  const handlePointerUp = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (pointerRef.current !== event.pointerId) {
      return;
    }

    pointerRef.current = null;

    setActive(false);

    onMove(null);
  };

  return (
    <div
      ref={joystickRef}
      className={`worm-joystick ${
        active ? "active" : ""
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="worm-joystick-ring">
        <div className="worm-joystick-center">
          <span>●</span>
        </div>
      </div>
    </div>
  );
}