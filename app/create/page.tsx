"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

const categories = [
  "Entertainment",
  "Gaming",
  "Music",
  "Technology",
  "Sports",
  "Education",
  "Lifestyle",
  "Travel",
  "Comedy",
  "Other",
];

export default function CreatePage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Entertainment");

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");

  function safeFileName(name: string) {
    return name.replace(/[^a-zA-Z0-9._-]/g, "_");
  }

  async function handleUpload(status: "draft" | "published") {
    setMessage("");

    if (!title.trim()) {
      setMessage("Please enter video title.");
      return;
    }

    if (!videoFile) {
      setMessage("Please select a video.");
      return;
    }

    if (!videoFile.type.startsWith("video/")) {
      setMessage("Please select a valid video file.");
      return;
    }

    if (videoFile.size > 100 * 1024 * 1024) {
      setMessage("Video size must be under 100 MB.");
      return;
    }

    if (
      thumbnailFile &&
      !thumbnailFile.type.startsWith("image/")
    ) {
      setMessage("Please select a valid thumbnail image.");
      return;
    }

    if (thumbnailFile && thumbnailFile.size > 5 * 1024 * 1024) {
      setMessage("Thumbnail size must be under 5 MB.");
      return;
    }

    setUploading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      const user = authData.user;

      if (authError || !user) {
        throw new Error("Please login before uploading.");
      }

      const uniqueId = crypto.randomUUID();

      const videoPath =
        `${user.id}/${uniqueId}-${safeFileName(videoFile.name)}`;

      setProgress("Uploading video...");

      const { error: videoError } = await supabase.storage
        .from("thrones-videos")
        .upload(videoPath, videoFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: videoFile.type,
        });

      if (videoError) {
        throw videoError;
      }

      const {
        data: { publicUrl: videoUrl },
      } = supabase.storage
        .from("thrones-videos")
        .getPublicUrl(videoPath);

      let thumbnailUrl: string | null = null;

      if (thumbnailFile) {
        const thumbnailPath =
          `${user.id}/${uniqueId}-${safeFileName(thumbnailFile.name)}`;

        setProgress("Uploading thumbnail...");

        const { error: thumbnailError } = await supabase.storage
          .from("thrones-thumbnails")
          .upload(thumbnailPath, thumbnailFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: thumbnailFile.type,
          });

        if (thumbnailError) {
          throw thumbnailError;
        }

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("thrones-thumbnails")
          .getPublicUrl(thumbnailPath);

        thumbnailUrl = publicUrl;
      }

      setProgress("Saving video information...");

      const { error: databaseError } = await supabase
        .from("videos")
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          video_url: videoUrl,
          thumbnail_url: thumbnailUrl,
          category,
          status,
        });

      if (databaseError) {
        throw databaseError;
      }

      setMessage(
        status === "published"
          ? "Video published successfully!"
          : "Video saved as draft successfully!"
      );

      setTitle("");
      setDescription("");
      setCategory("Entertainment");
      setVideoFile(null);
      setThumbnailFile(null);
      setProgress("");

      const videoInput = document.getElementById(
        "video-upload"
      ) as HTMLInputElement | null;

      const thumbnailInput = document.getElementById(
        "thumbnail-upload"
      ) as HTMLInputElement | null;

      if (videoInput) videoInput.value = "";
      if (thumbnailInput) thumbnailInput.value = "";

    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again.";

      setMessage(errorMessage);
      setProgress("");

    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="create-page">

      <header className="create-header">

        <Link href="/" className="create-logo">
          <span>T</span> THRONES
        </Link>

        <span>CREATOR STUDIO</span>

      </header>

      <section className="create-hero">

        <span className="create-eyebrow">
          YOUR CONTENT. YOUR WORLD.
        </span>

        <h1>
          Create Something
          <span> Amazing.</span>
        </h1>

        <p>
          Upload your videos and share your creativity
          with the THRONES universe.
        </p>

      </section>

      <section className="upload-container">

        <div className="upload-heading">
          <h2>Upload Video</h2>
          <span>NEW VIDEO</span>
        </div>

        {/* VIDEO INPUT */}

        <label htmlFor="video-upload" className="upload-box">

          <div className="upload-icon">↑</div>

          <h3>
            {videoFile ? videoFile.name : "Select Your Video"}
          </h3>

          <p>
            Choose a video from your device
          </p>

          <span>Maximum size: 100 MB</span>

          <input
            id="video-upload"
            type="file"
            accept="video/*"
            onChange={(e) =>
              setVideoFile(e.target.files?.[0] || null)
            }
          />

        </label>

        {/* THUMBNAIL */}

        <div className="form-group">

          <label>Video Thumbnail</label>

          <label htmlFor="thumbnail-upload" className="thumbnail-box">

            {thumbnailFile ? (
              <span>{thumbnailFile.name}</span>
            ) : (
              <span>+ Select Thumbnail (Optional)</span>
            )}

            <input
              id="thumbnail-upload"
              type="file"
              accept="image/*"
              onChange={(e) =>
                setThumbnailFile(e.target.files?.[0] || null)
              }
            />

          </label>

        </div>

        {/* TITLE */}

        <div className="form-group">

          <label>Video Title *</label>

          <input
            type="text"
            placeholder="Enter an attractive video title"
            value={title}
            maxLength={150}
            onChange={(e) => setTitle(e.target.value)}
          />

        </div>

        {/* DESCRIPTION */}

        <div className="form-group">

          <label>Description</label>

          <textarea
            placeholder="Tell viewers about your video..."
            value={description}
            maxLength={5000}
            onChange={(e) => setDescription(e.target.value)}
          />

        </div>

        {/* CATEGORY */}

        <div className="form-group">

          <label>Video Category</label>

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

        {/* STATUS */}

        {progress && (
          <div className="upload-progress">
            {progress}
          </div>
        )}

        {message && (
          <div className="upload-message">
            {message}
          </div>
        )}

        {/* BUTTONS */}

        <div className="upload-buttons">

          <button
            className="draft-button"
            disabled={uploading}
            onClick={() => handleUpload("draft")}
          >
            Save Draft
          </button>

          <button
            className="publish-button"
            disabled={uploading}
            onClick={() => handleUpload("published")}
          >
            {uploading ? "Uploading..." : "Publish Video →"}
          </button>

        </div>

      </section>

      <footer className="create-footer">
        THRONES — CREATE YOUR WORLD.
      </footer>

      {/* BOTTOM NAVIGATION */}

      <nav className="thrones-bottom-nav">

        <Link href="/" className="thrones-nav-item">
          <span>⌂</span>
          <span>Home</span>
        </Link>

        <Link href="/explore" className="thrones-nav-item">
          <span>⌕</span>
          <span>Explore</span>
        </Link>

        <Link
          href="/create"
          className="thrones-nav-item create-nav-item nav-active"
        >
          <div className="create-nav-circle">+</div>
          <span>Create</span>
        </Link>

        <Link href="/shorts" className="thrones-nav-item">
          <span>▣</span>
          <span>Shorts</span>
        </Link>

        <Link href="/profile" className="thrones-nav-item">
          <span>◉</span>
          <span>Profile</span>
        </Link>

      </nav>

    </main>
  );
}