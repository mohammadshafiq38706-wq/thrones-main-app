"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

const OWNER_PREVIEW_ORIGIN = "https://thrones-admin-free-server.onrender.com";

type LinkItem = { label: string; href: string };
type PageBlock = {
  id: string;
  type: "announcement" | "hero" | "text" | "link_grid" | "category_chips";
  enabled: boolean;
  title?: string;
  body?: string;
  items?: LinkItem[];
};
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


export default function PageBuilderPreviewBridge() {
  const pathname = usePathname() || "/";
  const screenId = useMemo(() => screenForPath(pathname), [pathname]);
  const previewEnabled = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("thronesPreview") === "1";
  const readOnlyMode = typeof window !== "undefined" && (previewEnabled || new URLSearchParams(window.location.search).get("thronesReadOnly") === "1");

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

  // Rendering is handled by native screen slots; this root component only bridges preview messages.
  return null;
}
