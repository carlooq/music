import Minis from "./Minis.jsx";
import React, { useEffect, useMemo, useState } from 'react';
import { formatPlayDuration } from './playTime.js';
import {
  Gamepad2,
  DoorOpen,
  Disc3,
  BarChart3,
  Medal,
  Crown,
  ShoppingCart,
  Users,
  Settings,
  Star,
  Music2,
  Coins,
  Trophy,
  Gift,
  Flame,
  ChevronRight,
  Play,
  Search,
  Plus,
  CheckCircle2,
  CalendarDays,
  ListMusic,
  Sparkles,
  AudioWaveform,
  Lock,
  LogIn,
  LogOut,
  UserPlus,
  Info,
} from 'lucide-react';
import { currentSeasonKey, seasonNumber, seasonRankForWins, seasonRankProgress, seasonMonthLabel, availableSeasonKeys, getPlayerSeasonResult, seasonBaseRewardForResult, SEASON_RANK_REWARDS, SEASON_PLACEMENT_REWARDS, SEASON_PARTICIPATION_MIN_GAMES, getYearGuessRankingStats, WEEKLY_RANKING_REWARDS } from './stats.js';

import logoImg from './assets/logo-v2.png';
import heroBanner from './assets/home/hero-banner.webp';
import homeBg from './assets/home/bg.jpg';
import footerStrip from './assets/home/footer-strip.webp';
import glTrening from './assets/icons/gl-trening.png';
import glZgadnijRok from './assets/icons/gl-zgadnij-rok.png';
import glHitRush from './assets/icons/gl-hitrush.png';
import glHitMatch from './assets/icons/gl-hitmatch.svg';
import glPiosenka from './assets/icons/gl-piosenka.png';
import glPlaylista from './assets/icons/gl-playlista.png';
import glTurniej from './assets/icons/gl-turniej.png';
import glKolekcja from './assets/icons/gl-kolekcja.png';
import glMedal from './assets/icons/gl-medal.png';
import glStatystyki from './assets/icons/gl-statystyki.png';
import glKorona from './assets/icons/gl-korona.png';
import glKoszyk from './assets/icons/gl-koszyk.png';
import glOsoba from './assets/icons/gl-osoba.png';
import glPrezent from './assets/icons/gl-prezent.png';
import iconToken from './assets/icons/icon-token.png';
import iconHitcoin from './assets/icons/icon-hitcoin.png';
import iconZaproponuj from './assets/icons/zaproponuj.png';
import packPodstawowa from './assets/icons/pack-podstawowa.webp';
import packRozszerzona from './assets/icons/pack-rozszerzona.webp';
import packPremium from './assets/icons/pack-premium.webp';
import achDoOdebrania from './assets/icons/ach-doodebrania.png';
import achOdebrane from './assets/icons/ach-odebrane.png';
import achZablokowane from './assets/icons/ach-zablokowane.png';
import cardWinylImg from './assets/icons/card-winyl.webp';
import cardSrebroImg from './assets/icons/card-srebro.webp';
import cardZlotoImg from './assets/icons/card-zlota.webp';
import cardPlatynaImg from './assets/icons/card-platynowa.webp';
import cardDiamentImg from './assets/icons/card-diamentowa.webp';
import cardRewersImg from './assets/icons/card-rewers-v2.webp';
import { effectiveRarity, SELL_PRICES } from './cards.js';

const DESKTOP_RARITY_ORDER = ['winyl', 'srebrna', 'zlota', 'platynowa', 'diamentowa'];
const DESKTOP_RARITY_INFO = {
  winyl: { label: 'Winyl', color: '#aab8c4', frame: cardWinylImg },
  srebrna: { label: 'Srebrna Płyta', color: '#dbe6ee', frame: cardSrebroImg },
  zlota: { label: 'Złota Płyta', color: '#ffd66b', frame: cardZlotoImg },
  platynowa: { label: 'Platynowa Płyta', color: '#c4b5fd', frame: cardPlatynaImg },
  diamentowa: { label: 'Diamentowa Płyta', color: '#7dffef', frame: cardDiamentImg },
};

function DesktopCollectibleCard({ song, ownedCount = 1, onOpen }) {
  const rarity = effectiveRarity(song);
  const info = DESKTOP_RARITY_INFO[rarity] || DESKTOP_RARITY_INFO.winyl;
  const thumbUrl = song.videoId ? `https://img.youtube.com/vi/${song.videoId}/hqdefault.jpg` : null;
  return (
    <button type="button" className={`desk-collectible-card rarity-${rarity}`} onClick={() => onOpen?.(song)} style={{ '--rarity-color': info.color }}>
      <img src={info.frame} alt="" className="desk-collectible-frame" />
      {thumbUrl ? <div className="desk-collectible-thumb"><img src={thumbUrl} alt="" /></div> : <div className="desk-collectible-thumb desk-collectible-thumb-empty">♪</div>}
      <div className="desk-collectible-copy">
        <div className="desk-collectible-year">{song.year || '—'}</div>
        <div className="desk-collectible-artist">{song.artist || '—'}</div>
        <div className="desk-collectible-title">{song.title || '—'}</div>
      </div>
      {ownedCount > 1 ? <span className="desk-collectible-count">×{ownedCount}</span> : null}
    </button>
  );
}

function DesktopLockedCard({ rarity }) {
  const info = DESKTOP_RARITY_INFO[rarity] || DESKTOP_RARITY_INFO.winyl;
  return (
    <div className="desk-collectible-locked" style={{ '--rarity-color': info.color }}>
      <div className="desk-collectible-lock-icon">🔒</div>
      <div>?</div>
    </div>
  );
}

function pct(correct, total) {
  if (!total) return 0;
  return Math.round((correct / total) * 100);
}

function formatCompact(num) {
  return new Intl.NumberFormat('pl-PL').format(Number(num || 0));
}

function initials(label) {
  const raw = String(label || 'G').trim();
  const parts = raw.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('') || raw.slice(0, 1).toUpperCase();
}

function historyDate(game) {
  const raw = game?.finishedAt;
  const date = raw?.toDate ? raw.toDate() : new Date(Number(game?.finishedAtMs || game?.createdAtMs || 0));
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function historyResult(game, uid) {
  return (game?.players || []).find((player) => player.uid === uid) || null;
}

function historyMedal(position) {
  if (position === 1) return '🥇';
  if (position === 2) return '🥈';
  if (position === 3) return '🥉';
  return `#${position || '—'}`;
}

function sortDecades(entries = []) {
  return [...entries].sort((a, b) => {
    const an = parseInt(String(a.label).replace(/\D/g, ''), 10) || 0;
    const bn = parseInt(String(b.label).replace(/\D/g, ''), 10) || 0;
    return an - bn;
  });
}

function DesktopTopPill({ icon, children, accent = 'cyan', wide = false, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={`desk-pill ${accent} ${wide ? 'wide' : ''} ${onClick ? 'clickable' : ''}`}>{icon}<span>{children}</span></Tag>;
}

function DesktopStatCard({ icon, label, value, note, accent = 'cyan', action, onClick }) {
  return (
    <button className={`desk-stat-card ${accent}`} onClick={onClick}>
      <div className="desk-stat-card-head">
        <img src={icon} alt="" />
        <span>{label}</span>
      </div>
      <div className="desk-stat-card-value">{value}</div>
      {note ? <div className="desk-stat-card-note">{note}</div> : null}
      {action ? <div className="desk-stat-card-action">{action} <ChevronRight size={16} /></div> : null}
    </button>
  );
}

function DesktopModeCard({ icon, title, desc, accent = 'cyan', badge, footer, onClick, locked = false }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`desk-mode-card ${accent} ${onClick ? 'is-clickable' : ''} ${locked ? 'is-locked' : ''}`} onClick={onClick}>
      {locked ? <div className="desk-mode-lock"><Lock size={12} /> KONTO</div> : (badge ? <div className="desk-mode-badge">{badge}</div> : null)}
      <img src={icon} alt="" className="desk-mode-icon" />
      <div className="desk-mode-title">{title}</div>
      <div className="desk-mode-desc">{desc}</div>
      <div className="desk-mode-footer">
        <span>{locked ? 'Zaloguj się, aby zagrać' : footer}</span>
        {onClick ? <div className="desk-mode-arrow">{locked ? <Lock size={15} /> : <ChevronRight size={18} />}</div> : null}
      </div>
    </Tag>
  );
}

function DesktopRailCard({ icon, title, value, desc, accent = 'violet', actionLabel, onClick, children }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`desk-rail-card ${accent} ${onClick ? 'is-clickable' : ''}`} onClick={onClick}>
      <div className="desk-rail-icon-wrap">{typeof icon === 'string' ? <img src={icon} alt="" /> : icon}</div>
      <div className="desk-rail-copy">
        <div className="desk-rail-title">{title}</div>
        {value ? <div className="desk-rail-value">{value}</div> : null}
        {desc ? <div className="desk-rail-desc">{desc}</div> : null}
        {children}
      </div>
      {actionLabel && onClick ? <div className="desk-rail-action">{actionLabel}</div> : null}
    </Tag>
  );
}

function ProgressBar({ value = 0 }) {
  return (
    <div className="desk-progress-bar">
      <div className="desk-progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function SidebarNav({ active = 'home', onHome, onRooms, onAlbum, onStats, onAchievements, onLeaderboard, onShop, onCommunity, onAdmin, adminUnlocked = false, guestLocked = false, onRequireLogin }) {
  const items = [
    { key: 'home', label: 'GRAJ TERAZ', icon: <Gamepad2 size={20} />, onClick: onHome, public: true },
    { key: 'rooms', label: 'POKÓJ', icon: <DoorOpen size={20} />, onClick: onRooms || onHome },
    { key: 'collection', label: 'KOLEKCJA', icon: <Disc3 size={20} />, onClick: onAlbum },
    { key: 'stats', label: 'STATYSTYKI', icon: <BarChart3 size={20} />, onClick: onStats },
    { key: 'achievements', label: 'OSIĄGNIĘCIA', icon: <Medal size={20} />, onClick: onAchievements },
    { key: 'ranking', label: 'RANKING', icon: <Crown size={20} />, onClick: onLeaderboard },
    { key: 'shop', label: 'SKLEP', icon: <ShoppingCart size={20} />, onClick: onShop },
    { key: 'community', label: 'SPOŁECZNOŚĆ', icon: <Users size={20} />, onClick: onCommunity },
  ];
  return (
    <aside className="desk-sidebar">
      <button type="button" className="desk-brand" onClick={onHome} title="Strona główna">
        <img src={logoImg} alt="Hitsteriada" />
      </button>
      <div className="desk-sidebar-nav">
        {items.map((item) => {
          const locked = guestLocked && !item.public;
          return (
            <button key={item.key} className={`desk-nav-item ${active === item.key ? 'active' : ''} ${locked ? 'guest-locked' : ''}`} onClick={locked ? onRequireLogin : item.onClick}>
              <span className="desk-nav-icon">{item.icon}</span>
              <span className="desk-nav-label">{item.label}</span>
              {locked ? <Lock size={12} className="desk-nav-lock" /> : null}
            </button>
          );
        })}
      </div>
      <button type="button" className={`desk-admin-entry ${adminUnlocked ? 'unlocked' : ''}`} onClick={onAdmin}>
        <Settings size={18} />
        <span>{adminUnlocked ? 'PANEL ADMINA' : 'TRYB ADMINA'}</span>
      </button>
      <div className="desk-mini-player">
        <div className="desk-mini-wave" style={{ backgroundImage: `url(${footerStrip})` }} />
        <div className="desk-mini-meta">
          <div className="desk-mini-title">Hitsteriada Mix</div>
          <div className="desk-mini-artist">Game soundtrack</div>
        </div>
        <div className="desk-mini-play"><Play size={18} /></div>
      </div>
    </aside>
  );
}

function DesktopLayout({ active, topRight, onHome, onRooms, onAlbum, onStats, onAchievements, onLeaderboard, onShop, onCommunity, onAdmin, adminUnlocked = false, guestLocked = false, onRequireLogin, children }) {
  return (
    <div className="desk-root" style={{ backgroundImage: `linear-gradient(180deg, rgba(3,6,19,0.70), rgba(3,6,19,0.94)), url(${homeBg})` }}>
      <div className="desk-shell">
        <SidebarNav active={active} onHome={onHome} onRooms={onRooms} onAlbum={onAlbum} onStats={onStats} onAchievements={onAchievements} onLeaderboard={onLeaderboard} onShop={onShop} onCommunity={onCommunity} onAdmin={onAdmin} adminUnlocked={adminUnlocked} guestLocked={guestLocked} onRequireLogin={onRequireLogin} />
        <div className="desk-content">{children}</div>
      </div>
      {topRight}
    </div>
  );
}

function HeaderBar({ onlineCount, level, xpText, musicCount, hitcoin, avatarUrl, username, onCommunity, onStats, onShop, onAvatarUpload, avatarUploadBusy, isGuest = false, onLogin, onLogout }) {
  return (
    <div className="desk-header-bar">
      <DesktopTopPill icon={<span className="desk-dot" />} accent="green" onClick={isGuest ? undefined : onCommunity}>{onlineCount} graczy online</DesktopTopPill>
      {isGuest ? (
        <>
          <div className="desk-guest-pill"><Lock size={14} /><span>TRYB GOŚCIA</span></div>
          <button type="button" className="desk-header-login" onClick={onLogin}><LogIn size={15} /> ZALOGUJ SIĘ</button>
        </>
      ) : (
        <>
          <DesktopTopPill icon={<Star size={16} />} accent="cyan" wide onClick={onStats}>LVL {level} <span className="desk-pill-sub">{xpText}</span></DesktopTopPill>
          <DesktopTopPill icon={<Music2 size={16} />} accent="pink" onClick={onStats}>{musicCount}</DesktopTopPill>
          <DesktopTopPill icon={<img src={iconHitcoin} alt="" className="desk-pill-coin" />} accent="gold" onClick={onShop}>{hitcoin}</DesktopTopPill>
          {onAvatarUpload ? (
            <label className={`desk-user-pill desk-avatar-uploader ${avatarUploadBusy ? 'busy' : ''}`} title="Kliknij, aby zmienić avatar">
              <input autoComplete="off" type="file" accept="image/*" disabled={avatarUploadBusy} onChange={(e) => e.target.files?.[0] && onAvatarUpload(e.target.files[0])} />
              <div className="desk-avatar" style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined}>
                {!avatarUrl ? initials(username) : null}
                <span className="desk-avatar-edit">✎</span>
              </div>
              <span>{username}</span>
            </label>
          ) : (
            <button type="button" className="desk-user-pill" onClick={onStats}>
              <div className="desk-avatar" style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined}>{!avatarUrl ? initials(username) : null}</div>
              <span>{username}</span>
            </button>
          )}
          <button type="button" className="desk-gear-btn" onClick={onStats} title="Profil i statystyki"><Settings size={18} /></button>
          <button
            type="button"
            className="desk-gear-btn"
            title="Wyloguj"
            onClick={() => { if (window.confirm("Na pewno się wylogować?")) onLogout?.(); }}
          >
            <LogOut size={18} />
          </button>
        </>
      )}
    </div>
  );
}

