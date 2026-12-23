import Link from "next/link";

export default function GameCard({ game }) {
  return (
    <article className="game-card game-card-hover">
      <div className={"game-art " + game.artwork} aria-hidden="true">
        <span className="game-art-badge">{game.playUrl ? "LOCAL PLAY" : "COMING SOON"}</span>
        <span className="game-art-symbol">{game.icon}</span>
        <span className="game-art-label">DRAWING GAMES</span>
      </div>
      <div className="game-card-body">
        <div className="game-card-meta">
          <span>{game.category}</span>
          <span className="status-pill">{game.status}</span>
        </div>
        <h3>{game.title}</h3>
        <p>{game.description}</p>
        {game.playUrl ? (
          <Link href={game.playUrl} className="pg-game-coming" aria-label={game.title + " 로컬 대국 열기"}>{game.playLabel}</Link>
        ) : (
          <div className="pg-game-coming" aria-label="아직 플레이할 수 없는 게임입니다.">
            <span aria-hidden="true">◷</span> 출시 준비 중
          </div>
        )}
      </div>
    </article>
  );
}
