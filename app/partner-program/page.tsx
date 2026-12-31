"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import BottomNavigation from "../components/BottomNavigation";
import "./partner-program.css";

type Wallet = { wallet_type: string; balance: number; pending_balance: number; lifetime_earned: number; lifetime_paid: number };
type PayoutAccount = { id: string; account_holder_name: string; bank_name: string | null; account_last4: string; ifsc_masked: string | null; verification_status: string; verified_at: string | null };
type Withdrawal = { id: string; wallet_type: string; amount: number; status: string; requested_at: string; reviewed_at: string | null; paid_at: string | null; payout_reference: string | null };

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const date = (value: string | null) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const minimum = (type: string) => type === "creator_earnings" ? 2500 : 250;

export default function PartnerProgramPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState("");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [accounts, setAccounts] = useState<PayoutAccount[]>([]);
  const [history, setHistory] = useState<Withdrawal[]>([]);
  const [creatorApproved, setCreatorApproved] = useState(false);
  const [walletType, setWalletType] = useState("viewer_rewards");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      setLoading(false);
      router.replace("/login?next=/partner-program");
      return;
    }
    setUserId(auth.user.id);
    const [walletResult, accountResult, historyResult, partnerResult] = await Promise.all([
      supabase.rpc("get_thrones_reward_wallets"),
      supabase.rpc("get_thrones_reward_payout_accounts"),
      supabase.rpc("get_thrones_reward_withdrawal_history", { p_limit: 30 }),
      supabase.rpc("get_thrones_partner_status"),
    ]);
    const firstError = walletResult.error || accountResult.error || historyResult.error;
    if (firstError) setError(firstError.message);
    setWallets((walletResult.data || []) as Wallet[]);
    setAccounts((accountResult.data || []) as PayoutAccount[]);
    setHistory((historyResult.data || []) as Withdrawal[]);
    const status = partnerResult.data;
    setCreatorApproved(status === "approved");
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const verifiedAccounts = useMemo(() => accounts.filter((item) => item.verification_status === "verified"), [accounts]);
  const selectedWallet = wallets.find((item) => item.wallet_type === walletType);
  const minAmount = minimum(walletType);
  const parsedAmount = Number(amount);

  async function requestWithdrawal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!userId) { setError("Please sign in to continue."); return; }
    if (!accountId || !verifiedAccounts.some((item) => item.id === accountId)) { setError("Select a verified payout account."); return; }
    if (!Number.isFinite(parsedAmount) || parsedAmount < minAmount || parsedAmount > Number(selectedWallet?.balance || 0)) {
      setError(`Enter an amount from ${money(minAmount)} up to your available balance.`);
      return;
    }
    setSubmitting(true);
    const { data, error: requestError } = await supabase.rpc("request_thrones_reward_withdrawal", {
      p_wallet_type: walletType, p_amount: parsedAmount, p_bank_account_id: accountId,
    });
    setSubmitting(false);
    if (requestError || data?.success !== true) {
      setError(requestError?.message || "Withdrawal request could not be submitted.");
      return;
    }
    setAmount("");
    setNotice("Withdrawal request submitted. Your funds are held securely while the request is reviewed.");
    await load();
  }

  if (loading) return <main className="partner-page"><div className="partner-loading">Loading your THRONES wallet…</div></main>;

  return (
    <main className="partner-page">
      <header className="partner-header">
        <Link href="/" className="partner-brand"><span>♛</span> THRONES</Link>
        <span>PARTNER FINANCE</span>
      </header>
      <section className="partner-shell">
        <div className="partner-hero">
          <div><span className="partner-kicker">YOUR REWARDS · YOUR WORLD</span><h1>Rewards <em>&</em> Wallet</h1><p>Track verified earnings and manage withdrawal requests securely.</p></div>
          <div className="partner-hero-icon">₹</div>
        </div>

        {error && <div className="partner-alert error" role="alert">{error}</div>}
        {notice && <div className="partner-alert success" role="status">{notice}</div>}

        <div className="partner-wallet-grid">
          {(["viewer_rewards", "creator_earnings"] as const).map((type) => {
            const wallet = wallets.find((item) => item.wallet_type === type);
            const enabled = type === "viewer_rewards" || creatorApproved;
            return <article className={`partner-wallet-card ${type === walletType ? "selected" : ""}`} key={type}>
              <div className="partner-card-top"><span>{type === "viewer_rewards" ? "VIEWER REWARDS" : "CREATOR EARNINGS"}</span><b>{type === "viewer_rewards" ? "◈" : "✦"}</b></div>
              <strong>{money(wallet?.balance || 0)}</strong>
              <small>Available balance</small>
              <div className="partner-wallet-meta"><span>Pending {money(wallet?.pending_balance || 0)}</span><span>Earned {money(wallet?.lifetime_earned || 0)}</span><span>Paid {money(wallet?.lifetime_paid || 0)}</span></div>
              <button type="button" disabled={!enabled} onClick={() => setWalletType(type)}>{enabled ? (type === walletType ? "Selected wallet" : "Withdraw from this wallet") : "Partner approval required"}</button>
              <p>Minimum withdrawal: {money(minimum(type))}</p>
            </article>;
          })}
        </div>

        <section className="partner-panel">
          <div className="partner-panel-heading"><div><span>SECURE PAYOUT</span><h2>Request a withdrawal</h2></div><b>01 / 02</b></div>
          <form onSubmit={requestWithdrawal}>
            <label>Withdrawal amount (₹)<input inputMode="decimal" type="number" min={minAmount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={`Minimum ${minAmount}`} required /></label>
            <label>Verified payout account
              <select value={accountId} onChange={(event) => setAccountId(event.target.value)} required>
                <option value="">Select verified bank account</option>
                {verifiedAccounts.map((account) => <option key={account.id} value={account.id}>{account.account_holder_name} · {account.bank_name || "Bank"} · •••• {account.account_last4}</option>)}
              </select>
            </label>
            {verifiedAccounts.length === 0 && <div className="partner-bank-empty"><strong>No verified payout account found.</strong><p>{accounts.length ? `${accounts.length} saved payout account(s) are not verified yet. Please complete verification with the secure payout provider.` : "Bank linking and verification must be completed through the secure payout provider before a withdrawal can be requested."} THRONES does not ask you to enter full bank details on this page.</p></div>}
            <div className="partner-form-foot"><span>Available: {money(selectedWallet?.balance || 0)} · Minimum: {money(minAmount)}</span><button type="submit" disabled={submitting || verifiedAccounts.length === 0}>{submitting ? "Submitting…" : "Submit withdrawal request"}</button></div>
          </form>
        </section>

        <section className="partner-panel">
          <div className="partner-panel-heading"><div><span>TRANSACTION HISTORY</span><h2>Your withdrawals</h2></div><b>{history.length} RECORDS</b></div>
          {history.length === 0 ? <div className="partner-empty">No withdrawal requests yet.</div> : <div className="partner-history-wrap"><table className="partner-history"><thead><tr><th>Wallet</th><th>Amount</th><th>Status</th><th>Requested</th><th>Paid / Reference</th></tr></thead><tbody>
            {history.map((item) => <tr key={item.id}><td>{item.wallet_type === "viewer_rewards" ? "Viewer" : "Creator"}</td><td>{money(item.amount)}</td><td><span className={`partner-status status-${item.status}`}>{item.status.replaceAll("_", " ")}</span></td><td>{date(item.requested_at)}</td><td>{item.paid_at ? date(item.paid_at) : "—"}{item.payout_reference && <small>Ref: {item.payout_reference}</small>}</td></tr>)}
          </tbody></table></div>}
        </section>
        <p className="partner-disclaimer">THRONES records and audits payout requests. An Owner may process payment externally; the app does not transfer money automatically. Full bank details are never displayed here.</p>
      </section>
      <BottomNavigation />
    </main>
  );
}
