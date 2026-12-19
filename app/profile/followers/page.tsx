"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Person = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

export default function FollowersPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState("");

  useEffect(() => {
    loadFollowers();
  }, []);

  async function loadFollowers() {
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    setMyId(user.id);

    const { data: follows } = await supabase
      .from("creator_follows")
      .select("follower_id")
      .eq("creator_id", user.id);

    const ids = [...new Set((follows || []).map(x => x.follower_id))];

    if (ids.length === 0) {
      setPeople([]);
      setLoading(false);
      return;
    }

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id,username,display_name,avatar_url")
      .in("id", ids);

    setPeople(profiles || []);

    const { data: myFollows } = await supabase
      .from("creator_follows")
      .select("creator_id")
      .eq("follower_id", user.id)
      .in("creator_id", ids);

    setFollowingIds((myFollows || []).map(x => x.creator_id));
    setLoading(false);
  }

  async function toggleFollow(personId: string) {
    if (!myId || personId === myId) return;

    const isFollowing = followingIds.includes(personId);

    if (isFollowing) {
      const { error } = await supabase
        .from("creator_follows")
        .delete()
        .eq("follower_id", myId)
        .eq("creator_id", personId);

      if (error) {
        alert(error.message);
        return;
      }

      setFollowingIds(prev => prev.filter(id => id !== personId));
    } else {
      const { error } = await supabase
        .from("creator_follows")
        .insert({
          follower_id: myId,
          creator_id: personId
        });

      if (error) {
        alert(error.message);
        return;
      }

      setFollowingIds(prev => [...prev, personId]);
    }
  }

  return (
    <main className="th-list-page">

      <header className="th-list-header">
        <Link href="/profile" className="th-list-back">←</Link>
        <h1>Followers</h1>
      </header>

      <p className="th-list-subtitle">
        People who follow your world.
      </p>

      {loading ? (
        <p className="th-list-message">Loading followers...</p>
      ) : people.length === 0 ? (
        <div className="th-list-empty">
          <h2>No Followers Yet</h2>
          <p>Your followers will appear here.</p>
        </div>
      ) : (
        <div className="th-people-list">
          {people.map(person => (
            <div className="th-person-card" key={person.id}>

              <Link
                href={`/user/${person.id}`}
                className="th-person-info"
              >
                {person.avatar_url ? (
                  <img src={person.avatar_url} alt="" />
                ) : (
                  <div className="th-person-avatar">
                    {(person.display_name || "U").charAt(0).toUpperCase()}
                  </div>
                )}

                <div>
                  <strong>{person.display_name || "THRONES User"}</strong>
                  <span>@{person.username || "user"}</span>
                </div>
              </Link>

              {person.id !== myId && (
                <button
                  className={
                    followingIds.includes(person.id)
                      ? "th-following-btn"
                      : "th-follow-btn"
                  }
                  onClick={() => toggleFollow(person.id)}
                >
                  {followingIds.includes(person.id)
                    ? "Following"
                    : "Follow Back"}
                </button>
              )}

            </div>
          ))}
        </div>
      )}

    </main>
  );
}