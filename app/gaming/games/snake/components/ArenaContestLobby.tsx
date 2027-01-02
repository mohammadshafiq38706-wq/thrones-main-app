"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabase";
import ArenaContestResults from "./ArenaContestResults";

type Contest = {
  id: string;
  contest_type: string;
  contest_name: string;
  starts_at: string;
  ends_at: string;
  status: string;
  max_players: number;
  prize_pool: number;
};

type LeaderboardEntry = {
  user_id: string;
  total_score: number;
  verified_kills: number;
  total_attempts: number;
  joined_at: string;
};

type PublicProfile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};


type Wallet = { available_balance: number; lifetime_credited: number; lifetime_withdrawn: number; minimum_withdrawal: number };
type WalletLedger = { id: string; entry_type: string; amount: number; description: string | null; created_at: string };
type WalletWithdrawal = { id: string; amount: number; status: string; requested_at: string };
const walletMoney = (value: number) => "₹" + Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = {
  onBack: () => void;
  onJoin: (id: string) => void;
  busy: boolean;
  error: string;
  notice: string;
  countdown: number | null;
};

export default function ArenaContestLobby({
  onBack,
  onJoin,
  busy,
  error,
  notice,
  countdown,
}: Props) {
  const [rows, setRows] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [leaderboardContest, setLeaderboardContest] = useState<Contest | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [profiles, setProfiles] = useState<Record<string, PublicProfile>>({});
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [showResults, setShowResults] = useState(false);

  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletLedger, setWalletLedger] = useState<WalletLedger[]>([]);
  const [walletWithdrawals, setWalletWithdrawals] = useState<WalletWithdrawal[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [walletNotice, setWalletNotice] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);

  const refreshWallet = useCallback(async () => {
    setWalletLoading(true);
    setWalletError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Sign in to view your contest wallet.");
      const [walletResult, activityResult] = await Promise.all([
        supabase.rpc("arena_get_my_wallet"),
        supabase.rpc("arena_get_my_wallet_activity", { p_limit: 10 }),
      ]);
      if (walletResult.error) throw walletResult.error;
      if (activityResult.error) throw activityResult.error;
      setWallet(walletResult.data as Wallet);
      setWalletLedger(Array.isArray(activityResult.data?.ledger) ? activityResult.data.ledger : []);
      setWalletWithdrawals(Array.isArray(activityResult.data?.withdrawals) ? activityResult.data.withdrawals : []);
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : "Wallet could not be loaded.");
    } finally {
      setWalletLoading(false);
    }
  }, []);

  useEffect(() => { void refreshWallet(); }, [refreshWallet]);

  async function requestWalletWithdrawal() {
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount < 3000) {
      setWalletError("Minimum withdrawal is ₹3,000.");
      return;
    }
    if (amount > Number(wallet?.available_balance || 0)) {
      setWalletError("Withdrawal amount exceeds your available balance.");
      return;
    }
    setWithdrawSubmitting(true);
    setWalletError("");
    setWalletNotice("");
    try {
      const { data, error: requestError } = await supabase.rpc("arena_request_wallet_withdrawal", {
        p_amount: amount,
        p_user_note: withdrawNote.trim() || null,
      });
      if (requestError) throw requestError;
      if (!data?.success) throw new Error("Withdrawal request could not be submitted.");
      setWithdrawAmount("");
      setWithdrawNote("");
      setWalletNotice("Withdrawal request submitted. Owner review is pending.");
      await refreshWallet();
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : "Withdrawal request failed.");
    } finally {
      setWithdrawSubmitting(false);
    }
  }


  useEffect(() => {
    let active = true;

    async function loadContests() {
      const { data, error: queryError } = await supabase
        .from("arena_contests")
        .select("id,contest_type,contest_name,starts_at,ends_at,status,max_players,prize_pool")
        .eq("contest_type", "hourly")
        .in("status", ["open", "upcoming"])
        .order("starts_at", { ascending: true })
        .limit(30);

      if (!active) return;
      if (queryError) setLoadError("Contest list is temporarily unavailable.");
      else {
        setRows((data ?? []) as Contest[]);
        setLoadError("");
      }
      setLoading(false);
    }

    void loadContests();
    const timer = window.setInterval(() => void loadContests(), 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!leaderboardContest) return;

    let active = true;

    async function loadLeaderboard() {
      setLeaderboardLoading(true);
      setLeaderboardError("");

      const { data, error: queryError } = await supabase
        .from("arena_entries")
        .select("user_id,total_score,verified_kills,total_attempts,joined_at")
        .eq("contest_id", leaderboardContest!.id)
        .eq("verification_status", "verified")
        .order("total_score", { ascending: false })
        .order("joined_at", { ascending: true })
        .limit(100);

      if (!active) return;

      if (queryError) {
        setLeaderboardError("Leaderboard is temporarily unavailable. Please try again.");
        setLeaderboard([]);
        setLeaderboardLoading(false);
        return;
      }

      const entries = (data ?? []) as LeaderboardEntry[];
      setLeaderboard(entries);

      const userIds = [...new Set(entries.map((entry) => entry.user_id))];
      if (userIds.length) {
        const { data: profileRows } = await supabase
          .from("profiles")
          .select("id,username,display_name,avatar_url")
          .in("id", userIds);

        if (active) {
          const profileMap: Record<string, PublicProfile> = {};
          ((profileRows ?? []) as PublicProfile[]).forEach((profile) => {
            profileMap[profile.id] = profile;
          });
          setProfiles(profileMap);
        }
      } else {
        setProfiles({});
      }

      if (active) {
        setLastUpdated(new Date().toLocaleTimeString());
        setLeaderboardLoading(false);
      }
    }

    void loadLeaderboard();
    const timer = window.setInterval(() => void loadLeaderboard(), 20000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [leaderboardContest]);

  const panel: React.CSSProperties = {
    width: "min(650px,calc(100vw - 32px))",
    maxHeight: "86vh",
    overflowY: "auto",
    padding: 24,
    borderRadius: 24,
    border: "1px solid rgba(139,124,255,.35)",
    background: "linear-gradient(145deg,#151F31,#090D18)",
    color: "#F4F7FF",
    boxShadow: "0 24px 90px #0008",
  };

  const buttonStyle: React.CSSProperties = {
    border: "1px solid #8B7CFF66",
    borderRadius: 10,
    padding: "10px 13px",
    background: "#8B7CFF18",
    color: "#DCD7FF",
    fontWeight: 800,
    cursor: "pointer",
  };

  return (
    <section
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "grid",
        placeItems: "center",
        padding: 16,
        background: "#04070eee",
        backdropFilter: "blur(12px)",
      }}
    >
      <div style={panel}>
        <div style={{ color: "#8B7CFF", fontSize: 12, letterSpacing: 3, fontWeight: 800 }}>
          THRONES • GAMING ARENA
        </div>
        <h1 style={{ margin: "8px 0", fontSize: 30 }}>WORMS CONTESTS</h1>
        <p style={{ color: "#98A5BC" }}>Real players only · Free entry · Shared global leaderboard</p>

        <section aria-label="Contest Wallet" style={{ marginTop: 16, padding: 16, borderRadius: 16, border: "1px solid #8B7CFF66", background: "#090D18aa" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 19 }}>♛ Contest Wallet</h2>
            <button type="button" onClick={() => void refreshWallet()} disabled={walletLoading} style={buttonStyle}>{walletLoading ? "Refreshing…" : "Refresh"}</button>
          </div>
          {walletLoading && !wallet && <p style={{ color: "#98A5BC" }}>Loading secure wallet…</p>}
          {wallet && <>
            <div style={{ marginTop: 12, color: "#E7C77A", fontSize: 28, fontWeight: 900 }}>{walletMoney(wallet.available_balance)}</div>
            <small style={{ color: "#98A5BC" }}>Available balance</small>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "14px 0" }}>
              <div><b>{walletMoney(wallet.lifetime_credited)}</b><small style={{ display: "block", color: "#98A5BC" }}>Total prizes credited</small></div>
              <div><b>{walletMoney(wallet.lifetime_withdrawn)}</b><small style={{ display: "block", color: "#98A5BC" }}>Total withdrawn</small></div>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              <label htmlFor="arena-wallet-withdraw-amount" style={{ color: "#98A5BC", fontSize: 13 }}>Withdrawal amount (minimum ₹3,000)</label>
              <input id="arena-wallet-withdraw-amount" type="number" min="3000" step="0.01" value={withdrawAmount} onChange={(event) => setWithdrawAmount(event.target.value)} placeholder="Enter amount in ₹" style={{ padding: 11, borderRadius: 9, border: "1px solid #98A5BC55", background: "#090D18", color: "#F4F7FF" }} />
              <input value={withdrawNote} onChange={(event) => setWithdrawNote(event.target.value)} maxLength={500} placeholder="Optional note for owner" aria-label="Optional note for owner" style={{ padding: 11, borderRadius: 9, border: "1px solid #98A5BC55", background: "#090D18", color: "#F4F7FF" }} />
              <button type="button" disabled={withdrawSubmitting || walletLoading} onClick={() => void requestWalletWithdrawal()} style={{ ...buttonStyle, background: "#8B7CFF", color: "#fff" }}>{withdrawSubmitting ? "SUBMITTING…" : "REQUEST WITHDRAWAL"}</button>
            </div>
          </>}
          {walletError && <p role="alert" style={{ color: "#FF8297" }}>{walletError}</p>}
          {walletNotice && <p role="status" style={{ color: "#E7C77A" }}>{walletNotice}</p>}
          <h3 style={{ fontSize: 14, margin: "18px 0 8px" }}>Recent wallet activity</h3>
          {walletLedger.length === 0 && walletWithdrawals.length === 0 ? <p style={{ color: "#98A5BC", fontSize: 12 }}>No wallet transactions yet. Approved contest prizes will appear here.</p> : <div style={{ display: "grid", gap: 8 }}>
            {walletLedger.map((item) => <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}><span>{item.description || item.entry_type}<small style={{ display: "block", color: "#98A5BC" }}>{new Date(item.created_at).toLocaleString()}</small></span><b style={{ color: item.amount >= 0 ? "#E7C77A" : "#FF8297" }}>{item.amount >= 0 ? "+" : "−"}{walletMoney(Math.abs(item.amount))}</b></div>)}
            {walletWithdrawals.map((item) => <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}><span>Withdrawal · {item.status.replaceAll("_", " ")}<small style={{ display: "block", color: "#98A5BC" }}>{new Date(item.requested_at).toLocaleString()}</small></span><b>{walletMoney(item.amount)}</b></div>)}
          </div>}
        </section>


        <button type="button" onClick={() => setShowResults(true)} style={{ ...buttonStyle, width: "100%", marginTop: 12, borderColor: "#E7C77A66", color: "#E7C77A" }}>🏆 VIEW CONTEST RESULTS</button>

        <div style={{ padding: 12, borderRadius: 12, background: "#E7C77A14", color: "#E7C77A", margin: "16px 0" }}>
          {countdown !== null ? "Match countdown: " + countdown : notice}
        </div>

        {loading && <p>Loading contests…</p>}
        {loadError && <p role="alert" style={{ color: "#FF8297" }}>{loadError}</p>}
        {!loading && !loadError && !rows.length && <p>No open or upcoming contests.</p>}

        <div style={{ display: "grid", gap: 12 }}>
          {rows.map((contest) => (
            <article
              key={contest.id}
              style={{ padding: 16, borderRadius: 16, border: "1px solid #98A5BC33", background: "#090D18aa" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <strong>{contest.contest_name}</strong>
                <b style={{ color: contest.status === "open" ? "#E7C77A" : "#FFD166" }}>
                  {contest.status.toUpperCase()}
                </b>
              </div>
              <p style={{ color: "#98A5BC", fontSize: 13 }}>
                {new Date(contest.starts_at).toLocaleString()} · 1-hour contest
              </p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <b style={{ color: "#E7C77A" }}>Prize ₹{contest.prize_pool}</b>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" onClick={() => setLeaderboardContest(contest)} style={buttonStyle}>
                    TOP 100
                  </button>
                  <button
                    type="button"
                    disabled={busy || contest.status !== "open"}
                    onClick={() => onJoin(contest.id)}
                    style={{
                      border: 0,
                      borderRadius: 10,
                      padding: "11px 16px",
                      background: "#E7C77A",
                      fontWeight: 800,
                      color: "#090D18",
                      opacity: busy || contest.status !== "open" ? 0.55 : 1,
                    }}
                  >
                    {busy ? "CONNECTING…" : contest.status === "open" ? "JOIN CONTEST" : "COMING SOON"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {error && <p role="alert" style={{ color: "#FF8297" }}>{error}</p>}

        <button onClick={onBack} disabled={busy} style={{ marginTop: 20, padding: 10, borderRadius: 10, background: "transparent", border: "1px solid #98A5BC55", color: "#F4F7FF" }}>
          BACK
        </button>
      </div>

      {showResults && <ArenaContestResults onClose={() => setShowResults(false)} />}

      {leaderboardContest && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label="Contest global leaderboard"
          style={{ position: "fixed", inset: 0, zIndex: 110, display: "grid", placeItems: "center", padding: 16, background: "#03050be8", backdropFilter: "blur(10px)" }}
        >
          <div style={{ ...panel, width: "min(620px,calc(100vw - 28px))", maxHeight: "88vh", borderColor: "rgba(231,199,122,.35)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <div style={{ color: "#E7C77A", fontSize: 11, fontWeight: 900, letterSpacing: 2 }}>LIVE GLOBAL RANKINGS</div>
                <h2 style={{ margin: "8px 0", fontSize: 25 }}>TOP 100 PLAYERS</h2>
                <p style={{ color: "#98A5BC", fontSize: 12, marginTop: 0 }}>{leaderboardContest.contest_name}</p>
              </div>
              <button type="button" onClick={() => setLeaderboardContest(null)} style={buttonStyle}>CLOSE</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8, margin: "18px 0" }}>
              {[{ rank: "🥇 1ST", prize: "₹25" }, { rank: "🥈 2ND", prize: "₹15" }, { rank: "🥉 3RD", prize: "₹10" }].map((winner) => (
                <div key={winner.rank} style={{ padding: 12, textAlign: "center", borderRadius: 12, background: "#8B7CFF16", border: "1px solid #8B7CFF33" }}>
                  <strong style={{ display: "block", fontSize: 12 }}>{winner.rank}</strong>
                  <b style={{ display: "block", marginTop: 5, color: "#E7C77A", fontSize: 18 }}>{winner.prize}</b>
                </div>
              ))}
            </div>

            {leaderboardLoading && <p style={{ color: "#98A5BC" }}>Loading verified scores…</p>}
            {leaderboardError && <p role="alert" style={{ color: "#FF8297" }}>{leaderboardError}</p>}
            {!leaderboardLoading && !leaderboardError && leaderboard.length === 0 && (
              <div style={{ padding: 30, textAlign: "center", borderRadius: 14, background: "#090D18" }}>
                <div style={{ fontSize: 34 }}>🏆</div>
                <strong>No verified scores yet</strong>
                <p style={{ color: "#98A5BC", fontSize: 12 }}>The global rankings will appear here after verified contest scores are recorded.</p>
              </div>
            )}

            {!leaderboardLoading && leaderboard.length > 0 && (
              <div style={{ display: "grid", gap: 7 }}>
                {leaderboard.map((entry, index) => {
                  const profile = profiles[entry.user_id];
                  const name = profile?.display_name || profile?.username || "THRONES Player";
                  return (
                    <div key={entry.user_id} style={{ display: "grid", gridTemplateColumns: "38px minmax(0,1fr) auto", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 11, background: index < 3 ? "#E7C77A0d" : "#090D18", border: index < 3 ? "1px solid #E7C77A33" : "1px solid #98A5BC18" }}>
                      <strong style={{ color: index < 3 ? "#E7C77A" : "#98A5BC" }}>#{index + 1}</strong>
                      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                        {profile?.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profile.avatar_url} alt="" width={30} height={30} style={{ borderRadius: "50%", objectFit: "cover" }} />
                        ) : <span aria-hidden="true" style={{ width: 30, height: 30, display: "grid", placeItems: "center", borderRadius: "50%", background: "#8B7CFF22" }}>♟</span>}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>{name}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ color: "#E7C77A", fontSize: 14 }}>{Number(entry.total_score || 0).toLocaleString()}</strong>
                        <small style={{ display: "block", color: "#98A5BC", fontSize: 10 }}>{entry.verified_kills || 0} kills · {entry.total_attempts || 0} attempts</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <p style={{ marginBottom: 0, marginTop: 14, color: "#98A5BC", fontSize: 10 }}>
              Verified server scores only · Auto-refreshes every 20 seconds{lastUpdated ? " · Updated " + lastUpdated : ""}
            </p>
          </div>
        </section>
      )}
    </section>
  );
}
