"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  followers_count: number;
  following_count: number;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();

      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }

      setProfile(data);
      setUsername(data.username || "");
      setDisplayName(data.display_name || "");
      setBio(data.bio || "");
      setAvatarUrl(data.avatar_url || "");
      setLoading(false);
    }

    loadProfile();
  }, []);

  async function saveProfile() {
    if (!profile) return;

    setSaving(true);
    setMessage("");

    try {
      let uploadedAvatar = avatarUrl;

      if (photo) {
        if (!photo.type.startsWith("image/")) {
          throw new Error("Please select an image file.");
        }

        if (photo.size > 5 * 1024 * 1024) {
          throw new Error("Photo must be smaller than 5 MB.");
        }

        const filePath = `${profile.id}/${Date.now()}-${photo.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

        const { error: uploadError } = await supabase.storage
          .from("thrones-avatars")
          .upload(filePath, photo, {
            upsert: false,
            contentType: photo.type,
          });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from("thrones-avatars")
          .getPublicUrl(filePath);

        uploadedAvatar = publicData.publicUrl;
      }

      const { data, error } = await supabase
        .from("profiles")
        .update({
          username: username.trim() || null,
          display_name: displayName.trim(),
          bio: bio.trim(),
          avatar_url: uploadedAvatar,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setAvatarUrl(data.avatar_url || "");
      setPhoto(null);
      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="profile-page">
        <p>Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-card">
        <div className="profile-avatar">
          {photo ? (
            <img src={URL.createObjectURL(photo)} alt="Selected profile" />
          ) : avatarUrl ? (
            <img src={avatarUrl} alt="Profile" />
          ) : (
            displayName.charAt(0).toUpperCase() || "T"
          )}
        </div>

        <h1>THRONES Profile</h1>
        <p className="profile-subtitle">CREATE YOUR WORLD.</p>

        <label>Profile Photo</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] || null)}
        />

        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Enter username"
          maxLength={30}
        />

        <label>Display Name</label>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Your display name"
          maxLength={50}
        />

        <label>Bio</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell the world about yourself..."
          maxLength={160}
          rows={4}
        />

        <div className="profile-stats">
          <div>
            <strong>{profile?.followers_count || 0}</strong>
            <span>Followers</span>
          </div>
          <div>
            <strong>{profile?.following_count || 0}</strong>
            <span>Following</span>
          </div>
        </div>

        <button onClick={saveProfile} disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>

        {message && <p className="profile-message">{message}</p>}
      </div>
    </main>
  );
}