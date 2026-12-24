"use client";

import { useEffect, useState } from "react";

export default function OrientationGuard() {
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    function checkOrientation() {
      setPortrait(
        window.innerHeight > window.innerWidth
      );
    }

    checkOrientation();

    window.addEventListener("resize", checkOrientation);

    window.addEventListener(
      "orientationchange",
      checkOrientation
    );

    return () => {
      window.removeEventListener("resize", checkOrientation);

      window.removeEventListener(
        "orientationchange",
        checkOrientation
      );
    };
  }, []);

  useEffect(() => {
    async function lockLandscape() {
      try {
        if (
          window.matchMedia("(max-width: 900px)").matches &&
          screen.orientation &&
          "lock" in screen.orientation
        ) {
          await screen.orientation.lock("landscape");
        }
      } catch {
        // Browser may not support orientation locking.
      }
    }

    return () => {
      if (screen.orientation && "unlock" in screen.orientation) {
        try {
          screen.orientation.unlock();
        } catch {
          // Ignore unsupported browser behavior.
        }
      }
    };
  }, []);

  if (!portrait) return null;

  return (
    <div className="orientation-guard">
      <div className="orientation-content">
        <span className="orientation-icon">📱</span>

        <h2>Rotate Your Device</h2>

        <p>
          THRONES Worms Arena खेलने के लिए
          मोबाइल Landscape Mode में करें।
        </p>

        <strong>ROTATE TO PLAY</strong>
      </div>
    </div>
  );
}