export function DesktopPlayerProfileModal({ profile, onClose, levelFromXp }) {
  const [selectedProfileSeasonKey, setSelectedProfileSeasonKey] = useState(currentSeasonKey());

  useEffect(() => {
    if (profile) setSelectedProfileSeasonKey(currentSeasonKey());
  }, [profile?.uid]);

  if (!profile) return null;
  const playerStats = profile.stats || {};
  const levelInfo = levelFromXp ? levelFromXp(playerStats.xp || 0) : { level: 1, currentLevelXp: 0, xpForNextLevel: 1 };
  const winRate = playerStats.gamesPlayed ? Math.round(((playerStats.gamesWon || 0) / playerStats.gamesPlayed) * 100) : 0;
  const accuracy = playerStats.cardsTotal ? Math.round(((playerStats.cardsCorrect || 0) / playerStats.cardsTotal) * 100) : 0;
  const collectionCount = Object.keys(playerStats.cardCollection || {}).length;
  const collectionSummary = profile.collectionSummary || {};
  const raritySummary = collectionSummary.byRarity || {};
  const collectionCopies = collectionSummary.totalCopies ?? Object.values(playerStats.cardCollection || {}).reduce((sum, count) => sum + Number(count || 0), 0);
  const collectionUnique = collectionSummary.uniqueOwned ?? collectionCount;
  const collectionAvailable = collectionSummary.totalAvailable ?? null;
  const xpPct = levelInfo.xpForNextLevel ? Math.min(100, Math.round((Number(levelInfo.currentLevelXp || 0) / Number(levelInfo.xpForNextLevel || 1)) * 100)) : 0;
  const profileSeasonKeys = availableSeasonKeys();
  const selectedProfileSeason = getPlayerSeasonResult(playerStats, selectedProfileSeasonKey);
  const selectedProfileSeasonWins = Number(selectedProfileSeason?.gamesWon || 0);
  const selectedProfileSeasonPlayed = Number(selectedProfileSeason?.gamesPlayed || 0);
  const selectedProfileSeasonGuesses = Number(selectedProfileSeason?.guessesCorrect || 0);
  const selectedProfileRank = seasonRankForWins(selectedProfileSeasonWins);
  return (
    <div className="desk-profile-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <section className="desk-profile-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="desk-profile-close" onClick={onClose}>×</button>
        <div className="desk-profile-head">
          <div className="desk-profile-avatar" style={playerStats.avatarUrl ? { backgroundImage: `url(${playerStats.avatarUrl})` } : undefined}>{!playerStats.avatarUrl ? initials(profile.username || 'G') : null}</div>
          <div>
            <span>PROFIL GRACZA</span>
            <h2>{profile.username || playerStats.username || 'Gracz'}</h2>
            <p>LVL {levelInfo.level} · {playerStats.xp || 0} XP</p>
          </div>
        </div>

        <div className="desk-profile-xp">
          <div><span>POSTĘP POZIOMU</span><b>{formatCompact(levelInfo.currentLevelXp || 0)} / {formatCompact(levelInfo.xpForNextLevel || 0)} XP</b></div>
          <i><em style={{ width: `${xpPct}%` }} /></i>
        </div>

        <div className="desk-profile-season-summary">
          <div className="desk-profile-season-summary-head">
            <div><span>SEZON GRACZA</span><small>{seasonMonthLabel(selectedProfileSeasonKey)}</small></div>
            <label>
              <select value={selectedProfileSeasonKey} onChange={(event) => setSelectedProfileSeasonKey(event.target.value)} aria-label="Wybierz sezon gracza">
                {profileSeasonKeys.map((key) => <option key={key} value={key}>Sezon {seasonNumber(key)}</option>)}
              </select>
              <ChevronRight className="desk-profile-season-chevron" size={15} />
            </label>
          </div>
          <div className="desk-profile-season-summary-grid">
            <div><span>RANGA</span><strong style={{ '--rank-color': selectedProfileRank?.color || '#746d82' }}>{selectedProfileRank?.label || 'Bez rangi'}</strong></div>
            <div><span>WYGRANE</span><b>{selectedProfileSeasonWins}</b></div>
            <div><span>ROZEGRANE</span><b>{selectedProfileSeasonPlayed}</b></div>
            <div><span>ZGADNIĘTE</span><b>{selectedProfileSeasonGuesses}</b></div>
          </div>
        </div>

        <div className="desk-profile-metrics">
          <div><span>ROZEGRANE</span><strong>{formatCompact(playerStats.gamesPlayed || 0)}</strong></div>
          <div><span>WYGRANE</span><strong>{formatCompact(playerStats.gamesWon || 0)}</strong></div>
          <div><span>% WYGRANYCH</span><strong>{winRate}%</strong></div>
          <div><span>TRAFNOŚĆ KART</span><strong>{accuracy}%</strong></div>
          <div><span>REKORDOWA SERIA</span><strong>{formatCompact(playerStats.longestStreak || 0)}</strong></div>
          <div><span>KOLEKCJA</span><strong>{formatCompact(collectionCount)}</strong></div>
        </div>
        <div className="desk-profile-secondary">
          <div><span>ZGADNIĘTE TYTUŁY / WYKONAWCY</span><strong>{formatCompact(playerStats.guessesCorrect || 0)}</strong></div>
          <div><span>PLAYLISTA DNIA</span><strong>{formatCompact(playerStats.playlistTotalScore || 0)} pkt</strong></div>
          <div><span>HIT RUSH</span><strong>{formatCompact(playerStats.hitRushBestScore || 0)} pkt</strong></div>
          <div><span>WYGRANE TURNIEJE</span><strong>{formatCompact(playerStats.tournamentsWon || 0)} 🏆</strong></div>
          <div><span>CZAS GRY · ROZGRYWKI</span><strong>{formatPlayDuration(playerStats.activePlaySeconds)}</strong></div>
        </div>

        <section className="desk-profile-collection">
          <div className="desk-profile-collection-head">
            <div>
              <span>KOLEKCJA KART</span>
              <strong>{formatCompact(collectionUnique)}{collectionAvailable !== null ? ` / ${formatCompact(collectionAvailable)}` : ''} unikalnych</strong>
            </div>
            <div className="desk-profile-collection-total">
              <span>ŁĄCZNIE KART</span>
              <strong>{formatCompact(collectionCopies)}</strong>
            </div>
          </div>
          <div className="desk-profile-rarity-grid">
            {DESKTOP_RARITY_ORDER.map((rarity) => {
              const info = DESKTOP_RARITY_INFO[rarity];
              const summary = raritySummary[rarity] || { owned: Number(playerStats.cardsByRarity?.[rarity] || 0), total: 0 };
              return (
                <div key={rarity} className={`desk-profile-rarity rarity-${rarity}`} style={{ '--rarity-color': info.color }}>
                  <span className="desk-profile-rarity-dot" />
                  <div><small>{info.label.toUpperCase()}</small><strong>{formatCompact(summary.owned)} / {summary.total ? formatCompact(summary.total) : '—'}</strong></div>
                </div>
              );
            })}
          </div>
        </section>
      </section>
    </div>
  );
}


