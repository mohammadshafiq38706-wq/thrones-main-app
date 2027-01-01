"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";

const OWNER_PREVIEW_ORIGIN = "https://thrones-admin-free-server.onrender.com";
const APP_CONFIG_URL = "https://thrones-admin-free-server.onrender.com/api/app-config";

type LinkItem = { label: string; href: string };
type PageBlock = {
  id: string;
  type: "announcement" | "hero" | "text" | "link_grid" | "category_chips";
  enabled: boolean;
  title?: string;
  body?: string;
  items?: LinkItem[];
};
type ScreenConfig = { title?: string; subtitle?: string; blocks: PageBlock[] };
type ConfigPayload = { pages?: Record<string, ScreenConfig>; layout?: ConfigPayload; config?: ConfigPayload };

const ALLOWED_ROUTES = new Set([
  "home", "explore", "shorts", "gaming", "snake", "watch", "create",
  "profile", "profile-edit", "profile-settings", "followers", "following",
  "user", "search", "playlists", "playlist-create", "playlist-detail",
  "notifications", "settings", "music", "creator-monetization", "creator-verification",
]);

function screenForPath(path: string): string {
  if (path === "/") return "home";
  if (path === "/explore") return "explore";
  if (path === "/shorts") return "shorts";
  if (path === "/gaming") return "gaming";
  if (path.startsWith("/gaming/games/snake")) return "snake";
  if (path.startsWith("/watch/")) return "watch";
  if (path === "/create") return "create";
  if (path === "/profile/edit") return "profile-edit";
  if (path === "/profile/settings") return "profile-settings";
  if (path === "/profile/followers") return "followers";
  if (path === "/profile/following") return "following";
  if (path === "/profile") return "profile";
  if (path.startsWith("/user/")) return "user";
  if (path === "/search") return "search";
  if (path === "/playlists/create") return "playlist-create";
  if (path.startsWith("/playlists/")) return "playlist-detail";
  if (path === "/playlists") return "playlists";
  if (path === "/notifications") return "notifications";
  if (path === "/settings") return "settings";
  if (path === "/music") return "music";
  if (path === "/creator/monetization") return "creator-monetization";
  if (path === "/creator-verification") return "creator-verification";
  return "";
}

function readBlock(value: unknown): PageBlock | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const x = value as Record<string, unknown>;
  const types = ["announcement", "hero", "text", "link_grid", "category_chips"] as const;
  if (typeof x.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(x.id)) return null;
  if (!types.includes(x.type as (typeof types)[number]) || typeof x.enabled !== "boolean") return null;
  const items = Array.isArray(x.items) ? x.items.slice(0, 8).flatMap((item): LinkItem[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const v = item as Record<string, unknown>;
    if (typeof v.label !== "string" || typeof v.href !== "string") return [];
    if (!v.href.startsWith("/") || v.href.startsWith("//")) return [];
    return [{ label: v.label.slice(0, 32), href: v.href.slice(0, 160) }];
  }) : undefined;
  return {
    id: x.id,
    type: x.type as PageBlock["type"],
    enabled: x.enabled,
    title: typeof x.title === "string" ? x.title.slice(0, 80) : undefined,
    body: typeof x.body === "string" ? x.body.slice(0, 240) : undefined,
    items,
  };
}

function readPages(value: unknown): Record<string, ScreenConfig> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const root = value as ConfigPayload;
  const source = root.pages || root.layout?.pages || root.config?.pages;
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};
  const result: Record<string, ScreenConfig> = {};
  for (const [key, raw] of Object.entries(source).slice(0, 30)) {
    if (!ALLOWED_ROUTES.has(key) || !raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const page = raw as Record<string, unknown>;
    const blocks = Array.isArray(page.blocks) ? page.blocks.slice(0, 12).flatMap((b) => {
      const parsed = readBlock(b);
      return parsed ? [parsed] : [];
    }) : [];
    result[key] = {
      title: typeof page.title === "string" ? page.title.slice(0, 64) : undefined,
      subtitle: typeof page.subtitle === "string" ? page.subtitle.slice(0, 120) : undefined,
      blocks,
    };
  }
  return result;
}

