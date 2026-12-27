"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import BottomNavigation from "../../components/BottomNavigation";
import "./content.css";

type Kind = "posts" | "shorts" | "videos" | "stories" | "drafts";
type Item = {
  id: string;
  kind: Kind;
  title: string;
  description: string;
  media_url: string;
  source_url?: string;
  media_type: string;
  created_at: string;
  category?: string;
  views?: number;
  likes?: number;
  status?: string;
  is_short?: boolean;
};

const tabs: { id: Kind; label: string }[] = [
  { id: "posts", label: "Posts" },
  { id: "shorts", label: "Shorts" },
  { id: "videos", label: "Videos" },
  { id: "stories", label: "Stories" },
  { id: "drafts", label: "Drafts" },
];

export default function CreatorContentPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState<Kind>("posts");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Item | null>(null);
  const [insightId, setInsightId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) { window.location.href = "/login?next=%2Fprofile%2Fcontent"; return; }
      setUserId(user.id);
      const [posts, videos, stories] = await Promise.all([
        supabase.from("social_posts").select("id,caption,media_url,media_type,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("videos").select("id,title,description,video_url,thumbnail_url,category,created_at,is_short,views,status").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("stories").select("id,caption,media_url,media_type,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (posts.error) throw posts.error;
      if (videos.error) throw videos.error;
      if (stories.error) throw stories.error;
      const postItems: Item[] = (posts.data || []).map((x: any) => ({ id:x.id, kind:"posts", title:x.caption || "Creator post", description:x.caption || "", media_url:x.media_url, media_type:x.media_type, created_at:x.created_at }));
      const videoIds = (videos.data || []).map((x: any) => x.id);
      const { data: likesData, error: likesError } = videoIds.length
        ? await supabase.from("video_likes").select("video_id").in("video_id", videoIds)
        : { data: [], error: null };
      if (likesError) throw likesError;
      const likesByVideo = new Map<string, number>();
      (likesData || []).forEach((like: any) => likesByVideo.set(like.video_id, (likesByVideo.get(like.video_id) || 0) + 1));
      const videoItems: Item[] = (videos.data || []).map((x: any) => ({ id:x.id, kind:x.status === "draft" ? "drafts" : x.is_short ? "shorts" : "videos", title:x.title || "", description:x.description || "", media_url:x.thumbnail_url || x.video_url, source_url:x.video_url, media_type:"video", created_at:x.created_at, category:x.category || "", views:Number(x.views || 0), likes:likesByVideo.get(x.id) || 0, status:x.status, is_short:Boolean(x.is_short) }));
      const storyItems: Item[] = (stories.data || []).map((x: any) => ({ id:x.id, kind:"stories", title:x.caption || "Story", description:x.caption || "", media_url:x.media_url, media_type:x.media_type, created_at:x.created_at }));
      setItems([...postItems, ...videoItems, ...storyItems].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
    } catch (e) { setError(e instanceof Error ? e.message : "Content could not be loaded."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function saveEdit() {
    if (!editing || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      let result;
      if (editing.kind === "posts") result = await supabase.from("social_posts").update({ caption: editing.description.trim() }).eq("id", editing.id).eq("user_id", userId);
      else if (editing.kind === "stories") result = await supabase.from("stories").update({ caption: editing.description.trim() }).eq("id", editing.id).eq("user_id", userId);
      else result = await supabase.from("videos").update({ title: editing.title.trim(), description: editing.description.trim(), category: editing.category || null }).eq("id", editing.id).eq("user_id", userId);
      if (result.error) throw result.error;
      setEditing(null); setNotice("Changes saved."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save changes."); }
    finally { setBusy(false); }
  }

  async function publishDraft(item: Item) {
    if (busy || item.kind !== "drafts") return;
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: publishError } = await supabase.from("videos").update({ status: "published" }).eq("id", item.id).eq("user_id", userId).eq("status", "draft");
      if (publishError) throw publishError;
      setNotice("Your draft is now published.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not publish this draft."); }
    finally { setBusy(false); }
  }

  async function deleteItem() {
    if (!confirmDelete || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const table = confirmDelete.kind === "posts" ? "social_posts" : confirmDelete.kind === "stories" ? "stories" : "videos";
      const { error: deleteError } = await supabase.from(table).delete().eq("id", confirmDelete.id).eq("user_id", userId);
      if (deleteError) throw deleteError;
      const mediaUrl = confirmDelete.source_url || confirmDelete.media_url;
      let cleanupWarning = "";
      try {
        const parsed = new URL(mediaUrl);
        const marker = "/storage/v1/object/public/";
        const markerIndex = parsed.pathname.indexOf(marker);
        if (markerIndex >= 0) {
          const objectParts = parsed.pathname.slice(markerIndex + marker.length).split("/");
          const bucket = objectParts.shift() || "";
          const objectPath = decodeURIComponent(objectParts.join("/"));
          if (bucket && objectPath.startsWith(`${userId}/`)) {
            const { error: storageError } = await supabase.storage.from(bucket).remove([objectPath]);
            if (storageError) cleanupWarning = " The media file could not be removed from storage.";
          }
        }
      } catch {
        cleanupWarning = " The media file could not be removed from storage.";
      }
      setItems((old) => old.filter((x) => !(x.id === confirmDelete.id && x.kind === confirmDelete.kind)));
      setConfirmDelete(null); setNotice("Content deleted from THRONES." + cleanupWarning);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete content."); }
    finally { setBusy(false); }
  }

  const shown = items.filter((item) => item.kind === active);

  return <main className="creator-content-page">
    <header className="cc-header"><Link href="/profile" aria-label="Back to profile">←</Link><div><span>THRONES CREATOR STUDIO</span><h1>Manage content</h1></div><Link href="/create" className="cc-new">＋ Create</Link></header>
    <section className="cc-shell">
      <p className="cc-intro">Edit, organize or remove content you have shared with your community.</p>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}><Link href="/creator-studio/analytics" className="cc-new">▥ Creator analytics</Link><Link href="/profile/content/comments" className="cc-new">💬 Manage comments</Link></div>
      <nav className="cc-tabs">{tabs.map(t => <button key={t.id} className={active===t.id?"active":""} onClick={()=>setActive(t.id)}>{t.label}<small>{items.filter(x=>x.kind===t.id).length}</small></button>)}</nav>
      {error && <div className="cc-message error">{error}</div>}
      {notice && <div className="cc-message">{notice}</div>}
      {loading ? <div className="cc-empty">Loading your content…</div> : shown.length===0 ? <div className="cc-empty"><b>Nothing here yet</b><p>Your {active} will appear here after you publish.</p><Link href="/create">Create content ↗</Link></div> :
        <div className="cc-list">{shown.map(item=><article className="cc-item" key={item.kind+item.id}>
          <div className="cc-thumb">{item.media_type==="video" && item.kind==="posts" ? <video src={item.media_url} muted /> : <img src={item.media_url} alt="" loading="lazy" />}</div>
          <div className="cc-details"><span className="cc-kind">{item.kind.slice(0,-1).toUpperCase()} · {new Date(item.created_at).toLocaleDateString()}</span><h2>{item.title || "Untitled"}</h2><p>{item.description || "No caption or description"}</p></div>
          <div className="cc-actions">{item.kind==="drafts" && <button disabled={busy} onClick={()=>publishDraft(item)}>↗ Publish</button>}{["shorts","videos"].includes(item.kind) && <button onClick={()=>setInsightId(insightId===item.id?null:item.id)}>◉ Insights</button>}<button onClick={()=>setEditing({...item})}>✎ Edit</button><button className="danger" onClick={()=>setConfirmDelete(item)}>Delete</button></div>
          {insightId===item.id && <div className="cc-insights"><b>Content insights</b><span>Views <strong>{(item.views || 0).toLocaleString()}</strong></span><span>Likes <strong>{(item.likes || 0).toLocaleString()}</strong></span></div>}
        </article>)}</div>}
    </section>
    {editing && <div className="cc-overlay" role="presentation"><section className="cc-dialog" role="dialog" aria-modal="true" aria-labelledby="cc-edit-title"><button className="cc-close" onClick={()=>setEditing(null)} aria-label="Close">×</button><span>EDIT {editing.kind.toUpperCase()}</span><h2 id="cc-edit-title">Update your content</h2>{!["posts","stories"].includes(editing.kind) && <label>Title<input value={editing.title} maxLength={150} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>}<label>{editing.kind==="posts"||editing.kind==="stories"?"Caption":"Description"}<textarea value={editing.description} maxLength={5000} onChange={e=>setEditing({...editing,description:e.target.value})}/></label>{["shorts","videos"].includes(editing.kind) && <label>Category<input value={editing.category || ""} maxLength={60} onChange={e=>setEditing({...editing,category:e.target.value})}/></label>}<div className="cc-dialog-actions"><button onClick={()=>setEditing(null)}>Cancel</button><button className="primary" disabled={busy} onClick={saveEdit}>{busy?"Saving…":"Save changes"}</button></div></section></div>}
    {confirmDelete && <div className="cc-overlay"><section className="cc-dialog cc-confirm" role="alertdialog" aria-modal="true"><span>DELETE CONTENT</span><h2>Are you sure?</h2><p>This will remove this {confirmDelete.kind.slice(0,-1)} from your THRONES profile and feed. This action cannot be undone.</p><div className="cc-dialog-actions"><button onClick={()=>setConfirmDelete(null)}>Keep content</button><button className="primary danger-fill" disabled={busy} onClick={deleteItem}>{busy?"Deleting…":"Delete permanently"}</button></div></section></div>}
    <BottomNavigation />
  </main>;
}
