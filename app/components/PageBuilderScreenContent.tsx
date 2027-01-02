"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONFIG_URL = "https://thrones-admin-free-server.onrender.com/api/app-config";
type Item = { label: string; href: string };
type Block = { id: string; type: string; enabled: boolean; title?: string; body?: string; items?: Item[]; backgroundColor?: string; imageUrl?: string };
type Page = { title?: string; subtitle?: string; blocks: Block[]; sections?: { id: string; title?: string; description?: string; enabled: boolean }[] };
type DraftDetail = { screen: string; config: { title: string; subtitle: string; blocks: Block[]; sections: Page["sections"] } };

function parsePage(value: unknown): Page | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const page = value as Record<string, unknown>;
  const allowed = new Set(["announcement", "hero", "text", "link_grid", "category_chips"]);
  const blocks = Array.isArray(page.blocks) ? page.blocks.slice(0, 12).flatMap((raw): Block[] => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const b = raw as Record<string, unknown>;
    if (typeof b.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(b.id) || !allowed.has(String(b.type)) || typeof b.enabled !== "boolean") return [];
    const items = Array.isArray(b.items) ? b.items.slice(0, 8).flatMap((rawItem): Item[] => {
      if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) return [];
      const item = rawItem as Record<string, unknown>;
      if (typeof item.label !== "string" || typeof item.href !== "string" || !item.href.startsWith("/") || item.href.startsWith("//") || item.href.includes("\\\\")) return [];
      return [{ label: item.label.slice(0, 32), href: item.href.slice(0, 160) }];
    }) : undefined;
    const backgroundColor = typeof b.backgroundColor === "string" && /^#[0-9a-fA-F]{6}$/.test(b.backgroundColor) ? b.backgroundColor : undefined;
    let imageUrl: string | undefined;
    if (typeof b.imageUrl === "string" && b.imageUrl.length <= 2048) { try { const image = new URL(b.imageUrl); if (image.protocol === "https:" && !image.username && !image.password) imageUrl = image.href; } catch {} }
    return [{ id: b.id, type: String(b.type), enabled: b.enabled, title: typeof b.title === "string" ? b.title.slice(0, 80) : undefined, body: typeof b.body === "string" ? b.body.slice(0, 240) : undefined, items, backgroundColor, imageUrl }];
  }) : [];
  return { title: typeof page.title === "string" ? page.title.slice(0, 64) : undefined, subtitle: typeof page.subtitle === "string" ? page.subtitle.slice(0, 120) : undefined, blocks };
}

function BlockCard({ block }: { block: Block }) {
  if (!block.enabled) return null;
  const card = { margin: "12px 0", padding: "15px 16px", borderRadius: 16, border: "1px solid rgba(139,124,255,.24)", backgroundColor: block.backgroundColor || "#151F31", backgroundImage: block.imageUrl ? `linear-gradient(rgba(9,13,24,.62), rgba(9,13,24,.82)), url("${block.imageUrl}")` : undefined, backgroundSize: block.imageUrl ? "cover" : undefined, backgroundPosition: block.imageUrl ? "center" : undefined, color: "#F4F7FF" } as const;
  return <section style={card}>
    {block.title && <strong style={{ display: "block", marginBottom: 6, fontSize: block.type === "hero" ? 20 : 14 }}>{block.title}</strong>}
    {block.body && <p style={{ margin: 0, color: "#98A5BC", fontSize: 13, lineHeight: 1.55 }}>{block.body}</p>}
    {(block.type === "link_grid" || block.type === "category_chips") && <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {(block.items || []).map((item, index) => <Link key={block.id + index} href={item.href} style={{ color: "#F4F7FF", textDecoration: "none", fontSize: 12, padding: "8px 11px", borderRadius: 999, background: "rgba(139,124,255,.16)" }}>{item.label}</Link>)}
    </div>}
  </section>;
}

export default function PageBuilderScreenContent({ screen }: { screen: string }) {
  const [published, setPublished] = useState<Page | null>(null);
  const [draft, setDraft] = useState<DraftDetail["config"] | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPreviewMode(params.get("thronesPreview") === "1");
    let active = true;
    fetch(CONFIG_URL, { cache: "no-store", signal: AbortSignal.timeout(5000) })
      .then((res) => res.ok ? res.json() : null)
      .then((payload) => {
        if (!active || !payload || typeof payload !== "object") return;
        const root = payload as Record<string, unknown>;
        const layout = root.layout && typeof root.layout === "object" ? root.layout as Record<string, unknown> : {};
        const config = root.config && typeof root.config === "object" ? root.config as Record<string, unknown> : {};
        const pages = (root.pages || layout.pages || config.pages) as Record<string, unknown> | undefined;
        if (pages && typeof pages === "object" && !Array.isArray(pages)) setPublished(parsePage(pages[screen]));
      }).catch(() => {});
    const onDraft = (event: Event) => {
      const detail = (event as CustomEvent<DraftDetail>).detail;
      if (!detail || detail.screen !== screen || !detail.config) return;
      setDraft(detail.config);
    };
    window.addEventListener("thrones-page-builder-draft", onDraft);
    return () => { active = false; window.removeEventListener("thrones-page-builder-draft", onDraft); };
  }, [screen]);

  const page = previewMode ? (draft ? { ...published, ...draft, blocks: draft.blocks || [] } as Page : null) : published;
  if (!page || (!page.title && !page.subtitle && !page.blocks?.some((b) => b.enabled))) return null;

  return <section aria-label="Page Builder content" style={{ margin: "12px 14px 18px" }}>
    {previewMode && <div style={{ color: "#63E6BE", fontSize: 10, fontWeight: 800, letterSpacing: 1.2, marginBottom: 8 }}>LIVE DRAFT PREVIEW</div>}
    {page.title && <h2 style={{ color: "#F4F7FF", fontSize: 20, margin: "0 0 5px" }}>{page.title}</h2>}
    {page.subtitle && <p style={{ color: "#98A5BC", fontSize: 13, margin: "0 0 10px" }}>{page.subtitle}</p>}
    {(page.blocks || []).map((block) => <BlockCard key={block.id} block={block} />)}
  </section>;
}