function BlockView({ block }: { block: PageBlock }) {
  if (!block.enabled) return null;
  const base: CSSProperties = {
    margin: "12px 14px", padding: "14px 16px", borderRadius: 16,
    border: "1px solid rgba(139,124,255,.22)", background: "rgba(21,31,49,.88)",
    color: "#F4F7FF", fontFamily: "system-ui,sans-serif",
  };
  if (block.type === "category_chips" || block.type === "link_grid") {
    return <section style={base} aria-label={block.title || "Page links"}>
      {block.title && <strong style={{ display: "block", marginBottom: 10 }}>{block.title}</strong>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {(block.items || []).map((item) => <a key={item.href + item.label} href={item.href} style={{
          color: "#F4F7FF", textDecoration: "none", fontSize: 12, padding: "8px 11px",
          borderRadius: 999, background: "rgba(139,124,255,.16)", border: "1px solid rgba(139,124,255,.25)",
        }}>{item.label}</a>)}
      </div>
    </section>;
  }
  return <section style={{ ...base, borderColor: block.type === "announcement" ? "rgba(99,230,190,.35)" : base.borderColor }}>
    {block.title && <strong style={{ display: "block", marginBottom: 5, fontSize: block.type === "hero" ? 20 : 14 }}>{block.title}</strong>}
    {block.body && <p style={{ margin: 0, color: "#98A5BC", fontSize: 13, lineHeight: 1.55 }}>{block.body}</p>}
  </section>;
}

export default function PageBuilderPreviewBridge() {
  const pathname = usePathname() || "/";
  const screenId = useMemo(() => screenForPath(pathname), [pathname]);
  const [publishedPages, setPublishedPages] = useState<Record<string, ScreenConfig>>({});
  const [preview, setPreview] = useState<ScreenConfig | null>(null);
  const previewEnabled = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("thronesPreview") === "1";
  const readOnlyMode = typeof window !== "undefined" && (previewEnabled || new URLSearchParams(window.location.search).get("thronesReadOnly") === "1");

  useEffect(() => {
    let active = true;
    fetch(APP_CONFIG_URL, { cache: "no-store", signal: AbortSignal.timeout(5000) })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (active) setPublishedPages(readPages(payload)); })
      .catch(() => { /* Existing page remains the safe fallback. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if ((!previewEnabled && !readOnlyMode) || window.parent === window) return;
    const reportRoute = () => window.parent.postMessage(
      { type: "THRONES_PREVIEW_ROUTE", pathname },
      OWNER_PREVIEW_ORIGIN
    );
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== OWNER_PREVIEW_ORIGIN || event.source !== window.parent || !previewEnabled) return;
      const data = event.data;
      if (!data || data.type !== "THRONES_PAGE_BUILDER_DRAFT" || data.schemaVersion !== 1) return;
      if (data.screen !== screenId) return;
      if (typeof data.config?.title !== "string" || typeof data.config?.subtitle !== "string") return;
      const config = data.config as Record<string, unknown>;
      const blocks = Array.isArray(config.blocks) ? config.blocks.slice(0, 12).flatMap((b) => {
        const parsed = readBlock(b);
        return parsed ? [parsed] : [];
      }) : [];
      setPreview({ title: data.config.title.slice(0, 64), subtitle: data.config.subtitle.slice(0, 120), blocks });
      const sections = Array.isArray(config.sections) ? config.sections.slice(0, 20).flatMap((raw) => {
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
        const section = raw as Record<string, unknown>;
        if (typeof section.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(section.id) || typeof section.enabled !== "boolean") return [];
        return [{
          id: section.id,
          type: typeof section.type === "string" ? section.type.slice(0, 60) : undefined,
          title: typeof section.title === "string" ? section.title.slice(0, 80) : undefined,
          description: typeof section.description === "string" ? section.description.slice(0, 180) : undefined,
          enabled: section.enabled,
        }];
      }) : [];
      const draftDetail = { screen: data.screen, config: { title: data.config.title.slice(0, 48), subtitle: data.config.subtitle.slice(0, 90), blocks, sections } };
      (window as Window & { __THRONES_PAGE_BUILDER_DRAFT?: typeof draftDetail }).__THRONES_PAGE_BUILDER_DRAFT = draftDetail;
      window.dispatchEvent(new CustomEvent("thrones-page-builder-draft", { detail: draftDetail }));
    };
    window.addEventListener("message", onMessage);
    reportRoute();
    return () => window.removeEventListener("message", onMessage);
  }, [pathname, previewEnabled, readOnlyMode]);

  useEffect(() => {
    if (!readOnlyMode) return;
    const blockMutation = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const link = target.closest("a");
      if (link) {
        const href = link.getAttribute("href") || "";
        if (href.startsWith("/") && !href.startsWith("//")) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (target.closest("button,form,input,select,textarea,[role='button']")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const blockForm = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
    document.addEventListener("click", blockMutation, true);
    document.addEventListener("input", blockForm, true);
    document.addEventListener("change", blockForm, true);
    document.addEventListener("submit", blockForm, true);
    return () => {
      document.removeEventListener("click", blockMutation, true);
      document.removeEventListener("input", blockForm, true);
      document.removeEventListener("change", blockForm, true);
      document.removeEventListener("submit", blockForm, true);
    };
  }, [readOnlyMode]);

  const published = publishedPages[screenId];
  if (!screenId || (!published && !preview)) return null;

  return <>
    {!previewEnabled && published && <div aria-label="Published Page Builder sections">
      {published.title && screenId !== "home" && <section style={{ margin: "12px 14px", padding: "16px", borderRadius: 16, background: "#151F31", color: "#F4F7FF", border: "1px solid rgba(139,124,255,.2)" }}>
        <strong style={{ fontSize: 18 }}>{published.title}</strong>
        {published.subtitle && <p style={{ margin: "5px 0 0", color: "#98A5BC", fontSize: 13 }}>{published.subtitle}</p>}
      </section>}
      {published.blocks.filter((b) => b.enabled).map((block) => <BlockView key={block.id} block={block} />)}
    </div>}
    {previewEnabled && preview && <aside aria-label="Owner Page Builder live draft preview" style={{
      position: "fixed", zIndex: 2147483000, left: 10, right: 10, bottom: 10, maxHeight: "48vh",
      overflow: "auto", maxWidth: 600, margin: "0 auto", padding: "10px 12px",
      border: "1px solid rgba(139,124,255,.65)", borderRadius: 16, background: "rgba(9,13,24,.97)",
      boxShadow: "0 12px 40px rgba(0,0,0,.4)", color: "#F4F7FF", pointerEvents: "auto",
    }}>
      <div style={{ color: "#63E6BE", fontSize: 10, letterSpacing: 1.4, fontWeight: 800 }}>OWNER PREVIEW · DRAFT ONLY · {screenId.toUpperCase()}</div>
      <strong style={{ display: "block", marginTop: 4, fontSize: 17 }}>{preview.title || "Screen preview"}</strong>
      {preview.subtitle && <p style={{ margin: "3px 0 8px", color: "#98A5BC", fontSize: 12 }}>{preview.subtitle}</p>}
      {preview.blocks.filter((b) => b.enabled).map((block) => <BlockView key={block.id} block={block} />)}
    </aside>}
  </>;
}
