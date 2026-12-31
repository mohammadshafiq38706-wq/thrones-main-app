"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BottomNavigation from "../../components/BottomNavigation";
import { supabase } from "../../lib/supabase";
import "./monetization.css";

type Application = {
  id: string;
  content_category: string;
  audience_size_range: string;
  monthly_views_range: string;
  experience_summary: string;
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const audienceOptions = ["0-1k", "1k-10k", "10k-50k", "50k-100k", "100k+"];
const viewOptions = ["0-10k", "10k-100k", "100k-500k", "500k-1m", "1m+"];

export default function CreatorMonetizationPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [channelUrl, setChannelUrl] = useState("");
  const [category, setCategory] = useState("");
  const [audience, setAudience] = useState(audienceOptions[0]);
  const [monthlyViews, setMonthlyViews] = useState(viewOptions[0]);
  const [experience, setExperience] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      router.replace("/login");
      return;
    }
    setUserId(user.id);
    const { data, error: queryError } = await supabase
      .from("creator_monetization_applications")
      .select("id,content_category,audience_size_range,monthly_views_range,experience_summary,status,review_note,created_at,reviewed_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (queryError) setError("Your application history could not be loaded. Please retry.");
    else setApplications((data || []) as Application[]);
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const hasOpenApplication = applications.some((item) => item.status === "pending" || item.status === "approved");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || submitting || hasOpenApplication) return;
    setError("");
    setNotice("");
    if (experience.trim().length < 30) {
      setError("Please write at least 30 characters about your creator experience.");
      return;
    }
    if (!accepted) {
      setError("Please accept the program review terms before submitting.");
      return;
    }
    const cleanUrl = channelUrl.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      setError("Channel link must begin with https:// or http://.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: insertError } = await supabase
        .from("creator_monetization_applications")
        .insert({
          user_id: userId,
          channel_url: cleanUrl || null,
          content_category: category.trim(),
          audience_size_range: audience,
          monthly_views_range: monthlyViews,
          experience_summary: experience.trim(),
          terms_accepted: true,
          status: "pending",
        });
      if (insertError) {
        if (insertError.code === "23505") throw new Error("You already have a pending or approved application.");
        throw insertError;
      }
      setNotice("Application submitted. You can track its review status below.");
      setChannelUrl("");
      setCategory("");
      setExperience("");
      setAccepted(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="creator-monetization-page">
      <header className="cm-header">
        <Link href="/profile" className="cm-back">← Profile</Link>
        <span className="cm-brand">THRONES · CREATOR PROGRAM</span>
      </header>

      <section className="cm-hero">
        <span className="cm-eyebrow">CREATE · GROW · EARN</span>
        <h1>Creator Monetization</h1>
        <p>Apply to join the THRONES Creator Monetization Program. Your application is reviewed by the platform team before any monetization access is activated.</p>
        <div className="cm-info-grid">
          <article><b>01</b><strong>Submit your details</strong><span>Tell us about your content and audience.</span></article>
          <article><b>02</b><strong>Admin review</strong><span>Your request is checked against program policies.</span></article>
          <article><b>03</b><strong>Approval status</strong><span>Track the decision and any review note here.</span></article>
        </div>
      </section>

      {error && <div className="cm-alert error" role="alert">{error}</div>}
      {notice && <div className="cm-alert success" role="status">{notice}</div>}

      {loading ? <section className="cm-card">Loading your creator program details…</section> : (
        <>
          {hasOpenApplication ? (
            <section className="cm-card cm-open-state">
              <span className="cm-eyebrow">APPLICATION ALREADY ON FILE</span>
              <h2>{applications.find((item) => item.status === "pending") ? "Your application is under review" : "You are approved"}</h2>
              <p>You can submit another application after a rejected decision. Pending or approved applications cannot be duplicated.</p>
            </section>
          ) : (
            <form className="cm-card cm-form" onSubmit={submit}>
              <div className="cm-section-title"><div><span className="cm-eyebrow">APPLICATION FORM</span><h2>Tell us about your channel</h2></div><span className="cm-required">* Required</span></div>
              <label>Content category *<input required minLength={2} maxLength={80} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Gaming, Education, Entertainment" /></label>
              <label>Channel / creator link <input type="url" value={channelUrl} onChange={(e) => setChannelUrl(e.target.value)} placeholder="https://…" /></label>
              <div className="cm-two-col">
                <label>Current audience size *<select value={audience} onChange={(e) => setAudience(e.target.value)}>{audienceOptions.map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
                <label>Estimated monthly views *<select value={monthlyViews} onChange={(e) => setMonthlyViews(e.target.value)}>{viewOptions.map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
              </div>
              <label>Creator experience and content plan *<textarea required minLength={30} maxLength={2000} rows={5} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="Describe your content, publishing consistency, audience and how you plan to grow on THRONES." /><small>{experience.length}/2000 characters · minimum 30</small></label>
              <label className="cm-consent"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} /><span>I confirm that these details are accurate and understand that submitting an application does not guarantee approval or earnings. THRONES may review my public creator activity and program compliance.</span></label>
              <button className="cm-submit" type="submit" disabled={submitting || !accepted}>{submitting ? "Submitting…" : "Submit creator application →"}</button>
              <p className="cm-footnote">No fee is charged to submit this application. Approval does not itself create a payout or guarantee earnings; only validated eligible activity can be considered under the active program rules.</p>
            </form>
          )}

          <section className="cm-card">
            <div className="cm-section-title"><div><span className="cm-eyebrow">YOUR REQUESTS</span><h2>Application history</h2></div><button type="button" className="cm-refresh" onClick={() => void load()}>↻ Refresh</button></div>
            {applications.length === 0 ? <p className="cm-empty">No creator monetization applications yet.</p> : <div className="cm-history">
              {applications.map((item) => <article key={item.id} className="cm-history-item">
                <div><strong>{item.content_category}</strong><span>Submitted {new Date(item.created_at).toLocaleDateString("en-IN")}</span></div>
                <span className={"cm-status " + item.status}>{item.status === "pending" ? "Under review" : item.status === "approved" ? "Approved" : "Rejected"}</span>
                {item.review_note && <p>Admin note: {item.review_note}</p>}
                {item.reviewed_at && <small>Reviewed {new Date(item.reviewed_at).toLocaleDateString("en-IN")}</small>}
              </article>)}
            </div>}
          </section>
        </>
      )}
      <BottomNavigation />
    </main>
  );
}
