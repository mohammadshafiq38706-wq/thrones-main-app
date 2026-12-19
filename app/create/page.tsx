"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type UploadMode = "video" | "short";

type SelectedMusic = {
  id: string;
  title: string;
  artist: string;
  audio_url: string;
};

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

  const [selectedMusic, setSelectedMusic] =
    useState<SelectedMusic | null>(null);

  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const videoInput = useRef<HTMLInputElement>(null);
  const thumbnailInput = useRef<HTMLInputElement>(null);

  // Load selected music from Music Library
  useEffect(() => {
    const savedMusic = localStorage.getItem("thrones_selected_music");

    if (savedMusic) {
      try {
        const music = JSON.parse(savedMusic) as SelectedMusic;

        if (music.id && music.title && music.artist && music.audio_url) {
          setSelectedMusic(music);
          setOriginalAudio(false);
          setMusicTitle(music.title);
          setMusicArtist(music.artist);
        } else {
          localStorage.removeItem("thrones_selected_music");
        }
      } catch {
        localStorage.removeItem("thrones_selected_music");
      }
    }
  }, []);

  // Remove Selected Music
  function removeSelectedMusic() {
    localStorage.removeItem("thrones_selected_music");

    setSelectedMusic(null);
    setMusicTitle("");
    setMusicArtist("");
    setOriginalAudio(true);
  }

  // Select Video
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

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setVideoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMessage("");
  }

  // Select Thumbnail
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

  // Check Short Video Ratio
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

  // Upload Video or Short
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

    // Vertical Video Check
    if (mode === "short") {
      const isVertical = await checkShortRatio(videoFile);

      if (!isVertical) {
        setMessage(
          "Shorts ke liye vertical video select karein (9:16 recommended)."
        );
        return;
      }
    }

    // Music Validation
    if (mode === "short" && !originalAudio && !selectedMusic) {
      if (!musicTitle.trim()) {
        setMessage("Please select music or enter a music title.");
        return;
      }
    }

    setLoading(true);

    try {
      // Check Login
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please login before uploading.");
      }

      const user = authData.user;
      const uniqueId = crypto.randomUUID();

      const safeName = (name: string) =>
        name.replace(/[^a-zA-Z0-9._-]/g, "_");

      // Upload Video
      setMessage("Uploading video...");

      const videoPath = `${user.id}/${uniqueId}-${safeName(videoFile.name)}`;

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

      // Upload Thumbnail
      if (thumbnailFile) {
        setMessage("Uploading thumbnail...");

        const thumbnailPath = `${user.id}/${uniqueId}-${safeName(
          thumbnailFile.name
        )}`;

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

      // Music Information
      const finalMusicTitle =
        mode !== "short"
          ? ""
          : selectedMusic
            ? selectedMusic.title
            : originalAudio
              ? "Original Audio"
              : musicTitle.trim();

      const finalMusicArtist =
        mode === "short" && !originalAudio
          ? selectedMusic
            ? selectedMusic.artist
            : musicArtist.trim()
          : "";

      const finalMusicUrl =
        mode === "short" && !originalAudio && selectedMusic
          ? selectedMusic.audio_url
          : "";

      const finalMusicTrackId =
        mode === "short" && !originalAudio && selectedMusic
          ? selectedMusic.id
          : null;

      // Save Video Record
      setMessage("Saving your content...");

      const { error: insertError } = await supabase.from("videos").insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim(),
        video_url: videoPublic.publicUrl,
        thumbnail_url: thumbnailUrl,
        category,
        status,
        is_short: mode === "short",

        music_track_id: finalMusicTrackId,
        music_title: finalMusicTitle,
        music_artist: finalMusicArtist,
        music_url: finalMusicUrl,
      });

      if (insertError) throw insertError;

      // Success Message
      setMessage(
        status === "published"
          ? mode === "short"
            ? "Short published successfully!"
            : "Video published successfully!"
          : "Draft saved successfully!"
      );

      // Clear Preview
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      // Reset Form
      setVideoFile(null);
      setThumbnailFile(null);
      setTitle("");
      setDescription("");
      setMusicTitle("");
      setMusicArtist("");
      setOriginalAudio(true);
      setSelectedMusic(null);
      setPreviewUrl("");

      localStorage.removeItem("thrones_selected_music");

      if (videoInput.current) {
        videoInput.current.value = "";
      }

      if (thumbnailInput.current) {
        thumbnailInput.current.value = "";
      }
    } catch (error: any) {
      setMessage(error.message || "Upload failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="create-page">
      {/* Header */}

      <header className="create-header">
        <Link href="/" className="create-logo">
          THRONES
        </Link>

        <span>Create Studio</span>
      </header>

      {/* Hero */}

      <section className="create-hero">
        <h1>Create Your World</h1>

        <p>Share your videos and creativity with THRONES.</p>
      </section>

      {/* Upload Mode */}

      <div className="create-mode-switch">
        <button
          type="button"
          className={mode === "video" ? "mode-active" : ""}
          onClick={() => setMode("video")}
        >
          🎬 Normal Video
        </button>

        <button
          type="button"
          className={mode === "short" ? "mode-active" : ""}
          onClick={() => setMode("short")}
        >
          📱 Create Short
        </button>
      </div>

      {/* Upload Container */}

      <section className="upload-container">
        <h2>{mode === "short" ? "Upload a Short" : "Upload a Video"}</h2>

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

          <strong>{videoFile ? videoFile.name : "Choose Video"}</strong>

          <small>MP4, WebM and supported video formats</small>
        </div>

        <input
          ref={videoInput}
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => selectVideo(e.target.files?.[0])}
        />

        {/* Video Preview */}

        {previewUrl && (
          <div className="create-video-preview">
            <video src={previewUrl} controls playsInline />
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

            {/* Selected Music */}

            {selectedMusic && (
              <div className="selected-music-card">
                <div>
                  <strong>♫ Selected Music</strong>

                  <p>{selectedMusic.title}</p>

                  <small>{selectedMusic.artist}</small>
                </div>

                <button type="button" onClick={removeSelectedMusic}>
                  Remove
                </button>
              </div>
            )}

            {/* Music Library */}

            <Link href="/music" className="music-library-link">
              🎵 Open Music Library
            </Link>

            {/* Original Audio */}

            {!selectedMusic && (
              <>
                <label className="music-check">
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
                        placeholder="Song title"
                        maxLength={150}
                      />
                    </div>

                    <div className="form-group">
                      <label>Artist (Optional)</label>
                      <input
                        value={musicArtist}
                        onChange={(e) => setMusicArtist(e.target.value)}
                        placeholder="Artist name"
                        maxLength={150}
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* Message */}

        {message && <p className="create-message">{message}</p>}

        {/* Actions */}

        <div className="create-actions">
          <button
            type="button"
            className="create-draft"
            onClick={() => uploadContent("draft")}
            disabled={loading}
          >
            Save Draft
          </button>

          <button
            type="button"
            className="create-publish"
            onClick={() => uploadContent("published")}
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "short"
                ? "Publish Short"
                : "Publish Video"}
          </button>
        </div>
      </section>
    </main>
  );
}
