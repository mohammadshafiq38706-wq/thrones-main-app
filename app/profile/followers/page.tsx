"use client";


import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import BottomNavigation from "../../components/BottomNavigation";
import { supabase } from "../../lib/supabase";
import "../follow-list.css";

type Person = { id: string; username: string | null; display_name: string | null; avatar_url: string | null; };
type Relation = { follower_id: string; creator_id: string; status: "accepted" | "pending" | "rejected"; };

export default function FollowersPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [viewerId, setViewerId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [targetName, setTargetName] = useState("Creator");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const requestedId = new URLSearchParams(window.location.search).get("user") || user?.id || "";
      if (!requestedId) { window.location.href = "/login"; return; }
      setViewerId(user?.id || ""); setTargetId(requestedId);

      // Private creators' social graph is visible only to the owner
      // and followers whose requests have been accepted.
      if (user?.id !== requestedId) {
        const [{ data: isPrivate, error: privacyError }, { data: acceptedFollow, error: followError }] = await Promise.all([
          supabase.rpc("get_profile_privacy", { target_user_id: requestedId }),
          user
            ? supabase.from("creator_follows").select("id").eq("follower_id", user.id).eq("creator_id", requestedId).eq("status", "accepted").maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        ]);
        if (privacyError) throw privacyError;
        if (followError) throw followError;
        if (isPrivate && !acceptedFollow) {
          setPeople([]);
          setFollowingIds([]);
          setPendingIds([]);
          setError("This account is private. Follow the creator to see this list.");
          return;
        }
      }
      const { data: target } = await supabase.from("profiles").select("display_name,username").eq("id", requestedId).maybeSingle();
      setTargetName(target?.display_name || target?.username || "Creator");
      const { data: follows, error: followsError } = await supabase.from("creator_follows").select("follower_id").eq("creator_id", requestedId).eq("status", "accepted").order("created_at", { ascending: false });
      if (followsError) throw followsError;
      const ids = [...new Set((follows || []).map((row) => row.follower_id))];
      if (!ids.length) { setPeople([]); setFollowingIds([]); setPendingIds([]); return; }
      const [{ data: profiles, error: profileError }, relationResult] = await Promise.all([
        supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids),
        user ? supabase.from("creator_follows").select("creator_id,status").eq("follower_id", user.id).in("creator_id", ids) : Promise.resolve({ data: [], error: null })
      ]);
      if (profileError) throw profileError;
      const sorted = ids.map((id) => profiles?.find((person) => person.id === id)).filter(Boolean) as Person[];
      setPeople(sorted);
      setFollowingIds((relationResult.data || []).filter((row: any) => row.status === "accepted").map((row: any) => row.creator_id));
      setPendingIds((relationResult.data || []).filter((row: any) => row.status === "pending").map((row: any) => row.creator_id));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load followers."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function toggleFollow(personId: string) {
    if (!viewerId) { window.location.href = "/login"; return; }
    if (viewerId === personId || busyId) return;
    setBusyId(personId);
    try {
      const { data: existing, error: readError } = await supabase.from("creator_follows").select("status").eq("follower_id", viewerId).eq("creator_id", personId).maybeSingle();
      if (readError) throw readError;
      if (existing) {
        const { error: deleteError } = await supabase.from("creator_follows").delete().eq("follower_id", viewerId).eq("creator_id", personId);
        if (deleteError) throw deleteError;
        setFollowingIds((prev) => prev.filter((id) => id !== personId));
        setPendingIds((prev) => prev.filter((id) => id !== personId));
      } else {
        const [{ data: isPrivate, error: privacyError }, { data: canFollow, error: canFollowError }] = await Promise.all([
          supabase.rpc("get_profile_privacy", { target_user_id: personId }),
          supabase.rpc("can_receive_follows", { target_user_id: personId }),
        ]);
        if (privacyError) throw privacyError;
        if (canFollowError) throw canFollowError;
        if (canFollow === false) throw new Error("This creator is not accepting new followers.");
        const status = isPrivate ? "pending" : "accepted";
        const { error: insertError } = await supabase.from("creator_follows").insert({ follower_id: viewerId, creator_id: personId, status });
        if (insertError) throw insertError;
        if (status === "accepted") setFollowingIds((prev) => [...prev, personId]);
        else setPendingIds((prev) => [...prev, personId]);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Follow action failed."); }
    finally { setBusyId(""); }
  }

  const filteredPeople = people.filter((person) => {
    const query = search.trim().toLowerCase();
    return !query || (person.display_name || "").toLowerCase().includes(query) || (person.username || "").toLowerCase().includes(query);
  });

  return <main className="th-follow-list-page">
      <PageBuilderScreenContent screen="followers" />
    <header className="th-follow-list-header">
      <Link href={viewerId === targetId ? "/profile" : `/user/${targetId}`} className="th-follow-back" aria-label="Back">←</Link>
      <div><span>THRONES COMMUNITY</span><h1>Followers</h1><p>{targetName}</p></div>
      <span className="th-follow-count">{people.length.toLocaleString()}</span>
    </header>
    {error && <div className="th-follow-error">{error}</div>}
    {!loading && people.length > 0 && <div className="th-follow-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or username" aria-label="Search people" /></div>}
    {loading ? <div className="th-follow-state"><i />Loading followers…</div> : !filteredPeople.length ? <div className="th-follow-empty"><b>♧</b><h2>{search ? "No matching people" : "No followers yet"}</h2><p>{search ? "Try another name or username." : "When people follow this creator, they will appear here."}</p></div> :
      <section className="th-follow-list">{filteredPeople.map((person) => {
        const followed = followingIds.includes(person.id); const pending = pendingIds.includes(person.id);
        return <article className="th-follow-person" key={person.id}>
          <Link href={`/user/${person.id}`} className="th-follow-person-link">
            {person.avatar_url ? <img src={person.avatar_url} alt="" /> : <span className="th-follow-avatar">{(person.display_name || person.username || "T").charAt(0).toUpperCase()}</span>}
            <span className="th-follow-person-copy"><strong>{person.display_name || "THRONES User"}</strong><small>@{person.username || "creator"}</small></span>
          </Link>
          {viewerId !== person.id && (viewerId ? <button disabled={busyId === person.id} className={followed || pending ? "th-follow-state-btn is-following" : "th-follow-state-btn"} onClick={() => toggleFollow(person.id)}>{busyId === person.id ? "…" : pending ? "Requested" : followed ? "Following" : "Follow back"}</button> : <Link className="th-follow-state-btn" href="/login">Follow</Link>)}
        </article>;
      })}</section>}
  <BottomNavigation />
  </main>;
}
