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

export default function FollowingPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState("");

  useEffect(() => {
    loadFollowing();
  }, []);

  async function loadFollowing() {
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    setMyId(user.id);

    const { data: follows } = await supabase
      .from("creator_follows")
      .select("creator_id")
      .eq("follower_id", user.id);

    const ids = [...new Set((follows || []).map(x => x.creator_id))];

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
    setLoading(false);
  }

  async function unfollow(personId: string) {
    const { error } = await supabase
      .from("creator_follows")
      .delete()
      .eq("follower_id", myId)
      .eq("creator_id", personId);

    if (error) {
      alert(error.message);
      return;
    }

    setPeople(prev => prev.filter(person => person.id !== personId));
  }

  return (
    <main className="th-list-page">

      <header className="th-list-header">
        <Link href="/profile" className="th-list-back">←</Link>
        <h1>Following</h1>
      </header>

      <p className="th-list-subtitle">
        Creators you follow on THRONES.
      </p>

      {loading ? (
        <p className="th-list-message">Loading following...</p>
      ) : people.length === 0 ? (
        <div className="th-list-empty">
          <h2>Not Following Anyone</h2>
          <p>Discover creators and follow their journey.</p>
          <Link href="/explore">Explore Creators</Link>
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

              <button
                className="th-following-btn"
                onClick={() => unfollow(person.id)}
              >
                Following
              </button>

            </div>
          ))}
        </div>
      )}

    </main>
  );
}