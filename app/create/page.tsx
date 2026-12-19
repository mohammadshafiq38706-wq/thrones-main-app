"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type UploadMode = "video" | "short";

const [selectedMusic, setSelectedMusic] = useState<any>(null);useEffect(() => {
  const savedMusic = localStorage.getItem("thrones_selected_music");

  if (savedMusic) {
    try {
      setSelectedMusic(JSON.parse(savedMusic));
    } catch {
      localStorage.removeItem("thrones_selected_music");
    }
  }
}, []);

{mode === "short" && selectedMusic && (
  <div className="selected-music-card">
    <div>
      <strong>♫ Selected Music</strong>
      <p>{selectedMusic.title}</p>
      <small>{selectedMusic.artist}</small>
    </div>

    <button
      type="button"
      onClick={() => {
        localStorage.removeItem("thrones_selected_music");
        setSelectedMusic(null);
      }}
    >
      Remove
    </button>
  </div>
)}

const categories = [
  "Entertainment",
  "Gaming",
  "Education",
  "Music",
  "Comedy",
  "Technology",
  "Travel",
  "Lifestyle",
  "Sports",
  "Other",
];

export default function CreatePage() {
  const [mode, setMode] = useState<UploadMode>("video");

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Entertainment");

  const [musicTitle, setMusicTitle] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [originalAudio, setOriginalAudio] = useState(true);

  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const videoInput = useRef<HTMLInputElement>(null);
  const thumbnailInput = useRef<HTMLInputElement>(null);

  function selectVideo(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      setMessage("Please select a valid video.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setMessage("Video size must be under 100 MB.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setVideoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMessage("");
  }

  function selectThumbnail(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Thumbnail must be under 5 MB.");
      return;
    }

    setThumbnailFile(file);
    setMessage("");
  }

  function checkShortRatio(file: File): Promise<boolean> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");

      video.preload = "metadata";

      video.onloadedmetadata = () => {
        const width = video.videoWidth;
        const height = video.videoHeight;

        URL.revokeObjectURL(url);

        resolve(height > width);
      };

      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };

      video.src = url;
    });
  }

  async function uploadContent(status: "draft" | "published") {
    if (loading) return;

    setMessage("");

    if (!videoFile) {
      setMessage("Please select a video first.");
      return;
    }

    if (!title.trim()) {
      setMessage("Please enter a title.");
      return;
    }

    if (mode === "short") {
      const isVertical = await checkShortRatio(videoFile);

      if (!isVertical) {
        setMessage("Shorts ke liye vertical video select karein (9:16 recommended).");
        return;
      }
    }

    setLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please login before uploading.");
      }

      const user = authData.user;
      const uniqueId = crypto.randomUUID();

      const safeName = (name: string) =>
        name.replace(/[^a-zA-Z0-9._-]/g, "_");

      // Upload video
      setMessage("Uploading video...");

      const videoPath =
        `${user.id}/${uniqueId}-${safeName(videoFile.name)}`;

      const { error: videoError } = await supabase.storage
        .from("thrones-videos")
        .upload(videoPath, videoFile, {
          contentType: videoFile.type,
          upsert: false,
        });

      if (videoError) throw videoError;

      const { data: videoPublic } = supabase.storage
        .from("thrones-videos")
        .getPublicUrl(videoPath);

      let thumbnailUrl: string | null = null;

      // Upload thumbnail
      if (thumbnailFile) {
        setMessage("Uploading thumbnail...");

        const thumbnailPath =
          `${user.id}/${uniqueId}-${safeName(thumbnailFile.name)}`;

        const { error: thumbnailError } = await supabase.storage
          .from("thrones-thumbnails")
          .upload(thumbnailPath, thumbnailFile, {
            contentType: thumbnailFile.type,
            upsert: false,
          });

        if (thumbnailError) throw thumbnailError;

        const { data: thumbnailPublic } = supabase.storage
          .from("thrones-thumbnails")
          .getPublicUrl(thumbnailPath);

        thumbnailUrl = thumbnailPublic.publicUrl;
      }

      // Save database record
      setMessage("Saving your content...");

      const { error: insertError } = await supabase
        .from("videos")
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          video_url: videoPublic.publicUrl,
          thumbnail_url: thumbnailUrl,
          category,
          status,
          is_short: mode === "short",
          music_title:
            mode === "short"
              ? originalAudio
                ? "Original Audio"
                : musicTitle.trim()
              : "",
          music_artist:
            mode === "short" && !originalAudio
              ? musicArtist.trim()
              : "",
        });

      if (insertError) throw insertError;

      setMessage(
        status === "published"
          ? mode === "short"
            ? "Short published successfully!"
            : "Video published successfully!"
          : "Draft saved successfully!"
      );

      if (previewUrl) URL.revokeObjectURL(previewUrl);

      setVideoFile(null);
      setThumbnailFile(null);
      setTitle("");
      setDescription("");
      setMusicTitle("");
      setMusicArtist("");
      setOriginalAudio(true);
      setPreviewUrl("");

      if (videoInput.current) videoInput.current.value = "";
      if (thumbnailInput.current) thumbnailInput.current.value = "";

    } catch (error: any) {
      setMessage(error.message || "Upload failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="create-page">

      <header className="create-header">
        <Link href="/" className="create-logo">
          THRONES
        </Link>
        <span>Create Studio</span>
      </header>

      <section className="create-hero">
        <h1>Create Your World</h1>
        <p>Share your videos and creativity with THRONES.</p>
      </section>

      {/* Upload Mode */}

      <div className="create-mode-switch">
        <button
          className={mode === "video" ? "mode-active" : ""}
          onClick={() => setMode("video")}
        >
          🎬 Normal Video
        </button>

        <button
          className={mode === "short" ? "mode-active" : ""}
          onClick={() => setMode("short")}
        >
          📱 Create Short
        </button>
      </div>

      <section className="upload-container">

        <h2>
          {mode === "short" ? "Upload a Short" : "Upload a Video"}
        </h2>

        <p className="create-hint">
          {mode === "short"
            ? "Vertical video required. 9:16 recommended."
            : "Upload your video up to 100 MB."}
        </p>

        {/* Video Selection */}

        <div
          className="upload-box"
          onClick={() => videoInput.current?.click()}
        >
          <span>＋</span>
          <strong>
            {videoFile ? videoFile.name : "Choose Video"}
          </strong>
          <small>MP4, WebM and supported video formats</small>
        </div>

        <input
          ref={videoInput}
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => selectVideo(e.target.files?.[0])}
        />

        {/* Preview */}

        {previewUrl && (
          <div className="create-video-preview">
            <video
              src={previewUrl}
              controls
              playsInline
            />
          </div>
        )}

        {/* Thumbnail */}

        <div
          className="thumbnail-box"
          onClick={() => thumbnailInput.current?.click()}
        >
          🖼️
          <strong>
            {thumbnailFile
              ? thumbnailFile.name
              : "Choose Thumbnail (Optional)"}
          </strong>
        </div>

        <input
          ref={thumbnailInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => selectThumbnail(e.target.files?.[0])}
        />

        {/* Title */}

        <div className="form-group">
          <label>Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter your title"
            maxLength={150}
          />
        </div>

        {/* Description */}

        <div className="form-group">
          <label>Caption / Description / Hashtags</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write your caption and hashtags..."
            maxLength={5000}
          />
        </div>

        {/* Category */}

        <div className="form-group">
          <label>Category</label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Music Section */}

        {mode === "short" && (
          <div className="music-section">

            <h3>🎵 Music & Audio</h3>

            <label className="audio-option">
              <input
                type="checkbox"
                checked={originalAudio}
                onChange={(e) => setOriginalAudio(e.target.checked)}
              />
              Use Original Audio
            </label>

            {!originalAudio && (
              <>
                <div className="form-group">
                  <label>Music Title</label>
                  <input
                    value={musicTitle}
                    onChange={(e) => setMusicTitle(e.target.value)}
                    placeholder="Enter music title"
                  />
                </div>

                <div className="form-group">
                  <label>Artist Name</label>
                  <input
                    value={musicArtist}
                    onChange={(e) => setMusicArtist(e.target.value)}
                    placeholder="Enter artist name"
                  />
                </div>
              </>
            )}

            <p className="create-hint">
              Music details are saved with the Short.
              Actual music library and audio mixing will be added separately.
              Only upload audio you have permission to use.
            </p>

          </div>
        )}

        {/* Status */}

        {message && (
          <div className="upload-message">
            {message}
          </div>
        )}

        {/* Buttons */}

        <div className="upload-buttons">

          <button
            className="draft-button"
            disabled={loading}
            onClick={() => uploadContent("draft")}
          >
            Save Draft
          </button>

          <button
            className="publish-button"
            disabled={loading}
            onClick={() => uploadContent("published")}
          >
            {loading
              ? "Uploading..."
              : mode === "short"
                ? "Publish Short"
                : "Publish Video"}
          </button>

        </div>

      </section>

      <nav className="thrones-bottom-nav">
        <Link href="/">⌂<small>Home</small></Link>
        <Link href="/explore">⌕<small>Explore</small></Link>
        <Link href="/create" className="nav-create">＋<small>Create</small></Link>
        <Link href="/shorts">▣<small>Shorts</small></Link>
        <Link href="/profile">♙<small>Profile</small></Link>
      </nav>

    </main>
  );
}