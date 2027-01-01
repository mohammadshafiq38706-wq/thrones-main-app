import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type MusicTrack = {
  id: string;
  owner_id: string | null;
  title: string;
  artist: string;
  audio_url: string;
  cover_url: string | null;
  duration_seconds: number;
  category: string;
  license_type: string;
  usage_count: number;
};

export default function MusicPage() {
  const router = useRouter();

  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState<string | null>(null);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [license, setLicense] = useState("original");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  async function loadMusic() {
    setLoading(true);

    const { data, error } = await supabase
      .from("music_tracks")
      .select("*")
      .eq("status", "published")
      .order("usage_count", { ascending: false })
      .limit(100);

    if (!error && data) {
      setTracks(data as MusicTrack[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadMusic();

    return () => {
      audio?.pause();
    };
  }, []);

  function togglePlay(track: MusicTrack) {
    if (playing === track.id) {
      audio?.pause();
      setPlaying(null);
      return;
    }

    audio?.pause();

    const player = new Audio(track.audio_url);

    player.play().catch(() => {
      alert("Audio play nahi ho paya. Please try again.");
      setPlaying(null);
    });

    player.onended = () => {
      setPlaying(null);
    };

    setAudio(player);
    setPlaying(track.id);
  }

  async function uploadMusic() {
    if (!title.trim() || !audioFile) {
      alert("Music title aur audio file required hai.");
      return;
    }
    if (!audioFile.type.startsWith("audio/")) {
      alert("Please valid audio file select karein.");
      return;
    }
    if (audioFile.size > 20 * 1024 * 1024) {
      alert("Audio file maximum 20 MB honi chahiye.");
      return;
    }
    if (coverFile && !coverFile.type.startsWith("image/")) {
      alert("Please valid cover image select karein.");
      return;
    }
    if (coverFile && coverFile.size > 5 * 1024 * 1024) {
      alert("Cover image maximum 5 MB honi chahiye.");
      return;
    }

    setUploading(true);
    const uploadedObjects: { bucket: string; path: string }[] = [];
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const user = authData.user;
      if (!user) {
        router.push("/login");
        throw new Error("Music upload karne ke liye login karein.");
      }

      const safeName = (name: string) =>
        name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
      const audioPath = `${user.id}/${crypto.randomUUID()}-${safeName(audioFile.name)}`;
      const { error: audioError } = await supabase.storage
        .from("thrones-music")
        .upload(audioPath, audioFile, { contentType: audioFile.type, upsert: false });
      if (audioError) throw audioError;
      uploadedObjects.push({ bucket: "thrones-music", path: audioPath });

      const { data: audioPublic } = supabase.storage
        .from("thrones-music")
        .getPublicUrl(audioPath);
      let coverUrl: string | null = null;

      if (coverFile) {
        const coverPath = `${user.id}/${crypto.randomUUID()}-${safeName(coverFile.name)}`;
        const { error: coverError } = await supabase.storage
          .from("thrones-music-covers")
          .upload(coverPath, coverFile, { contentType: coverFile.type, upsert: false });
        if (coverError) throw coverError;
        uploadedObjects.push({ bucket: "thrones-music-covers", path: coverPath });
        const { data: coverPublic } = supabase.storage
          .from("thrones-music-covers")
          .getPublicUrl(coverPath);
        coverUrl = coverPublic.publicUrl;
      }

      const { error: dbError } = await supabase
        .from("music_tracks")
        .insert({
          owner_id: user.id,
          title: title.trim(),
          artist: artist.trim() || "Unknown Artist",
          audio_url: audioPublic.publicUrl,
          cover_url: coverUrl,
          license_type: license,
          category: "Original Audio",
          status: "published",
        });
      if (dbError) throw dbError;

      // Database row now owns these objects; do not delete them.
      uploadedObjects.length = 0;
      alert("Music successfully uploaded!");
      setTitle("");
      setArtist("");
      setAudioFile(null);
      setCoverFile(null);
      setLicense("original");
      setShowUpload(false);
      await loadMusic();
    } catch (error) {
      if (uploadedObjects.length) {
        const cleanup = await Promise.all(
          uploadedObjects.map(({ bucket, path }) =>
            supabase.storage.from(bucket).remove([path])
          )
        );
        cleanup.forEach((result) => {
          if (result.error) console.error("Music upload cleanup failed:", result.error.message);
        });
      }
      alert(error instanceof Error ? error.message : "Music upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  const filteredTracks = tracks.filter((track) => {
    const matchesSearch =
      track.title.toLowerCase().includes(search.toLowerCase()) ||
      track.artist.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || track.category === category;

    return matchesSearch && matchesCategory;
  });

  function useAudio(track: MusicTrack) {
    localStorage.setItem(
      "thrones_selected_music",
      JSON.stringify({
        id: track.id,
        title: track.title,
        artist: track.artist,
        audio_url: track.audio_url,
      })
    );

    router.push("/create");
  }

  return (
    <main className="music-page">
      <PageBuilderScreenContent screen="music" />

      <header className="music-header">
        <button onClick={() => router.back()} className="music-back">
          ←
        </button>

        <div>
          <h1>Music Library</h1>
          <p>Discover your next sound.</p>
        </div>

        <button
          className="music-upload-button"
          onClick={() => setShowUpload(!showUpload)}
        >
          + Upload
        </button>
      </header>

      <section className="music-hero">
        <div>
          <span className="music-label">THRONES AUDIO</span>
          <h2>Find Your Sound.</h2>
          <p>Explore music for your next creation.</p>
        </div>

        <div className="music-hero-icon">♫</div>
      </section>

      {showUpload && (
        <section className="music-upload-card">

          <h2>Upload Your Music</h2>

          <input
            placeholder="Song title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <input
            placeholder="Artist name"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
          />

          <label>Audio File</label>
          <input
            type="file"
            accept="audio/*"
            onChange={(e) =>
              setAudioFile(e.target.files?.[0] || null)
            }
          />

          <label>Music Cover (Optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) =>
              setCoverFile(e.target.files?.[0] || null)
            }
          />

          <label>Music Rights</label>

          <select
            value={license}
            onChange={(e) => setLicense(e.target.value)}
          >
            <option value="original">My Original Music</option>
            <option value="royalty_free">Royalty-Free Music</option>
            <option value="licensed">Licensed Music</option>
          </select>

          <button
            className="music-submit"
            onClick={uploadMusic}
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Publish Music"}
          </button>

          <p className="music-rights-note">
            Upload only audio you own or have permission to distribute.
            Selecting a license type does not verify the rights.
          </p>

        </section>
      )}

      <div className="music-search">
        <span>⌕</span>
        <input
          placeholder="Search songs, artists..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="music-categories">
        {["All", "Original Audio"].map((item) => (
          <button
            key={item}
            className={category === item ? "active" : ""}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <section className="music-section">

        <div className="music-section-title">
          <div>
            <h2>Trending Music</h2>
            <p>Popular sounds on THRONES</p>
          </div>
          <span>♫</span>
        </div>

        {loading ? (
          <p className="music-empty">Loading music...</p>
        ) : filteredTracks.length === 0 ? (
          <div className="music-empty">
            <div>♫</div>
            <h3>No Music Found</h3>
            <p>Upload your first track to start your library.</p>
          </div>
        ) : (
          <div className="music-list">

            {filteredTracks.map((track, index) => (
              <article className="music-track" key={track.id}>

                <div className="music-track-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="music-cover">
                  {track.cover_url ? (
                    <img src={track.cover_url} alt={track.title} />
                  ) : (
                    <span>♫</span>
                  )}
                </div>

                <div className="music-track-info">
                  <h3>{track.title}</h3>
                  <p>{track.artist}</p>
                  <small>
                    {track.category} · {track.license_type}
                  </small>
                </div>

                <button
                  className="music-play"
                  onClick={() => togglePlay(track)}
                >
                  {playing === track.id ? "Ⅱ" : "▶"}
                </button>

                <button
                  className="music-use"
                  onClick={() => useAudio(track)}
                >
                  Use
                </button>

              </article>
            ))}

          </div>
        )}

      </section>

      <footer className="music-footer">
        THRONES — CREATE YOUR WORLD.
      </footer>

    </main>
  );
}