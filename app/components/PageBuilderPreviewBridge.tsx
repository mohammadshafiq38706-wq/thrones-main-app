"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const OWNER_PREVIEW_ORIGIN = "https://thrones-admin-free-server.onrender.com";

type PreviewDraft = {
  title?: string;
  subtitle?: string;
};

export default function PageBuilderPreviewBridge() {
  const pathname = usePathname();
  const [preview, setPreview] = useState<PreviewDraft | null>(null);

  useEffect(() => {
    const enabled = new URLSearchParams(window.location.search).get("thronesPreview") === "1";
    if (!enabled || window.parent === window) return;

    const reportRoute = () => {
      window.parent.postMessage(
        { type: "THRONES_PREVIEW_ROUTE", pathname: pathname || "/" },
        OWNER_PREVIEW_ORIGIN
      );
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== OWNER_PREVIEW_ORIGIN || event.source !== window.parent) return;
      const data = event.data;
      if (!data || data.type !== "THRONES_PAGE_BUILDER_DRAFT" || data.schemaVersion !== 1) return;
      if (typeof data.config?.title !== "string" || typeof data.config?.subtitle !== "string") return;
      setPreview({ title: data.config.title.slice(0, 64), subtitle: data.config.subtitle.slice(0, 120) });
    };

    window.addEventListener("message", onMessage);
    reportRoute();
    return () => window.removeEventListener("message", onMessage);
  }, [pathname]);

  if (!preview || typeof window === "undefined" || window.parent === window) return null;
  if (new URLSearchParams(window.location.search).get("thronesPreview") !== "1") return null;

  return (
    <aside
      aria-label="Owner Page Builder preview overlay"
      style={{
        position: "fixed",
        zIndex: 2147483000,
        left: 12,
        right: 12,
        bottom: 12,
        maxWidth: 520,
        margin: "0 auto",
        padding: "12px 16px",
        border: "1px solid rgba(139,124,255,.55)",
        borderRadius: 14,
        background: "rgba(9,13,24,.94)",
        color: "#F4F7FF",
        boxShadow: "0 12px 40px rgba(0,0,0,.35)",
        pointerEvents: "none",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <div style={{ color: "#63E6BE", fontSize: 10, letterSpacing: 1.4, fontWeight: 800 }}>OWNER PREVIEW · DRAFT ONLY</div>
      <strong style={{ display: "block", marginTop: 4, fontSize: 16 }}>{preview.title || "Screen preview"}</strong>
      {preview.subtitle && <span style={{ display: "block", marginTop: 3, color: "#98A5BC", fontSize: 12 }}>{preview.subtitle}</span>}
    </aside>
  );
}
