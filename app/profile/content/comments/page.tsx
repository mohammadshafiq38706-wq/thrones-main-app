"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import BottomNavigation from "../../../components/BottomNavigation";
import "./comments.css";

type CommentRow = {
  id: string; video_id: string; user_id: string; comment_text: string;
  created_at: string; parent_comment_id: string | null; is_pinned: boolean;
  author: string; video_title: string;
};
type VideoRow = { id: string; title: string | null };

export default function CreatorCommentsPage() {
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [filter, setFilter] = useState("all");
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth.user) { window.location.href = "/login?next=%2Fprofile%2Fcontent%2Fcomments"; return; }
      const uid = auth.user.id; setUserId(uid);
      const { data: videos, error: videoError } = await supabase.from("videos").select("id,title").eq("user_id", uid);
      if (videoError) throw videoError;
      const list = (videos || []) as VideoRow[];
      if (!list.length) { setRows([]); return; }
      const ids = list.map(v => v.id);
      const { data: comments, error: commentError } = await supabase.from("video_comments")
        .select("id,video_id,user_id,comment_text,created_at,parent_comment_id,is_pinned")
        .in("video_id", ids).order("created_at", { ascending: false }).limit(500);
      if (commentError) throw commentError;
      const authorIds = [...new Set((comments || []).map(c => c.user_id))];
      const { data: profiles, error: profileError } = authorIds.length
        ? await supabase.from("profiles").select("id,username,display_name").in("id", authorIds)
        : { data: [], error: null };
      if (profileError) throw profileError;
      setRows((comments || []).map(c => ({
        ...c,
        author: profiles?.find(p => p.id === c.user_id)?.display_name || profiles?.find(p => p.id === c.user_id)?.username || "THRONES User",
        video_title: list.find(v => v.id === c.video_id)?.title || "Untitled video",
      })));
    } catch (e) { setError(e instanceof Error ? e.message : "Comments could not be loaded."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function sendReply(parent: CommentRow) {
    const text = replyText.trim();
    if (!text || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: insertError } = await supabase.from("video_comments").insert({
        video_id: parent.video_id, user_id: userId, comment_text: text, parent_comment_id: parent.id,
      });
      if (insertError) throw insertError;
      setReplyText(""); setReplyFor(null); setNotice("Your reply has been posted.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Reply could not be posted."); }
    finally { setBusy(false); }
  }

  async function togglePin(comment: CommentRow) {
    setBusy(true); setError(""); setNotice("");
    try {
      const { error: updateError } = await supabase.from("video_comments")
        .update({ is_pinned: !comment.is_pinned }).eq("id", comment.id).in("video_id", rows.map((row) => row.video_id));
      if (updateError) throw updateError;
      setNotice(comment.is_pinned ? "Comment unpinned." : "Comment pinned.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Pin status could not be changed."); }
    finally { setBusy(false); }
  }

  const visible = rows.filter(r => filter === "all" || (filter === "comments" ? !r.parent_comment_id : !!r.parent_comment_id));
  return <main className="creator-comments-page">
    <header className="cm-header"><Link href="/profile/content">← Manage content</Link><span>THRONES CREATOR STUDIO</span><h1>Comments</h1><p>Read your audience conversations and reply from one place.</p></header>
    <section className="cm-panel">
      <div className="cm-toolbar"><div><b>{rows.length}</b><span> total comments & replies</span></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All activity</option><option value="comments">Comments</option><option value="replies">Replies</option></select></div>
      {error && <p className="cm-message error">{error}</p>}{notice && <p className="cm-message">{notice}</p>}
      {loading ? <div className="cm-empty">Loading comments…</div> : visible.length === 0 ? <div className="cm-empty"><b>No comments yet</b><p>Comments on your videos and Shorts will appear here.</p></div> :
        <div className="cm-list">{visible.map(row => <article className="cm-card" key={row.id}>
          <div className="cm-meta"><span>{row.author}</span><time>{new Date(row.created_at).toLocaleString()}</time><Link href={row.video_id ? `/watch/${row.video_id}#comments` : "#"}>{row.video_title}</Link></div>
          {row.parent_comment_id && <small className="cm-reply-tag">REPLY</small>}
          <p className="cm-text">{row.comment_text}</p>
          <div className="cm-actions"><button disabled={busy || !!row.parent_comment_id} onClick={()=>{setReplyFor(replyFor===row.id?null:row.id);setReplyText("");}}>↩ Reply</button><button disabled={busy} onClick={()=>togglePin(row)}>{row.is_pinned?"Unpin":"Pin comment"}</button></div>
          {replyFor===row.id && <div className="cm-reply-box"><textarea value={replyText} onChange={e=>setReplyText(e.target.value)} maxLength={3000} placeholder="Write a thoughtful reply…" /><button disabled={busy || !replyText.trim()} onClick={()=>sendReply(row)}>{busy?"Posting…":"Post reply"}</button></div>}
        </article>)}</div>}
    </section>
    <BottomNavigation />
  </main>;
}
