"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import BottomNavigation from "../components/BottomNavigation";
import "./create.css";

type CreateMode = "post" | "story" | "reel" | "video";
type SelectedMusic = { id: string; title: string; artist: string; audio_url: string };

const modes: { id: CreateMode; icon: string; label: string; hint: string }[] = [
  { id: "post", icon: "▧", label: "Post", hint: "Share a photo or video with your community." },
  { id: "story", icon: "◉", label: "Story", hint: "A moment that stays visible for 24 hours." },
  { id: "reel", icon: "▷", label: "Reel", hint: "Create a vertical short video for the Shorts feed." },
  { id: "video", icon: "▣", label: "Video", hint: "Publish a full video on your creator channel." },
];

const categories = ["Entertainment", "Gaming", "Music", "Education", "Technology", "Sports", "Comedy", "Lifestyle", "News", "Art & Design", "Travel & Food", "Fitness"];
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const MAX_HASHTAGS = 8;
const fallbackHashtags = ["entertainment", "gaming", "music", "education", "technology", "sports", "comedy", "lifestyle"];

function extractHashtags(value: string) {
  const matches = [...value.matchAll(/#([A-Za-z0-9_]{1,30})/gu)];
  return [...new Set(matches.map((match) => match[1].replace(/^_+|_+$/g, "").toLowerCase()).filter(Boolean))];
}

export default function CreatePage() {
  const [mode, setMode] = useState<CreateMode>("post");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Entertainment");
  const [trendingHashtags, setTrendingHashtags] = useState<string[]>([]);
  const hashtags = extractHashtags(caption);
  const activeHashtagQuery = caption.match(/(?:^|\s)#([A-Za-z0-9_]{0,30})$/)?.[1] ?? null;
  const suggestionPool = [...new Set([...trendingHashtags, ...fallbackHashtags])];
  const visibleHashtagSuggestions = (activeHashtagQuery === null
    ? suggestionPool.slice(0, 8)
    : suggestionPool.filter((tag) => tag.toLowerCase().startsWith(activeHashtagQuery.toLowerCase()) && tag.toLowerCase() !== activeHashtagQuery.toLowerCase()).slice(0, 8));
  const [selectedMusic, setSelectedMusic] = useState<SelectedMusic | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void supabase.rpc("get_thrones_trending_hashtags", { p_limit: 20 }).then(({ data, error }) => {
      if (!active || error || !Array.isArray(data)) return;
      setTrendingHashtags(data.map((item: { hashtag: string }) => item.hashtag).filter(Boolean));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      const requestedMode = new URLSearchParams(window.location.search).get("mode");
      if (requestedMode === "post" || requestedMode === "story" || requestedMode === "reel" || requestedMode === "video") setMode(requestedMode);
      const saved = localStorage.getItem("thrones_selected_music");
      if (saved) {
        const music = JSON.parse(saved) as SelectedMusic;
        if (music.id && music.title && music.artist && music.audio_url) setSelectedMusic(music);
      }
    } catch { localStorage.removeItem("thrones_selected_music"); }
  }, []);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  function chooseMode(next: CreateMode) {
    setMode(next); setFile(null); setCaption(""); setTitle(""); setMessage("");
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    if (fileInput.current) fileInput.current.value = "";
  }

  function selectFile(next?: File) {
    if (!next) return;
    const isImage = IMAGE_MIME_TYPES.has(next.type.toLowerCase());
    const isVideo = VIDEO_MIME_TYPES.has(next.type.toLowerCase());
    if (!isImage && !isVideo) {
      setMessage("Supported formats: JPG, PNG, WebP, GIF, MP4, WebM and MOV.");
      return;
    }
    if (mode === "reel" || mode === "video") {
      if (!isVideo) { setMessage("Reels and videos need a video file."); return; }
    }
    if (next.size > MAX_UPLOAD_BYTES) {
      setMessage("File size must be 50 MB or less on the current THRONES storage plan.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(next); setPreviewUrl(URL.createObjectURL(next)); setMessage("");
  }

  async function getDuration(selected: File) {
    if (!selected.type.startsWith("video/")) return 0;
    const url = URL.createObjectURL(selected);
    return await new Promise<number>((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => { const duration = video.duration || 0; URL.revokeObjectURL(url); resolve(duration); };
      video.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
      video.src = url;
    });
  }

  async function publish(saveAsDraft = false) {
    if (loading) return;
    setMessage("");
    if (!file) { setMessage("Choose a photo or video to continue."); return; }
    if (hashtags.length > MAX_HASHTAGS) { setMessage("Please use no more than 8 unique hashtags."); return; }
    if (saveAsDraft && mode !== "reel" && mode !== "video") { setMessage("Drafts are available for videos and Reels."); return; }
    if ((mode === "reel" || mode === "video") && !title.trim()) { setMessage("Add a title before publishing."); return; }
    if (mode === "reel") {
      if (!VIDEO_MIME_TYPES.has(file.type.toLowerCase())) { setMessage("Choose an MP4, WebM or MOV video for your Reel."); return; }
      const url = URL.createObjectURL(file);
      const vertical = await new Promise<boolean>((resolve) => {
        const video = document.createElement("video");
        video.onloadedmetadata = () => { const ok = video.videoHeight >= video.videoWidth; URL.revokeObjectURL(url); resolve(ok); };
        video.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
        video.src = url;
      });
      if (!vertical) { setMessage("Reels ke liye vertical 9:16 video select karein."); return; }
    }
    if (mode === "story" && file.type.startsWith("video/")) {
      const duration = await getDuration(file);
      if (duration > 60) { setMessage("Story video can be up to 60 seconds."); return; }
    }

    setLoading(true);
    let uploadedBucket: string | null = null;
    let uploadedPath: string | null = null;
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Please log in before publishing.");
      const user = auth.user;
      const id = crypto.randomUUID();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const bucket = file.type.startsWith("video/") ? "thrones-videos" : "thrones-thumbnails";
      const path = `${user.id}/social-${id}-${safeName}`;
      setMessage("Uploading your media...");
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploadedBucket = bucket;
      uploadedPath = path;
      const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
      const mediaUrl = publicData.publicUrl;
      const mediaType = file.type.startsWith("video/") ? "video" : "image";

      setMessage(saveAsDraft ? "Saving draft..." : "Publishing...");
      if (mode === "post") {
        const { error } = await supabase.from("social_posts").insert({ user_id: user.id, caption: caption.trim(), hashtags, media_url: mediaUrl, media_type: mediaType });
        if (error) throw error;
        setMessage("Your post is live!");
      } else if (mode === "story") {
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const { error } = await supabase.from("stories").insert({ user_id: user.id, caption: caption.trim(), hashtags, media_url: mediaUrl, media_type: mediaType, expires_at: expiresAt });
        if (error) throw error;
        setMessage("Story shared! It will disappear after 24 hours.");
      } else {
        const { error } = await supabase.from("videos").insert({
          user_id: user.id, title: title.trim(), description: caption.trim(), video_url: mediaUrl,
          thumbnail_url: null, category, hashtags, status: saveAsDraft ? "draft" : "published", is_short: mode === "reel",
          music_track_id: mode === "reel" ? selectedMusic?.id || null : null,
          music_title: mode === "reel" ? selectedMusic?.title || "Original Audio" : "",
          music_artist: mode === "reel" ? selectedMusic?.artist || "" : "",
          music_url: mode === "reel" ? selectedMusic?.audio_url || "" : "",
        });
        if (error) throw error;
        setMessage(saveAsDraft ? "Draft saved privately in Creator Studio." : mode === "reel" ? "Your Reel is published!" : "Your video is published!");
      }
      uploadedBucket = null;
      uploadedPath = null;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(null); setPreviewUrl(""); setCaption(""); setTitle("");
      if (fileInput.current) fileInput.current.value = "";
    } catch (error) {
      if (uploadedBucket && uploadedPath) {
        const { error: cleanupError } = await supabase.storage.from(uploadedBucket).remove([uploadedPath]);
        if (cleanupError) console.error("Failed to clean up unpublished media:", cleanupError.message);
      }
      setMessage(error instanceof Error ? error.message : "Upload failed. Please try again.");
    } finally { setLoading(false); }
  }

  const active = modes.find((item) => item.id === mode)!;
  const needsTitle = mode === "reel" || mode === "video";
  const accepts = mode === "reel" || mode === "video"
    ? "video/mp4,video/webm,video/quicktime"
    : "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

  return (
    <main className="create-page social-create-page">
      <PageBuilderScreenContent screen="create" />
      <header className="create-header social-create-header">
        <Link href="/" className="create-logo">THRONES</Link>
        <span>CREATE STUDIO</span>
      </header>

      <section className="social-create-shell">
        <div className="social-create-heading">
          <div><span className="social-create-kicker">YOUR SPACE · YOUR STORY</span><h1>Create <em>Your World</em></h1>
            <p>Post a moment, add a story, or publish your next video.</p></div>
          <div className="social-create-orb">＋</div>
        </div>

        <nav className="social-create-tabs" aria-label="Choose what to create">
          {modes.map((item) => <button key={item.id} type="button" className={mode === item.id ? "selected" : ""} onClick={() => chooseMode(item.id)}>
            <span>{item.icon}</span><b>{item.label}</b>
          </button>)}
        </nav>

        <section className="social-create-card">
          <div className="social-create-card-head"><div><span className="social-create-kicker">NEW {mode.toUpperCase()}</span><h2>{mode === "post" ? "Create a post" : mode === "story" ? "Add to your story" : mode === "reel" ? "Create a Reel" : "Upload a video"}</h2><p>{active.hint}</p></div>
            {mode === "story" && <span className="story-expiry-pill">◷ 24 HOURS</span>}
          </div>

          <input ref={fileInput} type="file" accept={accepts} hidden onChange={(event) => selectFile(event.target.files?.[0])} />
          {!previewUrl ? <button type="button" className="social-upload-dropzone" onClick={() => fileInput.current?.click()}>
            <span className="social-upload-icon">{mode === "story" ? "◉" : mode === "post" ? "▧" : "＋"}</span>
            <strong>{mode === "story" ? "Add a photo or video to your story" : mode === "post" ? "Choose photos or videos" : "Select your video"}</strong>
            <small>{mode === "reel" ? "MP4, WebM or MOV · Vertical 9:16 recommended · Up to 50 MB" : "JPG, PNG, WebP, GIF, MP4, WebM or MOV · Up to 50 MB"}</small>
            <span className="social-select-media">Select from device</span>
          </button> : <div className={file?.type.startsWith("video/") ? "social-media-preview video" : "social-media-preview"}>
            {file?.type.startsWith("video/") ? <video src={previewUrl} controls playsInline /> : <img src={previewUrl} alt="Selected media preview" />}
            <button type="button" className="social-change-media" onClick={() => fileInput.current?.click()}>Change media</button>
          </div>}

          {needsTitle && <label className="social-field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={mode === "reel" ? "Give your Reel a title" : "Give your video a title"} maxLength={150} /></label>}
          <label className="social-field"><span>{mode === "post" ? "Write a caption" : mode === "story" ? "Add a story caption (optional)" : "Caption & hashtags"}</span>
            <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Share your story and add relevant #hashtags..." maxLength={5000} />
            <small>Add up to 8 relevant hashtags. Example: #Gaming #MobileGaming</small>
            <div className="hashtag-suggestions" aria-label="Hashtag suggestions">
              {visibleHashtagSuggestions.map((tag) => <button type="button" key={tag} disabled={hashtags.includes(tag.toLowerCase()) || hashtags.length >= MAX_HASHTAGS} onClick={() => setCaption((value) => {
                const nextTag = "#" + tag;
                if (/(?:^|\s)#[A-Za-z0-9_]{0,30}$/.test(value)) return value.replace(/(?:^|\s)#[A-Za-z0-9_]{0,30}$/, (match) => (match.startsWith(" ") ? " " : "") + nextTag);
                return (value.trim() ? value.trim() + " " : "") + nextTag;
              })}>#{tag}</button>)}
            </div>
            <div className="hashtag-preview"><span>{hashtags.length}/{MAX_HASHTAGS} hashtags</span>
              {hashtags.length > 0 && <div>{hashtags.map((tag) => <Link key={tag} href={"/hashtag/" + encodeURIComponent(tag)}>#{tag}</Link>)}</div>}
            </div>
          </label>

          {(mode === "video" || mode === "reel") && <label className="social-field"><span>Video category</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><small>Choose the closest topic for this video. Your creator profile categories are managed separately in Edit Profile.</small></label>}

          {mode === "reel" && <div className="social-music-picker"><div><b>♫ Add music</b><small>{selectedMusic ? `${selectedMusic.title} · ${selectedMusic.artist}` : "Use original audio or choose a track"}</small></div><Link href="/music">Music library ↗</Link>{selectedMusic && <button type="button" onClick={() => { setSelectedMusic(null); localStorage.removeItem("thrones_selected_music"); }}>Remove</button>}</div>}

          {message && <div className={message.includes("published") || message.includes("live") || message.includes("shared") ? "social-create-message success" : "social-create-message"}>{message}</div>}
          <div className="social-create-footer"><span>{mode === "story" ? "Visible for 24 hours" : mode === "post" ? "Shared with your community" : "Ready when you are"}</span>
            <div className="social-create-actions">{(mode === "reel" || mode === "video") && <button type="button" className="social-save-draft" disabled={loading || !file} onClick={() => publish(true)}>{loading ? "Saving…" : "Save draft"}</button>}
            <button type="button" disabled={loading || !file} onClick={() => publish(false)}>{loading ? "Publishing…" : mode === "story" ? "Share story ↗" : mode === "post" ? "Share post ↗" : mode === "reel" ? "Publish Reel ↗" : "Publish video ↗"}</button></div>
          </div>
        </section>
        <p className="social-create-footnote">Create with care. Keep your content original and respect other creators.</p>
      </section>
      <BottomNavigation />
    </main>
  );
}
