"use client";

import { useEffect, useState } from "react";

type OrientationLock = {
  lock?: (
    orientation: "landscape" | "portrait"
  ) => Promise<void>;
};

export default function OrientationGuard() {
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const mobile =
        window.matchMedia("(max-width: 900px)").matches ||
        navigator.maxTouchPoints > 0;

      const portrait =
        window.innerHeight > window.innerWidth;

      setIsMobile(mobile);
      setIsPortrait(portrait);
    };

    checkOrientation();

    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);

    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  useEffect(() => {
    if (!isMobile || isPortrait) return;

    const orientation = screen.orientation as unknown as OrientationLock;

    if (typeof orientation.lock === "function") {
      orientation.lock("landscape").catch(() => {
        // Browser may deny orientation lock.
      });
    }

    return () => {
      // Do not force unlock when the component unmounts.
    };
  }, [isMobile, isPortrait]);

  if (!isMobile || !isPortrait) {
    return null;
  }

  return (
    <div className="orientation-guard">
      <div className="orientation-guard-card">
        <div className="orientation-icon">📱</div>

        <h2>Rotate Your Device</h2>

        <p>
          THRONES Worms Arena is optimized
          for landscape gameplay.
        </p>

        <div className="orientation-arrow">
          ↻
        </div>

        <span>Turn your phone sideways to continue</span>
      </div>

      <style jsx>{`
        .orientation-guard {
          position: fixed;
          inset: 0;
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #090d18;
          color: #f4f7ff;
          padding: 24px;
          text-align: center;
        }

        .orientation-guard-card {
          width: 100%;
          max-width: 360px;
          padding: 32px 24px;
          border: 1px solid rgba(139, 124, 255, 0.35);
          border-radius: 24px;
          background: #151f31;
          box-shadow: 0 20px 70px rgba(0, 0, 0, 0.4);
        }

        .orientation-icon {
          font-size: 54px;
          margin-bottom: 18px;
        }

        h2 {
          font-size: 24px;
          margin: 0 0 12px;
        }

        p {
          color: #98a5bc;
          line-height: 1.6;
          margin-bottom: 20px;
        }

        .orientation-arrow {
          color: #63e6be;
          font-size: 48px;
          margin: 12px 0;
          animation: rotate 2s infinite ease-in-out;
        }

        span {
          color: #98a5bc;
          font-size: 13px;
        }

        @keyframes rotate {
          0%, 100% {
            transform: rotate(0deg);
          }
          50% {
            transform: rotate(90deg);
          }
        }
      `}</style>
    </div>
  );
}