"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabase";

type ResultPlayer = {
  rank: number;
  user_id: string;
  display_name: string;
  username: string | null;
  avatar_url: string | null;
  score: number;
  verified_kills: number;
  total_attempts: number;
  prize_amount: number;
  payout_status: string;
};
type ResultContest = {
  id: string;
  contest_name: string;
  contest_type: string;
  starts_at: string;
  ends_at: string;
  status: string;
  rankings: ResultPlayer[];
};

const statusLabel: Record<string, string> = {
  pending: "Pending approval",
  approved: "Prize approved",
  paid: "Paid",
  rejected: "Rejected",
  not_eligible: "Top 100",
};

export default function ArenaContestResults({ onClose }: { onClose: () => void }) {
  const [contests, setContests] = useState<ResultContest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      const { data, error: rpcError } = await supabase.rpc("arena_get_public_contest_results", { p_limit: 30 });
      if (!active) return;
      if (rpcError) {
        setError("Contest results are temporarily unavailable.");
        setContests([]);
      } else {
        const payload = data as { contests?: ResultContest[] } | null;
        setContests(Array.isArray(payload?.contests) ? payload!.contests! : []);
      }
      setLoading(false);
    }
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const panel: React.CSSProperties = {
    width: "min(760px,calc(100vw - 28px))", maxHeight: "88vh", overflowY: "auto",
    padding: 22, borderRadius: 22, border: "1px solid #8B7CFF55",
    background: "linear-gradient(145deg,#151F31,#090D18)", color: "#F4F7FF",
    boxShadow: "0 24px 90px #0009",
  };

  return <section role="dialog" aria-modal="true" aria-label="Contest results" style={{
    position: "fixed", inset: 0, zIndex: 130, display: "grid", placeItems: "center",
    padding: 14, background: "#03050bf0", backdropFilter: "blur(12px)"
  }}>
    <div style={panel}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div>
          <small style={{ color: "#8B7CFF", letterSpacing: 2, fontWeight: 900 }}>THRONES GAMING ARENA</small>
          <h2 style={{ margin: "6px 0", fontSize: 26 }}>CONTEST RESULTS</h2>
          <p style={{ margin: 0, color: "#98A5BC", fontSize: 12 }}>Final rankings use verified server scores only.</p>
        </div>
        <button onClick={onClose} style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid #8B7CFF66", background: "#8B7CFF18", color: "#F4F7FF" }}>CLOSE</button>
      </header>

      {loading && <p style={{ color: "#98A5BC", padding: 20 }}>Loading official results…</p>}
      {error && <p role="alert" style={{ color: "#FF8297" }}>{error}</p>}
      {!loading && !error && contests.length === 0 && <div style={{ marginTop: 20, padding: 28, textAlign: "center", borderRadius: 16, background: "#090D18" }}>
        <div style={{ fontSize: 38 }}>🏆</div><strong>No completed results yet</strong>
        <p style={{ color: "#98A5BC", fontSize: 12 }}>Final results will appear after a contest ends and the server finalizes verified scores.</p>
      </div>}

      <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
        {contests.map((contest) => <article key={contest.id} style={{ padding: 15, borderRadius: 16, background: "#090D18", border: "1px solid #98A5BC24" }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <strong>{contest.contest_name}</strong><span style={{ color: "#63E6BE", fontSize: 11, fontWeight: 900 }}>FINAL</span>
          </div>
          <small style={{ color: "#98A5BC" }}>Ended {new Date(contest.ends_at).toLocaleString()}</small>
          {!contest.rankings?.length ? <p style={{ color: "#98A5BC", fontSize: 13 }}>No verified scores were recorded for this contest.</p> :
            <div style={{ display: "grid", gap: 7, marginTop: 12 }}>
              {contest.rankings.map((player) => <div key={player.user_id} style={{ display: "grid", gridTemplateColumns: "38px minmax(0,1fr) auto", gap: 9, alignItems: "center", padding: "9px 10px", borderRadius: 11, background: player.rank <= 3 ? "#63E6BE0d" : "#151F31", border: player.rank <= 3 ? "1px solid #63E6BE33" : "1px solid #98A5BC18" }}>
                <b style={{ color: player.rank <= 3 ? "#63E6BE" : "#98A5BC" }}>#{player.rank}</b>
                <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>{player.rank === 1 ? "🥇 " : player.rank === 2 ? "🥈 " : player.rank === 3 ? "🥉 " : ""}{player.display_name || "THRONES Player"}</span>
                <span style={{ textAlign: "right" }}>
                  <b style={{ color: "#63E6BE" }}>{Number(player.score).toLocaleString()} pts</b>
                  <small style={{ display: "block", color: "#98A5BC", fontSize: 10 }}>{player.prize_amount > 0 ? "₹" + player.prize_amount + " · " + (statusLabel[player.payout_status] || player.payout_status) : statusLabel[player.payout_status] || "Ranked"}</small>
                </span>
              </div>)}
            </div>}
        </article>)}
      </div>
      <p style={{ color: "#98A5BC", fontSize: 10, marginBottom: 0 }}>Prize approval and payment are separate owner-controlled steps. “Paid” appears only after payment is recorded.</p>
    </div>
  </section>;
}