function DesktopGameGuideModal({ onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modes = [
    { icon: glTrening, title: 'Trening', text: 'Ćwicz układanie utworów na osi czasu bez presji rywalizacji.' },
    { icon: glZgadnijRok, title: 'Zgadnij Rok', text: 'Wszyscy słuchają tego samego utworu i typują rok wydania.' },
    { icon: glHitRush, title: 'Hit Rush', text: 'Szybki tryb solo na czas — poprawne odpowiedzi budują serię i wynik.' },
    { icon: glHitMatch, title: 'Hit Match', text: 'Muzyczne match-3 z kampanią 50 poziomów, specialami, quizami i rankingami.' },
    { icon: glPiosenka, title: 'Piosenka dnia', text: 'Jeden wspólny utwór każdego dnia i trzy szanse na punkty.' },
    { icon: glPlaylista, title: 'Playlista dnia', text: 'Codzienny zestaw utworów z wynikiem porównywanym w rankingach.' },
    { icon: glTurniej, title: 'Kampania', text: 'Trasa koncertowa przez epoki, etapy i gwiazdki.' },
    { icon: glTurniej, title: 'Turniej', text: 'Rywalizacja o najlepszy wynik, miejsca w rankingu i nagrody.' },
    { icon: glOsoba, title: 'Pokoje', text: 'Stwórz własny pokój, zaproś znajomych i grajcie razem.' },
  ];

  const systems = [
    { icon: <AudioWaveform size={22} />, title: 'Oś czasu', text: 'Słuchasz fragmentu i umieszczasz utwór przed, pomiędzy lub za kartami, które już znasz.' },
    { icon: <Star size={22} />, title: 'XP i poziom', text: 'Aktywność i wyniki rozwijają konto. Kolejne poziomy pokazują Twój postęp w grze.' },
    { icon: <Disc3 size={22} />, title: 'Kolekcja kart', text: 'Odblokowujesz utwory o różnych rzadkościach — od Winylu po Diamentową Płytę.' },
    { icon: <ShoppingCart size={22} />, title: 'Sklep i HITCOINY', text: 'HITCOINY wydajesz na paczki z kartami, które rozbudowują Twój album.' },
    { icon: <Medal size={22} />, title: 'Osiągnięcia', text: 'Za konkretne cele otrzymujesz osiągnięcia, nagrody i kolejne powody do progresu.' },
    { icon: <Crown size={22} />, title: 'Ranking i społeczność', text: 'Porównuj wyniki, przeglądaj profile graczy i sprawdzaj, kto jest aktualnie na szczycie.' },
  ];

  return (
    <div className="desk-guide-backdrop" role="dialog" aria-modal="true" aria-label="Jak działa Hitsteriada?" onClick={onClose}>
      <section className="desk-guide-modal" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="desk-guide-close" onClick={onClose} aria-label="Zamknij">×</button>
        <header className="desk-guide-head">
          <div className="desk-guide-kicker"><Sparkles size={16} /> PRZEWODNIK PO GRZE</div>
          <h2>Jak działa <span>Hitsteriada?</span></h2>
          <p>Posłuchaj fragmentu, podejmij decyzję i buduj własną muzyczną historię. Wybierz tryb, rozwijaj konto i kompletuj kolekcję.</p>
        </header>

        <section className="desk-guide-howto">
          <div className="desk-guide-step"><strong>01</strong><span>ODSŁUCHAJ</span><p>Uruchom fragment utworu.</p></div>
          <div className="desk-guide-step"><strong>02</strong><span>UMIEŚĆ</span><p>Wybierz miejsce na osi czasu.</p></div>
          <div className="desk-guide-step"><strong>03</strong><span>ZDOBYWAJ</span><p>Rozwijaj konto, wyniki i kolekcję.</p></div>
        </section>

        <div className="desk-guide-section-title"><Gamepad2 size={18} /> TRYBY GRY</div>
        <section className="desk-guide-mode-grid">
          {modes.map((mode) => (
            <article className="desk-guide-mode" key={mode.title}>
              <img src={mode.icon} alt="" />
              <div><h3>{mode.title}</h3><p>{mode.text}</p></div>
            </article>
          ))}
        </section>

        <div className="desk-guide-section-title"><Sparkles size={18} /> POSTĘP I SYSTEMY</div>
        <section className="desk-guide-system-grid">
          {systems.map((item) => (
            <article className="desk-guide-system" key={item.title}>
              <div className="desk-guide-system-icon">{item.icon}</div>
              <div><h3>{item.title}</h3><p>{item.text}</p></div>
            </article>
          ))}
        </section>

        <footer className="desk-guide-footer">
          <div><span>WSKAZÓWKA</span><strong>Na start wybierz Trening albo Piosenkę dnia.</strong></div>
          <button type="button" className="desk-guide-done" onClick={onClose}>WSZYSTKO JASNE</button>
        </footer>
      </section>
    </div>
  );
}

function DesktopAuthPanel({ mode, setMode, username, setUsername, password, setPassword, busy, error, onSubmit, onGuide, authChecked = true, attention = false }) {
  const registering = mode === 'register';
  const submit = (event) => {
    event?.preventDefault?.();
    if (!busy) onSubmit?.();
  };

  return (
    <section className={`desk-hero-right desk-auth-card desk-panel pink-glow ${attention ? 'attention' : ''}`}>
      <div className="desk-auth-top">
        <div className="desk-panel-tag"><Lock size={13} /> PEŁNA WERSJA GRY</div>
        <div className="desk-auth-icon"><Gamepad2 size={28} /></div>
      </div>
      <div className="desk-auth-copy">
        <h2>Dołącz do<br /><span>Hitsteriady.</span></h2>
        <p>Zaloguj się albo utwórz darmowe konto. Konto odblokowuje pokoje, rankingi, kolekcję, nagrody i wszystkie tryby gry.</p>
      </div>

      {!authChecked ? (
        <div className="desk-auth-checking"><span /> Sprawdzamy Twoją sesję…</div>
      ) : (
        <form className="desk-auth-form" onSubmit={submit}>
          <div className="desk-auth-tabs">
            <button type="button" className={!registering ? 'active' : ''} onClick={() => setMode?.('login')}><LogIn size={14} /> ZALOGUJ</button>
            <button type="button" className={registering ? 'active' : ''} onClick={() => setMode?.('register')}><UserPlus size={14} /> ZAŁÓŻ KONTO</button>
          </div>
          <label className="desk-auth-field">
            <span>LOGIN</span>
            <input autoComplete="username" value={username} onChange={(event) => setUsername?.(event.target.value)} placeholder="Twój login" />
          </label>
          <label className="desk-auth-field">
            <span>HASŁO</span>
            <input autoComplete={registering ? 'new-password' : 'current-password'} type="password" value={password} onChange={(event) => setPassword?.(event.target.value)} placeholder={registering ? 'Minimum 6 znaków' : 'Twoje hasło'} />
          </label>
          {error ? <div className="desk-auth-error">{error}</div> : null}
          <button type="submit" className="desk-auth-submit" disabled={busy}>
            {busy ? 'CHWILA…' : (registering ? 'UTWÓRZ KONTO' : 'ZALOGUJ SIĘ')}
            {!busy ? <ChevronRight size={18} /> : null}
          </button>
        </form>
      )}

      <div className="desk-auth-benefits">
        <span><CheckCircle2 size={12} /> Pokoje i 1v1</span>
        <span><CheckCircle2 size={12} /> Karty i HITCOINY</span>
        <span><CheckCircle2 size={12} /> Rankingi i nagrody</span>
      </div>
      <div className="desk-auth-bottom">
        <span><Sparkles size={13} /> Bez konta możesz wypróbować Trening.</span>
        <button type="button" onClick={onGuide}>Jak działa gra?</button>
      </div>
    </section>
  );
}

export function DesktopHomeView(props) {
  const [mini,setMini]=useState(false);
  const {
    user,
    stats,
    onlinePlayers,
    levelInfo,
    songPoolSize,
    joinCode,
    setJoinCode,
    onCreateRoom,
    onJoinRoom,
    recentRoom,
    onReturnRecentRoom,
    onForgetRecentRoom,
    onPractice,
    onYearGuess,
    onHitRush,
    onHitMatch,
    onCampaign,
    onDailySong,
    onDailyPlaylist,
    onTournament,
    onAlbum,
    onStats,
    onAchievements,
    onLeaderboard,
    onShop,
    onCommunity,
    onHome,
    onPropose,
    activeTournament,
    lastCompletedTournament,
    weeklySummary,
    totalAchievements,
  } = props;

  const username = props.playerName || user?.displayName || user?.username || 'Gracz';
  const collectionCount = Object.keys(stats?.cardCollection || {}).length;
  const winRate = stats?.gamesPlayed ? `${pct(stats.gamesWon || 0, stats.gamesPlayed)}%` : '0%';
  const accuracy = stats?.cardsTotal ? `${pct(stats.cardsCorrect || 0, stats.cardsTotal)}%` : '0%';
  const currentWeek = weeklySummary?.current || { title: 'Zagraj 3 gry', progressLabel: '0 / 3', progressPct: 0, reward: '+50 XP' };
  const todayClaimed = stats?.lastDailyHitcoinDate === props.todayKey;
  const [showGuide, setShowGuide] = useState(false);
  const [authAttention, setAuthAttention] = useState(false);
  const isGuest = !user;

  const requestLogin = () => {
    props.setAuthMode?.('login');
    setAuthAttention(true);
    window.setTimeout(() => setAuthAttention(false), 650);
    window.setTimeout(() => document.querySelector('.desk-auth-card input')?.focus(), 40);
  };

  return (
    <DesktopLayout
      active="home"
      onHome={onHome}
      onAlbum={onAlbum}
      onStats={onStats}
      onAchievements={onAchievements}
      onLeaderboard={onLeaderboard}
      onShop={onShop}
      onCommunity={onCommunity}
      onAdmin={props.onAdmin}
      adminUnlocked={props.adminUnlocked}
      guestLocked={isGuest}
      onRequireLogin={requestLogin}
    >
      <HeaderBar
        onlineCount={onlinePlayers.length}
        level={levelInfo.level}
        xpText={`${levelInfo.currentLevelXp} / ${levelInfo.xpForNextLevel} XP`}
        musicCount={formatCompact(stats?.heardSongs?.length || 0)}
        hitcoin={formatCompact(props.hitcoin ?? stats?.hitcoin ?? 0)}
        avatarUrl={stats?.avatarUrl}
        username={username}
        onCommunity={onCommunity}
        onStats={onStats}
        onShop={onShop}
        onAvatarUpload={isGuest ? undefined : props.onAvatarUpload}
        avatarUploadBusy={props.avatarUploadBusy}
        isGuest={isGuest}
        onLogin={requestLogin}
      />

      <div className="desk-main-stack">
        {mini && <Minis onClose={()=>setMini(false)} />}
        <div className="desk-hero-grid">
          <section className="desk-hero-left desk-panel cyan-glow">
            <div className="desk-panel-tag">GRAJ TERAZ</div>
            <h1 className="desk-hero-title">Zagraj <span>po swojemu.</span></h1>
            <p className="desk-hero-subtitle">Stwórz pokój lub dołącz do gry i baw się muzyką na własnych zasadach.</p>
            <div className="desk-room-card">
              <div className="desk-room-create">
                <div className="desk-room-eyebrow">STWÓRZ POKÓJ</div>
                <button className={`desk-primary-cta ${isGuest ? 'guest-locked' : ''}`} onClick={isGuest ? requestLogin : onCreateRoom}>
                  <span>STWÓRZ POKÓJ</span><span className="desk-primary-plus">{isGuest ? <Lock size={18} /> : <Plus size={22} />}</span>
                </button>
                <div className="desk-room-note">{isGuest ? 'Załóż konto, aby tworzyć pokoje.' : 'Ty wybierasz zasady. Zaproś znajomych!'}</div>
              </div>
              <div className="desk-room-divider">LUB</div>
              <div className="desk-room-join">
                <div className="desk-room-eyebrow">DOŁĄCZ DO POKOJU</div>
                <div className="desk-join-row">
                  <input autoComplete="one-time-code" name="join-room-code-desk"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder={isGuest ? "Zaloguj się, aby dołączyć" : "Wpisz kod pokoju"}
                    maxLength={6}
                    aria-label="Kod pokoju"
                    disabled={isGuest}
                  />
                  <button className={`desk-secondary-cta ${isGuest ? 'guest-locked' : ''}`} onClick={isGuest ? requestLogin : () => onJoinRoom()}>{isGuest ? <><Lock size={15} /> ZALOGUJ</> : 'DOŁĄCZ'}</button>
                </div>
                <div className="desk-room-note">{isGuest ? 'Dołączanie do pokoi wymaga darmowego konta.' : 'Masz kod od znajomego? Wskakuj od razu do rozgrywki.'}</div>
              </div>
            </div>
            {!isGuest && recentRoom ? (
              <div className="desk-recent-room">
                <button type="button" className="desk-recent-room-main" onClick={onReturnRecentRoom}>
                  <span className="desk-recent-room-icon"><DoorOpen size={18} /></span>
                  <span className="desk-recent-room-copy">
                    <small>OSTATNI POKÓJ</small>
                    <strong>{recentRoom.mode || 'POKÓJ'} <b>{recentRoom.code}</b></strong>
                  </span>
                  <span className="desk-recent-room-action">WRÓĆ <ChevronRight size={16} /></span>
                </button>
                <button type="button" className="desk-recent-room-forget" onClick={onForgetRecentRoom} aria-label="Usuń ostatni pokój">×</button>
              </div>
            ) : null}
          </section>

          {isGuest ? (
            <DesktopAuthPanel
              mode={props.authMode}
              setMode={props.setAuthMode}
              username={props.authUsername}
              setUsername={props.setAuthUsername}
              password={props.authPassword}
              setPassword={props.setAuthPassword}
              busy={props.authBusy}
              error={props.authError}
              onSubmit={props.onAuthSubmit}
              authChecked={props.authChecked}
              attention={authAttention}
              onGuide={() => setShowGuide(true)}
            />
          ) : (
            <section className="desk-hero-right desk-guide-card desk-panel pink-glow">
              <div className="desk-hero-right-copy desk-guide-copy">
                <div className="desk-panel-tag">POZNAJ HITSTERIADĘ</div>
                <h2>Jak działa<br /><span>Hitsteriada?</span></h2>
                <p>Poznaj tryby gry, zasady punktacji, kolekcję kart, sklep, osiągnięcia i system nagród.</p>
                <button type="button" className="desk-outline-btn" onClick={() => setShowGuide(true)}>DOWIEDZ SIĘ WIĘCEJ <ChevronRight size={18} /></button>
              </div>
              <div className="desk-guide-visual" aria-hidden="true">
                <div className="desk-guide-orbit desk-guide-orbit-a" />
                <div className="desk-guide-orbit desk-guide-orbit-b" />
                <div className="desk-guide-core"><img src={logoImg} alt="" /></div>
                <div className="desk-guide-float float-a"><img src={glTrening} alt="" /><span>TRYBY</span></div>
                <div className="desk-guide-float float-b"><img src={glKolekcja} alt="" /><span>KARTY</span></div>
                <div className="desk-guide-float float-c"><img src={glKorona} alt="" /><span>RANKING</span></div>
                <div className="desk-guide-float float-d"><img src={glKoszyk} alt="" /><span>SKLEP</span></div>
                <div className="desk-guide-wave">{Array.from({ length: 22 }).map((_, index) => <i key={index} style={{ '--bar': `${26 + ((index * 17) % 62)}%` }} />)}</div>
              </div>
              <div className="desk-guide-mini-footer"><span>9 TRYBÓW</span><span>5 RZADKOŚCI</span><span>RANKINGI</span></div>
            </section>
          )}
        </div>

        <div className="desk-section-grid">
          <div className="desk-left-column">
            <div className="desk-section-label"><Sparkles size={16} /> TRYBY GRY</div>
            <div className="desk-modes-grid">
              <DesktopModeCard icon={glKorona} title="MINIGRY" desc="Konstelacje · 20 plansz logicznych" accent="gold" badge="NOWOŚĆ" footer="Trzy życia na całą grę" locked={isGuest} onClick={isGuest ? requestLogin : ()=>setMini(true)} />
              <DesktopModeCard icon={glTrening} title="TRENING" desc="Ćwicz i poznawaj kategorie" accent="cyan" footer={isGuest ? "Dostępny bez konta" : "Ćwicz w swoim tempie"} onClick={onPractice} />
              <DesktopModeCard icon={glZgadnijRok} title="ZGADNIJ ROK" desc="Wszyscy słuchają tego samego utworu i typują rok" accent="pink" footer="15 rund · multiplayer" locked={isGuest} onClick={isGuest ? requestLogin : onYearGuess} />
              <DesktopModeCard icon={glHitRush} title="HIT RUSH" desc="Szybki tryb solo z presją czasu" accent="green" footer="Nowy rekord czeka" locked={isGuest} onClick={isGuest ? requestLogin : onHitRush} />
              <DesktopModeCard icon={glHitMatch} title="HIT MATCH" desc="Muzyczne match-3 · 50 poziomów" accent="violet" badge="NOWOŚĆ" footer="Gwiazdki · speciale · rankingi" locked={isGuest} onClick={isGuest ? requestLogin : onHitMatch} />
              <DesktopModeCard icon={glPiosenka} title="PIOSENKA DNIA" desc="Jedna piosenka dla wszystkich" accent="pink" footer="Codzienna szansa" locked={isGuest} onClick={isGuest ? requestLogin : onDailySong} />
              <DesktopModeCard icon={glPlaylista} title="PLAYLISTA DNIA" desc="Codzienna nowa playlista" accent="violet" footer="Porównaj się z innymi" locked={isGuest} onClick={isGuest ? requestLogin : onDailyPlaylist} />
              <DesktopModeCard icon={glTurniej} title="KAMPANIA" desc="Trasa koncertowa — epoki, etapy i gwiazdki" accent="pink" badge="NOWOŚĆ" footer="Od korzeni hitów po lata 2020+" locked={isGuest} onClick={isGuest ? requestLogin : onCampaign} />
              <DesktopModeCard icon={glTurniej} title="TURNIEJ" desc="Rywalizuj o najwyższe miejsca" accent="gold" badge="PREMIUM" locked={isGuest} footer={activeTournament ? `${activeTournament.signups?.length || 0}/${activeTournament.maxPlayers || 0} zapisanych` : lastCompletedTournament ? `Wygrał: ${lastCompletedTournament.signups?.find((p) => p.uid === lastCompletedTournament.winnerUid)?.name || '?'}` : 'Wkrótce kolejny'} onClick={isGuest ? requestLogin : onTournament} />
            </div>

            <div className="desk-section-label"><BarChart3 size={16} /> TWÓJ POSTĘP</div>
            {isGuest ? (
              <button type="button" className="desk-guest-progress-lock" onClick={requestLogin}>
                <div className="desk-guest-progress-icon"><Lock size={22} /></div>
                <div><strong>Twój progres zaczyna się po założeniu konta</strong><span>Kolekcja kart, XP, HITCOINY, osiągnięcia i rankingi zapisują się na Twoim profilu.</span></div>
                <span className="desk-guest-progress-action">ZAŁÓŻ KONTO <ChevronRight size={16} /></span>
              </button>
            ) : (
              <div className="desk-progress-grid">
                <DesktopStatCard icon={glKolekcja} label="KOLEKCJA" value={`${collectionCount}/${songPoolSize}`} note="Utworów odblokowanych" action="ZOBACZ KOLEKCJĘ" onClick={onAlbum} />
                <DesktopStatCard icon={glMedal} label="OSIĄGNIĘCIA" value={`${weeklySummary?.achievementClaimed || 0}/${totalAchievements}`} note="Odblokowanych" action="ZOBACZ OSIĄGNIĘCIA" onClick={onAchievements} />
                <DesktopStatCard icon={glStatystyki} label="STATYSTYKI" value={winRate} note="Śr. dokładność" action="ZOBACZ STATYSTYKI" onClick={onStats} />
                <DesktopStatCard icon={glKorona} label="RANKING" value={props.leaderboardPosition ? `#${formatCompact(props.leaderboardPosition)}` : "—"} note="Twoja pozycja" accent="gold" action="ZOBACZ RANKING" onClick={onLeaderboard} />
                <DesktopStatCard icon={glKoszyk} label="SKLEP" value="Nowe przedmioty!" note="Sprawdź oferty i odblokuj" accent="cyan" action="PRZEJDŹ DO SKLEPU" onClick={onShop} />
                <DesktopStatCard icon={glOsoba} label="SPOŁECZNOŚĆ" value={`${onlinePlayers.length}`} note="Graczy online" accent="pink" action="ZOBACZ SPOŁECZNOŚĆ" onClick={onCommunity} />
              </div>
            )}
          </div>

          <div className="desk-right-rail">
            {isGuest ? (
              <>
                <DesktopRailCard icon={<Lock size={20} />} title="TRYB GOŚCIA" value="Trening dostępny" desc="Załóż konto, żeby odblokować pełną Hitsteriadę." accent="violet" onClick={requestLogin} />
                <DesktopRailCard icon={<Users size={20} />} title="GRACZE ONLINE" value={`${onlinePlayers.length} aktywnych`} desc="Po zalogowaniu możesz przeglądać profile i wyzywać graczy 1v1." accent="cyan" />
              </>
            ) : (
              <>
                <DesktopRailCard icon={<Flame size={20} />} title="PASSA" value={`${stats?.longestStreak || 0}`} desc="najlepsza seria trafień" accent="pink" />
                <DesktopRailCard icon={glPrezent} title="NAGRODA DNIA" value={todayClaimed ? 'ODEBRANA' : 'GOTOWA'} desc={todayClaimed ? 'Wróć jutro po następną próbę.' : 'Nagroda czeka w panelu statystyk.'} accent="cyan" />
                <DesktopRailCard icon={iconZaproponuj} title="ZAPROPONUJ UTWÓR" value="Masz pomysł na hit?" desc="Zgłoś utwór społeczności!" accent="violet" onClick={onPropose} />
                <DesktopRailCard icon={<Users size={20} />} title="ZNAJOMI ONLINE" value={`${onlinePlayers.length} aktywnych`} desc={onlinePlayers.length ? 'Dołącz do społeczności' : 'Nikt poza Tobą nie gra w tej chwili.'} accent="cyan">
                  <div className="desk-online-row">
                    {onlinePlayers.slice(0, 5).map((player, index) => (
                      <button
                        type="button"
                        key={player.id || player.uid || index}
                        className="desk-online-avatar"
                        style={player.avatarUrl ? { backgroundImage: `url(${player.avatarUrl})` } : undefined}
                        onClick={() => player.uid && props.onViewProfile?.(player)}
                        title={player.uid ? `Profil: ${player.name || player.username || 'Gracz'}` : (player.name || 'Gracz')}
                      >
                        {!player.avatarUrl ? initials(player.username || player.name || 'G') : null}
                      </button>
                    ))}
                    {onlinePlayers.length > 5 ? <div className="desk-online-avatar more">+{onlinePlayers.length - 5}</div> : null}
                  </div>
                </DesktopRailCard>
              </>
            )}
          </div>
        </div>
        <details className="desk-panel miniMore"><summary>WIĘCEJ</summary>{props.adventBanner}</details>
      </div>
      {showGuide ? <DesktopGameGuideModal onClose={() => setShowGuide(false)} /> : null}
    </DesktopLayout>
  );
}

function StatMetric({ icon, value, label, accent = 'cyan' }) {
  return (
    <div className={`desk-metric-card ${accent}`}>
      <div className="desk-metric-icon">{icon}</div>
      <div className="desk-metric-value">{value}</div>
      <div className="desk-metric-label">{label}</div>
    </div>
  );
}

function DecadeBar({ item }) {
  return (
    <div className="desk-decade-row">
      <span>{item.label}</span>
      <span>{item.correct}/{item.total}</span>
      <div className="desk-decade-track"><div className="desk-decade-fill" style={{ width: `${item.pct}%` }} /></div>
      <span className="pct">{item.pct}%</span>
    </div>
  );
}

function DecadeCircle({ item, accent = 'green' }) {
  const dash = 251.2;
  const offset = dash * (1 - (item.pct || 0) / 100);
  return (
    <div className={`desk-decade-circle-card ${accent}`}>
      <svg viewBox="0 0 100 100">
        <circle className="bg" cx="50" cy="50" r="40" />
        <circle className="fg" cx="50" cy="50" r="40" style={{ strokeDasharray: dash, strokeDashoffset: offset }} />
      </svg>
      <div className="desk-decade-circle-copy">
        <div className="decade">{item.label}</div>
        <div className="score">{item.correct} / {item.total}</div>
        <div className="percent">{item.pct}%</div>
      </div>
    </div>
  );
}

export function DesktopStatsView(props) {
  const {
    user,
    stats,
    onlinePlayers,
    levelInfo,
    songPoolSize,
    totalAchievements,
    achievementClaimed,
    currentWeekly,
    weeklyChallenges = [],
    onClaimWeeklyChallenge,
    decadeEntries,
    bestArtists = [],
    worstArtists = [],
    h2hOpponents,
    h2hExpanded,
    onToggleHeadToHead,
    onViewProfile,
    onHome,
    onAlbum,
    onStats,
    onAchievements,
    onLeaderboard,
    onShop,
    onCommunity,
  } = props;

  const username = props.playerName || user?.displayName || user?.username || 'Gracz';
  const progressPct = levelInfo.xpForNextLevel ? Math.round((levelInfo.currentLevelXp / levelInfo.xpForNextLevel) * 100) : 0;
  const collectionCount = Object.keys(stats?.cardCollection || {}).length;
  const currentSeason = currentSeasonKey();
  const seasonKeys = availableSeasonKeys();
  const [selectedStatsSeasonKey, setSelectedStatsSeasonKey] = useState(currentSeason);
  const selectedSeasonNumber = seasonNumber(selectedStatsSeasonKey);
  const selectedSeasonProgress = getPlayerSeasonResult(stats, selectedStatsSeasonKey);
  const selectedSeasonWins = Number(selectedSeasonProgress?.gamesWon || 0);
  const selectedSeasonPlayed = Number(selectedSeasonProgress?.gamesPlayed || 0);
  const selectedSeasonRank = seasonRankForWins(selectedSeasonWins);
  const selectedSeasonRankProgress = seasonRankProgress(selectedSeasonWins);
  const selectedSeasonBaseReward = selectedSeasonNumber >= 1 ? seasonBaseRewardForResult(selectedSeasonProgress) : null;
  const selectedSeasonNextReward = selectedSeasonRankProgress.next ? SEASON_RANK_REWARDS[selectedSeasonRankProgress.next.key] : null;
  const selectedSeasonGamesToReward = Math.max(0, SEASON_PARTICIPATION_MIN_GAMES - selectedSeasonPlayed);
  const [selectedSeasonPosition, setSelectedSeasonPosition] = useState(props.seasonLeaderboardPosition || null);
  const selectedSeasonPlacementReward = selectedSeasonNumber >= 1 && selectedSeasonPosition >= 1 && selectedSeasonPosition <= 3 ? SEASON_PLACEMENT_REWARDS[selectedSeasonPosition - 1] : null;
  const selectedSeasonClaim = stats?.seasonRewardClaims?.[selectedStatsSeasonKey] || null;
  const [seasonPositionLoading, setSeasonPositionLoading] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);

  useEffect(() => {
    props.onLoadGameHistory?.();
  }, []);

  useEffect(() => {
    if (selectedStatsSeasonKey === currentSeason) {
      setSelectedSeasonPosition(props.seasonLeaderboardPosition || null);
      setSeasonPositionLoading(false);
      return;
    }
    if (!selectedSeasonPlayed || !props.onGetSeasonLeaderboardPosition) {
      setSelectedSeasonPosition(null);
      setSeasonPositionLoading(false);
      return;
    }
    let cancelled = false;
    setSeasonPositionLoading(true);
    Promise.resolve(props.onGetSeasonLeaderboardPosition(selectedStatsSeasonKey))
      .then((position) => { if (!cancelled) setSelectedSeasonPosition(position || null); })
      .catch(() => { if (!cancelled) setSelectedSeasonPosition(null); })
      .finally(() => { if (!cancelled) setSeasonPositionLoading(false); });
    return () => { cancelled = true; };
  }, [selectedStatsSeasonKey, currentSeason, selectedSeasonPlayed, props.seasonLeaderboardPosition, props.onGetSeasonLeaderboardPosition]);

  return (
    <DesktopLayout
      active="stats"
      onHome={onHome}
      onAlbum={onAlbum}
      onStats={onStats}
      onAchievements={onAchievements}
      onLeaderboard={onLeaderboard}
      onShop={onShop}
      onCommunity={onCommunity}
      onAdmin={props.onAdmin}
      adminUnlocked={props.adminUnlocked}
    >
      <HeaderBar
        onlineCount={onlinePlayers.length}
        level={levelInfo.level}
        xpText={`${levelInfo.currentLevelXp} / ${levelInfo.xpForNextLevel} XP`}
        musicCount={formatCompact(stats?.heardSongs?.length || 0)}
        hitcoin={formatCompact(props.hitcoin ?? stats?.hitcoin ?? 0)}
        avatarUrl={stats?.avatarUrl}
        username={username}
        onCommunity={onCommunity}
        onStats={onStats}
        onShop={onShop}
        onAvatarUpload={props.onAvatarUpload}
        avatarUploadBusy={props.avatarUploadBusy}
      />

      <div className="desk-main-stack">
        <section className="desk-stats-hero desk-panel cyan-glow">
          <div className="desk-stats-copy">
            <h1>TWOJE STATYSTYKI</h1>
            <div className="desk-level-card">
              <div className="desk-level-top">
                <span>POZIOM {levelInfo.level}</span>
                <span>{levelInfo.currentLevelXp} / {levelInfo.xpForNextLevel} XP</span>
              </div>
              <ProgressBar value={progressPct} />
              <div className="desk-level-note">Jeszcze {Math.max(0, levelInfo.xpForNextLevel - levelInfo.currentLevelXp)} XP do następnego poziomu</div>
            </div>
          </div>
          <div className="desk-stats-art" style={{ backgroundImage: `linear-gradient(180deg, rgba(5,8,20,0.1), rgba(5,8,20,0.5)), url(${heroBanner})` }} />
        </section>

        <section className="desk-season-status-card desk-panel">
          <div className="desk-season-status-identity">
            <div className="desk-season-status-icon"><Crown size={24} /></div>
            <div>
              <span>TWOJE SEZONY</span>
              <label className="desk-season-status-select">
                <select value={selectedStatsSeasonKey} onChange={(event) => setSelectedStatsSeasonKey(event.target.value)} aria-label="Wybierz sezon w statystykach">
                  {seasonKeys.map((key) => <option key={key} value={key}>SEZON {seasonNumber(key)}</option>)}
                </select>
                <ChevronRight className="desk-season-status-chevron" size={15} />
              </label>
              <small>{seasonMonthLabel(selectedStatsSeasonKey)}</small>
            </div>
          </div>
          <div className="desk-season-place">
            <span>MIEJSCE W RANKINGU</span>
            <strong>{seasonPositionLoading ? '…' : selectedSeasonPosition ? `#${selectedSeasonPosition}` : '—'}</strong>
            <small>{selectedSeasonPlayed ? `ranking Sezonu ${selectedSeasonNumber}` : 'brak rozegranych gier'}</small>
          </div>
          <div className="desk-season-rank-current">
            <span>TWOJA RANGA</span>
            <strong style={{ '--rank-color': selectedSeasonRank?.color || '#746d82' }}>{selectedSeasonRank?.label || 'Bez rangi'}</strong>
            <small>{selectedSeasonWins} wygranych · {selectedSeasonPlayed} rozegranych</small>
          </div>
          <div className="desk-season-next">
            <div><span>{selectedSeasonRankProgress.next ? `DO ${selectedSeasonRankProgress.next.label.toUpperCase()}` : 'MAKSYMALNA RANGA'}</span><b>{selectedSeasonRankProgress.next ? `BRAKUJE ${selectedSeasonRankProgress.winsToNext}` : 'DIAMENT'}</b></div>
            <div className="desk-season-progress"><i style={{ width: `${selectedSeasonRankProgress.progressPct}%`, '--next-rank-color': selectedSeasonRankProgress.next?.color || selectedSeasonRank?.color || '#7dffef' }} /></div>
            <div className="desk-season-reward-preview">
              <Gift size={13} />
              {selectedSeasonNumber === 0 ? (
                <span>System nagród rangowych działa od Sezonu 1.</span>
              ) : selectedSeasonBaseReward ? (
                <span><b>+{selectedSeasonBaseReward.xp} XP · +{selectedSeasonBaseReward.hitcoin} HC</b> za {selectedSeasonBaseReward.label}{selectedSeasonPlacementReward ? ` · TOP ${selectedSeasonPosition}: +${selectedSeasonPlacementReward.xp} XP · +${selectedSeasonPlacementReward.hitcoin} HC` : ''}</span>
              ) : (
                <span><b>+{SEASON_RANK_REWARDS.active.xp} XP · +{SEASON_RANK_REWARDS.active.hitcoin} HC</b> po {selectedSeasonGamesToReward > 0 ? `jeszcze ${selectedSeasonGamesToReward} ${selectedSeasonGamesToReward === 1 ? 'grze' : 'grach'}` : 'odblokowaniu aktywności'}{selectedSeasonPlacementReward ? ` · TOP ${selectedSeasonPosition}: +${selectedSeasonPlacementReward.xp} XP · +${selectedSeasonPlacementReward.hitcoin} HC` : ''}</span>
              )}
              {selectedSeasonClaim ? <small className="desk-season-claim-status">✓ Odebrano łącznie: +{selectedSeasonClaim.totalXp || 0} XP · +{selectedSeasonClaim.totalHitcoin || 0} HC</small> : null}
              {selectedSeasonNumber >= 1 && selectedStatsSeasonKey === currentSeason && selectedSeasonNextReward ? <small>Po awansie do {selectedSeasonRankProgress.next.label}: +{selectedSeasonNextReward.xp} XP · +{selectedSeasonNextReward.hitcoin} HC</small> : null}
            </div>
          </div>
          <button type="button" className="desk-season-ranking-cta" onClick={() => { props.onLoadSeasonLeaderboard?.('gamesWon', selectedStatsSeasonKey); onLeaderboard?.(); }}>ZOBACZ RANKING <ChevronRight size={17} /></button>
        </section>

        <div className="desk-stats-feature-grid">
          <button className="desk-feature-card cyan clickable" onClick={props.onOpenDailyReward}>
            <div className="desk-feature-head"><Gift size={22} /> CODZIENNA NAGRODA</div>
            <div className="desk-feature-copy">
              <div className="desk-feature-big">{stats?.lastDailyHitcoinDate === props.todayKey ? 'ODEBRANA' : 'GOTOWA'}</div>
              <div className="desk-feature-small">{stats?.lastDailyHitcoinDate === props.todayKey ? 'Wróć jutro po kolejną próbę' : 'Kliknij i odbierz dzienny bonus'}</div>
            </div>
          </button>
          <button className="desk-feature-card gold clickable" onClick={onAchievements}>
            <div className="desk-feature-head"><Trophy size={22} /> OSIĄGNIĘCIA</div>
            <div className="desk-feature-copy">
              <div className="desk-feature-big">{achievementClaimed} / {totalAchievements}</div>
              <div className="desk-feature-small">Odblokowanych osiągnięć</div>
              <ProgressBar value={Math.round((achievementClaimed / Math.max(1, totalAchievements)) * 100)} />
            </div>
          </button>
          <button className="desk-feature-card cyan clickable" onClick={onAlbum}>
            <div className="desk-feature-head"><Disc3 size={22} /> ALBUM</div>
            <div className="desk-feature-copy feature-row-right">
              <div>
                <div className="desk-feature-big">{collectionCount}</div>
                <div className="desk-feature-small">unikalnych kart</div>
              </div>
              <img src={glKolekcja} alt="" className="desk-feature-art" />
            </div>
          </button>
        </div>

        <section className="desk-weekly-panel desk-panel">
          <div className="desk-weekly-head">
            <div>
              <div className="desk-section-label solo"><CalendarDays size={18} /> WYZWANIA TYGODNIA</div>
              <p>Co tydzień losowanych jest dokładnie 5 zadań — każde z osobną nagrodą.</p>
            </div>
            <div className="desk-weekly-counter">{weeklyChallenges.filter((item) => item.claimed).length}/5 ODEBRANYCH</div>
          </div>
          <div className="desk-weekly-grid">
            {weeklyChallenges.map((challenge) => {
              const progressPct = challenge.target ? Math.min(100, Math.round(((challenge.progress || 0) / challenge.target) * 100)) : 0;
              return (
                <div key={challenge.id} className={`desk-weekly-card ${challenge.claimed ? 'claimed' : challenge.done ? 'ready' : ''}`}>
                  <div className="desk-weekly-card-top">
                    <span className="desk-weekly-index">#{weeklyChallenges.indexOf(challenge) + 1}</span>
                    <span>{challenge.claimed ? '✓ ODEBRANE' : challenge.done ? 'GOTOWE' : `${Math.min(challenge.progress || 0, challenge.target || 0)}/${challenge.target || 0}`}</span>
                  </div>
                  <div className="desk-weekly-title">{challenge.desc}</div>
                  <ProgressBar value={progressPct} />
                  <div className="desk-weekly-reward">+{challenge.xp || 0} XP{challenge.hitcoin ? ` · +${challenge.hitcoin} HITCOIN` : ''}</div>
                  {challenge.done && !challenge.claimed ? <button onClick={() => onClaimWeeklyChallenge?.(challenge.id)}>ODBIERZ NAGRODĘ</button> : null}
                </div>
              );
            })}
          </div>
        </section>

        <div className="desk-stats-mid-grid">
          <section className="desk-summary-panel desk-panel">
            <div className="desk-section-label solo">PODSUMOWANIE STATYSTYK</div>
            <div className="desk-metric-grid">
              <StatMetric icon={<Gamepad2 size={22} />} value={formatCompact(stats?.gamesPlayed || 0)} label="ROZEGRANE GRY" accent="cyan" />
              <StatMetric icon={<Gamepad2 size={22} />} value={formatPlayDuration(stats?.activePlaySeconds)} label="CZAS GRY · ROZGRYWKI" accent="cyan" />
              <StatMetric icon={<Trophy size={22} />} value={formatCompact(stats?.gamesWon || 0)} label="WYGRANE" accent="gold" />
              <StatMetric icon={<Coins size={22} />} value={`${pct(stats?.gamesWon || 0, stats?.gamesPlayed || 0)}%`} label="% WYGRANYCH" accent="violet" />
              <StatMetric icon={<Search size={22} />} value={`${pct(stats?.cardsCorrect || 0, stats?.cardsTotal || 0)}%`} label="TRAFNOŚĆ KART" accent="cyan" />
              <StatMetric icon={<Flame size={22} />} value={formatCompact(stats?.longestStreak || 0)} label="REKORDOWY STREAK" accent="pink" />
              <StatMetric icon={<Users size={22} />} value={formatCompact(stats?.guessesCorrect || 0)} label="ODGADNIĘTE WYKONAWCY" accent="violet" />
              <StatMetric icon={<AudioWaveform size={22} />} value={`${formatCompact(stats?.heardSongs?.length || 0)} / ${songPoolSize}`} label="PRZESŁUCHANE PIOSENKI" accent="cyan" />
              <StatMetric icon={<ListMusic size={22} />} value={`${formatCompact(stats?.guessedSongs?.length || 0)} / ${songPoolSize}`} label="ODGADNIĘTE PIOSENKI" accent="pink" />
              <StatMetric icon={<Trophy size={22} />} value={formatCompact(stats?.tournamentsWon || 0)} label="WYGRANE TURNIEJE" accent="gold" />
              <StatMetric icon={<Coins size={22} />} value={formatCompact(stats?.songsAdded || 0)} label="DODANE DO BAZY" accent="violet" />
            </div>
          </section>

          <section className="desk-decade-panel desk-panel">
            <div className="desk-section-label solo">SKUTECZNOŚĆ WG DEKAD</div>
            <div className="desk-decade-table">
              <div className="desk-decade-head"><span>DEKADA</span><span>ODGADNIĘTE</span><span>SKUTECZNOŚĆ</span><span></span></div>
              {sortDecades(decadeEntries).map((item) => <DecadeBar key={item.label} item={item} />)}
            </div>
          </section>
        </div>

        <div className="desk-bestworst-grid artist-performance-grid">
          <section className="desk-bestworst-panel green">
            <div className="desk-bestworst-title"><Crown size={20} /> NAJLEPIEJ ZGADUJESZ — TOP 5 WYKONAWCÓW</div>
            <div className="desk-artist-performance-list">
              {bestArtists.length ? bestArtists.map((artist, index) => (
                <div key={`${artist.name}-${index}`} className="desk-artist-performance-row green">
                  <div className="desk-artist-rank">#{index + 1}</div>
                  <div className="desk-artist-copy">
                    <strong>{artist.name}</strong>
                    <span>{artist.correct}/{artist.total} poprawnych odpowiedzi</span>
                  </div>
                  <div className="desk-artist-meter"><div style={{ width: `${Math.round((artist.pct || 0) * 100)}%` }} /></div>
                  <div className="desk-artist-percent">{Math.round((artist.pct || 0) * 100)}%</div>
                </div>
              )) : <div className="desk-empty-performance">Za mało danych — wykonawca pojawi się po co najmniej 2 próbach.</div>}
            </div>
          </section>
          <section className="desk-bestworst-panel pink">
            <div className="desk-bestworst-title"><Flame size={20} /> NAJGORZEJ ZGADUJESZ — TOP 5 WYKONAWCÓW</div>
            <div className="desk-artist-performance-list">
              {worstArtists.length ? worstArtists.map((artist, index) => (
                <div key={`${artist.name}-${index}`} className="desk-artist-performance-row pink">
                  <div className="desk-artist-rank">#{index + 1}</div>
                  <div className="desk-artist-copy">
                    <strong>{artist.name}</strong>
                    <span>{artist.correct}/{artist.total} poprawnych odpowiedzi</span>
                  </div>
                  <div className="desk-artist-meter"><div style={{ width: `${Math.round((artist.pct || 0) * 100)}%` }} /></div>
                  <div className="desk-artist-percent">{Math.round((artist.pct || 0) * 100)}%</div>
                </div>
              )) : <div className="desk-empty-performance">Za mało danych — wykonawca pojawi się po co najmniej 2 próbach.</div>}
            </div>
          </section>
        </div>

        <section className="desk-h2h-panel desk-panel">
          <div className="desk-h2h-head">
            <div>
              <div className="desk-section-label solo"><Gamepad2 size={18} /> POJEDYNKI 1V1</div>
              <p>Liczą się tylko gry rozegrane dokładnie we dwójkę.</p>
            </div>
            <div className="desk-h2h-total">{(h2hOpponents || []).reduce((sum, duel) => sum + Number(duel.gamesPlayed || 0), 0)} GIER</div>
          </div>
          {h2hOpponents == null ? (
            <div className="desk-h2h-empty">Wczytuję historię pojedynków…</div>
          ) : h2hOpponents.length === 0 ? (
            <div className="desk-h2h-empty">Nie masz jeszcze rozegranego pojedynku 1v1.</div>
          ) : (
            <div className="desk-h2h-list">
              {h2hOpponents.map((duel) => {
                const opponentId = duel.uids?.find((id) => id !== user?.uid);
                const opponentName = duel.names?.[opponentId] || 'Gracz';
                const myWins = Number(duel.wins?.[user?.uid] || 0);
                const opponentWins = Number(duel.wins?.[opponentId] || 0);
                const expanded = h2hExpanded === opponentId;
                const myGuessPct = duel.guessesAttempted?.[user?.uid] ? pct(duel.guessesCorrect?.[user?.uid] || 0, duel.guessesAttempted[user.uid]) : null;
                const opponentGuessPct = duel.guessesAttempted?.[opponentId] ? pct(duel.guessesCorrect?.[opponentId] || 0, duel.guessesAttempted[opponentId]) : null;
                const myPlacePct = duel.placementTotal?.[user?.uid] ? pct(duel.placementCorrect?.[user?.uid] || 0, duel.placementTotal[user.uid]) : null;
                const opponentPlacePct = duel.placementTotal?.[opponentId] ? pct(duel.placementCorrect?.[opponentId] || 0, duel.placementTotal[opponentId]) : null;
                const myDecisionCount = Number(duel.decisionCount?.[user?.uid] || 0);
                const opponentDecisionCount = Number(duel.decisionCount?.[opponentId] || 0);
                const myAvgSpeed = myDecisionCount ? Math.round(Number(duel.decisionTimeSumMs?.[user.uid] || 0) / myDecisionCount / 1000) : null;
                const opponentAvgSpeed = opponentDecisionCount ? Math.round(Number(duel.decisionTimeSumMs?.[opponentId] || 0) / opponentDecisionCount / 1000) : null;
                return (
                  <article key={opponentId || opponentName} className={`desk-h2h-row ${expanded ? 'expanded' : ''}`}>
                    <button type="button" className="desk-h2h-row-main" onClick={() => onToggleHeadToHead?.(opponentId)}>
                      <div className="desk-h2h-versus"><span>VS</span><strong>{opponentName}</strong><small>{duel.gamesPlayed || 0} gier</small></div>
                      <div className="desk-h2h-score"><span>TWÓJ BILANS</span><strong>{myWins} : {opponentWins}</strong></div>
                      <ChevronRight size={20} className="desk-h2h-chevron" />
                    </button>
                    {expanded ? (
                      <div className="desk-h2h-details">
                        <div><span>ZGADYWANIE</span><strong>{myGuessPct ?? '—'}% <small>vs</small> {opponentGuessPct ?? '—'}%</strong></div>
                        <div><span>OŚ CZASU</span><strong>{myPlacePct ?? '—'}% <small>vs</small> {opponentPlacePct ?? '—'}%</strong></div>
                        <div><span>ŚR. DECYZJA</span><strong>{myAvgSpeed ?? '—'}s <small>vs</small> {opponentAvgSpeed ?? '—'}s</strong></div>
                        {opponentId ? <button type="button" onClick={() => onViewProfile?.({ uid: opponentId, username: opponentName })}>ZOBACZ PROFIL</button> : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="desk-game-history-panel desk-panel">
          <div className="desk-game-history-head">
            <div>
              <div className="desk-section-label solo"><Gamepad2 size={18} /> OSTATNIE GRY</div>
              <p>Twoje ostatnie zwykłe rozgrywki multiplayer.</p>
            </div>
            <div className="desk-game-history-total">{historyExpanded ? 'DO 15 GIER' : '5 OSTATNICH'}</div>
          </div>
          {props.gameHistory == null && props.gameHistoryLoading ? (
            <div className="desk-h2h-empty">Wczytuję ostatnie gry…</div>
          ) : (props.gameHistory || []).length ? (
            <>
              <div className="desk-game-history-list">
                {(props.gameHistory || []).slice(0, historyExpanded ? 15 : 5).map((game) => {
                  const me = historyResult(game, user?.uid);
                  const accuracy = me?.placementTotal ? Math.round((Number(me.placementCorrect || 0) / Number(me.placementTotal || 1)) * 100) : null;
                  return (
                    <article className="desk-game-history-row" key={game.id || `${game.roomId}-${game.finishedAtMs}`}>
                      <div className={`desk-game-history-place pos-${me?.position || 0}`}>{historyMedal(me?.position)}</div>
                      <div className="desk-game-history-copy">
                        <strong>{me?.position ? `${me.position}. miejsce` : 'Rozegrana gra'}</strong>
                        <span>{game.playerCount || game.players?.length || 0} graczy · {me?.cards || 0} kart{accuracy !== null ? ` · ${accuracy}% osi` : ''}</span>
                      </div>
                      <div className="desk-game-history-meta"><span>{historyDate(game)}</span><small>pokój {game.roomId || '—'}</small></div>
                    </article>
                  );
                })}
              </div>
              {!historyExpanded && (props.gameHistoryHasMore || (props.gameHistory || []).length > 5) ? (
                <button type="button" className="desk-game-history-more" disabled={props.gameHistoryLoading} onClick={() => { setHistoryExpanded(true); if ((props.gameHistory || []).length < 15) props.onLoadMoreGameHistory?.(); }}>
                  {props.gameHistoryLoading ? 'WCZYTYWANIE…' : 'POKAŻ 15 OSTATNICH'} <ChevronRight size={17} />
                </button>
              ) : historyExpanded ? (
                <button type="button" className="desk-game-history-more collapse" onClick={() => setHistoryExpanded(false)}>POKAŻ 5 <ChevronRight size={17} /></button>
              ) : null}
            </>
          ) : <div className="desk-h2h-empty">Historia zacznie się zapisywać od tej wersji gry.</div>}
        </section>

      </div>
    </DesktopLayout>
  );
}

function DesktopYearGuessHub({ common, ...props }) {
  const [period, setPeriod] = useState('weekly');
  const [ranking, setRanking] = useState(null);
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(false);
  const own = getYearGuessRankingStats(props.stats, period);

  useEffect(() => {
    let active = true;
    setLoading(true);
    props.onLoadYearGuessLeaderboard?.(period)
      .then((result) => {
        if (!active) return;
        setRanking(result?.leaderboard || []);
        setPosition(result?.position ?? null);
      })
      .catch(() => {
        if (!active) return;
        setRanking([]);
        setPosition(null);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [period, props.user?.uid]);

  const rows = ranking || [];
  const myInTop = rows.some((row) => row.uid === props.user?.uid);
  const periodLabel = period === 'weekly' ? 'TYDZIEŃ' : 'WSZECH CZASÓW';

  return (
    <DesktopLayout active="home" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack desk-yearguess-hub">
        <DesktopSimpleHeader title="ZGADNIJ ROK" subtitle="15 rund · multiplayer · osobny ranking" icon={<img src={glZgadnijRok} alt="" />} />

        <div className="desk-yearguess-hero-grid">
          <section className="desk-panel desk-yearguess-hero-card pink-glow">
            <div className="desk-yearguess-hero-icon"><CalendarDays size={42} /></div>
            <div className="desk-panel-tag">TRYB RANKINGOWY</div>
            <h2>JAK DOBRZE ZNASZ <span>ROK HITÓW?</span></h2>
            <p>Wszyscy słuchają tego samego utworu i wpisują rok wydania. 15 rund, jedna playlista, jeden zwycięzca.</p>
            <div className="desk-yearguess-score-key"><span><b>+10</b> DOKŁADNIE</span><span><b>+8</b> ±1–3 LATA</span><span><b>+6</b> ±4–5 LAT</span><span><b>+4</b> ±6–8 LAT</span><span><b>+2</b> ±9–10 LAT</span></div>
          </section>

          <section className="desk-panel desk-yearguess-action-card cyan-glow">
            <div className="desk-section-label solo"><Play size={16} /> ZACZNIJ GRĘ</div>
            <button type="button" className="desk-yearguess-create" disabled={props.actionBusy} onClick={props.onCreateYearGuessRoom}><Plus size={20} /><span><small>NOWA GRA</small><strong>STWÓRZ POKÓJ</strong></span><ChevronRight size={20} /></button>
            <div className="desk-yearguess-join-label">MASZ KOD POKOJU?</div>
            <div className="desk-yearguess-join-row">
              <input autoComplete="one-time-code" name="join-yearguess-code-desk" value={props.joinCode || ''} onChange={(e) => props.setJoinCode?.(e.target.value.toUpperCase())} maxLength={6} placeholder="ABCD" aria-label="Kod pokoju Zgadnij Rok" />
              <button type="button" disabled={props.actionBusy || !String(props.joinCode || '').trim()} onClick={props.onJoinYearGuessRoom}>DOŁĄCZ <ChevronRight size={17} /></button>
            </div>
            {props.appError ? <div className="desk-yearguess-error">{props.appError}</div> : null}
          </section>

          <section className="desk-panel desk-yearguess-own-card violet-glow">
            <div className="desk-yearguess-own-head"><span>TWOJE WYNIKI</span><b>{periodLabel}</b></div>
            <div className="desk-yearguess-own-grid">
              <div className="featured"><span>MIEJSCE</span><strong>{position ? `#${position}` : '—'}</strong></div>
              <div><span>PUNKTY</span><strong>{formatCompact(own.points)}</strong></div>
              <div><span>NAJLEPSZA GRA</span><strong>{own.bestScore || 0}</strong></div>
              <div><span>IDEALNE LATA</span><strong>{own.exactYears || 0} 🎯</strong></div>
              <div><span>WYGRANE</span><strong>{own.gamesWon || 0}</strong></div>
              <div><span>GRY</span><strong>{own.gamesPlayed || 0}</strong></div>
            </div>
            {period === 'weekly' ? <p>Suma <b>5 najlepszych gier</b> w tym tygodniu. Słabsze podejście nie obniży Twojego rankingu.</p> : <p>Ranking ogólny sumuje wszystkie punkty zdobyte od uruchomienia tego systemu.</p>}
          </section>
        </div>

        <section className="desk-panel desk-yearguess-ranking-panel">
          <div className="desk-yearguess-ranking-head">
            <div><div className="desk-panel-tag">🏆 RANKING ZGADNIJ ROK</div><h2>TOP 10 GRACZY</h2></div>
            <div className="desk-yearguess-tabs">
              <button type="button" className={period === 'weekly' ? 'active' : ''} onClick={() => setPeriod('weekly')}>TYDZIEŃ</button>
              <button type="button" className={period === 'all' ? 'active' : ''} onClick={() => setPeriod('all')}>WSZECH CZASÓW</button>
            </div>
          </div>
          <div className="desk-yearguess-rank-columns"><span>#</span><span>GRACZ</span><span>PUNKTY</span><span>IDEALNE</span><span>WYGRANE</span><span>GRY</span></div>
          {loading ? <div className="desk-h2h-empty">Ładowanie rankingu…</div> : rows.length ? (
            <div className="desk-yearguess-rank-list">
              {rows.map((player, index) => {
                const row = player.selectedYearGuessStats || {};
                return (
                  <button type="button" key={player.uid} className={`desk-yearguess-rank-row ${index < 3 ? `podium p${index + 1}` : ''} ${player.uid === props.user?.uid ? 'is-me' : ''}`} onClick={() => props.onViewProfile?.(player)}>
                    <span className="place">{index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}</span>
                    <span className="player"><i style={player.avatarUrl ? { backgroundImage: `url(${player.avatarUrl})` } : undefined}>{!player.avatarUrl ? initials(player.username || 'G') : null}</i><b>{player.username || 'Gracz'}{player.uid === props.user?.uid ? ' · TY' : ''}</b></span>
                    <strong>{formatCompact(row.points)}</strong><span>{row.exactYears || 0}</span><span>{row.gamesWon || 0}</span><span>{row.gamesPlayed || 0}</span>
                  </button>
                );
              })}
              {!myInTop && position ? (
                <div className="desk-yearguess-rank-row is-me outside-top">
                  <span className="place">#{position}</span>
                  <span className="player"><i style={props.stats?.avatarUrl ? { backgroundImage: `url(${props.stats.avatarUrl})` } : undefined}>{!props.stats?.avatarUrl ? initials(props.playerName) : null}</i><b>{props.playerName || 'TY'} · TY</b></span>
                  <strong>{formatCompact(own.points)}</strong><span>{own.exactYears || 0}</span><span>{own.gamesWon || 0}</span><span>{own.gamesPlayed || 0}</span>
                </div>
              ) : null}
            </div>
          ) : <div className="desk-h2h-empty">Brak wyników. Zagraj pierwszą grę i rozpocznij ranking!</div>}
        </section>

        <section className="desk-panel desk-yearguess-rewards">
          <div className="desk-section-label solo"><Gift size={16} /> NAGRODY TYGODNIOWE · TOP 3</div>
          <div className="desk-yearguess-reward-grid">
            {WEEKLY_RANKING_REWARDS.map((reward) => (
              <div key={reward.place} className={`place-${reward.place}`}>
                <span>{reward.place === 1 ? '🥇' : reward.place === 2 ? '🥈' : '🥉'} {reward.place}. MIEJSCE</span>
                <strong>+{reward.xp} XP</strong>
                <b>+{reward.hitcoin} <img src={iconHitcoin} alt="HITCOIN" /></b>
              </div>
            ))}
          </div>
          <p>Po zakończeniu tygodnia nagroda czeka na koncie. XP i HITCOIN są dopisywane dopiero po kliknięciu <b>ODBIERZ NAGRODĘ</b>.</p>
        </section>

        <section className="desk-panel desk-yearguess-rules">
          <div className="desk-section-label solo"><Info size={16} /> JAK LICZYMY RANKING?</div>
          <div><p><b>Tydzień:</b> suma 5 najlepszych wyników od poniedziałku do niedzieli.</p><p><b>Ogólny:</b> suma wszystkich punktów w Zgadnij Rok.</p><p><b>Remis:</b> idealne trafienia → wygrane → mniej rozegranych gier.</p></div>
        </section>
      </div>
    </DesktopLayout>
  );
}

function DesktopSimpleHeader({ title, subtitle, icon }) {
  return (
    <div className="desk-page-heading">
      <div className="desk-page-heading-icon">{icon}</div>
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </div>
  );
}

function DesktopAchievementsView({ common, progress, onClaim }) {
  const groups = useMemo(() => {
    const map = new Map();
    (progress || []).forEach((item) => {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category).push(item);
    });
    return Array.from(map.entries());
  }, [progress]);

  return (
    <DesktopLayout active="achievements" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader title="OSIĄGNIĘCIA" subtitle="Odblokowuj kolejne cele, odbieraj XP i rozwijaj swój profil gracza." icon={<Medal size={28} />} />
        <section className="desk-achievement-summary desk-panel">
          <div>
            <div className="desk-achievement-big">{progress.filter((x) => x.claimed).length} / {progress.length}</div>
            <div className="desk-achievement-caption">odebranych osiągnięć</div>
          </div>
          <ProgressBar value={Math.round((progress.filter((x) => x.claimed).length / Math.max(1, progress.length)) * 100)} />
        </section>
        <div className="desk-achievement-groups">
          {groups.map(([category, items]) => (
            <section key={category} className="desk-achievement-group desk-panel">
              <div className="desk-section-label solo"><Sparkles size={16} /> {category.toUpperCase()}</div>
              <div className="desk-achievement-grid">
                {items.map((item) => {
                  const icon = item.claimed ? achOdebrane : item.qualifies ? achDoOdebrania : achZablokowane;
                  const status = item.claimed ? 'ODEBRANE' : item.qualifies ? 'DO ODEBRANIA' : 'ZABLOKOWANE';
                  return (
                    <div key={item.id} className={`desk-achievement-card ${item.claimed ? 'claimed' : item.qualifies ? 'ready' : 'locked'}`}>
                      <img src={icon} alt="" />
                      <div className="desk-achievement-card-copy">
                        <div className="desk-achievement-card-title">{item.name}</div>
                        <div className="desk-achievement-card-desc">{item.desc}</div>
                        <div className="desk-achievement-card-meta">+{item.xp} XP • {status}</div>
                      </div>
                      {item.qualifies && !item.claimed ? (
                        <button className="desk-achievement-claim" onClick={() => onClaim(item)}>ODBIERZ</button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </DesktopLayout>
  );
}

function DesktopLeaderboardView({ common, leaderboard, sortBy, onSort, onViewProfile, seasonLeaderboard, seasonLeaderboardSort, seasonLeaderboardKey, onLoadSeasonLeaderboard, levelFromXp }) {
  const [mode, setMode] = useState('season');
  const selectedSeasonKey = seasonLeaderboardKey || currentSeasonKey();
  const seasonKeys = availableSeasonKeys();
  const selectedSeasonNumber = seasonNumber(selectedSeasonKey);
  const selectedSeasonIsCurrent = selectedSeasonKey === currentSeasonKey();

  useEffect(() => {
    if (mode === 'alltime' && !leaderboard) onSort(sortBy || 'gamesWon');
    if (mode === 'season' && !seasonLeaderboard) onLoadSeasonLeaderboard?.(seasonLeaderboardSort || 'gamesWon', selectedSeasonKey);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = mode === 'season' ? (seasonLeaderboard || []) : (leaderboard || []);
  const sort = mode === 'season' ? seasonLeaderboardSort : sortBy;
  const loading = mode === 'season' ? !seasonLeaderboard : !leaderboard;
  const loadSort = (nextSort) => {
    if (mode === 'season') onLoadSeasonLeaderboard?.(nextSort, selectedSeasonKey);
    else onSort?.(nextSort);
  };

  return (
    <DesktopLayout active="ranking" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader title="RANKING" subtitle="Porównaj wyniki z innymi graczami i walcz o najwyższe miejsca." icon={<Crown size={28} />} />
        <section className="desk-ranking-panel desk-panel">
          <div className="desk-ranking-period-control">
            <label className={mode === 'season' ? 'active' : ''}>
              <span>SEZON</span>
              <select
                aria-label="Wybierz sezon rankingu"
                value={selectedSeasonKey}
                onFocus={() => setMode('season')}
                onChange={(e) => {
                  const key = e.target.value;
                  setMode('season');
                  onLoadSeasonLeaderboard?.(seasonLeaderboardSort || 'gamesWon', key);
                }}
              >
                {seasonKeys.map((key) => <option key={key} value={key}>Sezon {seasonNumber(key)} · {seasonMonthLabel(key)}</option>)}
              </select>
              <ChevronRight className="desk-ranking-select-chevron" size={17} />
            </label>
            <button className={mode === 'alltime' ? 'active' : ''} onClick={() => setMode('alltime')}>WSZECH CZASÓW</button>
          </div>
          {mode === 'season' ? (
            <>
              <p className="desk-ranking-info"><Info size={14} /> {selectedSeasonNumber === 0
                ? 'Sezon 0 jest sezonem archiwalnym sprzed systemu nagród rangowych.'
                : selectedSeasonIsCurrent
                  ? `Sezon ${selectedSeasonNumber} trwa jeden miesiąc i resetuje się 1. dnia miesiąca. Każdy aktywny gracz otrzymuje nagrodę za najwyższą rangę, a TOP 3 dodatkowy bonus.`
                  : `Sezon ${selectedSeasonNumber} jest zakończony. Nagrody przyznano według najwyższej rangi, a TOP 3 otrzymało dodatkowy bonus za miejsce.`}</p>
              {selectedSeasonNumber >= 1 ? (
                <div className="desk-season-reward-ladder" aria-label="Nagrody za rangi sezonowe">
                  {['active','bronze','silver','gold','platinum','diamond'].map((key) => {
                    const reward = SEASON_RANK_REWARDS[key];
                    return <div key={key} style={{ '--reward-color': reward.color }}><span>{key === 'active' ? 'Aktywny · 3 gry' : reward.label}</span><b>{reward.xp} XP</b><small>{reward.hitcoin} HC</small></div>;
                  })}
                  <div className="top3"><span>TOP 3</span><b>DODATKOWY BONUS</b><small>#1 +1500 XP / 400 HC · #2 +1000 / 250 · #3 +500 / 150</small></div>
                </div>
              ) : null}
            </>
          ) : null}
          <div className="desk-ranking-tabs">
            <button className={sort === 'gamesWon' ? 'active' : ''} onClick={() => loadSort('gamesWon')}>WYGRANE</button>
            <button className={sort === 'guessesCorrect' ? 'active' : ''} onClick={() => loadSort('guessesCorrect')}>ZGADYWANIE</button>
          </div>
          {loading ? (
            <div className="desk-loading">Wczytuję ranking…</div>
          ) : (
            <div className="desk-ranking-list">
              {rows.length ? rows.map((player, index) => {
                const seasonData = player.selectedSeasonProgress || player.seasonProgress || {};
                const seasonWins = Number(seasonData.gamesWon || 0);
                const seasonPlayed = Number(seasonData.gamesPlayed || 0);
                const seasonGuesses = Number(seasonData.guessesCorrect || 0);
                const rank = mode === 'season' ? seasonRankForWins(seasonWins) : null;
                const seasonReward = mode === 'season' && selectedSeasonNumber >= 1 ? seasonBaseRewardForResult(seasonData) : null;
                const placementReward = mode === 'season' && sort === 'gamesWon' && selectedSeasonNumber >= 1 && index < 3 ? SEASON_PLACEMENT_REWARDS[index] : null;
                const realLevel = levelFromXp ? levelFromXp(Number(player.xp || 0)).level : 1;
                return (
                  <button type="button" key={player.uid || index} className={`desk-ranking-row rank-${index + 1}`} onClick={() => player.uid && onViewProfile?.(player)}>
                    <div className="desk-ranking-position">{index < 3 ? ['🥇','🥈','🥉'][index] : `#${index + 1}`}</div>
                    <div className="desk-ranking-avatar" style={player.avatarUrl ? { backgroundImage: `url(${player.avatarUrl})` } : undefined}>{!player.avatarUrl ? initials(player.username || 'G') : null}</div>
                    <div className="desk-ranking-user">
                      <strong>{player.username || 'Gracz'}</strong>
                      <span>LVL {realLevel}{mode === 'season' && sort === 'gamesWon' ? ` · ${seasonPlayed} rozegranych` : ' · kliknij profil'}</span>
                    </div>
                    <div className="desk-rank-season-meta">
                      {rank ? <span className="desk-rank-badge" style={{ '--rank-color': rank.color }}>{rank.label}</span> : mode === 'season' ? <span className="desk-rank-badge muted">Bez rangi</span> : null}
                      {seasonReward || placementReward ? <small className="desk-rank-reward">{seasonReward ? `+${seasonReward.xp} XP · ${seasonReward.hitcoin} HC` : 'BONUS TOP 3'}{placementReward ? ' + TOP' : ''}</small> : null}
                    </div>
                    <div className="desk-ranking-score">
                      {mode === 'season'
                        ? (sort === 'gamesWon' ? `${formatCompact(seasonWins)} wygranych` : `${formatCompact(seasonGuesses)} trafień`)
                        : (sortBy === 'gamesWon' ? `${formatCompact(player.gamesWon || 0)} wygranych` : `${formatCompact(player.guessesCorrect || 0)} trafień`)}
                    </div>
                  </button>
                );
              }) : <div className="desk-loading">{mode === 'season' ? `Brak wyników dla Sezonu ${selectedSeasonNumber}.` : 'Brak wyników.'}</div>}
            </div>
          )}
        </section>
      </div>
    </DesktopLayout>
  );
}


function DesktopCollectionView({ common, songs, stats, libraryLoading, songPoolSize, onSellDuplicates, onSellDuplicate, onEnsureLibrary, albumSellBusy }) {
  const [selectedRarity, setSelectedRarity] = useState('winyl');
  const [onlyOwned, setOnlyOwned] = useState(true);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);
  const [selectedCard, setSelectedCard] = useState(null);
  const [duplicateSaleOpen, setDuplicateSaleOpen] = useState(false);
  const collection = stats?.cardCollection || {};

  const rarityCounts = useMemo(() => {
    const counts = {};
    DESKTOP_RARITY_ORDER.forEach((rarity) => { counts[rarity] = { owned: 0, total: 0 }; });
    (songs || []).forEach((song) => {
      const rarity = effectiveRarity(song);
      if (!counts[rarity]) counts[rarity] = { owned: 0, total: 0 };
      counts[rarity].total += 1;
      if (collection[song.id]) counts[rarity].owned += 1;
    });
    return counts;
  }, [songs, collection]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (songs || []).filter((song) => {
      if (effectiveRarity(song) !== selectedRarity) return false;
      const owned = !!collection[song.id];
      if (onlyOwned && !owned) return false;
      if (!q) return true;
      return `${song.artist || ''} ${song.title || ''} ${song.year || ''}`.toLowerCase().includes(q);
    });
  }, [songs, collection, selectedRarity, onlyOwned, query]);

  useEffect(() => setVisibleCount(60), [selectedRarity, onlyOwned, query, songs?.length]);
  const shown = filtered.slice(0, visibleCount);
  const totalOwned = Object.keys(collection).filter((id) => Number(collection[id] || 0) > 0).length;
  const totalDuplicates = Object.values(collection).reduce((sum, count) => sum + Math.max(0, Number(count || 0) - 1), 0);
  const duplicateItems = useMemo(() => {
    const rarityWeight = { diamentowa: 5, platynowa: 4, zlota: 3, srebrna: 2, winyl: 1 };
    const songById = new Map((songs || []).map((song) => [song.id, song]));
    return Object.entries(collection)
      .map(([songId, rawCount]) => {
        const ownedCount = Number(rawCount || 0);
        if (ownedCount < 2) return null;
        const song = songById.get(songId) || { id: songId, artist: 'Karta archiwalna', title: 'Poza aktualną bazą', year: '—', rarity: 'winyl' };
        const rarity = effectiveRarity(song);
        const extraCount = ownedCount - 1;
        const unitPrice = Number(SELL_PRICES[rarity] || 0);
        return { song, ownedCount, extraCount, rarity, unitPrice, totalValue: extraCount * unitPrice };
      })
      .filter(Boolean)
      .sort((a, b) => (rarityWeight[b.rarity] || 0) - (rarityWeight[a.rarity] || 0) || String(a.song.artist || '').localeCompare(String(b.song.artist || ''), 'pl'));
  }, [songs, collection]);
  const duplicateSaleValue = duplicateItems.reduce((sum, item) => sum + item.totalValue, 0);

  useEffect(() => {
    if (duplicateSaleOpen && totalDuplicates === 0) setDuplicateSaleOpen(false);
  }, [duplicateSaleOpen, totalDuplicates]);

  return (
    <DesktopLayout active="collection" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader
          title="KOLEKCJA"
          subtitle={`Kolekcja: ${totalOwned}/${songPoolSize || songs?.length || 0} • Duplikaty: ${totalDuplicates}`}
          icon={<Disc3 size={28} />}
        />

        {totalDuplicates > 0 ? (
          <button
            type="button"
            className="desk-sell-duplicates-btn"
            disabled={albumSellBusy}
            onClick={() => {
              onEnsureLibrary?.();
              setDuplicateSaleOpen(true);
            }}
          >
            <Coins size={18} /> {`SPRZEDAJ DUPLIKATY (${totalDuplicates})`}
          </button>
        ) : null}

        <section className="desk-album-summary desk-panel">
          <div className="desk-album-rarity-summary">
            {DESKTOP_RARITY_ORDER.map((rarity) => {
              const info = DESKTOP_RARITY_INFO[rarity];
              const count = rarityCounts[rarity] || { owned: 0, total: 0 };
              return (
                <button
                  type="button"
                  key={rarity}
                  className={`desk-rarity-summary-chip ${selectedRarity === rarity ? 'active' : ''}`}
                  onClick={() => setSelectedRarity(rarity)}
                  style={{ '--rarity-color': info.color }}
                >
                  <span className="desk-rarity-dot" />
                  <span>{info.label}</span>
                  <strong>{count.owned}/{count.total}</strong>
                </button>
              );
            })}
          </div>
        </section>

        <section className="desk-collection-tools desk-panel">
          <div className="desk-search-wrap"><Search size={18} /><input autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Szukaj wykonawcy, tytułu lub roku" /></div>
          <button className={`desk-filter-chip ${onlyOwned ? 'active' : ''}`} onClick={() => setOnlyOwned((value) => !value)}>{onlyOwned ? 'TYLKO ZDOBYTE' : 'POKAŻ WSZYSTKIE'}</button>
        </section>

        {libraryLoading ? (
          <section className="desk-panel desk-library-loading"><Disc3 size={30} /> Ładuję aktualną bazę utworów z serwera…</section>
        ) : filtered.length === 0 ? (
          <section className="desk-panel desk-empty-state">Brak kart pasujących do tego filtra.</section>
        ) : (
          <>
            <div className="desk-album-card-grid">
              {shown.map((song) => {
                const ownedCount = Number(collection[song.id] || 0);
                return ownedCount > 0
                  ? <DesktopCollectibleCard key={song.id} song={song} ownedCount={ownedCount} onOpen={setSelectedCard} />
                  : <DesktopLockedCard key={song.id} rarity={effectiveRarity(song)} />;
              })}
            </div>
            {filtered.length > visibleCount ? (
              <button type="button" className="desk-album-more" onClick={() => setVisibleCount((value) => value + 60)}>
                POKAŻ WIĘCEJ ({filtered.length - visibleCount} POZOSTAŁO)
              </button>
            ) : null}
          </>
        )}
      </div>

      {selectedCard ? (
        <div className="desk-card-modal" onClick={() => setSelectedCard(null)}>
          <div className="desk-card-modal-inner" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="desk-card-modal-close" onClick={() => setSelectedCard(null)}>×</button>
            <DesktopCollectibleCard song={selectedCard} ownedCount={Number(collection[selectedCard.id] || 1)} />
            <div className="desk-card-modal-meta">
              <span style={{ color: DESKTOP_RARITY_INFO[effectiveRarity(selectedCard)]?.color }}>{DESKTOP_RARITY_INFO[effectiveRarity(selectedCard)]?.label}</span>
              <strong>{selectedCard.artist} — {selectedCard.title}</strong>
            </div>
          </div>
        </div>
      ) : null}

      {duplicateSaleOpen ? (
        <div className="desk-duplicate-sale-backdrop" role="dialog" aria-modal="true" aria-label="Sprzedaż duplikatów" onClick={() => !albumSellBusy && setDuplicateSaleOpen(false)}>
          <div className="desk-duplicate-sale-modal" onClick={(event) => event.stopPropagation()}>
            <div className="desk-duplicate-sale-head">
              <div>
                <span>DUPLIKATY W KOLEKCJI</span>
                <h2>SPRZEDAJ KARTY</h2>
                <p>Masz <strong>{totalDuplicates}</strong> {totalDuplicates === 1 ? 'kartę' : 'kart'} na sprzedaż o łącznej wartości <b>{formatCompact(duplicateSaleValue)} HITCOIN</b>.</p>
              </div>
              <button type="button" aria-label="Zamknij" disabled={albumSellBusy} onClick={() => setDuplicateSaleOpen(false)}>×</button>
            </div>

            <div className="desk-duplicate-sale-toolbar">
              <div><Coins size={19} /><span>ŁĄCZNA WARTOŚĆ</span><strong>{formatCompact(duplicateSaleValue)} HITCOIN</strong></div>
              <button
                type="button"
                disabled={albumSellBusy || totalDuplicates === 0}
                onClick={() => {
                  if (window.confirm(`Sprzedać wszystkie duplikaty (${totalDuplicates} kart) za ${duplicateSaleValue} HITCOIN? Zostanie po 1 sztuce każdej karty.`)) onSellDuplicates?.();
                }}
              >
                <Coins size={17} /> {albumSellBusy ? 'SPRZEDAJĘ…' : 'SPRZEDAJ WSZYSTKIE'}
              </button>
            </div>

            <div className="desk-duplicate-sale-grid">
              {duplicateItems.length ? duplicateItems.map((item) => {
                const info = DESKTOP_RARITY_INFO[item.rarity] || DESKTOP_RARITY_INFO.winyl;
                return (
                  <article className="desk-duplicate-sale-item" key={item.song.id} style={{ '--rarity-color': info.color }}>
                    <div className="desk-duplicate-card-preview">
                      <DesktopCollectibleCard song={item.song} ownedCount={item.ownedCount} />
                    </div>
                    <div className="desk-duplicate-sale-copy">
                      <span>{info.label}</span>
                      <strong>{item.extraCount > 1 ? `${item.extraCount} DUPLIKATY` : '1 DUPLIKAT'}</strong>
                      <small>{item.unitPrice} HITCOIN / SZT.</small>
                      {item.extraCount > 1 ? <em>Łącznie: {item.totalValue} HITCOIN</em> : null}
                    </div>
                    <button type="button" disabled={albumSellBusy} onClick={() => onSellDuplicate?.(item.song)}>
                      <span>SPRZEDAJ 1</span><strong>+{item.unitPrice}</strong>
                    </button>
                  </article>
                );
              }) : (
                <div className="desk-duplicate-sale-empty">{libraryLoading ? 'Ładowanie duplikatów…' : 'Brak duplikatów do sprzedaży.'}</div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </DesktopLayout>
  );
}
function DesktopShopView({ common, hitcoin, packConfigs, busy, openResult, onBuy, onClearResult }) {
  const packs = [
    { key: '50', title: 'PODSTAWOWA', img: packPodstawowa, accent: 'cyan', note: 'Szybkie uzupełnienie kolekcji', diamond: '0,5%' },
    { key: '75', title: 'ROZSZERZONA', img: packRozszerzona, accent: 'violet', note: 'Więcej kart i większa szansa na rzadkie', diamond: '1%' },
    { key: '100', title: 'PREMIUM', img: packPremium, accent: 'gold', note: 'Największa szansa na Diament', diamond: '2%' },
  ];
  const [revealStarted, setRevealStarted] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());
  const [revealFx, setRevealFx] = useState(null);

  useEffect(() => {
    setRevealStarted(false);
    setRevealed(new Set());
    setRevealFx(null);
  }, [openResult]);

  useEffect(() => {
    if (!revealFx) return undefined;
    const durations = { winyl: 520, srebrna: 720, zlota: 930, platynowa: 1180, diamentowa: 1500 };
    const timer = window.setTimeout(() => setRevealFx(null), durations[revealFx.rarity] || 760);
    return () => window.clearTimeout(timer);
  }, [revealFx]);

  const openedPack = useMemo(() => {
    if (!openResult?.length) return null;
    return packs.find((pack) => Number(packConfigs?.[pack.key]?.cards || 0) === openResult.length) || packs[0];
  }, [openResult, packConfigs]);

  const revealCard = (index) => {
    if (!revealStarted || revealed.has(index)) return;
    const item = openResult?.[index];
    const rarity = item?.song ? effectiveRarity(item.song) : 'winyl';
    setRevealed((current) => {
      const next = new Set(current);
      next.add(index);
      return next;
    });
    setRevealFx({ index, rarity, nonce: Date.now() });
  };

  const revealAll = () => {
    if (!openResult?.length) return;
    setRevealStarted(true);
    setRevealed(new Set(openResult.map((_, index) => index)));
    const rarest = openResult
      .map((item, index) => ({ index, rarity: effectiveRarity(item.song) }))
      .sort((a, b) => DESKTOP_RARITY_ORDER.indexOf(b.rarity) - DESKTOP_RARITY_ORDER.indexOf(a.rarity))[0];
    if (rarest) setRevealFx({ ...rarest, nonce: Date.now() });
  };

  const allRevealed = Boolean(openResult?.length) && revealed.size >= openResult.length;
  const newCount = openResult?.filter((item) => !item.isDuplicate).length || 0;
  const duplicateCount = openResult?.filter((item) => item.isDuplicate).length || 0;

  const renderRevealCard = (item, index) => {
    const isRevealed = revealed.has(index);
    const rarity = effectiveRarity(item.song);
    const rarityInfo = DESKTOP_RARITY_INFO[rarity] || DESKTOP_RARITY_INFO.winyl;
    const thumbUrl = item.song?.videoId ? `https://img.youtube.com/vi/${item.song.videoId}/hqdefault.jpg` : null;
    const isActive = revealFx?.index === index;
    return (
      <div
        key={item.song?.id || index}
        className={`desk-pack-reveal-slot rarity-${rarity} ${isRevealed ? 'revealed' : ''} ${isActive ? 'reveal-active' : ''}`}
        style={{ '--pack-rarity': rarityInfo.color }}
      >
        {!isRevealed ? (
          <button type="button" className="desk-pack-card-back" onClick={() => revealCard(index)} aria-label={`Odkryj kartę ${index + 1}`}>
            <img src={cardRewersImg} alt="Zakryta karta" />
            <span>{index + 1}</span>
          </button>
        ) : (
          <div className="desk-pack-revealed-wrap">
            <div className="desk-pack-card-aura" aria-hidden="true" />
            <div className="desk-pack-revealed-card">
              <img src={rarityInfo.frame} alt="" className="desk-pack-reveal-frame" />
              <div className="desk-pack-reveal-thumb">{thumbUrl ? <img src={thumbUrl} alt="" /> : <Music2 size={42} />}</div>
              <div className="desk-pack-reveal-copy">
                <strong>{item.song?.year || '—'}</strong>
                <span>{item.song?.artist || '—'}</span>
                <b>{item.song?.title || '—'}</b>
              </div>
            </div>
            <div className="desk-pack-reveal-meta">
              <strong>{rarityInfo.label}</strong>
              <span className={item.isDuplicate ? 'duplicate' : 'new'}>{item.isDuplicate ? 'DUPLIKAT' : 'NOWA KARTA'}</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <DesktopLayout active="shop" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader title="SKLEP" subtitle={`Saldo: ${formatCompact(hitcoin)} HITCOIN. Otwieraj paczki i rozbudowuj swoją kolekcję.`} icon={<ShoppingCart size={28} />} />

        {openResult?.length ? (
          <section className={`desk-pack-opening desk-panel ${revealStarted ? 'is-open' : 'is-sealed'}`}>
            {!revealStarted ? (
              <div className="desk-pack-opening-intro">
                <div className="desk-pack-opening-kicker"><Sparkles size={17} /> PACZKA GOTOWA DO OTWARCIA</div>
                <div className={`desk-pack-opening-art ${openedPack?.accent || 'violet'}`}>
                  <span className="desk-pack-opening-ring ring-a" />
                  <span className="desk-pack-opening-ring ring-b" />
                  <span className="desk-pack-opening-flash" />
                  <img src={openedPack?.img || packPremium} alt={openedPack?.title || 'Paczka'} />
                </div>
                <div className="desk-pack-opening-copy">
                  <span>PACZKA {openedPack?.title || ''}</span>
                  <h2>CO TRAFIŁO DO TWOJEJ KOLEKCJI?</h2>
                  <p>Otwórz paczkę, a potem odkrywaj karty jedna po drugiej. Rzadsze karty mają mocniejszy efekt reveal.</p>
                </div>
                <button type="button" className="desk-pack-open-cta" onClick={() => setRevealStarted(true)}>
                  <Sparkles size={19} /> OTWÓRZ PACZKĘ
                </button>
              </div>
            ) : (
              <>
                <div className="desk-pack-reveal-head">
                  <div>
                    <span>PACZKA {openedPack?.title || ''}</span>
                    <h2>ODKRYJ SWOJE KARTY</h2>
                    <p>Kliknij rewers, aby odkryć kartę. Najrzadsze trafienia dostają specjalny efekt.</p>
                  </div>
                  <div className="desk-pack-reveal-summary">
                    <div><b>{revealed.size}</b><span>ODKRYTE</span></div>
                    <div><b>{newCount}</b><span>NOWE</span></div>
                    <div><b>{duplicateCount}</b><span>DUPLIKATY</span></div>
                  </div>
                </div>

                <div className={`desk-pack-reveal-grid cards-${openResult.length}`}>
                  {openResult.map(renderRevealCard)}
                </div>

                {revealFx ? (
                  <div className={`desk-pack-rarity-fx rarity-${revealFx.rarity}`} key={revealFx.nonce} aria-hidden="true">
                    <span className="fx-flash" />
                    <span className="fx-ring ring-one" />
                    <span className="fx-ring ring-two" />
                    <span className="fx-ray ray-one" />
                    <span className="fx-ray ray-two" />
                    <span className="fx-particle p1" /><span className="fx-particle p2" /><span className="fx-particle p3" />
                    <span className="fx-particle p4" /><span className="fx-particle p5" /><span className="fx-particle p6" />
                  </div>
                ) : null}

                <div className="desk-pack-reveal-progress">
                  <div><span>POSTĘP ODKRYWANIA</span><b>{revealed.size} / {openResult.length}</b></div>
                  <i><em style={{ width: `${(revealed.size / openResult.length) * 100}%` }} /></i>
                </div>

                <div className="desk-pack-reveal-actions">
                  {!allRevealed ? <button type="button" className="secondary" onClick={revealAll}>ODKRYJ WSZYSTKIE</button> : null}
                  {allRevealed ? <button type="button" className="primary" onClick={onClearResult}>GOTOWE — WRÓĆ DO PACZEK</button> : <span>Odkryj wszystkie karty, aby zakończyć otwieranie.</span>}
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            <section className="desk-shop-hero desk-panel">
              <div>
                <span className="desk-panel-tag">PACZKI KART</span>
                <h2>ROZBUDUJ SWOJĄ KOLEKCJĘ</h2>
                <p>Każda paczka to nowe szanse na rzadkie karty. Im wyższy poziom paczki, tym więcej kart i większa szansa na Diament.</p>
              </div>
              <div className="desk-shop-balance"><span>TWOJE SALDO</span><strong><img src={iconHitcoin} alt="" /> {formatCompact(hitcoin)}</strong></div>
            </section>

            <div className="desk-pack-grid">
              {packs.map((pack) => {
                const cfg = packConfigs?.[pack.key] || {};
                const canBuy = Number(hitcoin || 0) >= Number(cfg.price || 0);
                return (
                  <div key={pack.key} className={`desk-pack-card ${pack.accent}`}>
                    <div className="desk-pack-card-badge">{pack.key === '100' ? 'PREMIUM' : `${cfg.cards || '?'} KART`}</div>
                    <img src={pack.img} alt={pack.title} />
                    <div className="desk-pack-title">{pack.title}</div>
                    <div className="desk-pack-note">{pack.note}</div>
                    <div className="desk-pack-stats">
                      <span><b>{cfg.cards || '?'}</b> kart</span>
                      <span><b>{pack.diamond}</b> Diament / kartę</span>
                    </div>
                    <div className="desk-pack-price"><img src={iconHitcoin} alt="" /> {cfg.price || 0}</div>
                    <button disabled={busy || !canBuy} onClick={() => onBuy(pack.key)}>{busy ? 'OTWIERAM...' : canBuy ? 'KUP PACZKĘ' : 'ZA MAŁO HITCOINÓW'}</button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </DesktopLayout>
  );
}

function DesktopCommunityView({ common, onlinePlayers, challengeSentTo, challengeBusy, onChallenge, onViewProfile, currentUserUid }) {
  return (
    <DesktopLayout active="community" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader title="SPOŁECZNOŚĆ" subtitle="Zobacz kto jest online i wyzwij znajomego na pojedynek 1v1." icon={<Users size={28} />} />
        <section className="desk-community-panel desk-panel">
          <div className="desk-section-label solo">GRACZE ONLINE</div>
          {onlinePlayers.length === 0 ? <div className="desk-empty-state">Nikt inny nie jest teraz online.</div> : (
            <div className="desk-community-grid">
              {onlinePlayers.map((player, index) => {
                const pending = challengeSentTo?.uid === player.uid;
                const isMe = !!player.uid && player.uid === currentUserUid;
                return (
                  <div key={player.playerId || player.uid || index} className="desk-community-card">
                    <button type="button" className="desk-community-profile" disabled={!player.uid} onClick={() => player.uid && onViewProfile?.(player)}>
                      <div className="desk-community-avatar" style={player.avatarUrl ? { backgroundImage: `url(${player.avatarUrl})` } : undefined}>{!player.avatarUrl ? initials(player.name || player.username || 'G') : null}</div>
                      <div className="desk-community-copy"><strong>{player.name || player.username || 'Gracz'}</strong><span>🟢 online · {player.uid ? (isMe ? 'to Ty' : 'zobacz profil') : 'gość'}</span></div>
                    </button>
                    {player.uid && !isMe ? <button disabled={challengeBusy || pending} onClick={() => onChallenge(player)}>{pending ? 'WYZWANIE WYSŁANE' : 'WYZWIJ 1V1'}</button> : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </DesktopLayout>
  );
}

function DesktopProposeView({ common, draft, setDraft, categories, onToggleCategory, onSubmit, busy, error, success }) {
  return (
    <DesktopLayout active="home" {...common}>
      <HeaderBar {...common.header} />
      <div className="desk-main-stack">
        <DesktopSimpleHeader title="ZAPROPONUJ UTWÓR" subtitle="Masz pomysł na hit, którego brakuje w bazie? Wyślij propozycję do akceptacji." icon={<Music2 size={28} />} />
        <section className="desk-propose-panel desk-panel">
          {success ? (
            <div className="desk-success-state"><CheckCircle2 size={44} /> Dzięki! Propozycja czeka na zatwierdzenie.</div>
          ) : (
            <div className="desk-propose-form">
              <label><span>WYKONAWCA</span><input autoComplete="off" value={draft.artist} onChange={(e) => setDraft({ ...draft, artist: e.target.value })} placeholder="np. Queen" /></label>
              <label><span>TYTUŁ</span><input autoComplete="off" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="np. Don't Stop Me Now" /></label>
              <label className="wide"><span>LINK YOUTUBE</span><input autoComplete="off" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder="https://youtube.com/..." /></label>
              <label><span>ROK</span><input autoComplete="one-time-code" type="number" value={draft.year} onChange={(e) => setDraft({ ...draft, year: e.target.value })} placeholder="1978" /></label>
              <div className="desk-propose-categories wide">
                <span>KATEGORIE</span>
                <div>{categories.map((cat) => <button type="button" key={cat.slug} className={draft.categories.includes(cat.slug) ? 'active' : ''} onClick={() => onToggleCategory(cat.slug)}>{cat.label}</button>)}</div>
              </div>
              {error ? <div className="desk-form-error wide">{error}</div> : null}
              <div className="desk-propose-submit wide"><button disabled={busy} onClick={onSubmit}>{busy ? 'WYSYŁANIE…' : 'WYŚLIJ PROPOZYCJĘ'}</button></div>
            </div>
          )}
        </section>
      </div>
    </DesktopLayout>
  );
}

export function DesktopAppView(props) {
  const [section, setSection] = useState('home');

  const requestLogin = () => {
    setSection('home');
    props.setAuthMode?.('login');
    window.setTimeout(() => document.querySelector('.desk-auth-card input')?.focus(), 40);
  };

  useEffect(() => {
    if (!props.user && section !== 'home') setSection('home');
  }, [props.user, section]);

  const common = useMemo(() => ({
    onHome: () => setSection('home'),
    onRooms: () => {
      if (!props.user) return requestLogin();
      setSection('home');
      setTimeout(() => document.querySelector('.desk-room-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
    },
    onAlbum: () => props.user ? setSection('collection') : requestLogin(),
    onStats: () => {
      if (!props.user) return requestLogin();
      setSection('stats');
      props.onLoadHeadToHead?.();
    },
    onAchievements: () => props.user ? setSection('achievements') : requestLogin(),
    onLeaderboard: () => props.user ? setSection('ranking') : requestLogin(),
    onShop: () => props.user ? setSection('shop') : requestLogin(),
    onCommunity: () => props.user ? setSection('community') : requestLogin(),
    onAdmin: props.onAdmin,
    adminUnlocked: props.adminUnlocked,
    guestLocked: !props.user,
    onRequireLogin: requestLogin,
    header: {
      onlineCount: props.onlinePlayers.length,
      level: props.levelInfo.level,
      xpText: `${props.levelInfo.currentLevelXp} / ${props.levelInfo.xpForNextLevel} XP`,
      musicCount: formatCompact(props.stats?.heardSongs?.length || 0),
      hitcoin: formatCompact(props.hitcoin || 0),
      avatarUrl: props.stats?.avatarUrl,
      username: props.playerName || props.user?.displayName || props.user?.username || 'Gracz',
      onCommunity: () => props.user ? setSection('community') : requestLogin(),
      onStats: () => {
        if (!props.user) return requestLogin();
        setSection('stats');
        props.onLoadHeadToHead?.();
      },
      onShop: () => props.user ? setSection('shop') : requestLogin(),
      onAvatarUpload: props.user ? props.onAvatarUpload : undefined,
      avatarUploadBusy: props.avatarUploadBusy,
      isGuest: !props.user,
      onLogin: requestLogin,
      onLogout: props.onLogout,
    },
  }), [props.onlinePlayers.length, props.levelInfo.level, props.levelInfo.currentLevelXp, props.levelInfo.xpForNextLevel, props.stats, props.hitcoin, props.user, props.onAvatarUpload, props.avatarUploadBusy, props.onAdmin, props.adminUnlocked, props.onLoadHeadToHead, props.onLogout]);

  const localHomeProps = {
    ...props,
    onHome: common.onHome,
    onAlbum: common.onAlbum,
    onStats: common.onStats,
    onAchievements: common.onAchievements,
    onLeaderboard: common.onLeaderboard,
    onShop: common.onShop,
    onCommunity: common.onCommunity,
    onPropose: () => props.user ? setSection('propose') : requestLogin(),
    onYearGuess: () => { if (!props.user) return requestLogin(); props.onClearAppError?.(); setSection('yearGuess'); },
    onRequestLogin: requestLogin,
  };

  let view;
  if (section === 'yearGuess') view = <DesktopYearGuessHub common={common} {...props} />;
  else if (section === 'stats') view = <DesktopStatsView {...props} {...common} />;
  else if (section === 'achievements') view = <DesktopAchievementsView common={common} progress={props.achievementProgress || []} onClaim={props.onClaimAchievement} />;
  else if (section === 'ranking') view = <DesktopLeaderboardView common={common} leaderboard={props.leaderboard} sortBy={props.leaderboardSort} onSort={props.onLoadLeaderboard} onViewProfile={props.onViewProfile} seasonLeaderboard={props.seasonLeaderboard} seasonLeaderboardSort={props.seasonLeaderboardSort} seasonLeaderboardKey={props.seasonLeaderboardKey} onLoadSeasonLeaderboard={props.onLoadSeasonLeaderboard} levelFromXp={props.levelFromXp} />;
  else if (section === 'collection') view = <DesktopCollectionView common={common} songs={props.songs} stats={props.stats} libraryLoading={props.libraryLoading} songPoolSize={props.songPoolSize} onSellDuplicates={props.onSellDuplicates} onSellDuplicate={props.onSellDuplicate} onEnsureLibrary={props.onEnsureLibrary} albumSellBusy={props.albumSellBusy} />;
  else if (section === 'shop') view = <DesktopShopView common={common} hitcoin={props.hitcoin} packConfigs={props.packConfigs} busy={props.packBusy} openResult={props.packOpenResult} onBuy={props.onBuyPack} onClearResult={props.onClearPackResult} />;
  else if (section === 'community') view = <DesktopCommunityView common={common} onlinePlayers={props.onlinePlayers} challengeSentTo={props.challengeSentTo} challengeBusy={props.challengeBusy} onChallenge={props.onChallenge} onViewProfile={props.onViewProfile} currentUserUid={props.user?.uid} />;
  else if (section === 'propose') view = <DesktopProposeView common={common} draft={props.proposeDraft} setDraft={props.setProposeDraft} categories={props.categories} onToggleCategory={props.onToggleProposeCategory} onSubmit={props.onSubmitProposal} busy={props.proposeBusy} error={props.proposeError} success={props.proposeSuccess} />;
  else view = <DesktopHomeView {...localHomeProps} />;

  return (
    <>
      {view}
      <DesktopPlayerProfileModal profile={props.viewingPlayer} onClose={props.onCloseProfile} levelFromXp={props.levelFromXp} />
    </>
  );
}
