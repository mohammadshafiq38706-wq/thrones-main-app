import Link from "next/link";
import { notFound } from "next/navigation";
import BottomNavigation from "../../../components/BottomNavigation";
import { GAME_CATALOGUE, getGameBySlug } from "../../data/games";
import "../../gaming.css";

export function generateStaticParams() {
  return GAME_CATALOGUE.map((game) => ({ slug: game.slug }));
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) notFound();

  const playable = game.status === "available";

  return (
    <main className="gaming-page">
      <header className="gaming-header">
        <Link href="/gaming" className="gaming-brand" aria-label="Gaming Arena">
          <span className="gaming-brand-icon">♛</span>
          <span><strong>THRONES</strong><small>BEYOND ENTERTAINMENT</small></span>
        </Link>
        <div className="gaming-header-right"><span className="gaming-online"><i /> GAME DETAILS</span><Link href="/profile" className="gaming-profile-button" aria-label="Profile">👤</Link></div>
      </header>

      <section className={`gaming-detail-hero ${game.artTheme}`}>
        <Link href="/gaming/games" className="gaming-detail-back">← All Games</Link>
        <div className="gaming-detail-icon" aria-hidden="true">{game.icon}</div>
        <span className="gaming-section-label">{game.category.toUpperCase()}</span>
        <h1>{game.title}</h1>
        <p>{game.longDescription}</p>
        <div className="gaming-detail-actions">
          {playable ? (
            <Link href={game.route} className="gaming-primary-button">Enter Contest <span>→</span></Link>
          ) : (
            <span className="gaming-secondary-button" aria-disabled="true">Coming Soon</span>
          )}
          <span className="gaming-secondary-button">{game.entryType === "free-contest" ? "Free Entry" : "Details"}</span>
        </div>
      </section>

      <section className="gaming-detail-grid">
        <article className="gaming-detail-panel"><span className="gaming-section-label">GAME INFORMATION</span><h2>Play with purpose.</h2><ul>{game.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></article>
        <article className="gaming-detail-panel"><span className="gaming-section-label">CONTEST SCHEDULE</span><h2>{game.scheduleLabel}</h2><p>{game.playersLabel}</p><p>Contest participation is free. Prizes are funded by THRONES and remain subject to admin approval.</p></article>
      </section>

      {game.prizes?.length ? (
        <section className="gaming-detail-prizes">
          <div><span className="gaming-section-label">CONTEST REWARDS</span><h2>Top performers</h2><p>Illustrative configured prize amounts; actual payouts require admin approval.</p></div>
          <div className="gaming-prize-list">{game.prizes.map((prize) => <div key={prize.rank}><strong>{prize.amount}</strong><span>{prize.rank}</span></div>)}</div>
        </section>
      ) : null}

      <div className="gaming-library-back"><Link href="/gaming/games">Explore more games →</Link></div>
      <BottomNavigation />
    </main>
  );
}
