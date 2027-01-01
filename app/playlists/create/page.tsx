"use client";


import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "../playlists.css";

export default function CreatePlaylistPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createPlaylist(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Playlist ka naam enter karo.");
      return;
    }

    if (title.trim().length > 100) {
      setError("Playlist name maximum 100 characters ka ho sakta hai.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push("/login");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("playlists")
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          visibility,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      router.push(`/playlists/${data.id}`);
    } catch (err: any) {
      console.error("Create playlist error:", err);
      setError(err.message || "Playlist create nahi ho payi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="playlists-page">
      <PageBuilderScreenContent screen="playlist-create" />
      <header className="playlists-header">
        <Link href="/" className="playlist-brand">
          THRONES<span>.</span>
        </Link>

        <Link href="/playlists" className="playlist-back-link">
          ← Playlists
        </Link>
      </header>

      <section className="create-playlist-container">
        <div className="create-playlist-heading">
          <span className="playlist-eyebrow">
            BUILD YOUR COLLECTION
          </span>

          <h1>
            Create <span>Playlist</span>
          </h1>

          <p>
            Organize your favorite videos in one place.
          </p>
        </div>

        <form
          className="create-playlist-form"
          onSubmit={createPlaylist}
        >
          <label htmlFor="playlist-title">
            Playlist Name
          </label>

          <input
            id="playlist-title"
            type="text"
            placeholder="Enter playlist name"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="playlist-character-count">
            {title.length}/100
          </div>

          <label htmlFor="playlist-description">
            Description
          </label>

          <textarea
            id="playlist-description"
            placeholder="Describe your playlist..."
            rows={5}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <label>Playlist Visibility</label>

          <div className="playlist-visibility-options">
            <button
              type="button"
              className={
                visibility === "public" ? "selected" : ""
              }
              onClick={() => setVisibility("public")}
            >
              <span className="visibility-icon">🌐</span>
              <strong>Public</strong>
              <small>Anyone can view this playlist.</small>
            </button>

            <button
              type="button"
              className={
                visibility === "private" ? "selected" : ""
              }
              onClick={() => setVisibility("private")}
            >
              <span className="visibility-icon">🔒</span>
              <strong>Private</strong>
              <small>Only you can view this playlist.</small>
            </button>
          </div>

          {error && (
            <div className="create-playlist-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="create-playlist-submit"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Playlist →"}
          </button>

          <Link
            href="/playlists"
            className="create-playlist-cancel"
          >
            Cancel
          </Link>
        </form>
      </section>
    </main>
  );
}