"use client";

// =====================================================
// THRONES WORMS ARENA
// PREMIUM REMOTE WORM RENDERER
// MIDNIGHT ROYAL EDITION
// =====================================================

import type {
  WormPlayerPosition,
} from "../multiplayer/multiplayerTypes";

interface Props {
  player: WormPlayerPosition;
  cameraX: number;
  cameraY: number;
}

// =====================================================
// COMPONENT
// =====================================================

export default function RemoteWorm({
  player,
  cameraX,
  cameraY,
}: Props) {
  if (!player.alive) return null;

  // ===================================================
  // PLAYER DIRECTION
  // ===================================================

  const angle = Math.atan2(
    player.direction_y,
    player.direction_x
  );

  // ===================================================
  // COLORS
  // ===================================================

  const bodyColor = "#FFB86B";
  const darkColor = "#C96D36";
  const highlightColor = "#FFE0AE";

  // Unique SVG IDs
  const safeId = player.user_id.replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );

  const gradientId = `remote-gradient-${safeId}`;
  const headGradientId = `remote-head-${safeId}`;
  const glowId = `remote-glow-${safeId}`;

  // ===================================================
  // BODY CONFIGURATION
  // ===================================================

  const segmentCount = 22;
  const spacing = 10;
  const headRadius = 15;

  // ===================================================
  // BODY SEGMENTS
  // ===================================================

  const segments = Array.from(
    { length: segmentCount },
    (_, index) => {
      const distance = index * spacing;

      const radius = Math.max(
        8,
        13 - index * 0.18
      );

      return {
        x:
          player.x -
          Math.cos(angle) * distance,

        y:
          player.y -
          Math.sin(angle) * distance,

        radius,
      };
    }
  );

  // ===================================================
  // SCREEN POSITION
  // ===================================================

  const screenX = player.x - cameraX;
  const screenY = player.y - cameraY;

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <g
      pointerEvents="none"
      className="thrones-remote-worm"
    >
      {/* =============================================
          SVG DEFINITIONS
      ============================================= */}

      <defs>
        {/* BODY GRADIENT */}

        <linearGradient
          id={gradientId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop
            offset="0%"
            stopColor={highlightColor}
          />

          <stop
            offset="45%"
            stopColor={bodyColor}
          />

          <stop
            offset="100%"
            stopColor={darkColor}
          />
        </linearGradient>

        {/* HEAD GRADIENT */}

        <radialGradient
          id={headGradientId}
          cx="35%"
          cy="25%"
          r="75%"
        >
          <stop
            offset="0%"
            stopColor="#FFF1D9"
          />

          <stop
            offset="45%"
            stopColor="#FFC27F"
          />

          <stop
            offset="100%"
            stopColor="#D8793D"
          />
        </radialGradient>

        {/* GLOW */}

        <filter
          id={glowId}
          x="-100%"
          y="-100%"
          width="300%"
          height="300%"
        >
          <feGaussianBlur
            stdDeviation="4"
            result="blur"
          />

          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* =============================================
          BODY SHADOW
      ============================================= */}

      {segments
        .slice()
        .reverse()
        .map((segment, index) => (
          <circle
            key={`shadow-${index}`}
            cx={segment.x - cameraX + 2}
            cy={segment.y - cameraY + 3}
            r={segment.radius}
            fill="#000000"
            opacity="0.25"
          />
        ))}

      {/* =============================================
          BODY SEGMENTS
      ============================================= */}

      {segments
        .slice()
        .reverse()
        .map((segment, index) => (
          <g key={`body-${index}`}>
            <circle
              cx={segment.x - cameraX}
              cy={segment.y - cameraY}
              r={segment.radius}
              fill={`url(#${gradientId})`}
              stroke="#7E472D"
              strokeWidth="1"
            />

            {/* BODY HIGHLIGHT */}

            <ellipse
              cx={segment.x - cameraX - 2}
              cy={segment.y - cameraY - 3}
              rx={segment.radius * 0.48}
              ry={segment.radius * 0.24}
              fill="#FFFFFF"
              opacity="0.25"
            />
          </g>
        ))}

      {/* =============================================
          HEAD GLOW
      ============================================= */}

      <circle
        cx={screenX}
        cy={screenY}
        r={headRadius + 5}
        fill={bodyColor}
        opacity="0.18"
        filter={`url(#${glowId})`}
      />

      {/* =============================================
          HEAD SHADOW
      ============================================= */}

      <circle
        cx={screenX + 2}
        cy={screenY + 3}
        r={headRadius}
        fill="#000000"
        opacity="0.3"
      />

      {/* =============================================
          HEAD
      ============================================= */}

      <circle
        cx={screenX}
        cy={screenY}
        r={headRadius}
        fill={`url(#${headGradientId})`}
        stroke="#9A572F"
        strokeWidth="1.5"
      />

      {/* HEAD HIGHLIGHT */}

      <ellipse
        cx={screenX - 4}
        cy={screenY - 6}
        rx="5"
        ry="3"
        fill="#FFFFFF"
        opacity="0.35"
      />

      {/* =============================================
          EYES
      ============================================= */}

      <g
        transform={`
          translate(${screenX}, ${screenY})
          rotate(${(angle * 180) / Math.PI})
        `}
      >
        {/* LEFT EYE SOCKET */}

        <circle
          cx="6"
          cy="-6"
          r="4.5"
          fill="#9A572F"
        />

        {/* RIGHT EYE SOCKET */}

        <circle
          cx="6"
          cy="6"
          r="4.5"
          fill="#9A572F"
        />

        {/* LEFT EYE */}

        <circle
          cx="7"
          cy="-6"
          r="3.4"
          fill="#FFFFFF"
        />

        {/* RIGHT EYE */}

        <circle
          cx="7"
          cy="6"
          r="3.4"
          fill="#FFFFFF"
        />

        {/* LEFT PUPIL */}

        <circle
          cx="8.2"
          cy="-6"
          r="1.8"
          fill="#090D18"
        />

        {/* RIGHT PUPIL */}

        <circle
          cx="8.2"
          cy="6"
          r="1.8"
          fill="#090D18"
        />

        {/* EYE REFLECTION */}

        <circle
          cx="8.8"
          cy="-7"
          r="0.7"
          fill="#FFFFFF"
        />

        <circle
          cx="8.8"
          cy="5"
          r="0.7"
          fill="#FFFFFF"
        />
      </g>
    </g>
  );
}

// =====================================================
// END REMOTE WORM
// =====================================================