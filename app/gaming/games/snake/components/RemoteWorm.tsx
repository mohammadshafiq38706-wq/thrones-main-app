"use client";

import { WormPlayerState } from "../multiplayer/playerStateService";

interface Props {
  player: WormPlayerState;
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

  return (
    <g>
      {segments
        .slice()
        .reverse()
        .map((segment, index) => (
          <circle
            key={index}
            cx={segment.x - cameraX}
            cy={segment.y - cameraY}
            r={12 - Math.min(index * 0.15, 3)}
            fill="#FFB86B"
            stroke="#090D18"
            strokeWidth="1"
          />
        ))}

      <circle
        cx={player.x - cameraX}
        cy={player.y - cameraY}
        r={15}
        fill="#FFB86B"
      />

      <g
        transform={`
          translate(
            ${player.x - cameraX},
            ${player.y - cameraY}
          )
          rotate(${angle * 180 / Math.PI})
        `}
      >
        <circle cx="6" cy="-6" r="3" fill="white" />
        <circle cx="6" cy="6" r="3" fill="white" />

        <circle cx="7" cy="-6" r="1.5" fill="#090D18" />
        <circle cx="7" cy="6" r="1.5" fill="#090D18" />
      </g>
    </g>
  );
}