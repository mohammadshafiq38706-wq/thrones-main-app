"use client";

import type { WormPlayerPosition } from "../multiplayer/multiplayerTypes";

interface Props {
  player: WormPlayerPosition;
  cameraX: number;
  cameraY: number;
}

export default function RemoteWorm({
  player,
  cameraX,
  cameraY,
}: Props) {
  if (!player.alive) return null;

  const angle = Math.atan2(
    player.direction_y,
    player.direction_x
  );

  const segmentCount = 18;
  const spacing = 10;

  const segments = Array.from(
    { length: segmentCount },
    (_, index) => {
      const distance = index * spacing;

      return {
        x: player.x - Math.cos(angle) * distance,
        y: player.y - Math.sin(angle) * distance,
      };
    }
  );

  const screenX = player.x - cameraX;
  const screenY = player.y - cameraY;

  return (
    <g>
      {/* Remote worm body */}
      {segments
        .slice()
        .reverse()
        .map((segment, index) => {
          const radius = Math.max(
            9,
            12 - Math.min(index * 0.15, 3)
          );

          return (
            <circle
              key={index}
              cx={segment.x - cameraX}
              cy={segment.y - cameraY}
              r={radius}
              fill="#FFB86B"
              stroke="#090D18"
              strokeWidth="1"
            />
          );
        })}

      {/* Worm head */}
      <circle
        cx={screenX}
        cy={screenY}
        r={15}
        fill="#FFB86B"
        stroke="#090D18"
        strokeWidth="1.5"
      />

      {/* Eyes */}
      <g
        transform={`
          translate(${screenX}, ${screenY})
          rotate(${(angle * 180) / Math.PI})
        `}
      >
        <circle
          cx="6"
          cy="-6"
          r="3"
          fill="#FFFFFF"
        />

        <circle
          cx="6"
          cy="6"
          r="3"
          fill="#FFFFFF"
        />

        <circle
          cx="7"
          cy="-6"
          r="1.5"
          fill="#090D18"
        />

        <circle
          cx="7"
          cy="6"
          r="1.5"
          fill="#090D18"
        />
      </g>
    </g>
  );
}