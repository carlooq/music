import DartsLab from "./darts/Lab.jsx";
import EchoLab from "./echo/Lab.jsx";
import Minis from "./Minis.jsx";
import { premiere, seasonalPool } from "./seasonalPool.js";
import ChristmasImport from "./ChristmasImport.jsx";
import AdventBeta from "./advent/AdventBeta.jsx";
import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import { isActiveGameplay, usePlayTimeTracking } from "./playTime.js";
import {
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { db, storage, auth } from "./firebase-config.js";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { getOrCreatePlayerId, generateRoomCode } from "./identity.js";
import { shuffle, randomStartSeconds, requiredApprovals, getYouTubeId, fuzzyMatch } from "./utils.js";
import { registerWithUsername, loginWithUsername, logout, watchAuthState, friendlyAuthError, ensureSignedIn } from "./auth.js";
import { ensureStatsDoc, getStats, recordCardGuess, recordGameResult, recordSuccessfulGuess, recordSongAdded, topArtists, getLeaderboard, getLeaderboardPosition, awardXp, xpForLevel, levelFromXp, currentWeekKey, currentDayKey, WEEKLY_RANKING_REWARDS, recordDailyResult, getDailySongLeaderboard, claimAchievementXp, markPerfectDailyIfNeeded, updateAchievementCounters, checkQuickReturn, updateLongestGuessStreak, setAvatarUrl, consumeDoubleXpFlag, getWeeklyChallenges, bumpWeeklyChallengeProgress, claimWeeklyChallenge, currentSeasonKey, seasonNumber, seasonRankForWins, SEASON_RANKS, updateSeasonProgress, getSeasonLeaderboard, getSeasonLeaderboardPosition, processSeasonRewardsIfNeeded, getPlayerSeasonHistory, consumeNextRewardNotice, claimWeeklyRankingReward, recordYearGuessRankingResult, getYearGuessLeaderboard, getYearGuessLeaderboardPosition, processYearGuessWeeklyRewardsIfNeeded, freezeSeasonZeroForRemainingPlayers, recordLeagueMatchParticipation, recordLeagueMatchWin } from "./stats.js";
import { fetchAllSongsFromDb, addSongToDb, updateSongInDb, deleteSongFromDb, submitSongProposal, fetchPendingProposals, updateProposal, acceptProposal, rejectProposal, importSongsFromCsv, logBrokenLink, fetchBrokenLinkReports, dismissBrokenLinkReport, deleteBrokenSongAndDismiss, updateBrokenSongAndDismiss, incrementSongPlayCount, getSongCount } from "./songsDb.js";
import { cleanupOldRooms } from "./roomsDb.js";
import { heartbeat, clearPresence, getOnlinePlayers } from "./presence.js";
import { sendDuelChallenge, listenForIncomingChallenge, listenForSentChallenges, acceptDuelChallenge, declineDuelChallenge, clearDuelChallenge, isChallengeStale } from "./duelInvites.js";
import { sendRoomInvite, listenForIncomingRoomInvite, clearRoomInvite, isRoomInviteStale } from "./roomInvites.js";
import { GAME_HISTORY_COLLECTION, buildGameHistoryRecord, fetchGameHistoryPage, gameHistoryDocumentId } from "./gameHistory.js";
import { getOrCreateDailySong } from "./dailySong.js";
import { getOrCreateDailyPlaylist, hasPlayedPlaylistToday, recordDailyPlaylistScore, startDailyPlaylistAttempt, cancelDailyPlaylistAttempt, resolveDailyPlaylistAttempt, fetchDailyPlaylistLeaderboard, fetchWeeklyPlaylistLeaderboard, fetchAllTimePlaylistLeaderboard, processWeeklyPlaylistRewardsIfNeeded } from "./dailyPlaylist.js";
import { createTournament, cancelTournament, fetchActiveTournament, fetchLastCompletedTournament, fetchLastCompletedLeague, fetchTournament, signUpForTournament, recordTournamentMatchResult, checkAndAdvanceTournament, tournamentNeedsAdvance, leagueNeedsAdvance, settleTournamentXpIfNeeded, pickMatchPlaylist, getTournamentUserState, createLeague, fetchActiveLeague, signUpForLeague, startLeagueManually, recordLeagueMatchResult, checkAndAdvanceLeague, computeLeagueStandings, resolveLeagueMatchOutcome, getLeagueUserState, settleLeagueRewardsIfNeeded } from "./tournaments.js";
import { awardHitcoin, computeWinHitcoin, computeSecondPlaceHitcoin, computeThirdPlaceHitcoin, claimDailyHitcoin, drawCardAfterGame, effectiveRarity, PACKS, openPack, SELL_PRICES, sellDuplicateCard, sellAllDuplicates } from "./cards.js";
import { DAILY_REWARD_SEGMENTS, claimDailyWheelReward } from "./dailyWheel.js";
import { HIT_RUSH_CONFIG, pickNextHitRushSong, computeHitRushPoints, checkHitRushTimeBonus, nextHitRushTimeBonus, difficultyLabel, submitHitRushRun, fetchHitRushLeaderboard, processHitRushWeeklyRewardsIfNeeded } from "./hitRush.js";
import { useCampaign } from "./campaign/useCampaign.js";
import { CAMPAIGN, getChapter as getCampaignChapter, getStage as getCampaignStage } from "./campaign/campaignConfig.js";
import { CampaignHomeView, CampaignMapView, CampaignStageView, CampaignPlayView, CampaignIntermissionView, CampaignResultView, CampaignLeaderboardView } from "./campaign/CampaignViews.jsx";
import HitMatchView from "./hitmatch/HitMatchView.jsx";
import { updateHeadToHead, fetchHeadToHeadOpponents } from "./headToHead.js";
import { getAchievementProgress, ACHIEVEMENTS } from "./achievements.js";
import { playCorrectSound, playWrongSound, playApplause, playVictorySound, unlockAudio } from "./sounds.js";
import { Play, Music4, Trophy, RotateCcw, Users, ChevronRight, Copy, Check, LogIn, LogOut, BarChart3, Flame, Crown, Shield, Search, Trash2, Pencil, Save, X, MessageCircle, Send, Sparkles } from "lucide-react";
import logoImg from "./assets/logo-v2.png";
import iconTrening from "./assets/icons/trening.png";
import iconPiosenkaDnia from "./assets/icons/piosenka_dnia.png";
import iconPlaylistaDnia from "./assets/icons/playlista_dnia.png";
import iconTurniej from "./assets/icons/turniej.png";
import iconStatystyki from "./assets/icons/statystyki.png";
import iconRanking from "./assets/icons/ranking.png";
import iconZaproponuj from "./assets/icons/zaproponuj.png";
import iconAdmin from "./assets/icons/admin.png";
import packPodstawowa from "./assets/icons/pack-podstawowa.webp";
import packRozszerzona from "./assets/icons/pack-rozszerzona.webp";
import packPremium from "./assets/icons/pack-premium.webp";
import iconSklep from "./assets/icons/icon-sklep.png";
import iconHitcoin from "./assets/icons/icon-hitcoin.png";
import iconToken from "./assets/icons/icon-token.png";
import heroBanner from "./assets/home/hero-banner.webp";
import homeBg from "./assets/home/bg.jpg";
import footerStrip from "./assets/home/footer-strip.webp";
import glTrening from "./assets/icons/gl-trening.png";
import glHitRush from "./assets/icons/gl-hitrush.png";
import glHitMatch from "./assets/icons/gl-hitmatch.svg";
import hitrushFrameRef from "./assets/icons/hitrush-frame-ref.webp";
import hitrushFrameBlue from "./assets/icons/hitrush-frame-blue.webp";
import hitrushFramePink from "./assets/icons/hitrush-frame-pink.webp";
import hitrushNowPlaying from "./assets/icons/hitrush-nowplaying.webp";
import hitrushMenuGold from "./assets/icons/hitrush-menu-gold.webp";
import hitrushMenuBlueThin from "./assets/icons/hitrush-menu-blue-thin.webp";
import hitrushMenuDesc from "./assets/icons/hitrush-menu-desc.webp";
import hitrushMenuBlue from "./assets/icons/hitrush-menu-blue.webp";
import hitrushMenuPink from "./assets/icons/hitrush-menu-pink.webp";
import hitrushMenuStart from "./assets/icons/hitrush-menu-start.webp";
import playingConfirmBtn from "./assets/icons/playing-confirm-btn.webp";
import playingYearCard from "./assets/icons/playing-year-card.webp";
import glPiosenka from "./assets/icons/gl-piosenka.png";
import glPlaylista from "./assets/icons/gl-playlista.png";
import glTurniej from "./assets/icons/gl-turniej.png";
import glStatystyki from "./assets/icons/gl-statystyki.png";
import glMedal from "./assets/icons/gl-medal.png";
import glKolekcja from "./assets/icons/gl-kolekcja.png";
import glKorona from "./assets/icons/gl-korona.png";
import glPrezent from "./assets/icons/gl-prezent.png";
import glKoszyk from "./assets/icons/gl-koszyk.png";
import glOsoba from "./assets/icons/gl-osoba.png";
import glGraj from "./assets/icons/gl-graj.png";
import achOsiagniecia from "./assets/icons/ach-osiagniecia.png";
import ach1Miejsce from "./assets/icons/ach-1miejsce.png";
import ach2Miejsce from "./assets/icons/ach-2miejsce.png";
import ach3Miejsce from "./assets/icons/ach-3miejsce.png";
import achDoOdebrania from "./assets/icons/ach-doodebrania.png";
import achZablokowane from "./assets/icons/ach-zablokowane.png";
import achOdebrane from "./assets/icons/ach-odebrane.png";
import achKupionaKarta from "./assets/icons/ach-kupionakarta.png";
import achAlbum from "./assets/icons/ach-album.png";
import achSeria from "./assets/icons/ach-seria.png";
import achNajszybszy from "./assets/icons/ach-najszybszy.png";
import cardRewers from "./assets/icons/card-rewers-v2.webp";
import cardWinylImg from "./assets/icons/card-winyl.webp";
import cardSrebroImg from "./assets/icons/card-srebro.webp";
import cardZlotoImg from "./assets/icons/card-zlota.webp";
import cardPlatynaImg from "./assets/icons/card-platynowa.webp";
import cardDiamentImg from "./assets/icons/card-diamentowa.webp";
import { DesktopAppView } from "./DesktopShell.jsx";
import { MobileAppView, MobileDailyRewardModal } from "./MobileShell.jsx";
import {
  MobileLobbyView,
  MobileOpenerView,
  MobileYearGuessView,
  MobileYearGuessResultView,
  MobilePlayingView,
  MobilePracticeSetupView,
  MobilePracticeResultView,
  MobileDailyPlaylistHubView,
  MobileDailyPlaylistResultView,
  MobileDailySongView,
  MobileCompetitionHubView,
  MobileTournamentHubView,
  MobileLeagueHubView,
  MobileLeagueScheduleView,
  MobileTournamentMatchResultView,
  MobileLeagueMatchResultView,
  MobileHitRushMenuView,
  MobileHitRushGameView,
  MobileHitRushResultView,
  MobileHitRushLeaderboardView,
  MobileGameOverView,
} from "./MobileGameViews.jsx";
import "./desktop-shell.css";
import "./mobile-shell.css";
import "./mobile-game.css";
import {
  DesktopLobbyView,
  DesktopOpenerView,
  DesktopYearGuessView,
  DesktopYearGuessResultView,
  DesktopPlayingView,
  DesktopPracticeSetupView,
  DesktopPracticeResultView,
  DesktopDailyPlaylistHubView,
  DesktopDailyPlaylistResultView,
  DesktopDailySongView,
  DesktopCompetitionHubView,
  DesktopTournamentHubView,
  DesktopLeagueHubView,
  DesktopLeagueScheduleView,
  DesktopTournamentMatchResultView,
  DesktopLeagueMatchResultView,
  DesktopHitRushMenuView,
  DesktopHitRushGameView,
  DesktopHitRushResultView,
  DesktopHitRushLeaderboardView,
} from "./DesktopGameViews.jsx";
import "./desktop-game.css";

// 👉 PODMIEŃ TO NA SWOJE WŁASNE HASŁO trybu admina
const ADMIN_PASSWORD = "zmien-to-haslo-123";

// Bezpieczna konwersja znacznika czasu z serwera Firestore na milisekundy.
// Zwraca null, jeśli zapis jeszcze nie doszedł do serwera (chwilowy stan
// tylko u klienta, który właśnie zapisał — reszta graczy tego nie widzi).
function toMillis(ts) {
  if (!ts) return null;
  if (typeof ts === "number") return ts;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  return null;
}

const RECENT_ROOM_STORAGE_KEY = "hitster-recent-room-v1";
const RECENT_ROOM_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function readRecentRoom() {
  try {
    const raw = localStorage.getItem(RECENT_ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const now = Date.now();
    if (!parsed?.code || !parsed?.savedAt) {
      localStorage.removeItem(RECENT_ROOM_STORAGE_KEY);
      return null;
    }
    if (now - parsed.savedAt > RECENT_ROOM_MAX_AGE_MS || (parsed.expiresAt && parsed.expiresAt <= now)) {
      localStorage.removeItem(RECENT_ROOM_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem(RECENT_ROOM_STORAGE_KEY);
    return null;
  }
}

const BASE_CATEGORIES = [
  { slug: "najwieksze-hity", label: "Największe Hity" },
  { slug: "polskie", label: "Polskie" },
  { slug: "rock", label: "Rock" },
  { slug: "pop", label: "Pop" },
  { slug: "rap", label: "Rap" },
  { slug: "elektroniczna", label: "Elektroniczna" },
  { slug: "alternatywna", label: "Alternatywna" },
  { slug: "filmowa", label: "Filmowa" },
  { slug: "disco", label: "Disco" },
  { slug: "disco-polo", label: "Disco Polo" },
  { slug: "tymek", label: "Tymek" },
  { slug: "religijne", label: "Religijne" },
];

const CHRISTMAS_CATEGORIES = [
  { slug: "swiateczne", label: "Świąteczne" },
];

// Kategorie utworu są wpisywane ręcznie (panel admina, import CSV) więc mogą
// mieć niespójną wielkość liter/spacje (np. "Tymek" zamiast "tymek") — bez
// tej normalizacji taki utwór milcząco nie pasowałby do żadnego filtra.
function normCategories(categories) {
  return (categories || []).map((c) => (c || "").trim().toLowerCase());
}

const PRACTICE_DECADES = [
  { key: "pre70", label: "Do 1969", from: null, to: 1969 },
  { key: "70s", label: "Lata 70.", from: 1970, to: 1979 },
  { key: "80s", label: "Lata 80.", from: 1980, to: 1989 },
  { key: "90s", label: "Lata 90.", from: 1990, to: 1999 },
  { key: "00s", label: "Lata 00.", from: 2000, to: 2009 },
  { key: "2010plus", label: "2010+", from: 2010, to: null },
];

function songYearNumber(song) {
  const year = Number.parseInt(String(song?.year ?? "").match(/\d{4}/)?.[0] || "", 10);
  return Number.isFinite(year) ? year : null;
}

function matchesPracticeDecades(song, selectedDecades = []) {
  if (!selectedDecades.length || selectedDecades.includes("wszystkie")) return true;
  const year = songYearNumber(song);
  if (!year) return false;
  return PRACTICE_DECADES.some((decade) => {
    if (!selectedDecades.includes(decade.key)) return false;
    if (decade.from !== null && year < decade.from) return false;
    if (decade.to !== null && year > decade.to) return false;
    return true;
  });
}

// Wspólne metadane 5 poziomów rzadkości kart — używane wszędzie, gdzie
// pokazujemy kartę (koniec gry, album, paczki), żeby kolory/etykiety były
// spójne w całej appce. Ikony to tymczasowy placeholder — do podmiany na
// prawdziwe grafiki, gdy będą gotowe.
const RARITY_INFO = {
  winyl: { label: "Winyl", color: "#aab8c4", icon: "⚪" },
  srebrna: { label: "Srebrna Płyta", color: "#dbe6ee", icon: "⚪" },
  zlota: { label: "Złota Płyta", color: "#ffd66b", icon: "🟡" },
  platynowa: { label: "Platynowa Płyta", color: "#c4b5fd", icon: "🟣" },
  diamentowa: { label: "Diamentowa Płyta", color: "#7dffef", icon: "💎" },
};
const RARITY_ORDER = ["winyl", "srebrna", "zlota", "platynowa", "diamentowa"];

// ---------- vinyl / now-playing widget ----------

const Vinyl = memo(function Vinyl({ spinning, revealed, progress = 0 }) {
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);
  return (
    <div className="relative flex flex-col items-center">
      <svg
        width={236}
        height={236}
        className="absolute"
        style={{ top: -8, left: -8, transform: "rotate(-90deg)" }}
      >
        <defs>
          <linearGradient id="vinylGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent2)" />
          </linearGradient>
        </defs>
        <circle cx={118} cy={118} r={radius} stroke="rgba(34,211,197,0.15)" strokeWidth={4} fill="none" />
        <circle
          cx={118}
          cy={118}
          r={radius}
          stroke="url(#vinylGradient)"
          strokeWidth={4}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.2s linear", filter: "drop-shadow(0 0 5px rgba(34,211,197,0.5))" }}
        />
      </svg>
      <div
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: 220,
          height: 220,
          background: "radial-gradient(circle at 35% 30%, #1c2946 0%, #101827 60%, #060a14 100%)",
          boxShadow: "0 20px 45px -15px rgba(0,0,0,0.7), inset 0 0 0 6px #060a14, 0 0 30px -10px var(--accent)",
          animation: spinning ? "spin-record 3.2s linear infinite" : "none",
        }}
      >
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="absolute rounded-full"
            style={{ width: 220 - n * 34, height: 220 - n * 34, border: "1px solid rgba(34,211,197,0.1)" }}
          />
        ))}
        <div
          className="rounded-full flex items-center justify-center text-center px-2"
          style={{ width: 78, height: 78, background: "linear-gradient(135deg, var(--accent), var(--accent2))", color: "#061018" }}
        >
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 15, lineHeight: 1 }}>
            {revealed ? "ODKRYTE" : "?"}
          </span>
        </div>
        <div className="absolute rounded-full" style={{ width: 10, height: 10, background: "#060a14" }} />
      </div>
      <div
        className="absolute"
        style={{
          top: -6,
          right: 6,
          width: 90,
          height: 4,
          background: "linear-gradient(90deg, var(--muted), var(--accent))",
          borderRadius: 4,
          transformOrigin: "right center",
          transform: spinning ? "rotate(-22deg)" : "rotate(-38deg)",
          transition: "transform 0.5s ease",
        }}
      />
    </div>
  );
});

const SlotButton = memo(function SlotButton({ index, chosen, onPick, label }) {
  return (
    <button
      onClick={() => onPick(index)}
      className="slot-btn rounded-lg flex items-center justify-center"
      style={{
        width: 34,
        height: 60,
        background: chosen === index ? "var(--accent)" : "var(--surface2)",
        color: chosen === index ? "#1a1428" : "var(--muted)",
        border: "1px dashed #4a3f6b",
        fontSize: 16,
      }}
      title={label}
    >
      +
    </button>
  );
});

const TimelineCard = memo(function TimelineCard({ year, title, artist, onHold, onRelease, highlight }) {
  const timerRef = useRef(null);
  const start = () => {
    timerRef.current = setTimeout(() => {
      onHold && onHold({ year, title, artist });
    }, 350);
  };
  const cancel = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    onRelease && onRelease();
  };
  return (
    <div
      onMouseDown={start}
      onMouseUp={cancel}
      onMouseLeave={cancel}
      onTouchStart={start}
      onTouchEnd={cancel}
      className="rounded-lg flex flex-col items-center justify-center text-center px-3 select-none"
      style={{
        width: 92,
        height: 60,
        background: highlight ? `${highlight}22` : "var(--surface2)",
        border: `1px solid ${highlight || "#33294f"}`,
        boxShadow: highlight ? `0 0 12px -2px ${highlight}` : undefined,
        cursor: "pointer",
        touchAction: "manipulation",
      }}
    >
      <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: "var(--accent)" }}>{year}</span>
      <span style={{ fontSize: 9, color: "var(--muted)", lineHeight: 1.1, marginTop: 2 }}>
        {artist.length > 14 ? artist.slice(0, 13) + "…" : artist}
      </span>
    </div>
  );
});

const CARD_FRAMES = {
  winyl: cardWinylImg,
  srebrna: cardSrebroImg,
  zlota: cardZlotoImg,
  platynowa: cardPlatynaImg,
  diamentowa: cardDiamentImg,
};

// Karta kolekcjonerska — jeden komponent używany wszędzie (album, odkrywanie
// paczki, podgląd na powiększeniu, ekran końca gry), żeby wygląd był spójny.
// Współrzędne miniaturki/tekstu zmierzone precyzyjnie z siatki na pikselach.
const CollectibleCard = memo(function CollectibleCard({ song, size = 140, onClick }) {
  const rarity = effectiveRarity(song);
  const frame = CARD_FRAMES[rarity] || CARD_FRAMES.winyl;
  const thumbUrl = song.videoId ? `https://img.youtube.com/vi/${song.videoId}/hqdefault.jpg` : null;
  return (
    <div
      onClick={onClick}
      style={{ position: "relative", width: size, aspectRatio: "1024 / 1536", cursor: onClick ? "pointer" : "default", flexShrink: 0 }}
    >
      <img src={frame} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {thumbUrl && (
        <div style={{ position: "absolute", left: "14%", right: "14%", top: "16.2%", height: "44%", borderRadius: "4%", overflow: "hidden", background: "#0a1420" }}>
          <img src={thumbUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: "12%",
          right: "12%",
          top: "62.5%",
          height: "25.5%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: size * 0.11, lineHeight: 1, color: "#dfe9ff", margin: 0 }}>{song.year}</p>
        <p
          style={{
            fontSize: Math.max(6.5, size * 0.032),
            textTransform: "uppercase",
            letterSpacing: 0.5,
            color: "#9fb0c8",
            margin: "2px 0 0",
            width: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {song.artist}
        </p>
        <p
          style={{
            fontSize: Math.max(7, size * 0.037),
            color: "#f4eefc",
            margin: "1px 0 0",
            width: "100%",
            lineHeight: 1.15,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {song.title}
        </p>
      </div>
    </div>
  );
});

const REVEAL_GLOW_COLORS = {
  winyl: null,
  srebrna: "rgba(220,230,240,0.55)",
  zlota: "rgba(255,214,107,0.65)",
  platynowa: "rgba(139,92,246,0.7)",
  diamentowa: "rgba(0,230,195,0.85)",
};

const CardBack = memo(function CardBack({ size = 140, glowColor, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        width: size,
        aspectRatio: "1024 / 1536",
        cursor: onClick ? "pointer" : "default",
        flexShrink: 0,
        filter: glowColor ? `drop-shadow(0 0 20px ${glowColor}) drop-shadow(0 0 36px ${glowColor})` : "none",
      }}
    >
      <img src={cardRewers} alt="" style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
});

const StatBox = memo(function StatBox({ label, value }) {
  return (
    <div className="rounded-lg px-4 py-3 flex-1" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.35)", boxShadow: "0 0 16px rgba(79,214,255,0.15)", minWidth: 110 }}>
      <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: "#4fd6ff" }}>{value}</p>
      <p style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase" }}>{label}</p>
    </div>
  );
});

const CONFETTI_COLORS = ["#00e6c3", "#8b5cf6", "#ff5fc9", "#ffb020", "#39ff9a"];
const Confetti = memo(function Confetti() {
  const pieces = React.useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2.2 + Math.random() * 1.4,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + Math.random() * 6,
      })),
    []
  );
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 99 }}>
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; }
        }
      `}</style>
      {pieces.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            top: 0,
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.6,
            background: p.color,
            animation: `confetti-fall ${p.duration}s ease-in ${p.delay}s forwards`,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
});

const LevelBar = memo(function LevelBar({ level, currentLevelXp, xpForNextLevel, size = "normal" }) {
  const pct = Math.min(100, Math.round((currentLevelXp / xpForNextLevel) * 100));
  const big = size === "big";
  return (
    <div
      className="w-full rounded-xl relative overflow-hidden"
      style={{
        padding: big ? "16px 18px" : "10px 12px",
        background: "linear-gradient(135deg, rgba(0,230,195,0.14), rgba(139,92,246,0.14))",
        border: "1px solid transparent",
        backgroundClip: "padding-box",
        boxShadow: "0 0 0 1px rgba(0,230,195,0.35), 0 0 24px -8px var(--accent), 0 0 40px -14px var(--accent2)",
      }}
    >
      <div className="flex items-center justify-between mb-1">
        <span
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: big ? 30 : 20,
            color: "var(--accent)",
            letterSpacing: 1,
            textShadow: "0 0 8px var(--accent), 0 0 18px rgba(0,230,195,0.5)",
          }}
        >
          POZIOM {level}
        </span>
        <span style={{ fontSize: big ? 12 : 11, color: "var(--muted)" }}>
          {currentLevelXp} / {xpForNextLevel} XP
        </span>
      </div>
      <div className="w-full rounded-full" style={{ height: big ? 12 : 8, background: "#0d0a17", overflow: "hidden", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.5)" }}>
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "linear-gradient(90deg, var(--accent), var(--accent2), var(--accent3))",
            backgroundSize: "200% 100%",
            animation: "bg-drift 3s ease infinite",
            boxShadow: "0 0 10px var(--accent), 0 0 4px var(--accent3)",
            borderRadius: 999,
            transition: "width 0.4s ease",
          }}
        />
      </div>
    </div>
  );
});

// ---------- koło nagrody dnia ----------

const DAILY_WHEEL_ICON = { hitcoin: "🪙", xp: "⭐", doubleXp: "✨", card: "🃏" };

// Rozmiar kawałka na kole jest CELOWO równy dla wszystkich (nie odzwierciedla
// prawdziwych szans z `weight`) — inaczej sam widok koła zdradzałby, że
// niektóre nagrody są bardzo rzadkie. Prawdziwe wagi żyją wyłącznie w
// pickDailyRewardSegment() (dailyWheel.js), całkowicie niezależnie od tego,
// jak koło wygląda.
const DAILY_WHEEL_SEGMENTS_WITH_ANGLES = (() => {
  const angleStep = 360 / DAILY_REWARD_SEGMENTS.length;
  return DAILY_REWARD_SEGMENTS.map((seg, i) => {
    const startAngle = i * angleStep;
    const endAngle = (i + 1) * angleStep;
    return { ...seg, startAngle, endAngle, midAngle: (startAngle + endAngle) / 2 };
  });
})();

const DailyWheel = memo(function DailyWheel({ rotation, spinning }) {
  const gradientStops = DAILY_WHEEL_SEGMENTS_WITH_ANGLES.map((s) => `${s.color} ${s.startAngle}deg ${s.endAngle}deg`).join(", ");
  const size = 260;
  const r = size / 2;
  return (
    <div style={{ position: "relative", width: size, height: size, margin: "0 auto" }}>
      <div
        style={{
          position: "absolute",
          top: -6,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 4,
          fontSize: 30,
          color: "var(--gold)",
          filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.7))",
        }}
      >
        ▼
      </div>
      <div
        style={{
          position: "absolute",
          inset: -10,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(245,196,81,0.4), transparent 70%)",
          filter: "blur(14px)",
          zIndex: 0,
        }}
      />
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "50%",
          position: "relative",
          background: `conic-gradient(${gradientStops})`,
          border: "5px solid #1a1428",
          boxShadow: "0 0 0 3px rgba(245,196,81,0.6), 0 0 40px rgba(245,196,81,0.4), inset 0 0 24px rgba(0,0,0,0.45)",
          transform: `rotate(${rotation}deg)`,
          transition: spinning ? "transform 4.2s cubic-bezier(0.12, 0.85, 0.15, 1)" : "none",
          zIndex: 1,
        }}
      >
        {DAILY_WHEEL_SEGMENTS_WITH_ANGLES.map((s) => {
          const rad = (s.midAngle - 90) * (Math.PI / 180);
          const iconR = r * 0.68;
          const x = r + iconR * Math.cos(rad);
          const y = r + iconR * Math.sin(rad);
          return (
            <div
              key={s.id}
              style={{
                position: "absolute",
                left: x,
                top: y,
                transform: "translate(-50%, -50%)",
                fontSize: 18,
                filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))",
                pointerEvents: "none",
              }}
            >
              {DAILY_WHEEL_ICON[s.type]}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "#0c0c1c",
          border: "3px solid var(--gold)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 24,
          zIndex: 2,
          boxShadow: "0 0 16px rgba(245,196,81,0.6)",
        }}
      >
        🎁
      </div>
    </div>
  );
});

// ---------- main app ----------

const guestId = getOrCreatePlayerId();

const RARITY_LABELS = {
  winyl: "WINYL",
  srebrna: "SREBRNA",
  zlota: "ZŁOTA",
  platynowa: "PLATYNOWA",
  diamentowa: "DIAMENTOWA",
};

function GlobalSessionUx({
  playbackUx,
  sharedBoughtNotice,
  boughtCardReveal,
  boughtCardRevealed,
  onRevealBoughtCard,
  onCloseBoughtCard,
  cardSize = 190,
}) {
  const showPlayback = playbackUx && !["idle", "ready"].includes(playbackUx.status);
  const rarity = boughtCardReveal ? effectiveRarity(boughtCardReveal) : "winyl";

  return (
    <>
      {showPlayback && (
        <div className={`global-playback-ux ${playbackUx.status}`} role="status" aria-live="polite">
          <div className="global-playback-eq" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </div>
          <div className="global-playback-copy">
            <strong>
              {playbackUx.status === "retrying"
                ? "PROBLEM Z ODTWARZANIEM · PRÓBA 2/2"
                : playbackUx.status === "replacing"
                  ? "UTWÓR NIEDOSTĘPNY · LOSUJEMY INNY"
                  : "ŁADOWANIE UTWORU..."}
            </strong>
            <span>
              {playbackUx.status === "retrying"
                ? "Pierwsza próba się nie udała. Sprawdzamy link jeszcze raz."
                : playbackUx.status === "replacing"
                  ? "Link został zgłoszony do panelu admina. Za moment pojawi się nowy utwór."
                  : "Przygotowujemy odtwarzanie."}
            </span>
          </div>
        </div>
      )}

      {sharedBoughtNotice && (
        <div className="global-purchase-toast" role="status" aria-live="polite">
          <img src={achKupionaKarta} alt="" />
          <div>
            <strong>{sharedBoughtNotice.name || "Gracz"} KUPIŁ(A) KARTĘ</strong>
            <span>Wydał(a) 3 tokeny i dodał(a) kartę do swojej osi.</span>
          </div>
        </div>
      )}

      {boughtCardReveal && (
        <div
          className="token-card-reveal-backdrop"
          onClick={() => {
            if (boughtCardRevealed) onCloseBoughtCard?.();
          }}
        >
          <div className={`token-card-reveal-panel rarity-${rarity}`} onClick={(e) => e.stopPropagation()}>
            {!boughtCardRevealed ? (
              <>
                <span className="token-card-reveal-kicker">KARTA KUPIONA · 3 TOKENY</span>
                <h2>ODKRYJ SWOJĄ KARTĘ</h2>
                <p>Kliknij rewers, żeby sprawdzić, co trafiło na Twoją oś czasu.</p>
                <button type="button" className="token-card-back-button" onClick={onRevealBoughtCard}>
                  <CardBack size={cardSize} />
                  <span>KLIKNIJ, ABY ODKRYĆ</span>
                </button>
              </>
            ) : (
              <>
                <span className="token-card-reveal-kicker">KUPIONA KARTA</span>
                <h2>{RARITY_LABELS[rarity] || "KARTA"}</h2>
                <div className="token-card-reveal-card">
                  <CollectibleCard song={boughtCardReveal} size={cardSize} />
                </div>
                <p className="token-card-reveal-added">Karta została dodana do Twojej osi czasu.</p>
                <button type="button" className="token-card-reveal-done" onClick={onCloseBoughtCard}>GOTOWE</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function DuelChallengeModal({ challenge, busy, onAccept, onDecline }) {
  if (!challenge) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wyzwanie 1 na 1"
      style={{ position: "fixed", inset: 0, zIndex: 260, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(1,2,10,0.82)", backdropFilter: "blur(8px)" }}
    >
      <div style={{ width: "min(100%, 360px)", padding: 22, borderRadius: 22, textAlign: "center", background: "linear-gradient(160deg,#0d1028,#070817)", border: "1px solid rgba(76,226,255,.28)", boxShadow: "0 24px 70px rgba(0,0,0,.55),0 0 30px rgba(160,80,255,.12)" }}>
        <div style={{ width: 58, height: 58, margin: "0 auto 10px", borderRadius: 18, display: "grid", placeItems: "center", fontSize: 30, background: "linear-gradient(135deg,rgba(255,83,201,.18),rgba(68,216,255,.14))", border: "1px solid rgba(255,101,211,.24)" }}>⚔️</div>
        <div style={{ color: "#7cecff", fontFamily: "'Space Mono', monospace", fontSize: 10, letterSpacing: ".12em" }}>WYZWANIE 1V1</div>
        <h2 style={{ margin: "7px 0 6px", color: "#fff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, lineHeight: 1 }}>{challenge.fromName || "Gracz"} WYZYWA CIĘ!</h2>
        <p style={{ margin: "0 0 16px", color: "#9a92a7", fontSize: 13, lineHeight: 1.45 }}>Przyjmij wyzwanie, a utworzymy wspólny pokój 1 na 1.</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
          <button type="button" onClick={onDecline} disabled={busy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(255,92,130,.25)", background: "rgba(255,66,110,.07)", color: "#ff7b99", fontWeight: 800 }}>ODRZUĆ</button>
          <button type="button" onClick={onAccept} disabled={busy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(73,232,174,.3)", background: "linear-gradient(100deg,#36e6a0,#4edaff)", color: "#061713", fontWeight: 900 }}>{busy ? "ŁĄCZENIE…" : "PRZYJMIJ"}</button>
        </div>
      </div>
    </div>
  );
}

function RoomInviteModal({ invite, busy, onAccept, onDecline }) {
  if (!invite) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zaproszenie do pokoju"
      style={{ position: "fixed", inset: 0, zIndex: 259, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(1,2,10,0.82)", backdropFilter: "blur(8px)" }}
    >
      <div style={{ width: "min(100%, 370px)", padding: 22, borderRadius: 22, textAlign: "center", background: "linear-gradient(160deg,#0d1028,#070817)", border: "1px solid rgba(73,232,174,.28)", boxShadow: "0 24px 70px rgba(0,0,0,.55),0 0 30px rgba(73,232,174,.10)" }}>
        <div style={{ width: 58, height: 58, margin: "0 auto 10px", borderRadius: 18, display: "grid", placeItems: "center", fontSize: 29, background: "linear-gradient(135deg,rgba(73,232,174,.16),rgba(68,216,255,.13))", border: "1px solid rgba(73,232,174,.25)" }}>🎮</div>
        <div style={{ color: "#65f0c2", fontFamily: "'Space Mono', monospace", fontSize: 10, letterSpacing: ".12em" }}>ZAPROSZENIE DO GRY</div>
        <h2 style={{ margin: "7px 0 6px", color: "#fff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 29, lineHeight: 1 }}>{invite.fromName || "Gracz"} ZAPRASZA CIĘ!</h2>
        <p style={{ margin: "0 0 7px", color: "#9a92a7", fontSize: 13, lineHeight: 1.45 }}>Dołącz do zwykłego pokoju i zagraj ze znajomymi.</p>
        <div style={{ margin: "0 auto 17px", width: "fit-content", minWidth: 112, padding: "8px 14px", borderRadius: 12, color: "#fff", fontFamily: "'Space Mono', monospace", fontSize: 22, fontWeight: 900, letterSpacing: ".15em", background: "rgba(84,226,255,.08)", border: "1px solid rgba(84,226,255,.22)" }}>{invite.roomCode || "----"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
          <button type="button" onClick={onDecline} disabled={busy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(255,92,130,.25)", background: "rgba(255,66,110,.07)", color: "#ff7b99", fontWeight: 800 }}>ODRZUĆ</button>
          <button type="button" onClick={onAccept} disabled={busy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(73,232,174,.3)", background: "linear-gradient(100deg,#36e6a0,#4edaff)", color: "#061713", fontWeight: 900 }}>{busy ? "DOŁĄCZANIE…" : "DOŁĄCZ"}</button>
        </div>
      </div>
    </div>
  );
}

function TournamentNoticePopup({ notice, onClose, onOpen }) {
  if (!notice) return null;
  const urgent = notice.kind === "hour";
  const isLeague = !!notice.leagueId;
  return (
    <div role="dialog" aria-modal="true" aria-label="Powiadomienie turniejowe" onClick={onClose} style={{ position:"fixed", inset:0, zIndex:262, display:"flex", alignItems:"center", justifyContent:"center", padding:22, background:"rgba(1,2,10,.82)", backdropFilter:"blur(9px)" }}>
      <div onClick={(e)=>e.stopPropagation()} style={{ width:"min(100%,390px)", padding:22, borderRadius:24, textAlign:"center", background:"linear-gradient(160deg,#17121f,#090914 72%,#080811)", border:`1px solid ${urgent ? "rgba(255,104,112,.42)" : "rgba(245,196,81,.38)"}`, boxShadow:`0 26px 80px rgba(0,0,0,.62),0 0 40px ${urgent ? "rgba(255,80,100,.16)" : "rgba(245,196,81,.14)"}` }}>
        <div style={{ width:64, height:64, margin:"0 auto 12px", borderRadius:20, display:"grid", placeItems:"center", fontSize:31, background:urgent ? "rgba(255,70,90,.12)" : "rgba(245,196,81,.12)", border:`1px solid ${urgent ? "rgba(255,100,120,.28)" : "rgba(245,196,81,.28)"}` }}>🏆</div>
        <div style={{ color:urgent ? "#ff8f9d" : "#f5c451", fontFamily:"'Space Mono', monospace", fontSize:10, letterSpacing:".14em" }}>{isLeague ? "LIGA" : "TURNIEJ PREMIUM"}</div>
        <h2 style={{ margin:"8px 0 7px", color:"#fff", fontFamily:"'Bebas Neue', sans-serif", fontSize:31, lineHeight:1 }}>{notice.title || "TURNIEJ"}</h2>
        <p style={{ margin:"0 0 17px", color:"#a59dab", fontSize:13, lineHeight:1.5 }}>{notice.body || "Sprawdź aktualny stan turnieju."}</p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:9 }}>
          <button type="button" onClick={onClose} style={{ minHeight:48, borderRadius:13, border:"1px solid rgba(255,255,255,.10)", background:"rgba(255,255,255,.03)", color:"#b8afc2", fontWeight:850 }}>PÓŹNIEJ</button>
          <button type="button" onClick={() => { onClose?.(); onOpen?.(); }} style={{ minHeight:48, borderRadius:13, border:"1px solid rgba(245,196,81,.35)", background:"linear-gradient(100deg,#f5c451,#ff8fd9)", color:"#241407", fontWeight:950 }}>{isLeague ? "OTWÓRZ LIGĘ" : "OTWÓRZ TURNIEJ"}</button>
        </div>
      </div>
    </div>
  );
}

function RewardNoticePopup({ notice, onClose, onClaim, claimBusy = false, claimError = "" }) {
  if (!notice) return null;
  const isSeason = notice.source === "season" && Number(notice.seasonNumber || 0) >= 1;
  const medal = notice.place === 1 ? "🥇" : notice.place === 2 ? "🥈" : notice.place === 3 ? "🥉" : isSeason ? "🏆" : "🎁";

  if (isSeason) {
    const hasPlacementBonus = Number(notice.placementXp || 0) > 0 || Number(notice.placementHitcoin || 0) > 0;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Podsumowanie Sezonu ${notice.seasonNumber}`}
        onClick={onClose}
        style={{ position: "fixed", inset: 0, zIndex: 260, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(1,2,10,0.84)", backdropFilter: "blur(9px)" }}
      >
        <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 410px)", maxHeight: "min(88vh, 650px)", overflowY: "auto", padding: 22, borderRadius: 24, textAlign: "center", background: "linear-gradient(165deg,#171126,#0a0918 68%,#080915)", border: "1px solid rgba(245,196,81,.32)", boxShadow: "0 26px 80px rgba(0,0,0,.62),0 0 42px rgba(245,196,81,.12)" }}>
          <div style={{ width: 64, height: 64, margin: "0 auto 11px", borderRadius: 19, display: "grid", placeItems: "center", fontSize: 32, background: "linear-gradient(135deg,rgba(245,196,81,.19),rgba(125,255,239,.10))", border: "1px solid rgba(245,196,81,.34)" }}>{medal}</div>
          <div style={{ color: "#f5c451", fontFamily: "'Space Mono', monospace", fontSize: 10, letterSpacing: ".13em" }}>SEZON {notice.seasonNumber} ZAKOŃCZONY</div>
          <h2 style={{ margin: "7px 0 4px", color: "#fff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, lineHeight: 1 }}>GRATULACJE!</h2>
          <p style={{ margin: "0 0 14px", color: "#a49cad", fontSize: 13, lineHeight: 1.45 }}>Twój wynik sezonu został rozliczony, a nagroda dodana do konta.</p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 12 }}>
            <div style={{ padding: "11px 10px", borderRadius: 14, background: "rgba(255,255,255,.025)", border: "1px solid rgba(255,255,255,.07)" }}>
              <span style={{ display: "block", color: "#81798d", fontSize: 9, fontWeight: 800, letterSpacing: ".09em" }}>RANGA</span>
              <strong style={{ display: "block", marginTop: 4, color: notice.tierKey === "diamond" ? "#7dffef" : notice.tierKey === "platinum" ? "#c4b5fd" : notice.tierKey === "gold" ? "#f5c451" : notice.tierKey === "silver" ? "#dbe6ee" : notice.tierKey === "bronze" ? "#c98a5a" : "#b6afbe", fontFamily: "'Bebas Neue', sans-serif", fontSize: 21 }}>{notice.seasonRank || "Bez rangi"}</strong>
            </div>
            <div style={{ padding: "11px 10px", borderRadius: 14, background: "rgba(255,255,255,.025)", border: "1px solid rgba(255,255,255,.07)" }}>
              <span style={{ display: "block", color: "#81798d", fontSize: 9, fontWeight: 800, letterSpacing: ".09em" }}>MIEJSCE</span>
              <strong style={{ display: "block", marginTop: 4, color: "#67e8ff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 21 }}>#{notice.place || "—"}</strong>
            </div>
          </div>

          <div style={{ display: "grid", gap: 8, marginBottom: 13, textAlign: "left" }}>
            {(Number(notice.rankXp || 0) > 0 || Number(notice.rankHitcoin || 0) > 0) && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "center", padding: "11px 12px", borderRadius: 13, background: "rgba(79,214,255,.055)", border: "1px solid rgba(79,214,255,.16)" }}>
                <div><span style={{ display: "block", color: "#fff", fontWeight: 850, fontSize: 12 }}>Nagroda za rangę</span><small style={{ color: "#8f879b", fontSize: 10 }}>{notice.seasonRank || "Aktywność sezonowa"}</small></div>
                <strong style={{ color: "#dffaff", fontFamily: "'Space Mono', monospace", fontSize: 11 }}>+{notice.rankXp || 0} XP · +{notice.rankHitcoin || 0} HC</strong>
              </div>
            )}
            {hasPlacementBonus && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "center", padding: "11px 12px", borderRadius: 13, background: "rgba(245,196,81,.065)", border: "1px solid rgba(245,196,81,.19)" }}>
                <div><span style={{ display: "block", color: "#fff", fontWeight: 850, fontSize: 12 }}>Bonus za TOP {notice.place}</span><small style={{ color: "#9f9270", fontSize: 10 }}>Dodatkowa nagroda za miejsce w rankingu</small></div>
                <strong style={{ color: "#ffe59a", fontFamily: "'Space Mono', monospace", fontSize: 11 }}>+{notice.placementXp || 0} XP · +{notice.placementHitcoin || 0} HC</strong>
              </div>
            )}
          </div>

          <div style={{ marginBottom: 17, padding: "13px", borderRadius: 15, background: "linear-gradient(100deg,rgba(245,196,81,.10),rgba(255,95,201,.07))", border: "1px solid rgba(245,196,81,.23)" }}>
            <span style={{ display: "block", color: "#9e95a9", fontSize: 9, fontWeight: 850, letterSpacing: ".10em" }}>ŁĄCZNA NAGRODA</span>
            <strong style={{ display: "block", marginTop: 5, color: "#fff", fontFamily: "'Space Mono', monospace", fontSize: 14 }}>+{notice.xp || 0} XP · +{notice.hitcoin || 0} HITCOIN</strong>
          </div>

          <button type="button" onClick={onClose} style={{ width: "100%", minHeight: 49, borderRadius: 13, border: "1px solid rgba(245,196,81,.3)", background: "linear-gradient(100deg,#f5c451,#ff8fd9)", color: "#241407", fontWeight: 900, fontFamily: "'Bebas Neue', sans-serif", fontSize: 17, letterSpacing: ".04em" }}>ODBIERZ I GRAJ DALEJ</button>
        </div>
      </div>
    );
  }

  const claimable = !!(notice.claimRequired && notice.claimId);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={claimable ? "Nagroda do odebrania" : "Odebrana nagroda"}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 260, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(1,2,10,0.82)", backdropFilter: "blur(8px)" }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 390px)", padding: 22, borderRadius: 22, textAlign: "center", background: "linear-gradient(160deg,#181228,#0c0817)", border: "1px solid rgba(245,196,81,.3)", boxShadow: "0 24px 70px rgba(0,0,0,.55),0 0 30px rgba(245,196,81,.12)" }}>
        <div style={{ width: 58, height: 58, margin: "0 auto 10px", borderRadius: 18, display: "grid", placeItems: "center", fontSize: 29, background: "linear-gradient(135deg,rgba(245,196,81,.18),rgba(255,95,201,.13))", border: "1px solid rgba(245,196,81,.3)" }}>{medal}</div>
        <div style={{ color: "#f5c451", fontFamily: "'Space Mono', monospace", fontSize: 10, letterSpacing: ".12em" }}>{claimable ? "NAGRODA TYGODNIOWA · DO ODEBRANIA" : "NAGRODA ODEBRANA"}</div>
        <h2 style={{ margin: "7px 0 6px", color: "#fff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, lineHeight: 1.1 }}>
          {notice.place ? `${notice.place}. MIEJSCE` : "GRATULACJE!"}
        </h2>
        <p style={{ margin: "0 0 15px", color: "#9a92a7", fontSize: 13, lineHeight: 1.45 }}>{notice.label || "Zdobyłeś nagrodę."}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: claimable ? 11 : 18, flexWrap: "wrap" }}>
          {notice.xp > 0 && (
            <div style={{ padding: "9px 16px", borderRadius: 12, color: "#fff", fontFamily: "'Space Mono', monospace", fontWeight: 900, background: "rgba(79,214,255,.09)", border: "1px solid rgba(79,214,255,.25)" }}>+{notice.xp} XP</div>
          )}
          {notice.hitcoin > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 12, color: "#fff", fontFamily: "'Space Mono', monospace", fontWeight: 900, background: "rgba(245,196,81,.09)", border: "1px solid rgba(245,196,81,.25)" }}>+{notice.hitcoin} <img src={iconHitcoin} alt="HITCOIN" style={{ width: 18, height: 18, objectFit: "contain" }} /></div>
          )}
        </div>
        {claimable ? <p style={{ margin: "0 0 15px", color: "#81798d", fontSize: 11, lineHeight: 1.45 }}>Nagroda zostanie dodana do konta dopiero po kliknięciu przycisku poniżej.</p> : null}
        {claimError ? <div style={{ marginBottom: 11, padding: "8px 10px", borderRadius: 10, color: "#ff91a8", fontSize: 11, background: "rgba(255,70,105,.08)", border: "1px solid rgba(255,70,105,.18)" }}>{claimError}</div> : null}
        {claimable ? (
          <div style={{ display: "grid", gridTemplateColumns: "0.72fr 1.28fr", gap: 9 }}>
            <button type="button" onClick={onClose} disabled={claimBusy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(255,255,255,.10)", background: "rgba(255,255,255,.035)", color: "#aaa2b5", fontWeight: 850 }}>PÓŹNIEJ</button>
            <button type="button" onClick={onClaim} disabled={claimBusy} style={{ minHeight: 48, borderRadius: 13, border: "1px solid rgba(245,196,81,.3)", background: "linear-gradient(100deg,#f5c451,#ff8fd9)", color: "#241407", fontWeight: 900, fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: ".04em", opacity: claimBusy ? .65 : 1 }}>{claimBusy ? "ODBIERAM…" : "ODBIERZ NAGRODĘ"}</button>
          </div>
        ) : (
          <button type="button" onClick={onClose} style={{ width: "100%", minHeight: 48, borderRadius: 13, border: "1px solid rgba(245,196,81,.3)", background: "linear-gradient(100deg,#f5c451,#ff8fd9)", color: "#241407", fontWeight: 900, fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: ".04em" }}>SUPER!</button>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ANIMOWANE PODSUMOWANIE PO GRZE — poziom → XP → HITCOIN → karta
// ============================================================
// Odgrywa zdobyte nagrody krok po kroku (pasek poziomu realnie się
// wypełnia i "przelewa" przy awansie, licznik HITCOIN tyka, karta
// wjeżdża na końcu). Pierwsze dotknięcie przewija do stanu końcowego,
// drugie zamyka — dokładnie tak jak w większości gier mobilnych.
function GameEndRevealPopup({ data, onClose, levelFromXp }) {
  const xpItems = data?.xpItems || [];
  const hitcoinItems = data?.hitcoinItems || [];
  const card = data?.card || null;
  const meta = data?.meta || {};
  const oldXp = data?.oldXp || 0;
  const totalSteps = xpItems.length + hitcoinItems.length + (card ? 1 : 0);
  const [revealed, setRevealed] = useState(0);
  const timerRef = useRef(null);
  const prevLevelRef = useRef(null);
  const [flashLevel, setFlashLevel] = useState(false);

  const settled = revealed >= totalSteps;
  const shownXpCount = Math.min(revealed, xpItems.length);
  const shownHcCount = Math.max(0, Math.min(revealed - xpItems.length, hitcoinItems.length));
  const cardShown = !!card && revealed >= xpItems.length + hitcoinItems.length + 1;
  const xpSoFar = xpItems.slice(0, shownXpCount).reduce((sum, item) => sum + item.amount, 0);
  const hcSoFar = hitcoinItems.slice(0, shownHcCount).reduce((sum, item) => sum + item.amount, 0);
  const xpTotal = xpItems.reduce((sum, item) => sum + item.amount, 0);
  const hitcoinTotal = Number(data?.hitcoinTotal || hitcoinItems.reduce((sum, item) => sum + item.amount, 0));
  const currentXp = oldXp + xpSoFar;
  const lv = levelFromXp(currentXp);
  const barPct = lv.xpForNextLevel ? Math.min(100, Math.round((lv.currentLevelXp / lv.xpForNextLevel) * 100)) : 100;

  useEffect(() => {
    setRevealed(0);
    prevLevelRef.current = null;
    setFlashLevel(false);
  }, [data]);

  useEffect(() => {
    if (!data || settled) return undefined;
    const isCardStep = !!card && revealed === xpItems.length + hitcoinItems.length;
    const delay = isCardStep ? 420 : 560;
    timerRef.current = setTimeout(() => setRevealed((value) => Math.min(totalSteps, value + 1)), delay);
    return () => clearTimeout(timerRef.current);
  }, [data, revealed, settled, xpItems.length, hitcoinItems.length, card, totalSteps]);

  useEffect(() => {
    if (!data) return undefined;
    if (prevLevelRef.current === null) {
      prevLevelRef.current = lv.level;
      return undefined;
    }
    if (lv.level > prevLevelRef.current) {
      setFlashLevel(true);
      prevLevelRef.current = lv.level;
      const timeout = setTimeout(() => setFlashLevel(false), 900);
      return () => clearTimeout(timeout);
    }
    prevLevelRef.current = lv.level;
    return undefined;
  }, [data, lv.level]);

  if (!data) return null;

  const handleSkipOrClose = () => {
    if (!settled) {
      clearTimeout(timerRef.current);
      setRevealed(totalSteps);
      return;
    }
    onClose();
  };

  const phaseLabel = !settled
    ? shownXpCount < xpItems.length
      ? 'NALICZAM XP'
      : shownHcCount < hitcoinItems.length
        ? 'NALICZAM HITCOIN'
        : card && !cardShown
          ? 'ODBIERASZ KARTĘ'
          : 'PODLICZAM WYNIK'
    : 'PODSUMOWANIE GOTOWE';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Podsumowanie gry"
      className="game-end-reveal-backdrop"
      onClick={handleSkipOrClose}
    >
      <div className="game-end-reveal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="game-end-reveal-glow game-end-reveal-glow-cyan" />
        <div className="game-end-reveal-glow game-end-reveal-glow-pink" />
        <div className="game-end-reveal-scan" />

        <header className="game-end-reveal-header">
          <div className={`game-end-reveal-place ${meta.won ? 'winner' : ''}`}>
            <Trophy size={25} />
            <strong>{meta.place ? `#${meta.place}` : '★'}</strong>
          </div>
          <div>
            <span>HITSTERIADA · KONIEC GRY</span>
            <h2>{meta.won ? 'ZWYCIĘSTWO!' : meta.place ? `${meta.place}. MIEJSCE` : 'PODSUMOWANIE'}</h2>
            {meta.playerCount ? <p>{meta.playerCount} graczy · {phaseLabel}</p> : <p>{phaseLabel}</p>}
          </div>
        </header>

        <div className="game-end-reveal-stats">
          <div><Crown size={16} /><span>WYNIK</span><strong>{meta.scoreValue ?? 0}</strong><small>{meta.scoreUnit || 'kart'}</small></div>
          <div><Music4 size={16} /><span>ZGADNIĘTE</span><strong>{meta.guessesCorrect || 0}</strong><small>utworów</small></div>
          <div><Flame size={16} /><span>SERIA</span><strong>{meta.bestStreak || 0}</strong><small>best</small></div>
          <div><BarChart3 size={16} /><span>ŚR. CZAS</span><strong>{meta.avgDecisionMs ? (meta.avgDecisionMs / 1000).toFixed(1) : '—'}</strong><small>{meta.avgDecisionMs ? 'sek.' : 'brak'}</small></div>
        </div>

        <section className={`game-end-reveal-level ${flashLevel ? 'level-up' : ''}`}>
          <div className="game-end-reveal-level-badge">
            <span>LVL</span>
            <strong>{lv.level}</strong>
          </div>
          <div className="game-end-reveal-level-copy">
            <div><span>POSTĘP POZIOMU</span><b>{lv.currentLevelXp} / {lv.xpForNextLevel || 'MAX'} XP</b></div>
            <div className="game-end-reveal-progress"><i style={{ width: `${barPct}%` }} /></div>
          </div>
          {flashLevel ? <div className="game-end-reveal-levelup-label">LEVEL UP!</div> : null}
        </section>

        <div className="game-end-reveal-reward-totals">
          <div className={`xp ${shownXpCount ? 'active' : ''}`}>
            <span>ZDOBYTE XP</span>
            <strong>+{xpSoFar}</strong>
            <small>łącznie +{xpTotal}</small>
          </div>
          <div className={`hitcoin ${shownHcCount ? 'active' : ''}`}>
            <span><img src={iconHitcoin} alt="" /> HITCOIN</span>
            <strong>+{hcSoFar}</strong>
            <small>łącznie +{hitcoinTotal}</small>
          </div>
        </div>

        {(shownXpCount > 0 || shownHcCount > 0) ? (
          <div className="game-end-reveal-breakdown">
            {xpItems.slice(0, shownXpCount).map((item, index) => (
              <div className="xp" key={`xp-${index}`}>
                <span className="game-end-reveal-breakdown-label">{item.label}</span>
                <b>+{item.amount} XP</b>
              </div>
            ))}
            {hitcoinItems.slice(0, shownHcCount).map((item, index) => (
              <div className="hitcoin" key={`hc-${index}`}>
                <span className="game-end-reveal-breakdown-label">{item.label}</span>
                <b className="with-icon">+{item.amount} <img src={iconHitcoin} alt="" /></b>
              </div>
            ))}
          </div>
        ) : null}

        {card && cardShown ? (
          <div className={`game-end-reveal-carddrop ${card.isDuplicate ? 'duplicate' : ''}`}>
            <div className="game-end-reveal-card-label"><Sparkles size={15} /><span>{card.isDuplicate ? 'DUPLIKAT W KOLEKCJI' : 'NOWA KARTA!'}</span></div>
            <div className="game-end-reveal-card-art"><CollectibleCard song={card.song} size={100} /></div>
            <div className="game-end-reveal-card-copy">
              <strong>{card.song?.artist}</strong>
              <span>{card.song?.title}</span>
            </div>
          </div>
        ) : null}

        <button type="button" className={`game-end-reveal-action ${settled ? 'ready' : ''}`} onClick={handleSkipOrClose}>
          {settled ? 'PRZEJDŹ DO PEŁNEGO PODSUMOWANIA' : 'POMIŃ ANIMACJĘ'}
          <ChevronRight size={18} />
        </button>
        <p className="game-end-reveal-hint">{settled ? 'Wyniki i nagrody zostaną na ekranie końcowym.' : 'Możesz pominąć animację bez utraty nagród.'}</p>
      </div>
    </div>
  );
}

// Zapisy do Firestore czasem padają z powodu wygasłego tokenu logowania —
// najczęściej gdy telefon miał zablokowany ekran / kartę w tle przez dłuższy
// czas, i przeglądarka nie zdążyła odświeżyć sesji w tle, zanim gracz wrócił
// i coś kliknął. Zamiast od razu pokazywać techniczny błąd (i zawieszać
// rundę, bo czekamy na odpowiedź która nigdy nie doszła), próbujemy raz
// wymusić świeży token i ponowić zapis — to naprawia się samo w zdecydowanej
// większości takich przypadków, bez potrzeby ręcznego przelogowania.
function isLikelyAuthTokenError(e) {
  const msg = String(e?.message || e?.code || "").toLowerCase();
  return msg.includes("permission") || msg.includes("unauthenticated") || msg.includes("insufficient");
}

async function withAuthRetry(fn) {
  try {
    return await fn();
  } catch (e) {
    if (!isLikelyAuthTokenError(e) || !auth.currentUser) throw e;
    try {
      await auth.currentUser.getIdToken(true); // wymuś świeży token, pomijając cache
    } catch (refreshError) {
      throw e; // token faktycznie nieważny (naprawdę wylogowany) — oddajemy oryginalny błąd
    }
    return await fn(); // druga, ostatnia próba na świeżym tokenie
  }
}

export default function App() {
  const [christmasLive, setChristmasLive] = useState(() => Date.now() >= premiere);
  useEffect(() => {
    if (christmasLive) return;
    let timer;
    function check() {
      clearTimeout(timer);
      const remaining = premiere - Date.now();
      if (remaining <= 0) setChristmasLive(true);
      else timer = setTimeout(check, Math.min(remaining, 86400000));
    }
    check();
    document.addEventListener("visibilitychange", check);
    return () => {clearTimeout(timer); document.removeEventListener("visibilitychange", check);};
  }, [christmasLive]);
  const CATEGORIES = christmasLive ? [...BASE_CATEGORIES, ...CHRISTMAS_CATEGORIES] : BASE_CATEGORIES;
  const ADMIN_ONLY_CATEGORIES = christmasLive ? [] : CHRISTMAS_CATEGORIES;
  const [screen, setScreen] = useState("home"); // home | lobby | playing | roundResult | gameover
  const [hitMatchPlaying, setHitMatchPlaying] = useState(false);
  const [name, setName] = useState(localStorage.getItem("hitster-player-name") || "");
  const [joinCode, setJoinCode] = useState("");
  const [roomId, setRoomId] = useState(null);
  const [room, setRoom] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const [viewportWidth, setViewportWidth] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 1600));

  const [target, setTarget] = useState(10);
  const [selectedCategories, setSelectedCategories] = useState(["wszystkie"]);
  const [practiceTarget, setPracticeTarget] = useState(15);
  const [practiceVariant, setPracticeVariant] = useState("classic"); // classic | yearGuess
  const [practiceFilterMode, setPracticeFilterMode] = useState("categories"); // categories | decades
  const [selectedPracticeDecades, setSelectedPracticeDecades] = useState(["wszystkie"]);

  const [chosenSlot, setChosenSlot] = useState(null);
  const [heldCard, setHeldCard] = useState(null);
  const [boughtCardReveal, setBoughtCardReveal] = useState(null);
  const [boughtCardRevealed, setBoughtCardRevealed] = useState(false);
  const [sharedBoughtNotice, setSharedBoughtNotice] = useState(null);
  const [playbackUx, setPlaybackUx] = useState({ status: "idle", mode: null, cardId: null });
  const [viewedPlayerId, setViewedPlayerId] = useState(null);
  const [showOnlyMyPlaylist, setShowOnlyMyPlaylist] = useState(false);
  const clearHeldCard = useCallback(() => setHeldCard(null), []);
  const [showChat, setShowChat] = useState(false);
  const [chatSeenCount, setChatSeenCount] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playElapsed, setPlayElapsed] = useState(0); // seconds played in current listen session (0-25)
  const [decisionLeft, setDecisionLeft] = useState(60); // seconds left of the 60s total decision timer
  const [guessArtist, setGuessArtist] = useState("");
  const [guessTitle, setGuessTitle] = useState("");
  const iframeRef = useRef(null);
  const playIntervalRef = useRef(null);
  const decisionIntervalRef = useRef(null);

  const PLAY_CAP_SECONDS = 25;
  const DECISION_SECONDS = 60;
  const BUY_CARD_TOKENS = 3;
  const SWAP_SONG_TOKENS = 1;
  const VOTING_SECONDS = 20;

  const [user, setUser] = useState(null);
  const [recentRoom, setRecentRoom] = useState(() => readRecentRoom());
  const [authUser, setAuthUser] = useState(null); // surowa sesja Firebase Auth (realna LUB anonimowa) — do playerId/zapisów; `user` zostaje `null` dla gości, dokładnie jak dotąd

  const rememberRecentRoom = useCallback((code, mode = "POKÓJ", expiresAt = null) => {
    if (!code || !user?.uid) return;
    const next = { code: String(code).toUpperCase(), mode, uid: user.uid, savedAt: Date.now(), expiresAt: expiresAt || null };
    try { localStorage.setItem(RECENT_ROOM_STORAGE_KEY, JSON.stringify(next)); } catch {}
    setRecentRoom(next);
  }, [user?.uid]);

  const forgetRecentRoom = useCallback((code = null) => {
    setRecentRoom((current) => {
      if (code && current?.code && current.code !== code) return current;
      try { localStorage.removeItem(RECENT_ROOM_STORAGE_KEY); } catch {}
      return null;
    });
  }, []);

  useEffect(() => {
    if (recentRoom?.uid && user?.uid && recentRoom.uid !== user.uid) forgetRecentRoom();
  }, [user?.uid, recentRoom?.uid, forgetRecentRoom]);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // login | register
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState(null);
  const [totalSongCount, setTotalSongCount] = useState(null);
  const [h2hOpponents, setH2hOpponents] = useState(null);
  const [h2hExpanded, setH2hExpanded] = useState(null);
  const [myXp, setMyXp] = useState(null);
  const [myHitcoin, setMyHitcoin] = useState(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [leaderboardSort, setLeaderboardSort] = useState("gamesWon"); // "gamesWon" | "guessesCorrect"
  const [viewingPlayer, setViewingPlayer] = useState(null); // { uid, username, stats }
  const [leaderboard, setLeaderboard] = useState(null);
  const [seasonLeaderboard, setSeasonLeaderboard] = useState(null);
  const [seasonLeaderboardSort, setSeasonLeaderboardSort] = useState("gamesWon");
  const [seasonLeaderboardKey, setSeasonLeaderboardKey] = useState(currentSeasonKey());
  const [seasonLeaderboardPosition, setSeasonLeaderboardPosition] = useState(null);
  const [rewardNotice, setRewardNotice] = useState(null);
  const [rewardClaimBusy, setRewardClaimBusy] = useState(false);
  const [rewardClaimError, setRewardClaimError] = useState("");
  const [leaderboardPosition, setLeaderboardPosition] = useState(null);

  const [librarySongs, setLibrarySongs] = useState(null); // null = jeszcze nie sprawdzono
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminSearch, setAdminSearch] = useState("");
  const [adminCategoryFilter, setAdminCategoryFilter] = useState("all");
  const [adminPage, setAdminPage] = useState(1);
  const ADMIN_PAGE_SIZE = 100;
  const [adminBusy, setAdminBusy] = useState(false);
  const [avatarUploadBusy, setAvatarUploadBusy] = useState(false);
  const [showDailyWheel, setShowDailyWheel] = useState(false);
  const [dailyWheelBusy, setDailyWheelBusy] = useState(false);
  const [dailyWheelSpinning, setDailyWheelSpinning] = useState(false);
  const [dailyWheelRotation, setDailyWheelRotation] = useState(0);
  const [dailyWheelResult, setDailyWheelResult] = useState(null);
  const [hitRush, setHitRush] = useState(null); // { referenceCard, currentCard, score, combo, bestCombo, correct, wrong, usedIds, timeLeft, running, feedback, maxDifficulty }
  const [hitRushResult, setHitRushResult] = useState(null);
  const [hitRushLeaderboard, setHitRushLeaderboard] = useState(null);
  const [hitRushLeaderboardPeriod, setHitRushLeaderboardPeriod] = useState("weekly");
  const [showWeeklyChallenges, setShowWeeklyChallenges] = useState(false);
  const [hitRushMenuOpen, setHitRushMenuOpen] = useState(false);
  const [showHitRushFaq, setShowHitRushFaq] = useState(false);
  const hitRushTimerRef = useRef(null);
  const hitRushIframeRef = useRef(null);
  const [adminEditingId, setAdminEditingId] = useState(null);
  const [adminEditDraft, setAdminEditDraft] = useState({});
  const [adminNewSong, setAdminNewSong] = useState({ artist: "", title: "", url: "", year: "", categories: "" });
  const [migrateProgress, setMigrateProgress] = useState(null);
  const [importCsvText, setImportCsvText] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [duplicateSongs, setDuplicateSongs] = useState(null);
  const [duplicateScanBusy, setDuplicateScanBusy] = useState(false);
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const [seasonZeroFreezeBusy, setSeasonZeroFreezeBusy] = useState(false);
  const [seasonZeroFreezeResult, setSeasonZeroFreezeResult] = useState(null);
  const [cleanupResult, setCleanupResult] = useState(null);
  const [cleanupProgress, setCleanupProgress] = useState(null);
  const [brokenLinkReports, setBrokenLinkReports] = useState(null);
  const [poolAnalysis, setPoolAnalysis] = useState(null);
  const [poolAnalysisBusy, setPoolAnalysisBusy] = useState(false);
  const [showLeastPlayed, setShowLeastPlayed] = useState(false);
  const [showBrokenLinkReports, setShowBrokenLinkReports] = useState(false);
  const [brokenLinkBusy, setBrokenLinkBusy] = useState(false);
  const [brokenLinkEditingId, setBrokenLinkEditingId] = useState(null);
  const [brokenLinkEditDraft, setBrokenLinkEditDraft] = useState({});
  const [brokenLinkNotice, setBrokenLinkNotice] = useState(null);

  const [showProposeForm, setShowProposeForm] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [proposeDraft, setProposeDraft] = useState({ artist: "", title: "", url: "", year: "", categories: [] });
  const [proposeBusy, setProposeBusy] = useState(false);
  const [proposeError, setProposeError] = useState("");
  const [proposeSuccess, setProposeSuccess] = useState(false);

  const [showProposals, setShowProposals] = useState(false);
  const [proposals, setProposals] = useState(null);
  const [proposalEditingId, setProposalEditingId] = useState(null);
  const [proposalEditDraft, setProposalEditDraft] = useState({});

  const playerId = authUser ? authUser.uid : guestId;

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);


  // odblokowanie dźwięku na iOS/Androidzie — musi się zdarzyć w reakcji na
  // prawdziwy dotyk/klik, więc łapiemy pierwszą taką interakcję w całej appce
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("touchstart", unlock);
    };
    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("touchstart", unlock, { once: true });
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("touchstart", unlock);
    };
  }, []);

  const effectivePool = librarySongs && librarySongs.length > 0 ? librarySongs : [];

  const LIBRARY_CACHE_KEY = "hitster-library-cache-v3"; // v3: unieważnia stary cache sprzed dodania systemu rzadkości kart (mógł nie mieć pola `rarity`)
  const LIBRARY_CACHE_TTL_MS = 60 * 60 * 1000; // 1h — świeża baza wystarczająco często, a nie za każdym odświeżeniem

  function saveLibraryCache(songs) {
    try {
      localStorage.setItem(LIBRARY_CACHE_KEY, JSON.stringify({ songs, ts: Date.now() }));
    } catch (e) {
      // localStorage może być niedostępny (np. tryb prywatny) — nic się nie dzieje, po prostu nie cache'ujemy
    }
  }

  // Ładuje bibliotekę TYLKO gdy jest faktycznie potrzebna (host w lobby,
  // panel admina) — dołączenie do cudzej gry i zwykłe granie nigdy jej nie
  // wymaga, więc nie ma sensu pobierać 700+ dokumentów za każdym razem.
  function ensureLibraryLoaded() {
    if (librarySongs !== null) return; // już wczytana (albo w trakcie) w tej sesji
    setLibrarySongs(undefined); // znacznik "ładowanie", żeby nie odpalić drugi raz równolegle
    try {
      const cached = localStorage.getItem(LIBRARY_CACHE_KEY);
      if (cached) {
        const { songs, ts } = JSON.parse(cached);
        if (Array.isArray(songs) && songs.length > 0 && Date.now() - ts < LIBRARY_CACHE_TTL_MS) {
          setLibrarySongs(songs);
          return; // świeży cache — zero odczytów z Firestore
        }
      }
    } catch (e) {
      // uszkodzony/nieodczytywalny cache — po prostu pobieramy normalnie
    }
    fetchAllSongsFromDb()
      .then((songs) => {
        setLibrarySongs(songs);
        saveLibraryCache(songs);
      })
      .catch(() => setLibrarySongs([])); // brak kolekcji / błąd → cicho wracamy do wbudowanej listy
  }

  // Piosenka/Playlista dnia MUSZĄ mieć prawdziwe kategorie do filtrowania
  // (np. wykluczenie rapu) — nie mogą polegać na effectivePool, bo ten
  // przy pierwszej wizycie w appce cicho spada do starej, wbudowanej listy
  // 746 utworów BEZ zapisanych kategorii (filtr wtedy nic by nie wykluczał).
  // Ten sam mechanizm gwarantuje żywą bibliotekę też przy starcie zwykłej
  // gry i Treningu (tam ryzyko jest dużo mniejsze — host zwykle czeka
  // chwilę w lobby, co daje appce czas na doładowanie — ale wolę mieć to
  // pewne wszędzie, nie tylko "zwykle wystarczająco dużo czasu").
  async function getLiveLibraryPool(selected = []) {
    let pool = librarySongs;
    if (!pool || pool.length === 0) {
      // Bez cichego planu B — jeśli appka nie może dociągnąć prawdziwej,
      // aktualnej bazy z Firestore, każdy tryb ma o tym jawnie wiedzieć
      // (i pokazać błąd), zamiast po cichu grać na starej, wbudowanej w kod
      // liście sprzed miesięcy. Firestore w trybie offline potrafi też
      // "po cichu" zwrócić pustą, ale formalnie udaną odpowiedź (0 dokumentów)
      // zamiast rzucić błędem — dlatego sprawdzamy też realną długość wyniku,
      // nie tylko czy coś rzuciło wyjątek.
      const fresh = await fetchAllSongsFromDb();
      if (!Array.isArray(fresh) || fresh.length === 0) {
        throw new Error("Nie udało się pobrać bazy utworów z serwera. Sprawdź połączenie z internetem i spróbuj ponownie.");
      }
      pool = fresh;
      setLibrarySongs(pool);
      saveLibraryCache(pool);
    } else {
      // Obrona przed nieaktualnym stanem w pamięci: `librarySongs` mogło zostać
      // ustawione wcześniej w tej sesji (np. ze starego cache w localStorage)
      // i od tamtej pory nikt go już nie odświeżał, nawet jeśli baza realnie
      // urosła. `getSongCount()` to prawie darmowe zapytanie liczące (nie
      // pobiera treści dokumentów) - używamy go tu jako szybkiej kontroli
      // "czy trzymana liczba utworów nadal się zgadza", zanim zbudujemy z tego
      // talię do prawdziwej gry.
      try {
        const liveCount = await getSongCount();
        if (liveCount !== null && liveCount !== pool.length) {
          pool = await fetchAllSongsFromDb();
          setLibrarySongs(pool);
          saveLibraryCache(pool);
        }
      } catch (e) {
        // brak internetu/Firestore w tej chwili — gramy dalej z tym co mamy
        // w pamięci (to i tak jest już PRAWDZIWA baza z poprzedniego,
        // udanego pobrania w tej sesji, nie wbudowana lista zapasowa)
      }
    }
    // Christmas is opt-in. Keep unrelated daily draws and packs unchanged.
    return seasonalPool(pool, selected);
  }

  async function getDailyFeaturesPool() {
    const pool = await getLiveLibraryPool();
    return pool.filter((s) => !normCategories(s.categories).includes("rap") && !normCategories(s.categories).includes("religijne"));
  }

  useEffect(() => {
    if ((screen === "lobby" && room?.hostId === playerId) || screen === "practiceSetup" || showAdminPanel) ensureLibraryLoaded();
  }, [screen, room?.hostId, playerId, showAdminPanel]);
  useEffect(() => {
    if (viewportWidth < 1280 || screen !== "home") return;
    let cancelled = false;
    getLiveLibraryPool()
      .then((pool) => {
        if (!cancelled && Array.isArray(pool) && pool.length) {
          setLibrarySongs(pool);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [viewportWidth, screen]);

  const [playerLevels, setPlayerLevels] = useState({});
  useEffect(() => {
    if (screen !== "lobby" || !room?.players) return;
    const authedPlayers = room.players.filter((p) => p.authed);
    Promise.all(
      authedPlayers.map((p) => {
        const statsUid = p.uid || (p.id === playerId ? user?.uid : null);
        if (!statsUid) return Promise.resolve([p.id, 0]);
        return getStats(statsUid)
          .then((s) => [p.id, s?.xp || 0])
          .catch(() => [p.id, 0]);
      })
    ).then((entries) => {
      setPlayerLevels((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
  }, [screen, room?.players?.length]);

  const [onlinePlayers, setOnlinePlayers] = useState([]);
  const presenceRoomRef = useRef(roomId);
  useEffect(() => {
    presenceRoomRef.current = roomId;
    if (!playerId) return;
    const displayName = name || user?.displayName || "Gracz";
    heartbeat(playerId, displayName, user?.uid, stats?.avatarUrl || null, roomId);
  }, [roomId]);

  useEffect(() => {
    if (!playerId) return;
    const displayName = name || user?.displayName || "Gracz";
    const sendHeartbeat = () => heartbeat(playerId, displayName, user?.uid, stats?.avatarUrl || null, presenceRoomRef.current);
    sendHeartbeat();
    const id = setInterval(sendHeartbeat, 25000);
    const clear = () => clearPresence(playerId);
    window.addEventListener("beforeunload", clear);
    return () => {
      clearInterval(id);
      window.removeEventListener("beforeunload", clear);
      clear();
    };
  }, [playerId, user?.uid, stats?.avatarUrl]);

  useEffect(() => {
    getOnlinePlayers().then(setOnlinePlayers);
    const id = setInterval(() => getOnlinePlayers().then(setOnlinePlayers), 40000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (screen === "lobby" && room?.hostId === playerId) {
      getOnlinePlayers().then(setOnlinePlayers).catch(() => {});
    }
  }, [screen, room?.hostId, playerId, room?.players?.length]);

  // Ta sama tania funkcja licząca, co wcześniej wołana tylko przy wejściu w Statystyki -
  // bez tego kafelek "Kolekcja" na stronie głównej cicho spadał do starej wbudowanej
  // listy zapasowej (746 utworów) zanim ktoś odwiedził Statystyki/Album.
  useEffect(() => {
    getSongCount().then((c) => c !== null && setTotalSongCount(c));
  }, []);

  const [activeTournament, setActiveTournament] = useState(null);
  const [activeLeague, setActiveLeague] = useState(null);
  const [lastCompletedTournament, setLastCompletedTournament] = useState(null);
  const [lastCompletedLeague, setLastCompletedLeague] = useState(null);
  const [tournamentBusy, setTournamentBusy] = useState(false);
  const [tournamentNotice, setTournamentNotice] = useState(null);
  const [tournamentNotificationPermission, setTournamentNotificationPermission] = useState(() => typeof Notification === "undefined" ? "unsupported" : Notification.permission);

  const tournamentNoticeKey = useCallback((kind, tournamentId, extra = "") => `hitsteriada:tournament:${kind}:${tournamentId || "none"}:${extra}:${user?.uid || "guest"}`, [user?.uid]);

  const showTournamentNoticeOnce = useCallback((kind, tournament, payload = {}) => {
    if (!tournament?.id || !user?.uid) return false;
    const extra = payload.matchId || payload.roundNumber || "";
    const key = tournamentNoticeKey(kind, tournament.id, extra);
    try {
      if (window.localStorage.getItem(key)) return false;
      window.localStorage.setItem(key, String(Date.now()));
    } catch (e) {}
    const notice = { kind, tournamentId: tournament.id, ...payload };
    setTournamentNotice(notice);
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
      try {
        new Notification(`HITSTERIADA · ${payload.title || "TURNIEJ"}`, {
          body: payload.body || "Sprawdź swój turniej.",
          icon: "/favicon.png",
          tag: `hitsteriada-tournament-${kind}-${tournament.id}-${extra}`,
        });
      } catch (e) {}
    }
    return true;
  }, [tournamentNoticeKey, user?.uid]);

  const enableTournamentNotifications = useCallback(async () => {
    if (typeof Notification === "undefined") {
      setTournamentNotificationPermission("unsupported");
      return "unsupported";
    }
    try {
      const permission = await Notification.requestPermission();
      setTournamentNotificationPermission(permission);
      return permission;
    } catch (e) {
      setTournamentNotificationPermission(Notification.permission || "denied");
      return Notification.permission || "denied";
    }
  }, []);

  useEffect(() => {
    function loadTournamentInfo() {
      fetchActiveTournament()
        .then((t) => {
          setActiveTournament(t);
          if (!t) fetchLastCompletedTournament().then(setLastCompletedTournament).catch(() => {});
        })
        .catch(() => {});
      fetchActiveLeague()
        .then((l) => {
          setActiveLeague(l);
          if (!l) fetchLastCompletedLeague().then(setLastCompletedLeague).catch(() => {});
        })
        .catch(() => {});
    }
    loadTournamentInfo();
    const id = setInterval(loadTournamentInfo, 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user?.uid || !activeTournament) return;
    const state = getTournamentUserState(activeTournament, user.uid);
    if (!state.signedUp || activeTournament.status !== "active") return;

    const startKey = tournamentNoticeKey("started", activeTournament.id);
    const turnKey = state.match ? tournamentNoticeKey("turn", activeTournament.id, state.match.matchId) : null;
    const hourKey = state.match ? tournamentNoticeKey("hour", activeTournament.id, state.match.matchId) : null;
    let startSeen = false;
    let turnSeen = false;
    let hourSeen = false;
    try {
      startSeen = !!window.localStorage.getItem(startKey);
      turnSeen = !!(turnKey && window.localStorage.getItem(turnKey));
      hourSeen = !!(hourKey && window.localStorage.getItem(hourKey));
    } catch (e) {}

    if (state.canPlay && state.urgent && !hourSeen) {
      try {
        window.localStorage.setItem(hourKey, String(Date.now()));
        if (turnKey) window.localStorage.setItem(turnKey, String(Date.now()));
        window.localStorage.setItem(startKey, String(Date.now()));
      } catch (e) {}
      const minutes = state.msLeft === null ? null : Math.max(1, Math.ceil(state.msLeft / 60000));
      const notice = {
        kind: "hour",
        tournamentId: activeTournament.id,
        matchId: state.match?.matchId,
        title: "ZOSTAŁA GODZINA!",
        body: minutes ? `Masz około ${minutes} min na rozegranie swojego meczu turniejowego.` : "Została około godzina na rozegranie meczu.",
      };
      setTournamentNotice(notice);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        try { new Notification("HITSTERIADA · ZOSTAŁA GODZINA!", { body: notice.body, icon: "/favicon.png", tag: `hitsteriada-tournament-hour-${activeTournament.id}-${state.match?.matchId || ""}` }); } catch (e) {}
      }
      return;
    }

    if (state.canPlay && !turnSeen) {
      try {
        if (turnKey) window.localStorage.setItem(turnKey, String(Date.now()));
        window.localStorage.setItem(startKey, String(Date.now()));
      } catch (e) {}
      const body = !startSeen ? "Turniej wystartował i możesz już rozegrać swój mecz." : "Twój mecz turniejowy jest gotowy. Masz 24 godziny na wynik.";
      const notice = { kind: "turn", tournamentId: activeTournament.id, matchId: state.match?.matchId, title: !startSeen ? "TURNIEJ WYSTARTOWAŁ!" : "TERAZ TWOJA TURA!", body };
      setTournamentNotice(notice);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        try { new Notification(`HITSTERIADA · ${notice.title}`, { body, icon: "/favicon.png", tag: `hitsteriada-tournament-turn-${activeTournament.id}-${state.match?.matchId || ""}` }); } catch (e) {}
      }
      return;
    }

    if (!startSeen) {
      showTournamentNoticeOnce("started", activeTournament, { title: "TURNIEJ WYSTARTOWAŁ!", body: "Drabinka jest gotowa. Sprawdź swój mecz i przeciwnika." });
    }
  }, [activeTournament, user?.uid, showTournamentNoticeOnce, tournamentNoticeKey]);

  useEffect(() => {
    if (!user?.uid || !activeLeague || activeLeague.status !== "active") return;
    const state = getLeagueUserState(activeLeague, user.uid);
    if (!state.signedUp || !state.match) return;
    const matchId = state.match.matchId;
    const base = `league:${activeLeague.id}:${matchId}`;
    const turnKey = tournamentNoticeKey("league-turn", activeLeague.id, matchId);
    const hourKey = tournamentNoticeKey("league-hour", activeLeague.id, matchId);
    let turnSeen = false, hourSeen = false;
    try { turnSeen = !!window.localStorage.getItem(turnKey); hourSeen = !!window.localStorage.getItem(hourKey); } catch (e) {}
    if (state.canPlay && state.urgent && !hourSeen) {
      try { window.localStorage.setItem(hourKey, String(Date.now())); window.localStorage.setItem(turnKey, String(Date.now())); } catch (e) {}
      const minutes = state.msLeft === null ? null : Math.max(1, Math.ceil(state.msLeft / 60000));
      const notice = { kind: "hour", leagueId: activeLeague.id, matchId, title: "LIGA · ZOSTAŁA GODZINA!", body: minutes ? `Masz około ${minutes} min na rozegranie meczu ligowego.` : "Została około godzina na rozegranie meczu ligowego." };
      setTournamentNotice(notice);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        try { new Notification("HITSTERIADA · LIGA · ZOSTAŁA GODZINA!", { body: notice.body, icon: "/favicon.png", tag: base + ":hour" }); } catch (e) {}
      }
      return;
    }
    if (state.canPlay && !turnSeen) {
      try { window.localStorage.setItem(turnKey, String(Date.now())); } catch (e) {}
      const notice = { kind: "turn", leagueId: activeLeague.id, matchId, title: "MECZ LIGOWY GOTOWY!", body: "Możesz już rozegrać swój mecz. Na wynik masz 48 godzin od startu kolejki." };
      setTournamentNotice(notice);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        try { new Notification("HITSTERIADA · MECZ LIGOWY GOTOWY!", { body: notice.body, icon: "/favicon.png", tag: base + ":turn" }); } catch (e) {}
      }
    }
  }, [activeLeague, user?.uid, tournamentNoticeKey]);

  // --- Wyzwania 1v1 (na żywo) ---
  const [showOnlineList, setShowOnlineList] = useState(false);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [incomingChallenge, setIncomingChallenge] = useState(null);
  const [challengeSentTo, setChallengeSentTo] = useState(null);
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [incomingRoomInvite, setIncomingRoomInvite] = useState(null);
  const [roomInviteSentTo, setRoomInviteSentTo] = useState({});
  const [roomInviteBusyUid, setRoomInviteBusyUid] = useState(null);

  const [gameHistory, setGameHistory] = useState(null);
  const [gameHistoryCursor, setGameHistoryCursor] = useState(null);
  const [gameHistoryHasMore, setGameHistoryHasMore] = useState(false);
  const [gameHistoryLoading, setGameHistoryLoading] = useState(false);

  useEffect(() => {
    setGameHistory(null);
    setGameHistoryCursor(null);
    setGameHistoryHasMore(false);
  }, [user?.uid]);

  useEffect(() => {
    if (!user) return;
    const unsub = listenForIncomingChallenge(user.uid, (data) => {
      if (data && !isChallengeStale(data.createdAt)) {
        setIncomingChallenge(data);
      } else {
        setIncomingChallenge(null);
      }
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user) return;
    const unsub = listenForSentChallenges(user.uid, (data) => {
      if (isChallengeStale(data.createdAt)) return; // stary, nieposprzątany wpis — ignorujemy
      if (data.status === "accepted" && data.roomCode) {
        clearDuelChallenge(data.toUid).catch(() => {});
        setChallengeSentTo(null);
        joinRoom(data.roomCode);
      } else if (data.status === "declined") {
        setChallengeSentTo(null);
        setError(`${data.toName} odrzucił(a) wyzwanie.`);
        clearDuelChallenge(data.toUid).catch(() => {});
      }
    });
    return () => unsub();
  }, [user?.uid]);

  async function handleSendChallenge(toPlayer) {
    if (!user) return setError("Zaloguj się, żeby wyzwać kogoś na pojedynek.");
    if (!toPlayer?.uid) return setError("Nie można wysłać wyzwania do tego gracza.");
    if (toPlayer.uid === user.uid) return setError("Nie możesz wyzwać samego siebie.");
    setChallengeBusy(true);
    try {
      await sendDuelChallenge(user.uid, name.trim() || user.displayName || "Gracz", toPlayer.uid, toPlayer.name);
      setChallengeSentTo(toPlayer);
      setTimeout(() => {
        setChallengeSentTo((current) => {
          if (current?.uid === toPlayer.uid) {
            clearDuelChallenge(toPlayer.uid).catch(() => {});
            setError(`${toPlayer.name} nie odpowiedział(a) na wyzwanie.`);
            return null;
          }
          return current;
        });
      }, 95000);
    } catch (e) {
      setError("Nie udało się wysłać wyzwania: " + e.message);
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleAcceptChallenge() {
    if (!incomingChallenge || !user) return;
    setChallengeBusy(true);
    try {
      const code = await createDuelRoom();
      await acceptDuelChallenge(user.uid, code);
      setIncomingChallenge(null);
    } catch (e) {
      setError("Nie udało się przyjąć wyzwania: " + e.message);
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleDeclineChallenge() {
    if (!incomingChallenge || !user) return;
    declineDuelChallenge(user.uid).catch(() => {});
    setIncomingChallenge(null);
  }

  useEffect(() => {
    if (!user) {
      setIncomingRoomInvite(null);
      return;
    }
    const unsub = listenForIncomingRoomInvite(user.uid, (data) => {
      if (data && !isRoomInviteStale(data.createdAt)) setIncomingRoomInvite(data);
      else {
        setIncomingRoomInvite(null);
        if (data) clearRoomInvite(user.uid).catch(() => {});
      }
    });
    return () => unsub();
  }, [user?.uid]);

  async function handleSendRoomInvite(toPlayer) {
    if (!user || !roomId || !room) return setError("Najpierw utwórz pokój.");
    if (room.hostId !== playerId) return setError("Tylko host może zapraszać graczy do pokoju.");
    if (room.status !== "lobby" || room.joinLocked) return setError("Nie można zapraszać po rozpoczęciu gry.");
    if (!toPlayer?.uid) return setError("Ten gracz nie może otrzymać zaproszenia.");
    if (toPlayer.uid === user.uid) return setError("Nie możesz zaprosić samego siebie.");
    if ((room.players || []).some((player) => player.uid === toPlayer.uid)) return setError("Ten gracz jest już w pokoju.");
    setRoomInviteBusyUid(toPlayer.uid);
    try {
      await sendRoomInvite(user.uid, name.trim() || user.displayName || "Gracz", toPlayer.uid, toPlayer.name || toPlayer.username || "Gracz", roomId);
      setRoomInviteSentTo((current) => ({ ...current, [toPlayer.uid]: true }));
      window.setTimeout(() => {
        setRoomInviteSentTo((current) => {
          if (!current[toPlayer.uid]) return current;
          const next = { ...current };
          delete next[toPlayer.uid];
          return next;
        });
        clearRoomInvite(toPlayer.uid, { fromUid: user.uid, roomCode: roomId }).catch(() => {});
      }, 95000);
    } catch (e) {
      setError("Nie udało się wysłać zaproszenia: " + e.message);
    } finally {
      setRoomInviteBusyUid(null);
    }
  }

  async function handleAcceptRoomInvite() {
    if (!incomingRoomInvite || !user) return;
    const invite = incomingRoomInvite;
    setRoomInviteBusyUid(user.uid);
    const joined = await joinRoom(invite.roomCode);
    if (joined) {
      clearRoomInvite(user.uid).catch(() => {});
      setIncomingRoomInvite(null);
    }
    setRoomInviteBusyUid(null);
  }

  async function handleDeclineRoomInvite() {
    if (!user) return;
    clearRoomInvite(user.uid).catch(() => {});
    setIncomingRoomInvite(null);
  }

  async function loadGameHistory({ force = false } = {}) {
    if (!user || gameHistoryLoading) return;
    if (!force && gameHistory !== null) return;
    setGameHistoryLoading(true);
    try {
      const page = await fetchGameHistoryPage(user.uid, 5);
      setGameHistory(page.games);
      setGameHistoryCursor(page.cursor);
      setGameHistoryHasMore(page.hasMore);
    } catch (e) {
      setGameHistory([]);
      setGameHistoryCursor(null);
      setGameHistoryHasMore(false);
      setError("Nie udało się wczytać historii gier: " + e.message);
    } finally {
      setGameHistoryLoading(false);
    }
  }

  async function loadMoreGameHistory() {
    if (!user || gameHistoryLoading || !gameHistoryHasMore || !gameHistoryCursor) return;
    setGameHistoryLoading(true);
    try {
      const currentLength = gameHistory?.length || 0;
      const page = await fetchGameHistoryPage(user.uid, Math.min(10, 15 - currentLength), gameHistoryCursor);
      const nextLength = currentLength + page.games.length;
      setGameHistory((current) => [...(current || []), ...page.games].slice(0, 15));
      setGameHistoryCursor(page.cursor);
      setGameHistoryHasMore(page.hasMore && nextLength < 15);
    } catch (e) {
      setError("Nie udało się wczytać dalszej historii: " + e.message);
    } finally {
      setGameHistoryLoading(false);
    }
  }

  // --- "Piosenka dnia" ---
  const [showDailySong, setShowDailySong] = useState(false);
  const [dailyPlaylistSongs, setDailyPlaylistSongs] = useState(null);
  const [dailyPlaylistAlreadyPlayed, setDailyPlaylistAlreadyPlayed] = useState(null);
  const [dailyPlaylistResumeRoom, setDailyPlaylistResumeRoom] = useState(null);
  const syncedLeagueEntriesRef = useRef(new Set());
  const [dailyPlaylistDailyBoard, setDailyPlaylistDailyBoard] = useState([]);
  const [dailyPlaylistWeeklyBoard, setDailyPlaylistWeeklyBoard] = useState([]);
  const [dailyPlaylistAllTimeBoard, setDailyPlaylistAllTimeBoard] = useState([]);
  const [dailyPlaylistBusy, setDailyPlaylistBusy] = useState(false);
  const [adminNewTournament, setAdminNewTournament] = useState({ maxPlayers: "4", entryFee: "200" });
  const [packShopBusy, setPackShopBusy] = useState(false);
  const [packOpenResult, setPackOpenResult] = useState(null);
  const [packRevealedIndices, setPackRevealedIndices] = useState(new Set());
  const [albumSongs, setAlbumSongs] = useState(null);
  const [albumSelectedRarity, setAlbumSelectedRarity] = useState("winyl");
  const [albumOnlyOwned, setAlbumOnlyOwned] = useState(false);
  const [albumVisibleCount, setAlbumVisibleCount] = useState(60);
  const [albumSellBusy, setAlbumSellBusy] = useState(false);
  const [zoomedCard, setZoomedCard] = useState(null);
  const [dailySong, setDailySong] = useState(null);
  const [dailyAlreadyPlayed, setDailyAlreadyPlayed] = useState(false);
  const [dailyGuessArtist, setDailyGuessArtist] = useState("");
  const [dailyGuessTitle, setDailyGuessTitle] = useState("");
  const [dailyGuessYear, setDailyGuessYear] = useState("");
  const [dailyResult, setDailyResult] = useState(null);
  const [dailySongLeaderboard, setDailySongLeaderboard] = useState([]);
  const [dailyBusy, setDailyBusy] = useState(false);
  const [dailyIsPlaying, setDailyIsPlaying] = useState(false);
  const [dailyPlayElapsed, setDailyPlayElapsed] = useState(0);
  const dailyIframeRef = useRef(null);
  const dailyPlayIntervalRef = useRef(null);

  async function openDailySong() {
    if (!user) return setError("Zaloguj się, żeby zagrać w Piosenkę dnia.");
    setDailyBusy(true);
    setError("");
    try {
      const dayKey = currentDayKey();
      const pool = await getDailyFeaturesPool();
      const song = await getOrCreateDailySong(dayKey, pool);
      setDailySong(song);
      const [s] = await Promise.all([
        getStats(user.uid),
        getDailySongLeaderboard(10).then(setDailySongLeaderboard).catch(() => setDailySongLeaderboard([])),
      ]);
      const alreadyPlayed = s?.dailyLastResult?.dayKey === dayKey;
      setDailyAlreadyPlayed(alreadyPlayed);
      setDailyResult(alreadyPlayed ? {
        ...s.dailyLastResult,
        streak: s?.dailyStreak || 0,
        xpEarned: 10 + Number(s?.dailyLastResult?.score || 0) * 15,
      } : null);
      setShowDailySong(true);
    } catch (e) {
      setError("Nie udało się wczytać Piosenki dnia: " + e.message);
    } finally {
      setDailyBusy(false);
    }
  }

  async function enrichPlayerRows(rows = []) {
    return Promise.all((rows || []).map(async (row) => {
      if (!row?.uid) return row;
      try {
        const profileStats = await getStats(row.uid);
        return {
          ...row,
          avatarUrl: row.avatarUrl || profileStats?.avatarUrl || null,
          username: row.username || profileStats?.username || row.name || "Gracz",
          xp: row.xp ?? profileStats?.xp ?? 0,
        };
      } catch (e) {
        return row;
      }
    }));
  }

  async function openDailyPlaylistHub() {
    if (!user) return setError("Zaloguj się, żeby zagrać w Playlistę dnia.");
    setDailyPlaylistBusy(true);
    setError("");
    try {
      processWeeklyPlaylistRewardsIfNeeded().catch(() => {}); // ciche, okazjonalne sprawdzenie nagród za zeszły tydzień
      const dayKey = currentDayKey();
      const pool = await getDailyFeaturesPool();
      const songs = await getOrCreateDailyPlaylist(dayKey, pool);
      setDailyPlaylistSongs(songs);
      const [already, daily, weekly, allTime] = await Promise.all([
        hasPlayedPlaylistToday(user.uid, dayKey),
        fetchDailyPlaylistLeaderboard(dayKey, 10),
        fetchWeeklyPlaylistLeaderboard(currentWeekKey(), 10),
        fetchAllTimePlaylistLeaderboard(10),
      ]);
      // Próba rozpoczęta, ale niedokończona: albo da się do niej wrócić,
      // albo (pokój wygasł) zostaje zamknięta z dotychczasowym wynikiem.
      let finalAttempt = already;
      let resumeRoom = null;
      if (already?.status === "playing") {
        const resolved = await resolveDailyPlaylistAttempt(already, user.uid, name.trim() || user.displayName || "Gracz", playerId);
        if (resolved?.resumeRoomId) {
          resumeRoom = resolved.resumeRoomId;
          finalAttempt = null;
        } else if (resolved?.finalized) {
          finalAttempt = await hasPlayedPlaylistToday(user.uid, dayKey);
        }
      }
      setDailyPlaylistResumeRoom(resumeRoom);
      setDailyPlaylistAlreadyPlayed(finalAttempt);
      const [dailyWithProfiles, weeklyWithProfiles, allTimeWithProfiles] = await Promise.all([
        enrichPlayerRows(daily),
        enrichPlayerRows(weekly),
        enrichPlayerRows(allTime),
      ]);
      setDailyPlaylistDailyBoard(dailyWithProfiles);
      setDailyPlaylistWeeklyBoard(weeklyWithProfiles);
      setDailyPlaylistAllTimeBoard(allTimeWithProfiles);
      setScreen("dailyPlaylistHub");
    } catch (e) {
      setError("Nie udało się wczytać Playlisty dnia: " + e.message);
    } finally {
      setDailyPlaylistBusy(false);
    }
  }

  async function startDailyPlaylistGame() {
    if (!user || !dailyPlaylistSongs || dailyPlaylistSongs.length < 2) return;
    setBusy(true);
    setError("");
    try {
      checkQuickReturn(user.uid).catch(() => {});
      const dayKey = currentDayKey();
      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      const deck = dailyPlaylistSongs;
      const me = { id: playerId, uid: user.uid, name: name.trim() || user.displayName || "Gracz", authed: true, avatarUrl: stats?.avatarUrl || null };
      // Próba liczy się od chwili startu — zapis powstaje PRZED pokojem.
      await startDailyPlaylistAttempt(user.uid, me.name, dayKey, code);
      try {
      await setDoc(ref, {
        code,
        hostId: playerId,
        target: 10,
        status: "playing",
        players: [me],
        deck,
        deckIndex: 2,
        currentPlayerId: playerId,
        startingPlayerId: playerId,
        currentCard: deck[1],
        startSeconds: deck[1].startSeconds,
        turnStartedAt: serverTimestamp(),
        timelines: { [playerId]: [deck[0]] },
        tokens: { [playerId]: 0 },
        lastResult: null,
        pendingGuess: null,
        votes: {},
        requiredApprovals: 0,
        resultAt: null,
        winnerIds: [],
        finishingRound: false,
        decisionTimes: {},
        gameStreaks: {},
        gameGuessStreaks: {},
        gameGuesses: {},
        gameBestStreaks: {},
        playedCards: [],
        messages: [],
        practiceMode: true,
        dailyPlaylistMode: true,
        dailyPlaylistDayKey: dayKey,
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      } catch (roomErr) {
        await cancelDailyPlaylistAttempt(user.uid, dayKey).catch(() => {});
        throw roomErr;
      }
      setRoomId(code);
    } catch (e) {
      setError("Błąd startu Playlisty dnia: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  // Wznowienie porzuconej gry Playlisty dnia — ten sam pokój, ta sama karta,
  // zegar tury leciał cały czas (karta, przy której wyszedłeś, mogła przepaść).
  function resumeDailyPlaylistGame() {
    if (!dailyPlaylistResumeRoom) return;
    setError("");
    setRoomId(dailyPlaylistResumeRoom);
  }

  async function openAlbum() {
    if (!user) return;
    setScreen("album");
    setAlbumVisibleCount(60);
    if (!albumSongs) {
      const pool = await getLiveLibraryPool();
      setAlbumSongs(pool);
    }
  }

  async function handleSellDuplicate(song) {
    if (!user || !song?.id) return false;
    const rarity = effectiveRarity(song);
    const price = SELL_PRICES[rarity] || 0;
    setAlbumSellBusy(true);
    try {
      await sellDuplicateCard(user.uid, song.id, rarity);
      setMyHitcoin((prev) => (prev || 0) + price);
      setStats((prev) => {
        if (!prev) return prev;
        const cardCollection = { ...(prev.cardCollection || {}) };
        const currentCount = Number(cardCollection[song.id] || 0);
        if (currentCount > 1) cardCollection[song.id] = currentCount - 1;
        return {
          ...prev,
          cardCollection,
          hitcoin: Number(prev.hitcoin || 0) + price,
          duplicatesSold: Number(prev.duplicatesSold || 0) + 1,
        };
      });
      setError("");
      return true;
    } catch (e) {
      setError("Błąd sprzedaży: " + e.message);
      return false;
    } finally {
      setAlbumSellBusy(false);
    }
  }

  async function handleSellAllDuplicates() {
    if (!user) return;
    setAlbumSellBusy(true);
    try {
      const pool = albumSongs || (await getLiveLibraryPool());
      if (!albumSongs) setAlbumSongs(pool);
      const byId = new Map(pool.map((s) => [s.id, s]));
      const result = await sellAllDuplicates(user.uid, byId);
      if (result.totalSold > 0) {
        setMyHitcoin((prev) => (prev || 0) + result.totalEarned);
        const s = await getStats(user.uid);
        setStats(s);
        setError("");
      }
      return result;
    } catch (e) {
      setError("Błąd sprzedaży: " + e.message);
      return { totalEarned: 0, totalSold: 0 };
    } finally {
      setAlbumSellBusy(false);
    }
  }

  async function buyPack(packKey) {
    if (!user) return;
    setPackShopBusy(true);
    setError("");
    try {
      const pool = await getLiveLibraryPool();
      const drawn = await openPack(user.uid, packKey, pool);
      setMyHitcoin((prev) => (prev || 0) - PACKS[packKey].price);
      setPackOpenResult(drawn);
      setPackRevealedIndices(new Set());
      const gotGoldPlus = drawn.some((card) => ["zlota", "platynowa", "diamentowa"].includes(effectiveRarity(card.song)));
      if (gotGoldPlus) bumpWeeklyChallengeProgress(user.uid, "cardGoldPlus", 1).catch(() => {});
    } catch (e) {
      setError(e.message || "Nie udało się otworzyć paczki.");
    } finally {
      setPackShopBusy(false);
    }
  }

  async function syncLeagueStats(league) {
    if (!league?.id) return;
    const jobs = [];
    // Każdy wpis (mecz + gracz + rodzaj) wysyłamy w tej sesji tylko raz —
    // markery w bazie i tak chronią przed dublem, ale bez tego każde
    // otwarcie huba odpalało dziesiątki zbędnych transakcji.
    const once = (id, job) => {
      if (syncedLeagueEntriesRef.current.has(id)) return;
      syncedLeagueEntriesRef.current.add(id);
      jobs.push(job().catch((e) => { syncedLeagueEntriesRef.current.delete(id); throw e; }));
    };
    for (const round of league.rounds || []) {
      for (const match of round.matches || []) {
        const key = `${league.id}:${match.matchId}`;
        if (match.player1Result && match.player1?.uid) once(`${key}:p1:part`, () => recordLeagueMatchParticipation(match.player1.uid, key, match.player1Result.score));
        if (match.player2Result && match.player2?.uid) once(`${key}:p2:part`, () => recordLeagueMatchParticipation(match.player2.uid, key, match.player2Result.score));
        if ((match.outcome === "p1" || match.outcome === "walkover_p1") && match.player1?.uid) once(`${key}:p1:win`, () => recordLeagueMatchWin(match.player1.uid, key));
        if ((match.outcome === "p2" || match.outcome === "walkover_p2") && match.player2?.uid) once(`${key}:p2:win`, () => recordLeagueMatchWin(match.player2.uid, key));
      }
    }
    await Promise.allSettled(jobs);
  }

  async function openTournamentOrLeagueHub() {
    if (!user) return setError("Zaloguj się, żeby wejść do centrum rywalizacji.");
    setTournamentBusy(true);
    setError("");
    try {
      const [cupActive, leagueActive, cupLast, leagueLast] = await Promise.all([
        fetchActiveTournament(),
        fetchActiveLeague(),
        fetchLastCompletedTournament(),
        fetchLastCompletedLeague(),
      ]);
      setActiveTournament(cupActive || null);
      setActiveLeague(leagueActive || null);
      setLastCompletedTournament(cupLast || null);
      setLastCompletedLeague(leagueLast || null);
      setScreen("competitionHub");
    } catch (e) {
      setError("Nie udało się wczytać centrum rywalizacji: " + e.message);
    } finally {
      setTournamentBusy(false);
    }
  }

  async function openTournamentHub() {
    if (!user) return setError("Zaloguj się, żeby wziąć udział w turnieju.");
    setTournamentBusy(true);
    setError("");
    try {
      let t = activeTournament || await fetchActiveTournament();
      if (t && t.status === "active") {
        // Świeży odczyt jednego dokumentu; biblioteka piosenek i transakcja
        // są potrzebne TYLKO gdy termin kolejki faktycznie minął.
        t = (await fetchTournament(t.id)) || t;
        if (tournamentNeedsAdvance(t)) {
          const pool = await getDailyFeaturesPool();
          await checkAndAdvanceTournament(t.id, pool);
          t = await fetchTournament(t.id);
        }
        if (t?.status === "completed") {
          await settleTournamentXpIfNeeded(t.id);
          setLastCompletedTournament(t);
          setActiveTournament(null);
        } else setActiveTournament(t);
      } else if (t) setActiveTournament(t);
      if (!t) {
        t = lastCompletedTournament || await fetchLastCompletedTournament();
        setLastCompletedTournament(t);
      }
      setScreen("tournamentHub");
    } catch (e) {
      setError("Nie udało się wczytać turnieju: " + e.message);
    } finally {
      setTournamentBusy(false);
    }
  }

  async function handleTournamentSignUp() {
    if (!user || !activeTournament) return;
    setTournamentBusy(true);
    try {
      const pool = await getDailyFeaturesPool();
      await signUpForTournament(activeTournament.id, user.uid, name.trim() || user.displayName || "Gracz", pool, stats?.avatarUrl || null);
      const fresh = await fetchTournament(activeTournament.id);
      setActiveTournament(fresh);
    } catch (e) {
      setError("Nie udało się zapisać: " + e.message);
    } finally {
      setTournamentBusy(false);
    }
  }

  async function openLeagueHub() {
    if (!user) return setError("Zaloguj się, żeby wziąć udział w lidze.");
    setTournamentBusy(true);
    setError("");
    try {
      let l = activeLeague || await fetchActiveLeague();
      if (l && l.status === "active") {
        l = (await fetchTournament(l.id)) || l;
        if (leagueNeedsAdvance(l)) {
          const pool = await getDailyFeaturesPool();
          await checkAndAdvanceLeague(l.id, pool);
          l = await fetchTournament(l.id);
        }
        syncLeagueStats(l).catch(() => {}); // w tle — nie blokuje otwarcia huba
        if (l?.status === "completed") {
          await settleLeagueRewardsIfNeeded(l.id);
          setLastCompletedLeague(l);
          setActiveLeague(null);
        } else setActiveLeague(l);
      } else if (l) setActiveLeague(l);
      if (!l) {
        l = lastCompletedLeague || await fetchLastCompletedLeague();
        setLastCompletedLeague(l);
        syncLeagueStats(l).catch(() => {});
      }
      setScreen("leagueHub");
    } catch (e) {
      setError("Nie udało się wczytać ligi: " + e.message);
    } finally {
      setTournamentBusy(false);
    }
  }

  async function handleLeagueSignUp() {
    if (!user || !activeLeague) return;
    setTournamentBusy(true);
    try {
      await signUpForLeague(activeLeague.id, user.uid, name.trim() || user.displayName || "Gracz", stats?.avatarUrl || null);
      const fresh = await fetchTournament(activeLeague.id);
      setActiveLeague(fresh);
    } catch (e) {
      setError("Nie udało się zapisać: " + e.message);
    } finally {
      setTournamentBusy(false);
    }
  }

  async function startTournamentMatch(match, roundNumber) {
    if (!user || !activeTournament) return;
    setBusy(true);
    setError("");
    try {
      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      const deck = match.playlist;
      const me = { id: playerId, uid: user.uid, name: name.trim() || user.displayName || "Gracz", authed: true, avatarUrl: stats?.avatarUrl || null };
      await setDoc(ref, {
        code,
        hostId: playerId,
        target: deck.length,
        status: "playing",
        players: [me],
        deck,
        deckIndex: 2,
        currentPlayerId: playerId,
        startingPlayerId: playerId,
        currentCard: deck[1],
        startSeconds: deck[1].startSeconds,
        turnStartedAt: serverTimestamp(),
        timelines: { [playerId]: [deck[0]] },
        tokens: { [playerId]: 0 },
        lastResult: null,
        pendingGuess: null,
        votes: {},
        requiredApprovals: 0,
        resultAt: null,
        winnerIds: [],
        finishingRound: false,
        decisionTimes: {},
        gameStreaks: {},
        gameGuessStreaks: {},
        gameGuesses: {},
        gameBestStreaks: {},
        playedCards: [],
        messages: [],
        practiceMode: true,
        tournamentMode: true,
        tournamentId: activeTournament.id,
        tournamentRoundNumber: roundNumber,
        tournamentMatchId: match.matchId,
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      setRoomId(code);
    } catch (e) {
      setError("Błąd startu meczu: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  // Mecz ligowy — identyczny mechanizm co mecz turniejowy (gra solo przeciw
  // wspólnej playliście), tylko zapisuje wynik do ligi (recordLeagueMatchResult),
  // nie do drabinki pucharowej.
  async function startLeagueMatch(match, roundNumber) {
    if (!user || !activeLeague) return;
    setBusy(true);
    setError("");
    try {
      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      const deck = match.playlist;
      const me = { id: playerId, uid: user.uid, name: name.trim() || user.displayName || "Gracz", authed: true, avatarUrl: stats?.avatarUrl || null };
      const standingsBefore = getLeagueUserState(activeLeague, user.uid).standings || [];
      const standingBeforeIndex = standingsBefore.findIndex((row) => row.uid === user.uid);
      const standingBefore = standingBeforeIndex >= 0 ? standingsBefore[standingBeforeIndex] : null;
      await setDoc(ref, {
        code,
        hostId: playerId,
        target: deck.length,
        status: "playing",
        players: [me],
        deck,
        deckIndex: 2,
        currentPlayerId: playerId,
        startingPlayerId: playerId,
        currentCard: deck[1],
        startSeconds: deck[1].startSeconds,
        turnStartedAt: serverTimestamp(),
        timelines: { [playerId]: [deck[0]] },
        tokens: { [playerId]: 0 },
        lastResult: null,
        pendingGuess: null,
        votes: {},
        requiredApprovals: 0,
        resultAt: null,
        winnerIds: [],
        finishingRound: false,
        decisionTimes: {},
        gameStreaks: {},
        gameGuessStreaks: {},
        gameGuesses: {},
        gameBestStreaks: {},
        playedCards: [],
        messages: [],
        practiceMode: true,
        leagueMode: true,
        leagueId: activeLeague.id,
        leagueRoundNumber: roundNumber,
        leagueMatchId: match.matchId,
        leagueStandingBefore: standingBeforeIndex >= 0 ? standingBeforeIndex + 1 : null,
        leaguePointsBefore: Number(standingBefore?.points || 0),
        leagueOpponentUid: match.opponent?.uid || (match.player1?.uid === user.uid ? match.player2?.uid : match.player1?.uid) || null,
        leagueOpponentName: match.opponent?.name || (match.player1?.uid === user.uid ? match.player2?.name : match.player1?.name) || "Gracz",
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      setRoomId(code);
    } catch (e) {
      setError("Błąd startu meczu: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  function closeDailySong() {
    setShowDailySong(false);
    setDailyGuessArtist("");
    setDailyGuessTitle("");
    setDailyGuessYear("");
    setDailyIsPlaying(false);
    setDailyPlayElapsed(0);
    if (dailyPlayIntervalRef.current) clearInterval(dailyPlayIntervalRef.current);
  }

  function toggleDailyPlay() {
    const win = dailyIframeRef.current && dailyIframeRef.current.contentWindow;
    const willPlay = !dailyIsPlaying;
    setDailyIsPlaying(willPlay);
    if (willPlay) {
      setDailyPlayElapsed(0);
      if (win) {
        win.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [dailySong.startSeconds, true] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [100] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
      }
      const startedAt = Date.now();
      dailyPlayIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startedAt) / 1000;
        if (elapsed >= PLAY_CAP_SECONDS) {
          setDailyIsPlaying(false);
          setDailyPlayElapsed(PLAY_CAP_SECONDS);
          if (win) win.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
          clearInterval(dailyPlayIntervalRef.current);
        } else {
          setDailyPlayElapsed(elapsed);
        }
      }, 200);
    } else {
      if (win) win.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
      if (dailyPlayIntervalRef.current) clearInterval(dailyPlayIntervalRef.current);
    }
  }

  async function submitDailyGuess() {
    if (!user || !dailySong) return;
    setDailyBusy(true);
    try {
      const correctArtist = fuzzyMatch(dailyGuessArtist, dailySong.artist);
      const correctTitle = fuzzyMatch(dailyGuessTitle, dailySong.title);
      const correctYear = parseInt(dailyGuessYear, 10) === dailySong.year;
      const score = (correctArtist ? 1 : 0) + (correctTitle ? 1 : 0) + (correctYear ? 1 : 0);
      const result = {
        guessArtist: dailyGuessArtist,
        guessTitle: dailyGuessTitle,
        guessYear: dailyGuessYear,
        correctArtist,
        correctTitle,
        correctYear,
        score,
      };
      const newStreak = await recordDailyResult(user.uid, currentDayKey(), result);
      markPerfectDailyIfNeeded(user.uid, score).catch(() => {});
      bumpWeeklyChallengeProgress(user.uid, "dailySongPlays", 1).catch(() => {});
      const xp = 10 + score * 15; // 10 za sam udział, +15 za każdą trafioną część
      await awardXp(user.uid, xp);
      const before = myXp || 0;
      setMyXp(before + xp);
      setDailyResult({ ...result, dayKey: currentDayKey(), streak: newStreak, xpEarned: xp });
      getDailySongLeaderboard(10).then(setDailySongLeaderboard).catch(() => {});
      setDailyAlreadyPlayed(true);
      if (score === 3) {
        playVictorySound();
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 4000);
      } else if (score > 0) {
        playCorrectSound();
      } else {
        playWrongSound();
      }
    } catch (e) {
      setError("Błąd zapisu wyniku: " + e.message);
    } finally {
      setDailyBusy(false);
    }
  }



  useEffect(() => {
    setAdminPage(1);
  }, [adminSearch, adminCategoryFilter]);

  function refreshLibrary() {
    fetchAllSongsFromDb()
      .then((songs) => {
        setLibrarySongs(songs);
        saveLibraryCache(songs);
      })
      .catch(() => {});
  }

  function unlockAdmin() {
    if (adminPasswordInput === ADMIN_PASSWORD) {
      setAdminUnlocked(true);
      setShowAdminLogin(false);
      setShowAdminPanel(true);
      setAdminError("");
      setAdminPasswordInput("");
      loadProposals();
      ensureLibraryLoaded();
    } else {
      setAdminError("Złe hasło.");
    }
  }

  async function handleAdminSave(id) {
    const videoId = getYouTubeId(adminEditDraft.url);
    if (!videoId) {
      setError("Podany link YouTube wygląda na niepoprawny.");
      return;
    }
    setAdminBusy(true);
    try {
      const categories = (adminEditDraft.categoriesText || "")
        .split(";")
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      await updateSongInDb(id, {
        artist: adminEditDraft.artist,
        title: adminEditDraft.title,
        year: parseInt(adminEditDraft.year, 10),
        videoId,
        categories,
      });
      const base = librarySongs && librarySongs.length > 0 ? librarySongs : await fetchAllSongsFromDb();
      const next = base.map((s) => (s.id === id ? { ...s, artist: adminEditDraft.artist, title: adminEditDraft.title, year: parseInt(adminEditDraft.year, 10), videoId, categories } : s));
      setLibrarySongs(next);
      saveLibraryCache(next);
      setAdminEditingId(null);
    } catch (e) {
      setError("Błąd zapisu: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleAdminDelete(id) {
    setAdminBusy(true);
    try {
      await deleteSongFromDb(id);
      const base = librarySongs && librarySongs.length > 0 ? librarySongs : await fetchAllSongsFromDb();
      const next = base.filter((s) => s.id !== id);
      setLibrarySongs(next);
      saveLibraryCache(next);
    } catch (e) {
      setError("Błąd usuwania: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleAdminAdd() {
    const videoId = getYouTubeId(adminNewSong.url);
    const year = parseInt(adminNewSong.year, 10);
    if (!videoId || !adminNewSong.artist.trim() || !adminNewSong.title.trim() || isNaN(year)) {
      setError("Uzupełnij wykonawcę, tytuł, poprawny link YouTube i rok.");
      return;
    }
    setAdminBusy(true);
    try {
      // Sprawdzamy duplikat względem NAJŚWIEŻSZEJ biblioteki (nie lokalnego cache) —
      // ten sam link dodany dwa razy dawałby danemu utworowi podwójną szansę na
      // wylosowanie w każdej talii, bez żadnego widocznego śladu w appce.
      const fresh = await fetchAllSongsFromDb();
      const dup = fresh.find((s) => s.videoId === videoId);
      if (dup) {
        setError(`Ten utwór już jest w bazie: "${dup.artist} – ${dup.title}" (dodano wcześniej). Duplikat NIE został dodany.`);
        setLibrarySongs(fresh);
        saveLibraryCache(fresh);
        setAdminBusy(false);
        return;
      }
      const added = await addSongToDb({
        videoId,
        artist: adminNewSong.artist.trim(),
        title: adminNewSong.title.trim(),
        year,
        categories: adminNewSong.categories.split(";").map((c) => c.trim().toLowerCase()).filter(Boolean),
      });
      setAdminNewSong({ artist: "", title: "", url: "", year: "", categories: "" });
      const next = [...fresh, added];
      setLibrarySongs(next);
      saveLibraryCache(next);
    } catch (e) {
      setError("Błąd dodawania: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  function toggleProposeCategory(slug) {
    setProposeDraft((d) => ({
      ...d,
      categories: d.categories.includes(slug) ? d.categories.filter((c) => c !== slug) : [...d.categories, slug],
    }));
  }

  async function handleSubmitProposal() {
    const videoId = getYouTubeId(proposeDraft.url);
    const year = parseInt(proposeDraft.year, 10);
    if (!videoId || !proposeDraft.artist.trim() || !proposeDraft.title.trim() || isNaN(year)) {
      setProposeError("Uzupełnij wykonawcę, tytuł, poprawny link YouTube i rok.");
      return;
    }
    if (proposeDraft.categories.length === 0) {
      setProposeError("Zaznacz co najmniej jedną kategorię.");
      return;
    }
    setProposeBusy(true);
    setProposeError("");
    try {
      await submitSongProposal({
        videoId,
        artist: proposeDraft.artist.trim(),
        title: proposeDraft.title.trim(),
        year,
        categories: proposeDraft.categories,
        submittedBy: name || user?.displayName || "nieznany",
        submittedByUid: user?.uid || null,
      });
      setProposeDraft({ artist: "", title: "", url: "", year: "", categories: [] });
      setProposeSuccess(true);
      setTimeout(() => {
        setProposeSuccess(false);
        setShowProposeForm(false);
      }, 2000);
    } catch (e) {
      setProposeError("Błąd wysyłania: " + e.message);
    } finally {
      setProposeBusy(false);
    }
  }

  function loadProposals() {
    fetchPendingProposals()
      .then((list) => setProposals(list))
      .catch(() => setProposals([]));
  }

  async function handleAcceptProposal(p) {
    setAdminBusy(true);
    try {
      // Ta sama zasada co przy ręcznym dodawaniu — sprawdzamy względem najświeższej
      // biblioteki, żeby nie dodać drugi raz utworu, który już tam jest (np. ktoś
      // wcześniej dodał go ręcznie, zanim ta propozycja została rozpatrzona).
      const fresh = await fetchAllSongsFromDb();
      const dup = fresh.find((s) => s.videoId === p.videoId);
      if (dup) {
        await rejectProposal(p.id);
        setProposals((prev) => prev.filter((x) => x.id !== p.id));
        setLibrarySongs(fresh);
        saveLibraryCache(fresh);
        setError(`Ten utwór już jest w bazie: "${dup.artist} – ${dup.title}". Propozycja usunięta z kolejki, duplikat NIE został dodany.`);
        setAdminBusy(false);
        return;
      }
      const added = await acceptProposal(p);
      if (p.submittedByUid) {
        recordSongAdded(p.submittedByUid).catch(() => {});
        awardXp(p.submittedByUid, 25).catch(() => {}); // zaakceptowana propozycja utworu
      }
      setProposals((prev) => prev.filter((x) => x.id !== p.id));
      const next = [...fresh, added];
      setLibrarySongs(next);
      saveLibraryCache(next);
    } catch (e) {
      setError("Błąd akceptacji: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleRejectProposal(id) {
    setAdminBusy(true);
    try {
      await rejectProposal(id);
      setProposals((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {
      setError("Błąd odrzucania: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleSaveProposalEdit(id) {
    setAdminBusy(true);
    try {
      const categories = (proposalEditDraft.categoriesText || "").split(";").map((c) => c.trim().toLowerCase()).filter(Boolean);
      const videoId = getYouTubeId(proposalEditDraft.url) || proposalEditDraft.videoId;
      await updateProposal(id, {
        artist: proposalEditDraft.artist,
        title: proposalEditDraft.title,
        year: parseInt(proposalEditDraft.year, 10),
        videoId,
        categories,
      });
      setProposals((prev) =>
        prev.map((p) => (p.id === id ? { ...p, artist: proposalEditDraft.artist, title: proposalEditDraft.title, year: parseInt(proposalEditDraft.year, 10), videoId, categories } : p))
      );
      setProposalEditingId(null);
    } catch (e) {
      setError("Błąd zapisu: " + e.message);
    } finally {
      setAdminBusy(false);
    }
  }

  // Diagnostyka: czy losowanie utworów do talii faktycznie korzysta z całej
  // biblioteki, czy jakaś jej część jest systemowo pomijana. Bazuje na
  // `timesPlayed` (licznik już istniejący, zliczany tylko dla realnych,
  // niezastąpionych kart w prawdziwej rozgrywce) - jeśli losowanie jest
  // uczciwe, po odpowiednio wielu grach odsetek utworów z zerem odtworzeń
  // powinien być rozsądnie mały i nie powinien korelować z tym, KIEDY dany
  // utwór został dodany.
  async function handleAnalyzePool() {
    setPoolAnalysisBusy(true);
    setError("");
    try {
      const fresh = await fetchAllSongsFromDb();
      const total = fresh.length;
      const totalPlays = fresh.reduce((sum, s) => sum + (s.timesPlayed || 0), 0);
      const neverPlayed = fresh.filter((s) => !(s.timesPlayed > 0)).length;
      const sortedAsc = [...fresh].sort((a, b) => (a.timesPlayed || 0) - (b.timesPlayed || 0));
      const sortedDesc = [...fresh].sort((a, b) => (b.timesPlayed || 0) - (a.timesPlayed || 0));
      setPoolAnalysis({
        total,
        totalPlays,
        neverPlayed,
        neverPlayedPct: total > 0 ? Math.round((neverPlayed / total) * 100) : 0,
        avgPlays: total > 0 ? (totalPlays / total).toFixed(2) : "0",
        leastPlayed: sortedAsc.slice(0, 60),
        mostPlayed: sortedDesc.slice(0, 15),
      });
    } catch (e) {
      setError("Błąd analizy puli: " + e.message);
    } finally {
      setPoolAnalysisBusy(false);
    }
  }

  async function handleFindDuplicates() {
    setDuplicateScanBusy(true);
    setError("");
    try {
      const fresh = await fetchAllSongsFromDb();
      setLibrarySongs(fresh);
      saveLibraryCache(fresh);
      const byVideoId = {};
      fresh.forEach((s) => {
        if (!byVideoId[s.videoId]) byVideoId[s.videoId] = [];
        byVideoId[s.videoId].push(s);
      });
      const dupes = Object.values(byVideoId).filter((group) => group.length > 1);
      setDuplicateSongs(dupes);
    } catch (e) {
      setError("Błąd szukania duplikatów: " + e.message);
    } finally {
      setDuplicateScanBusy(false);
    }
  }

  async function handleImportCsv() {
    if (!importCsvText.trim()) return;
    setImportBusy(true);
    setImportResult(null);
    setError("");
    try {
      // upewniamy się, że deduplikujemy względem NAJŚWIEŻSZEJ biblioteki
      const fresh = await fetchAllSongsFromDb();
      const existingVideoIds = fresh.map((s) => s.videoId);
      const result = await importSongsFromCsv(importCsvText, existingVideoIds, (done, total) =>
        setMigrateProgress({ done, total })
      );
      setImportResult(result);
      const merged = [...fresh, ...result.addedSongs];
      setLibrarySongs(merged);
      saveLibraryCache(merged);
      setImportCsvText("");
    } catch (e) {
      setError("Błąd importu: " + e.message);
    } finally {
      setImportBusy(false);
      setMigrateProgress(null);
    }
  }

  function handleImportFilePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const buffer = ev.target.result;
      let text = new TextDecoder("utf-8").decode(buffer);
      if (text.includes("\uFFFD")) {
        // UTF-8 dało nieprawidłowe znaki — to zwykle CSV zapisany przez Excela
        // w kodowaniu Windows-1250 (domyślne dla polskiego Windowsa), spróbuj tego
        text = new TextDecoder("windows-1250").decode(buffer);
      }
      setImportCsvText(text);
    };
    reader.readAsArrayBuffer(file);
  }

  async function handleExportCsv() {
    try {
      const songs = librarySongs && librarySongs.length > 0 ? librarySongs : await fetchAllSongsFromDb();
      const escapeCsv = (v) => {
        const s = String(v ?? "");
        return s.includes(";") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const rows = songs.map((s) =>
        [
          `https://www.youtube.com/watch?v=${s.videoId}`,
          s.artist,
          s.title,
          s.year,
          (s.categories || []).join(";"),
        ]
          .map(escapeCsv)
          .join(";")
      );
      const csv = rows.join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hitsteriada-baza-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError("Błąd eksportu: " + e.message);
    }
  }

  async function handleCleanupRooms() {
    if (!window.confirm("Usunąć wszystkie przeterminowane pokoje (zakończone, porzucone lub bardzo stare)? Statystyki graczy zostają nietknięte — to dotyczy tylko tymczasowych danych rozgrywek.")) return;
    setCleanupBusy(true);
    setCleanupResult(null);
    setCleanupProgress(null);
    setError("");
    try {
      const result = await cleanupOldRooms((done, total) => setCleanupProgress({ done, total }));
      setCleanupResult(result);
    } catch (e) {
      setError("Błąd czyszczenia pokojów: " + e.message);
    } finally {
      setCleanupBusy(false);
      setCleanupProgress(null);
    }
  }

  function loadBrokenLinkReports() {
    fetchBrokenLinkReports()
      .then((list) => setBrokenLinkReports(list))
      .catch(() => setBrokenLinkReports([]));
  }

  async function handleDismissBrokenLink(id) {
    setBrokenLinkBusy(true);
    try {
      await dismissBrokenLinkReport(id);
      setBrokenLinkReports((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      setError("Błąd odrzucania zgłoszenia: " + e.message);
    } finally {
      setBrokenLinkBusy(false);
    }
  }

  async function handleDeleteBrokenSong(report) {
    if (!window.confirm(`Usunąć "${report.artist} — ${report.title}" z bazy utworów i odrzucić zgłoszenie?`)) return;
    setBrokenLinkBusy(true);
    try {
      const found = await deleteBrokenSongAndDismiss(report.id, report.videoId);
      setBrokenLinkReports((prev) => prev.filter((r) => r.id !== report.id));
      setLibrarySongs((prev) => (prev ? prev.filter((s) => s.videoId !== report.videoId) : prev));
      if (!found) alert("Nie znaleziono tego utworu w bazie (mógł już zostać usunięty) — samo zgłoszenie odrzucono.");
    } catch (e) {
      setError("Błąd usuwania utworu: " + e.message);
    } finally {
      setBrokenLinkBusy(false);
    }
  }

  async function handleSaveBrokenLinkEdit(report) {
    const videoId = getYouTubeId(brokenLinkEditDraft.url);
    if (!videoId) {
      setError("Podany link YouTube wygląda na niepoprawny.");
      return;
    }
    setBrokenLinkBusy(true);
    try {
      const categories = (brokenLinkEditDraft.categoriesText || "").split(";").map((c) => c.trim().toLowerCase()).filter(Boolean);
      const fields = {
        artist: brokenLinkEditDraft.artist,
        title: brokenLinkEditDraft.title,
        year: parseInt(brokenLinkEditDraft.year, 10),
        videoId,
        categories,
      };
      const updated = await updateBrokenSongAndDismiss(report.id, report.videoId, fields);
      setBrokenLinkReports((prev) => prev.filter((r) => r.id !== report.id));
      if (updated) {
        setLibrarySongs((prev) => (prev ? prev.map((s) => (s.id === updated.id ? updated : s)) : prev));
      } else {
        alert("Nie znaleziono tego utworu w bazie (mógł już zostać usunięty) — samo zgłoszenie odrzucono, nic nie zapisano.");
      }
      setBrokenLinkEditingId(null);
    } catch (e) {
      setError("Błąd zapisu: " + e.message);
    } finally {
      setBrokenLinkBusy(false);
    }
  }


  useEffect(() => {
    const unsub = watchAuthState(async (u) => {
      if (!u) {
        // nikt w ogóle niezalogowany (nawet anonimowo) — logujemy po cichu
        // anonimowo; ten sam listener wywoła się ponownie z nowym `u`,
        // gdy się to uda
        ensureSignedIn().catch(() => {});
        setAuthChecked(true);
        return;
      }
      setAuthUser(u);
      if (u.isAnonymous) {
        // dla reszty appki (blokady funkcji za kontem) anonimowa sesja
        // Firebase to nadal "gość" — `user` zostaje `null` tak jak dotąd
        setUser(null);
        setAuthChecked(true);
        return;
      }
      setUser(u);
      setAuthChecked(true);
      if (u) {
        await ensureStatsDoc(u.uid, u.displayName || authUsername);
        // Rozliczenie sezonu uruchamiamy przy zwykłym wejściu do aplikacji,
        // a nie dopiero po otwarciu rankingu. Funkcja jest idempotentna:
        // od Sezonu 1 każdy gracz ma osobny claim nagrody, więc przerwany
        // proces można bezpiecznie dokończyć z innego klienta.
        await processSeasonRewardsIfNeeded().catch((e) => console.error("Błąd rozliczania sezonu:", e));
        // Jeden wspólny moment rozliczenia wszystkich rankingów tygodniowych.
        // Pierwszy zalogowany klient po zmianie tygodnia jedynie KOLEJKUJE
        // nagrody; XP i HITCOIN trafiają na konto zwycięzcy dopiero po jego
        // kliknięciu „ODBIERZ NAGRODĘ”. Wszystkie trzy procesory są idempotentne.
        await Promise.allSettled([
          processWeeklyPlaylistRewardsIfNeeded(),
          processHitRushWeeklyRewardsIfNeeded(),
          processYearGuessWeeklyRewardsIfNeeded(),
        ]);
        try {
          const freshStats = await getStats(u.uid);
          setMyXp(freshStats?.xp || 0);
          setMyHitcoin(freshStats?.hitcoin || 0);
          setStats(freshStats);
        } catch {}
        // sprawdzamy raz po zalogowaniu, czy czeka jakaś nieodebrana
        // karteczka (Playlista dnia / Hit Rush / Zgadnij Rok / Turniej / Sezon) —
        // patrz komentarz przy pushRewardNotice w stats.js. Robimy to po
        // odświeżeniu statystyk, aby popup sezonu od razu pokazywał saldo
        // zgodne z właśnie przyznaną nagrodą.
        try {
          const notice = await consumeNextRewardNotice(u.uid);
          if (notice) setRewardNotice(notice);
        } catch {}
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setLeaderboardPosition(null);
      return;
    }
    let cancelled = false;
    getLeaderboardPosition(user.uid, "gamesWon")
      .then((position) => { if (!cancelled) setLeaderboardPosition(position); })
      .catch(() => { if (!cancelled) setLeaderboardPosition(null); });
    return () => { cancelled = true; };
  }, [user?.uid, stats?.gamesWon]);

  useEffect(() => {
    const currentKey = currentSeasonKey();
    const currentProgress = stats?.seasonProgress;
    if (!user?.uid || currentProgress?.seasonKey !== currentKey || Number(currentProgress?.gamesPlayed || 0) <= 0) {
      setSeasonLeaderboardPosition(null);
      return;
    }
    let cancelled = false;
    getSeasonLeaderboardPosition(user.uid, currentKey, "gamesWon")
      .then((position) => { if (!cancelled) setSeasonLeaderboardPosition(position); })
      .catch(() => { if (!cancelled) setSeasonLeaderboardPosition(null); });
    return () => { cancelled = true; };
  }, [user?.uid, stats?.seasonProgress?.seasonKey, stats?.seasonProgress?.gamesPlayed, stats?.seasonProgress?.gamesWon]);

  const loadMySeasonLeaderboardPosition = useCallback((seasonKey) => {
    if (!user?.uid) return Promise.resolve(null);
    return getSeasonLeaderboardPosition(user.uid, seasonKey || currentSeasonKey(), "gamesWon");
  }, [user?.uid]);

  async function handleAuthSubmit() {
    if (!authUsername.trim() || !authPassword) {
      setAuthError("Podaj login i hasło.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    try {
      if (authMode === "register") {
        await registerWithUsername(authUsername, authPassword);
      } else {
        await loginWithUsername(authUsername, authPassword);
      }
      setAuthPassword("");
    } catch (e) {
      setAuthError(friendlyAuthError(e));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await logout();
    setShowStats(false);
  }

  // Sortuje wszystkich graczy wg tych samych zasad, co wyłanianie zwycięzcy
  // przy remisie: długość osi czasu → tokeny → liczba udanych zgadnięć.
  // Używane do podium (2./3. miejsce) w grach 3+ osobowych.
  function computeFinalStandings(gameRoom) {
    return [...(gameRoom.players || [])].sort((a, b) => {
      const lenA = (gameRoom.timelines?.[a.id] || []).length;
      const lenB = (gameRoom.timelines?.[b.id] || []).length;
      if (lenB !== lenA) return lenB - lenA;
      const tokA = gameRoom.tokens?.[a.id] || 0;
      const tokB = gameRoom.tokens?.[b.id] || 0;
      if (tokB !== tokA) return tokB - tokA;
      const guessA = gameRoom.gameGuesses?.[a.id] || 0;
      const guessB = gameRoom.gameGuesses?.[b.id] || 0;
      return guessB - guessA;
    });
  }

  // Wspólna logika liczenia XP na koniec gry — używana zarówno do
  // faktycznego przyznania punktów, jak i do wyświetlenia rozbicia graczowi.
  function computeGameEndXp(gameRoom, forPlayerId) {
    if (!gameRoom || gameRoom.practiceMode) return { items: [], total: 0 };
    const items = [{ label: "🎮 Udział w grze", amount: 30 }];
    const won = (gameRoom.winnerIds || []).includes(forPlayerId);
    const winXp = Math.max(100, ((gameRoom.players || []).length - 1) * 100);
    if (won) {
      items.push({ label: `🏆 Wygrana (${gameRoom.players.length} graczy)`, amount: winXp });
    } else if ((gameRoom.players || []).length >= 3) {
      // podium — tylko gry 3+ osobowe, tylko dla graczy spoza grona zwycięzców
      const winnerSet = new Set(gameRoom.winnerIds || []);
      const rest = computeFinalStandings(gameRoom).filter((p) => !winnerSet.has(p.id));
      const myRank = rest.findIndex((p) => p.id === forPlayerId);
      if (myRank === 0) items.push({ label: "🥈 2. miejsce", amount: Math.round(winXp / 2) });
      else if (myRank === 1) items.push({ label: "🥉 3. miejsce", amount: Math.round(winXp / 4) });
    }

    const avgTimes = Object.entries(gameRoom.decisionTimes || {})
      .filter(([, times]) => times.length > 0)
      .map(([id, times]) => ({ id, avg: times.reduce((a, b) => a + b, 0) / times.length }));
    const fastest = avgTimes.length ? avgTimes.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;
    if (fastest && fastest.id === forPlayerId) items.push({ label: "⚡ Najszybszy gracz", amount: 20 });

    const streakEntries = Object.entries(gameRoom.gameBestStreaks || {}).filter(([, s]) => s > 0);
    const bestStreak = streakEntries.length ? streakEntries.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
    if (bestStreak && bestStreak[0] === forPlayerId) items.push({ label: "🔥 Najdłuższa seria", amount: 20 });

    const unusedTokens = gameRoom.tokens?.[forPlayerId] || 0;
    if (unusedTokens > 0) items.push({ label: `🪙 Niewykorzystane tokeny (${unusedTokens})`, amount: 5 * unusedTokens });

    const myCards = (gameRoom.playedCards || []).filter((c) => c.playerId === forPlayerId && !c.bought);
    if ((gameRoom.target || 0) >= 7 && myCards.length > 0 && myCards.every((c) => c.correct)) {
      items.push({ label: "💎 Perfekcyjna gra", amount: 30 });
    }

    const total = items.reduce((sum, it) => sum + it.amount, 0);
    return { items, total };
  }

  // HITCOIN — ten sam wzorzec co XP (skalowane liczbą graczy), ale prostsze:
  // tylko udział + wygrana/podium, bez bonusów za szybkość/serie/perfekcję.
  function computeGameEndHitcoin(gameRoom, forPlayerId) {
    if (!gameRoom || gameRoom.practiceMode) return { items: [], total: 0 };
    const items = [{ label: "🎮 Udział w grze", amount: 25 }];
    const won = (gameRoom.winnerIds || []).includes(forPlayerId);
    const winHc = computeWinHitcoin((gameRoom.players || []).length);
    if (won) {
      items.push({ label: `🏆 Wygrana`, amount: winHc });
    } else if ((gameRoom.players || []).length >= 3) {
      const winnerSet = new Set(gameRoom.winnerIds || []);
      const rest = computeFinalStandings(gameRoom).filter((p) => !winnerSet.has(p.id));
      const myRank = rest.findIndex((p) => p.id === forPlayerId);
      if (myRank === 0) items.push({ label: "🥈 2. miejsce", amount: computeSecondPlaceHitcoin(gameRoom.players.length) });
      else if (myRank === 1) items.push({ label: "🥉 3. miejsce", amount: computeThirdPlaceHitcoin(gameRoom.players.length) });
    }
    const total = items.reduce((sum, it) => sum + it.amount, 0);
    return { items, total };
  }

  const [showConfetti, setShowConfetti] = useState(false);
  const confettiFiredRef = useRef(null);
  useEffect(() => {
    if (screen !== "gameover" || !room?.winnerIds?.length) return;
    const marker = toMillis(room?.expireAt);
    if (!marker || confettiFiredRef.current === marker) return;
    confettiFiredRef.current = marker;
    playVictorySound();
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000);
  }, [screen, room?.winnerIds, toMillis(room?.expireAt)]);

  const historyInvalidatedRef = useRef(null);
  useEffect(() => {
    if (screen !== "gameover" || room?.practiceMode) return;
    const marker = `${roomId || ""}_${toMillis(room?.expireAt) || 0}`;
    if (historyInvalidatedRef.current === marker) return;
    historyInvalidatedRef.current = marker;
    setGameHistory(null);
    setGameHistoryCursor(null);
    setGameHistoryHasMore(false);
  }, [screen, roomId, room?.practiceMode, toMillis(room?.expireAt)]);

  const xpAwardedRef = useRef(null);
  const [gameEndReveal, setGameEndReveal] = useState(null);
  const [showGameEndRevealPopup, setShowGameEndRevealPopup] = useState(false);
  useEffect(() => {
    if (screen !== "gameover" || !room?.winnerIds?.length || !user || room.practiceMode) return;
    const marker = toMillis(room?.expireAt);
    if (!marker || xpAwardedRef.current === marker) return;
    xpAwardedRef.current = marker;
    if (!room.yearGuessMode) updateHeadToHead(room).catch(() => {});
    if (!room.yearGuessMode && room.players?.length === 2 && (room.winnerIds || []).includes(playerId)) {
      bumpWeeklyChallengeProgress(user.uid, "duelWins", 1).catch(() => {});
    }
    (async () => {
      try {
        // Zabezpieczenie GLOBALNE (nie tylko lokalne w tej karcie przeglądarki) —
        // gdyby to samo konto było zalogowane naraz na dwóch urządzeniach,
        // każde z nich niezależnie próbowałoby przyznać nagrody za tę samą
        // grę. Transakcja w Firestore gwarantuje, że wygra dokładnie jedno.
        const rewardMarkerId = `${roomId}_${marker}_${user.uid}`;
        const rewardMarkerRef = doc(db, "gameRewardsProcessed", rewardMarkerId);

        // Zgadnij Rok ma od tej wersji całkowicie osobny ranking. Zapisujemy
        // go idempotentnie PRZED głównym markerem nagród, żeby ewentualne
        // przerwanie procesu można było dokończyć po ponownym wejściu.
        if (room.yearGuessMode) {
          const yearGuessWon = (room.winnerIds || []).includes(playerId);
          await recordYearGuessRankingResult(user.uid, rewardMarkerId, {
            score: room.yearGuessScores?.[playerId] || 0,
            won: yearGuessWon,
            exactYears: room.yearGuessExactCounts?.[playerId] || 0,
          }).catch(() => false);
          // Zgadnij Rok zostaje przy swoim OSOBNYM rankingu (wyżej), ale ma
          // też zasilać globalne, dożywotnie statystyki "rozegrane/wygrane"
          // w profilu oraz wyzwania tygodniowe — to świadomy wyjątek od
          // pełnej separacji trybu, ustalony z użytkownikiem.
          if (!room.practiceYearGuessMode) {
            recordGameResult(user.uid, yearGuessWon).catch(() => {});
            bumpWeeklyChallengeProgress(user.uid, "gamesPlayed", 1).catch(() => {});
            if (yearGuessWon) bumpWeeklyChallengeProgress(user.uid, "gamesWon", 1).catch(() => {});
          }
          // Odświeżamy profil nawet wtedy, gdy wynik zapisało już drugie
          // urządzenie tego samego konta — hub rankingu od razu pokaże stan aktualny.
          getStats(user.uid).then((fresh) => fresh && setStats(fresh)).catch(() => {});
        }

        let shouldProcess = false;
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(rewardMarkerRef);
          if (snap.exists() && snap.data()?.processedAt) return;
          shouldProcess = true;
          tx.set(rewardMarkerRef, { processedAt: Date.now() }, { merge: true });
        });
        if (!shouldProcess) return;

        const { items: xpItems, total: baseTotal } = room.yearGuessMode
          ? computeYearGuessXp(room, playerId)
          : computeGameEndXp(room, playerId);
        const before = await getStats(user.uid);
        const oldXp = before?.xp || 0;
        const hadDoubleXp = !!before?.doubleXpNextGame && baseTotal > 0;
        const total = hadDoubleXp ? baseTotal * 2 : baseTotal;
        let grandTotal = total;
        if (total) await awardXp(user.uid, total);
        if (hadDoubleXp) consumeDoubleXpFlag(user.uid).catch(() => {});
        const xpItemsForReveal = hadDoubleXp ? [...xpItems, { label: "✨ Podwójne XP", amount: baseTotal }] : xpItems;

        // wyzwania tygodniowe "gamesPlayed"/"gamesWon" oraz ranking sezonowy
        // przeniesione do niezawodnego, wspólnego miejsca przy końcu gry
        // (patrz komentarz przy recordGameResult) — tu zostaje tylko seria,
        // bo to jedyna wartość liczona per-gracz, do której akurat ten
        // efekt i tak ma już dostęp
        const myBestStreak = room.gameBestStreaks?.[playerId] || 0;
        if (myBestStreak > 0) bumpWeeklyChallengeProgress(user.uid, "bestStreak", myBestStreak).catch(() => {});

        setMyXp(oldXp + grandTotal);

        // liczniki potrzebne wyłącznie do osiągnięć
        const won = (room.winnerIds || []).includes(playerId);
        const myCards = (room.playedCards || []).filter((c) => c.playerId === playerId && !c.bought);
        const perfectGame = (room.target || 0) >= 7 && myCards.length > 0 && myCards.every((c) => c.correct);
        const opponents = room.players.filter((p) => p.authed && p.id !== playerId).map((p) => p.id);
        const nowHour = new Date().getHours();
        const nightGame = nowHour >= 0 && nowHour < 5;
        const frugalFinish = (room.tokens?.[playerId] || 0) >= 5;
        updateAchievementCounters(user.uid, { won, perfectGame, opponents, playerCount: room.players.length, nightGame, frugalFinish }).catch(() => {});

        // HITCOIN + losowanie karty
        const hcResult = room.yearGuessMode ? computeYearGuessHitcoin(room, playerId) : computeGameEndHitcoin(room, playerId);
        if (hcResult.total) {
          await awardHitcoin(user.uid, hcResult.total);
          setMyHitcoin((prev) => (prev || 0) + hcResult.total);
          bumpWeeklyChallengeProgress(user.uid, "hitcoinEarned", hcResult.total).catch(() => {});
        }
        const pool = await getLiveLibraryPool();
        const drawResult = await drawCardAfterGame(user.uid, pool);
        if (drawResult?.rarity && ["zlota", "platynowa", "diamentowa"].includes(drawResult.rarity)) {
          bumpWeeklyChallengeProgress(user.uid, "cardGoldPlus", 1).catch(() => {});
        }
        // jeden, spójny obiekt napędzający animowane podsumowanie
        // (poziom → XP → HITCOIN → karta), zamiast dwóch osobnych,
        // statycznych paneli sprzed tej zmiany
        const finalStandingsForReveal = room.yearGuessMode
          ? [...(room.players || [])].sort((a, b) => (room.yearGuessScores?.[b.id] || 0) - (room.yearGuessScores?.[a.id] || 0))
          : computeFinalStandings(room);
        const finalPlaceIndex = finalStandingsForReveal.findIndex((p) => p.id === playerId);
        const finalPlace = (room.winnerIds || []).includes(playerId) ? 1 : Math.max(1, finalPlaceIndex + 1);
        const myDecisionTimes = room.decisionTimes?.[playerId] || [];
        const avgDecisionMs = myDecisionTimes.length
          ? Math.round(myDecisionTimes.reduce((sum, value) => sum + value, 0) / myDecisionTimes.length)
          : 0;
        setGameEndReveal({
          xpItems: xpItemsForReveal,
          oldXp,
          hitcoinItems: hcResult.items,
          hitcoinTotal: hcResult.total,
          card: drawResult,
          meta: {
            place: finalPlace,
            playerCount: room.players?.length || 0,
            won: (room.winnerIds || []).includes(playerId),
            scoreValue: room.yearGuessMode ? (room.yearGuessScores?.[playerId] || 0) : (room.timelines?.[playerId]?.length || 0),
            scoreUnit: room.yearGuessMode ? "pkt" : "kart",
            guessesCorrect: room.gameGuesses?.[playerId] || 0,
            bestStreak: room.gameBestStreaks?.[playerId] || 0,
            avgDecisionMs,
          },
        });
        setShowGameEndRevealPopup(true);
      } catch (e) {
        // ciche niepowodzenie — najwyżej XP z tej gry się nie doliczy
      }
    })();
  }, [screen, room?.winnerIds, toMillis(room?.expireAt), user, playerId]);

  // Koniec gry w trybie "Playlista dnia" — osobny efekt, bo ta gra ma
  // celowo practiceMode:true (żeby ominąć zwykłe liczenie XP/wygranych),
  // a jej własna nagroda liczy się tutaj według innych zasad.
  const dailyPlaylistProcessedRef = useRef(null);
  useEffect(() => {
    if (screen !== "gameover" || !room?.dailyPlaylistMode || !user) return;
    const marker = toMillis(room?.expireAt);
    if (!marker || dailyPlaylistProcessedRef.current === marker) return;
    dailyPlaylistProcessedRef.current = marker;
    (async () => {
      try {
        const rewardMarkerRef = doc(db, "gameRewardsProcessed", `${roomId}_${marker}_${user.uid}`);
        let shouldProcess = false;
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(rewardMarkerRef);
          if (snap.exists()) return;
          shouldProcess = true;
          tx.set(rewardMarkerRef, { processedAt: Date.now() });
        });
        if (!shouldProcess) return;

        const score = (room.playedCards || []).filter((c) => c.playerId === playerId && c.correct).length;
        const timeMs = (room.decisionTimes?.[playerId] || []).reduce((a, b) => a + b, 0);
        await recordDailyPlaylistScore(user.uid, name.trim() || user.displayName || "Gracz", room.dailyPlaylistDayKey, score, timeMs);
        let xp = 25; // udział
        if (score === 10) xp += 100; // wszystkie 10 poprawnie
        const before = await getStats(user.uid);
        const oldXp = before?.xp || 0;
        const oldLevel = levelFromXp(oldXp).level;
        await awardXp(user.uid, xp);
        setMyXp(oldXp + xp);
        const newLevel = levelFromXp(oldXp + xp).level;
        if (newLevel > oldLevel) {
          setLevelUpInfo({ level: newLevel });
          setTimeout(() => setLevelUpInfo(null), 5000);
        }
      } catch (e) {
        // ciche niepowodzenie
      }
    })();
  }, [screen, room?.dailyPlaylistMode, toMillis(room?.expireAt), user, playerId]);

  // Koniec meczu turniejowego — zapisuje wynik do drabinki. Żadnego XP tutaj
  // nie przyznajemy — rozliczenie (zwycięzca zgarnia pulę, przegrani tracą
  // wpisowe) dzieje się dopiero po zakończeniu CAŁEGO turnieju.
  const tournamentMatchProcessedRef = useRef(null);
  useEffect(() => {
    if (screen !== "gameover" || !room?.tournamentMode || !user) return;
    const marker = toMillis(room?.expireAt);
    if (!marker || tournamentMatchProcessedRef.current === marker) return;
    tournamentMatchProcessedRef.current = marker;
    (async () => {
      try {
        const score = (room.playedCards || []).filter((c) => c.playerId === playerId && c.correct).length;
        const timeMs = (room.decisionTimes?.[playerId] || []).reduce((a, b) => a + b, 0);
        await recordTournamentMatchResult(room.tournamentId, room.tournamentRoundNumber, room.tournamentMatchId, user.uid, score, timeMs);
        const pool = await getDailyFeaturesPool();
        await checkAndAdvanceTournament(room.tournamentId, pool);
        const freshTournament = await fetchTournament(room.tournamentId);
        if (freshTournament?.status === "completed") {
          setLastCompletedTournament(freshTournament);
          setActiveTournament(null);
          await settleTournamentXpIfNeeded(room.tournamentId);
        } else setActiveTournament(freshTournament);
      } catch (e) {
        // ciche niepowodzenie
      }
    })();
  }, [screen, room?.tournamentMode, toMillis(room?.expireAt), user, playerId]);

  // Koniec meczu ligowego — identyczny mechanizm co mecz turniejowy, tylko
  // zapisuje też pełny przebieg (playedCards) do późniejszego podglądu
  // szczegółów meczu, i rozlicza się przez silnik ligi, nie drabinki.
  const leagueMatchProcessedRef = useRef(null);
  useEffect(() => {
    if (screen !== "gameover" || !room?.leagueMode || !user) return;
    const marker = toMillis(room?.expireAt);
    if (!marker || leagueMatchProcessedRef.current === marker) return;
    leagueMatchProcessedRef.current = marker;
    (async () => {
      try {
        const myCards = (room.playedCards || []).filter((c) => c.playerId === playerId);
        const score = myCards.filter((c) => c.correct).length;
        const timeMs = (room.decisionTimes?.[playerId] || []).reduce((a, b) => a + b, 0);
        await recordLeagueMatchResult(room.leagueId, room.leagueRoundNumber, room.leagueMatchId, user.uid, score, timeMs, myCards);
        const pool = await getDailyFeaturesPool();
        await checkAndAdvanceLeague(room.leagueId, pool);
        const freshLeague = await fetchTournament(room.leagueId);
        await syncLeagueStats(freshLeague);
        if (freshLeague?.status === "completed") {
          setLastCompletedLeague(freshLeague);
          setActiveLeague(null);
          await settleLeagueRewardsIfNeeded(room.leagueId);
        } else setActiveLeague(freshLeague);
      } catch (e) {
        // ciche niepowodzenie
      }
    })();
  }, [screen, room?.leagueMode, toMillis(room?.expireAt), user, playerId]);

  async function loadHeadToHeadStats() {
    if (!user) return;
    setH2hExpanded(null);
    try {
      const rows = await fetchHeadToHeadOpponents(user.uid);
      setH2hOpponents(rows || []);
    } catch {
      setH2hOpponents([]);
    }
  }

  async function openStats() {
    if (!user) return;
    const s = await getStats(user.uid);
    setStats(s);
    setShowStats(true);
    loadHeadToHeadStats();
    getSongCount().then((c) => c !== null && setTotalSongCount(c));
  }

  async function handleClaimAchievement(achievement) {
    if (!user) return;
    try {
      await claimAchievementXp(user.uid, achievement.id, achievement.xp);
      const newStats = await getStats(user.uid);
      const oldLevel = levelFromXp(myXp || 0).level;
      setStats(newStats);
      setMyXp(newStats.xp);
      const newLevel = levelFromXp(newStats.xp).level;
      if (newLevel > oldLevel) {
        setLevelUpInfo({ level: newLevel });
        setTimeout(() => setLevelUpInfo(null), 5000);
      }
    } catch (e) {
      setError("Błąd odbierania XP: " + e.message);
    }
  }

  async function openLeaderboard(sortBy = leaderboardSort) {
    setLeaderboardSort(sortBy);
    setLeaderboard(null);
    setViewingPlayer(null);
    setShowLeaderboard(true);
    try {
      const list = await getLeaderboard(10, sortBy);
      setLeaderboard(list);
    } catch (e) {
      // pierwsza próba czasem pada na chwilowy problem z połączeniem —
      // cicho próbujemy jeszcze raz, zanim pokażemy błąd
      try {
        await new Promise((r) => setTimeout(r, 600));
        const list = await getLeaderboard(10, sortBy);
        setLeaderboard(list);
      } catch (e2) {
        setLeaderboard([]);
        setError("Nie udało się wczytać rankingu: " + e2.message);
      }
    }
  }

  async function openSeasonLeaderboard(sortBy = seasonLeaderboardSort, seasonKey = seasonLeaderboardKey) {
    const key = seasonKey || currentSeasonKey();
    setSeasonLeaderboardSort(sortBy);
    setSeasonLeaderboardKey(key);
    setSeasonLeaderboard(null);
    try {
      if (key === currentSeasonKey()) processSeasonRewardsIfNeeded().catch(() => {});
      const list = await getSeasonLeaderboard(10, sortBy, key);
      setSeasonLeaderboard(list);
    } catch (e) {
      try {
        await new Promise((r) => setTimeout(r, 600));
        const list = await getSeasonLeaderboard(10, sortBy, key);
        setSeasonLeaderboard(list);
      } catch (e2) {
        setSeasonLeaderboard([]);
      }
    }
  }

  async function viewPlayerProfile(p) {
    if (!p?.uid) return;
    const s = await getStats(p.uid);

    // Profil pokazuje prawdziwy stan kolekcji względem aktualnej biblioteki,
    // dlatego liczymy dostępne karty z żywej bazy, a nie ze starego fallbacku.
    let livePool = [];
    try {
      livePool = await getLiveLibraryPool();
    } catch {
      livePool = Array.isArray(librarySongs) ? librarySongs : [];
    }

    const rarityKeys = ["winyl", "srebrna", "zlota", "platynowa", "diamentowa"];
    const collection = s?.cardCollection || {};
    const totalsByRarity = Object.fromEntries(rarityKeys.map((key) => [key, 0]));
    const ownedFromCollection = Object.fromEntries(rarityKeys.map((key) => [key, 0]));
    (livePool || []).forEach((song) => {
      const rarity = effectiveRarity(song);
      if (totalsByRarity[rarity] === undefined) totalsByRarity[rarity] = 0;
      if (ownedFromCollection[rarity] === undefined) ownedFromCollection[rarity] = 0;
      totalsByRarity[rarity] += 1;
      if (collection[song.id]) ownedFromCollection[rarity] += 1;
    });

    const storedOwnedByRarity = s?.cardsByRarity || {};
    const byRarity = Object.fromEntries(rarityKeys.map((key) => [key, {
      owned: (livePool || []).length ? Number(ownedFromCollection[key] || 0) : Number(storedOwnedByRarity[key] || 0),
      total: Number(totalsByRarity[key] || 0),
    }]));
    const uniqueOwned = Object.keys(collection).length;
    const totalCopies = Object.values(collection).reduce((sum, count) => sum + Number(count || 0), 0);

    setViewingPlayer({
      uid: p.uid,
      username: p.username || p.name || s?.username || "Gracz",
      stats: s,
      collectionSummary: {
        byRarity,
        uniqueOwned,
        totalCopies,
        totalAvailable: (livePool || []).length,
      },
    });
  }

  async function handleSpinDailyWheel() {
    if (!user || dailyWheelBusy || dailyWheelSpinning) return;
    const today = currentDayKey();
    if (stats?.lastDailyHitcoinDate === today) {
      setDailyWheelResult({ id: "already-claimed", type: "claimed", label: "NAGRODA JUŻ ODEBRANA", sublabel: "Wróć jutro po kolejne losowanie." });
      return;
    }
    setDailyWheelBusy(true);
    setError("");
    try {
      const pool = await getLiveLibraryPool();
      const won = await claimDailyWheelReward(user.uid, today, pool);
      if (!won) {
        // Stan mógł zmienić się na innym urządzeniu. Odświeżamy profil zamiast
        // zostawiać użytkownika z przyciskiem, który pozornie nic nie robi.
        const fresh = await getStats(user.uid).catch(() => null);
        if (fresh) {
          setStats(fresh);
          setMyXp(fresh.xp || 0);
          setMyHitcoin(fresh.hitcoin || 0);
        }
        setDailyWheelResult({ id: "already-claimed", type: "claimed", label: "NAGRODA JUŻ ODEBRANA", sublabel: "Wróć jutro po kolejne losowanie." });
        setDailyWheelBusy(false);
        return;
      }
      const seg =
        DAILY_WHEEL_SEGMENTS_WITH_ANGLES.find((s) => s.id === won.id) ||
        DAILY_WHEEL_SEGMENTS_WITH_ANGLES.find((s) => s.id === "hc50") ||
        DAILY_WHEEL_SEGMENTS_WITH_ANGLES[0];
      const spins = 6;
      const target = dailyWheelRotation + spins * 360 + (360 - seg.midAngle) - (dailyWheelRotation % 360);
      setDailyWheelResult(null);
      setDailyWheelSpinning(true);
      setDailyWheelRotation(target);
      setTimeout(() => {
        setDailyWheelSpinning(false);
        setDailyWheelBusy(false);
        setDailyWheelResult(won);
        setStats((prev) => {
          if (!prev) return prev;
          const next = { ...prev, lastDailyHitcoinDate: today };
          if (won.type === "hitcoin") {
            next.hitcoin = (prev.hitcoin || 0) + won.amount;
            setMyHitcoin((h) => (h || 0) + won.amount);
          } else if (won.type === "xp") {
            next.xp = (prev.xp || 0) + won.amount;
            setMyXp((x) => (x || 0) + won.amount);
          } else if (won.type === "doubleXp") {
            next.doubleXpNextGame = true;
          } else if (won.type === "card" && won.song) {
            next.cardCollection = { ...(prev.cardCollection || {}) };
            next.cardCollection[won.song.id] = (next.cardCollection[won.song.id] || 0) + 1;
          }
          return next;
        });
        // Firestore jest źródłem prawdy — ciche odświeżenie zabezpiecza też
        // przypadek nagrody-karty i wszelkie przyszłe typy bonusów.
        getStats(user.uid).then((fresh) => {
          if (!fresh) return;
          setStats(fresh);
          setMyXp(fresh.xp || 0);
          setMyHitcoin(fresh.hitcoin || 0);
        }).catch(() => {});
        bumpWeeklyChallengeProgress(user.uid, "wheelSpins", 1).catch(() => {});
        if (won.type === "hitcoin") bumpWeeklyChallengeProgress(user.uid, "hitcoinEarned", won.amount).catch(() => {});
        if (won.type === "card") bumpWeeklyChallengeProgress(user.uid, "cardGoldPlus", 1).catch(() => {});
      }, 4300);
    } catch (e) {
      setError("Błąd losowania nagrody: " + e.message);
      setDailyWheelBusy(false);
      setDailyWheelSpinning(false);
    }
  }

  async function startHitRush() {
    if (!user) {
      setShowAuthForm(true);
      setError("Zaloguj się lub załóż konto, aby zagrać w Hit Rush. Trening jest dostępny bez konta.");
      return;
    }
    setBusy(true);
    let pool;
    try {
      const livePool = await getDailyFeaturesPool();
      pool = livePool.filter((s) => s.year && s.videoId);
    } catch (e) {
      setBusy(false);
      setError("Nie udało się pobrać bazy utworów. Sprawdź internet i spróbuj ponownie.");
      return;
    }
    setBusy(false);
    if (pool.length < 15) {
      pool = effectivePool.filter((s) => s.year && s.videoId && !normCategories(s.categories).includes("religijne"));
    }
    setBusy(false);
    if (pool.length < 15) {
      setError("Za mało utworów w bazie, żeby uruchomić Hit Rush.");
      return;
    }
    const referenceCard = pool[Math.floor(Math.random() * pool.length)];
    const usedIds = new Set([referenceCard.id]);
    const currentCard = pickNextHitRushSong(pool, referenceCard.year, 0, usedIds);
    if (!currentCard) {
      setError("Nie udało się dobrać utworów do Hit Rush.");
      return;
    }
    usedIds.add(currentCard.id);
    setHitRushResult(null);
    setHitRush({
      pool,
      referenceCard,
      currentCard,
      currentStartSeconds: randomStartSeconds(),
      score: 0,
      combo: 0,
      bestCombo: 0,
      correct: 0,
      wrong: 0,
      usedIds,
      timeLeft: HIT_RUSH_CONFIG.ROUND_SECONDS,
      running: true,
      feedback: null,
      answerReady: false,
      maxDifficulty: "easy",
    });
    setScreen("hitRush");
  }

  function answerHitRush(guess) {
    setHitRush((prev) => {
      // answerReady blokuje spamowanie zanim utwór faktycznie przejdzie walidację
      // i gracz usłyszy co najmniej krótki fragment.
      if (!prev || !prev.running || prev.feedback || !prev.answerReady) return prev;
      const isCorrect = guess === "earlier" ? prev.currentCard.year < prev.referenceCard.year : prev.currentCard.year > prev.referenceCard.year;
      const newCombo = isCorrect ? prev.combo + 1 : 0;
      const points = isCorrect ? computeHitRushPoints(newCombo) : 0;
      // Kampania ma sztywne 30 sekund: bez bonusów i kar do zegara.
      const timeBonus = isCorrect && !prev.campaign ? checkHitRushTimeBonus(newCombo) : 0;
      const timePenalty = !isCorrect && !prev.campaign ? HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY : 0;
      const nextTimeLeft = Math.max(0, prev.timeLeft + timeBonus - timePenalty);
      const goalReached = !!prev.campaign && newCombo >= (prev.comboGoal ?? 10);
      return {
        ...prev,
        feedback: { correct: isCorrect, year: prev.currentCard.year, points, timeBonus, timePenalty },
        score: prev.score + points,
        combo: newCombo,
        bestCombo: Math.max(prev.bestCombo, newCombo),
        correct: prev.correct + (isCorrect ? 1 : 0),
        wrong: prev.wrong + (isCorrect ? 0 : 1),
        timeLeft: nextTimeLeft,
        running: nextTimeLeft > 0 && !goalReached,
        goalReached,
        answerReady: false,
        maxDifficulty: isCorrect ? difficultyLabel(newCombo) : prev.maxDifficulty,
      };
    });
    setTimeout(() => {
      setHitRush((prev) => {
        if (!prev || !prev.feedback || !prev.running || prev.timeLeft <= 0) return prev;
        const newReference = prev.currentCard;
        const usedIds = new Set(prev.usedIds);
        usedIds.add(newReference.id);
        const nextCard = (prev.pickFn || pickNextHitRushSong)(prev.pool, newReference.year, prev.combo, usedIds);
        if (!nextCard) return { ...prev, running: false, timeLeft: 0, feedback: null, answerReady: false };
        usedIds.add(nextCard.id);
        return { ...prev, referenceCard: newReference, currentCard: nextCard, currentStartSeconds: randomStartSeconds(), usedIds, feedback: null, answerReady: false };
      });
    }, 900);
  }

  async function finishHitRush() {
    if (!hitRush) return;
    if (hitRush.campaign) {
      // Kampania: osobne nagrody — żadnego rankingu/XP/wyzwań Hit Rush.
      const bestCombo = hitRush.bestCombo;
      setHitRush(null);
      campaign.completePart({ bestCombo });
      return;
    }
    const result = { score: hitRush.score, correct: hitRush.correct, wrong: hitRush.wrong, bestCombo: hitRush.bestCombo, maxDifficulty: hitRush.maxDifficulty };
    setHitRushResult({ ...result, pending: true });
    if (user) {
      try {
        const res = await submitHitRushRun(user.uid, result);
        setHitRushResult({ ...result, ...res, pending: false });
        if (res.xpGain) setMyXp((x) => (x || 0) + res.xpGain);
        if (res.hitcoinGain) setMyHitcoin((h) => (h || 0) + res.hitcoinGain);
        bumpWeeklyChallengeProgress(user.uid, "hitRushCombo", result.bestCombo).catch(() => {});
        if (["gold", "platinum", "diamond"].includes(res.rank)) {
          bumpWeeklyChallengeProgress(user.uid, "hitRushGoldPlus", 1).catch(() => {});
        }
        if (res.hitcoinGain) bumpWeeklyChallengeProgress(user.uid, "hitcoinEarned", res.hitcoinGain).catch(() => {});
      } catch (e) {
        setHitRushResult({ ...result, pending: false, saveError: true });
      }
    } else {
      setHitRushResult({ ...result, pending: false, guestNoSave: true });
    }
  }

  useEffect(() => {
    if (!hitRush || !hitRush.running) return;
    const id = setInterval(() => {
      setHitRush((prev) => {
        if (!prev || !prev.running) return prev;
        // Nie zjadamy czasu, gdy YouTube jeszcze się ładuje, trwa minimalny
        // odsłuch albo pokazujemy 900 ms informacji po odpowiedzi.
        if (!prev.answerReady || prev.feedback) return prev;
        const timeLeft = prev.timeLeft - 1;
        return { ...prev, timeLeft: Math.max(0, timeLeft), running: timeLeft > 0 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [hitRush?.running]);

  useEffect(() => {
    if (hitRush && !hitRush.running && (hitRush.timeLeft === 0 || (hitRush.campaign && hitRush.goalReached)) && !hitRushResult) {
      finishHitRush();
    }
  }, [hitRush?.running, hitRush?.timeLeft, hitRush?.goalReached]);

  function unlockHitRushAudio() {
    const win = hitRushIframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
      win.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [100] }), "*");
      win.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
    }
  }

  function replayHitRushAudio() {
    const win = hitRushIframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [Number(hitRush?.currentStartSeconds || 0), true] }), "*");
    }
    unlockHitRushAudio();
  }

  // Autoplay na części przeglądarek potrafi nie ruszyć za pierwszym razem.
  // Ponawiamy bez zmiany punktów/czasu; przyciski pozostają zablokowane do
  // czasu potwierdzenia filmu przez validator + minimalnego odsłuchu.
  useEffect(() => {
    if (!hitRush?.currentCard || !hitRush.running) return;
    const timers = [180, 650, 1250].map((delay) => setTimeout(unlockHitRushAudio, delay));
    return () => timers.forEach(clearTimeout);
  }, [hitRush?.currentCard?.id, hitRush?.currentCard?.videoId, hitRush?.running]);

  const hitRushCurrentCardId = hitRush?.currentCard?.id || hitRush?.currentCard?.videoId || null;
  useEffect(() => {
    if (!hitRushCurrentCardId || !hitRush?.running || hitRush?.feedback) return;
    const validatorReady =
      playbackUx?.status === "ready" &&
      playbackUx?.mode === "hitRush" &&
      playbackUx?.cardId === hitRushCurrentCardId;
    if (!validatorReady) return;

    const timer = setTimeout(() => {
      setHitRush((prev) => {
        const prevCardId = prev?.currentCard?.id || prev?.currentCard?.videoId || null;
        if (!prev || !prev.running || prev.feedback || prevCardId !== hitRushCurrentCardId || prev.answerReady) return prev;
        return { ...prev, answerReady: true };
      });
    }, HIT_RUSH_CONFIG.MIN_LISTEN_MS);
    return () => clearTimeout(timer);
  }, [hitRushCurrentCardId, hitRush?.running, hitRush?.feedback, playbackUx?.status, playbackUx?.mode, playbackUx?.cardId]);

  // Kampania ("Trasa koncertowa") — cały stan i przebieg w campaign/useCampaign.js
  const campaign = useCampaign({
    screen, room, roomId, user, playbackUx, playerId, name, stats,
    setScreen, setError, setBusy, setRoomId, setRoom, setHitRush, setMyXp, setMyHitcoin, setStats,
    loadPool: getDailyFeaturesPool,
    enrichRows: enrichPlayerRows,
    requestLogin: (msg) => { setShowAuthForm(true); setError(msg); },
  });

  async function handleClaimWeeklyChallengeReward(challengeId) {
    if (!user) return;
    try {
      const res = await claimWeeklyChallenge(user.uid, challengeId);
      if (res.ok) {
        setMyXp((x) => (x || 0) + res.xp);
        if (res.hitcoin) setMyHitcoin((h) => (h || 0) + res.hitcoin);
        const s = await getStats(user.uid);
        setStats(s);
      }
    } catch (e) {
      setError("Błąd odbioru nagrody: " + e.message);
    }
  }

  async function handleClaimRewardNotice() {
    if (!user?.uid || !rewardNotice?.claimRequired || !rewardNotice?.claimId || rewardClaimBusy) return;
    setRewardClaimBusy(true);
    setRewardClaimError("");
    try {
      const result = await claimWeeklyRankingReward(user.uid, rewardNotice.claimId);
      if (!result?.ok && !result?.alreadyClaimed) throw new Error("Nie udało się odebrać nagrody.");

      const freshStats = await getStats(user.uid);
      setStats(freshStats);
      setMyXp(freshStats?.xp || 0);
      setMyHitcoin(freshStats?.hitcoin || 0);

      setRewardNotice(null);
      const nextNotice = await consumeNextRewardNotice(user.uid);
      if (nextNotice) setRewardNotice(nextNotice);
    } catch (e) {
      setRewardClaimError(e?.message || "Nie udało się odebrać nagrody.");
    } finally {
      setRewardClaimBusy(false);
    }
  }

  async function loadHitRushLeaderboard(period) {
    setHitRushLeaderboardPeriod(period);
    setHitRushLeaderboard(null);
    try {
      if (period === "weekly") {
        processHitRushWeeklyRewardsIfNeeded().catch((e) => console.error("Błąd rozliczania nagród tygodniowych Hit Rush:", e));
      }
      const list = await fetchHitRushLeaderboard(period);
      setHitRushLeaderboard(await enrichPlayerRows(list));
    } catch (e) {
      console.error(`Błąd ładowania rankingu Hit Rush (${period}):`, e);
      setHitRushLeaderboard([]);
      setError(`Nie udało się załadować rankingu (${period}): ${e.message}`);
    }
  }

  async function handleAvatarUpload(file) {
    if (!user || !file) return;
    if (!file.type.startsWith("image/")) {
      setError("Wybierz plik obrazu (JPG, PNG itp.).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Zdjęcie jest za duże — maksymalnie 3MB.");
      return;
    }
    setAvatarUploadBusy(true);
    setError("");
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `avatars/${user.uid}.${ext}`;
      const fileRef = storageRef(storage, path);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      await setAvatarUrl(user.uid, url);
      setStats((prev) => (prev ? { ...prev, avatarUrl: url } : prev));
    } catch (e) {
      console.error("Błąd uploadu avatara:", e);
      setError("Błąd wgrywania zdjęcia: " + e.message + " — sprawdź reguły Firebase Storage (Storage → Rules w konsoli Firebase).");
    } finally {
      setAvatarUploadBusy(false);
    }
  }

  useEffect(() => {
    if (!roomId) return;
    const ref = doc(db, "rooms", roomId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          forgetRecentRoom(roomId);
          setError("Ten pokój przestał istnieć.");
          setRoom(null);
          return;
        }
        const data = snap.data();
        if (data.players && !data.players.some((p) => p.id === playerId)) {
          forgetRecentRoom(roomId);
          setRoomId(null);
          setRoom(null);
          setScreen("home");
          setError("Zostałeś usunięty z pokoju przez hosta.");
          return;
        }
        setRoom(data);
        setScreen(data.status);
      },
      (err) => setError("Błąd połączenia: " + err.message)
    );
    return () => unsub();
  }, [roomId, playerId, forgetRecentRoom]);

  // reset local per-round UI whenever the shared card changes
  const timeoutFiredRef = useRef(false);
  useEffect(() => {
    setChosenSlot(null);
    setIsPlaying(false);
    setPlayElapsed(0);
    setGuessArtist("");
    setGuessTitle("");
    timeoutFiredRef.current = false;
    if (playIntervalRef.current) clearInterval(playIntervalRef.current);
  }, [room?.currentCard?.id, toMillis(room?.openerCreatedAt), room?.openerWinnerId]);

  // domyślnie podążamy za aktywnym graczem, ale reset następuje dopiero
  // na początku nowej tury — w trakcie tej samej tury wybór widza się utrzymuje
  useEffect(() => {
    setViewedPlayerId(null);
  }, [room?.currentPlayerId]);

  // 60s total decision timer, liczony od serwerowego znacznika turnStartedAt
  // (nie zegara żadnego konkretnego telefonu — eliminuje rozjazdy między urządzeniami).
  // Mechanizm awaryjny: jeśli aktywny gracz nie zdąży (zablokowany ekran,
  // karta w tle), dowolny inny gracz wymusza timeout po dodatkowym czasie.
  useEffect(() => {
    if (decisionIntervalRef.current) clearInterval(decisionIntervalRef.current);
    const turnStartedAtMs = toMillis(room?.turnStartedAt);
    if (screen !== "playing" || !turnStartedAtMs) return;
    const turnDeadlineMs = turnStartedAtMs + (room?.decisionSeconds || DECISION_SECONDS) * 1000;

    const FALLBACK_EXTRA_MS = 8000;
    const isResponsible = room.currentPlayerId === playerId;
    const tick = () => {
      const msLeft = turnDeadlineMs - Date.now();
      const left = Math.max(0, Math.ceil(msLeft / 1000));
      setDecisionLeft(left);
      const shouldFire = isResponsible ? msLeft <= 0 : msLeft <= -FALLBACK_EXTRA_MS;
      if (shouldFire && !timeoutFiredRef.current) {
        timeoutFiredRef.current = true;
        handleTimeout();
      }
    };
    tick();
    decisionIntervalRef.current = setInterval(tick, 500);
    return () => clearInterval(decisionIntervalRef.current);
  }, [screen, toMillis(room?.turnStartedAt), room?.currentPlayerId, room?.decisionSeconds]);

  // automatyczne przejście do kolejnej tury po wyniku rundy (licznik 3-2-1);
  // normalnie robi to klient gracza, którego tura się kończy — ale gdyby jego
  // urządzenie akurat "zasnęło" (zablokowany ekran, karta w tle), dowolny
  // inny gracz przejmuje to po dłuższym czasie oczekiwania (mechanizm awaryjny)
  const advanceFiredRef = useRef(null);
  const [advanceCountdown, setAdvanceCountdown] = useState(null);
  useEffect(() => {
    const resultAtMs = toMillis(room?.resultAt);
    if (screen !== "roundResult" || !resultAtMs) {
      setAdvanceCountdown(null);
      return;
    }
    const ADVANCE_SECONDS = 5;
    const FALLBACK_EXTRA_MS = 8000; // dodatkowy czas, zanim ktoś inny przejmie
    const isResponsible = room.currentPlayerId === playerId;
    const tick = () => {
      const elapsedMs = Date.now() - resultAtMs;
      const left = Math.max(0, ADVANCE_SECONDS - elapsedMs / 1000);
      setAdvanceCountdown(Math.ceil(left));
      const shouldFire = isResponsible ? left <= 0 : elapsedMs >= ADVANCE_SECONDS * 1000 + FALLBACK_EXTRA_MS;
      if (shouldFire && advanceFiredRef.current !== resultAtMs) {
        advanceFiredRef.current = resultAtMs;
        nextRound();
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [screen, toMillis(room?.resultAt), room?.currentPlayerId, room?.lastResult?.correct]);

  // 20s na głosowanie — kto nie zdąży zagłosować, liczy się jako "TAK";
  // każdy klient odpowiada tylko za swój własny (domyślny) głos. DODATKOWO:
  // jeśli czyjeś urządzenie akurat "zasnęło" (zablokowany ekran, karta w tle)
  // i jego automatyczny głos nigdy się nie odpali, gra utknęłaby w głosowaniu
  // na zawsze — dlatego gracz który zgadywał (najbardziej zainteresowany
  // zakończeniem rundy) po dodatkowych 8s sam rozstrzyga głosowanie,
  // traktując wszystkie brakujące głosy jako "TAK", dokładnie tak samo jak
  // zrobiłby to każdy z automatycznych głosów z osobna.
  const votingAutoVoteFiredRef = useRef(null);
  const votingForceResolveFiredRef = useRef(null);
  const [votingCountdown, setVotingCountdown] = useState(null);
  useEffect(() => {
    const votingStartedAtMs = toMillis(room?.votingStartedAt);
    if (screen !== "voting" || !votingStartedAtMs) {
      setVotingCountdown(null);
      return;
    }
    const votingDeadlineMs = votingStartedAtMs + VOTING_SECONDS * 1000;
    const FORCE_RESOLVE_EXTRA_MS = 8000; // tyle dodatkowo czekamy, zanim gracz-zgadujący sam rozstrzyga
    const tick = () => {
      const left = Math.max(0, Math.ceil((votingDeadlineMs - Date.now()) / 1000));
      setVotingCountdown(left);
      const alreadyVoted = room.votes?.[playerId] !== undefined;
      if (
        left <= 0 &&
        playerId !== room.currentPlayerId &&
        !alreadyVoted &&
        votingAutoVoteFiredRef.current !== votingStartedAtMs
      ) {
        votingAutoVoteFiredRef.current = votingStartedAtMs;
        castVote(true);
      }
      const overdueMs = Date.now() - votingDeadlineMs;
      if (
        playerId === room.currentPlayerId &&
        overdueMs >= FORCE_RESOLVE_EXTRA_MS &&
        votingForceResolveFiredRef.current !== votingStartedAtMs
      ) {
        votingForceResolveFiredRef.current = votingStartedAtMs;
        forceResolveVoting();
      }
    };
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [screen, toMillis(room?.votingStartedAt), room?.currentPlayerId, room?.votes, playerId]);

  // dźwięk trafienia/pudła (i braw przy zaliczonym zgadywaniu) — leci
  // u każdego gracza w chwili ujawnienia wyniku rundy
  const soundPlayedRef = useRef(null);
  useEffect(() => {
    const resultAtMs = toMillis(room?.resultAt);
    if (screen !== "roundResult" || !resultAtMs) return;
    if (soundPlayedRef.current === resultAtMs) return;
    soundPlayedRef.current = resultAtMs;
    if (room.lastResult?.correct) playCorrectSound();
    else playWrongSound();
    if (room.lastResult?.tokenAwarded) setTimeout(() => playApplause(), 250);
  }, [screen, toMillis(room?.resultAt)]);

  // minigra "kto zaczyna": 3s odliczanie na pełnym ekranie, muzyka odtwarza
  // się automatycznie wszystkim, 20s na odpowiedź; jeśli nikt nie trafi,
  // host (jedyny gwarantowany klient) rozstrzyga na siebie
  const OPENER_COUNTDOWN_MS = 3000;
  const OPENER_ANSWER_MS = 20000;
  const OPENER_REVEAL_MS = 5000; // dłuższy czas na pokazanie zwycięzcy przed startem
  const [openerPhase, setOpenerPhase] = useState("countdown"); // "countdown" | "answering"
  const [openerCountdownNum, setOpenerCountdownNum] = useState(3);
  const [openerLockedOut, setOpenerLockedOut] = useState(false);
  const openerFallbackFiredRef = useRef(null);
  const openerFinalizeFiredRef = useRef(null);
  const [openerRevealCountdown, setOpenerRevealCountdown] = useState(null);

  useEffect(() => {
    setOpenerLockedOut(false);
  }, [toMillis(room?.openerCreatedAt)]);

  useEffect(() => {
    const openerCreatedAtMs = toMillis(room?.openerCreatedAt);
    if (screen !== "opener" || !openerCreatedAtMs) return;
    const tick = () => {
      const elapsed = Date.now() - openerCreatedAtMs;
      setOpenerPhase(elapsed < OPENER_COUNTDOWN_MS ? "countdown" : "answering");
      setOpenerCountdownNum(Math.max(1, Math.ceil((OPENER_COUNTDOWN_MS - elapsed) / 1000)));
      const isHostNow = room.hostId === playerId;
      if (
        isHostNow &&
        !room.openerWinnerId &&
        elapsed >= OPENER_COUNTDOWN_MS + OPENER_ANSWER_MS &&
        openerFallbackFiredRef.current !== openerCreatedAtMs
      ) {
        openerFallbackFiredRef.current = openerCreatedAtMs;
        (async () => {
          try {
            const ref = doc(db, "rooms", roomId);
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(ref);
              const data = snap.data();
              if (data.status !== "opener" || data.openerWinnerId) return;
              tx.update(ref, {
                openerWinnerId: data.hostId,
                openerResolvedAt: serverTimestamp(),
              });
            });
          } catch (e) {
            // ciche niepowodzenie
          }
        })();
      }
    };
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [screen, toMillis(room?.openerCreatedAt), room?.openerWinnerId, room?.hostId, roomId, playerId]);

  // po wyłonieniu zwycięzcy minigry: pokazujemy wynik przez 5s (5 4 3 2 1),
  // a klient zwycięzcy finalizuje przejście do właściwej gry
  useEffect(() => {
    const openerResolvedAtMs = toMillis(room?.openerResolvedAt);
    if (screen !== "opener" || !room?.openerWinnerId || !openerResolvedAtMs) {
      setOpenerRevealCountdown(null);
      return;
    }
    const tick = () => {
      const left = Math.max(0, OPENER_REVEAL_MS - (Date.now() - openerResolvedAtMs)) / 1000;
      setOpenerRevealCountdown(Math.ceil(left));
      if (
        left <= 0 &&
        playerId === room.openerWinnerId &&
        openerFinalizeFiredRef.current !== openerResolvedAtMs
      ) {
        openerFinalizeFiredRef.current = openerResolvedAtMs;
        finalizeOpenerStart();
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [screen, room?.openerWinnerId, toMillis(room?.openerResolvedAt), playerId]);


  useEffect(() => {
    if (user?.displayName) saveName(user.displayName);
  }, [user?.displayName]);

  function saveName(v) {
    setName(v);
    localStorage.setItem("hitster-player-name", v);
  }

  async function createRoom() {
    if (!user) {
      setShowAuthForm(true);
      setError("Zaloguj się lub załóż konto, aby tworzyć pokoje. Trening jest dostępny bez konta.");
      return;
    }
    if (!name.trim()) return setError("Podaj swoje imię.");
    setBusy(true);
    setError("");
    try {
      if (user) checkQuickReturn(user.uid).catch(() => {});
      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      await setDoc(ref, {
        code,
        hostId: playerId,
        target: 10,
        status: "lobby",
        players: [{ id: playerId, uid: user?.uid || null, name: name.trim(), authed: !!user, avatarUrl: stats?.avatarUrl || null }],
        deck: [],
        deckIndex: 0,
        currentPlayerId: null,
        currentCard: null,
        startSeconds: 0,
        timelines: {},
        lastResult: null,
        winnerIds: [],
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // TTL: porzucone/niedokończone pokoje znikają po 24h
        messages: [],
        joinLocked: false,
      });
      setRoomId(code);
      rememberRecentRoom(code, "POKÓJ", Date.now() + 24 * 60 * 60 * 1000);
    } catch (e) {
      setError("Nie udało się stworzyć pokoju: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  // Osobna, lekka wersja tworzenia pokoju dla wyzwań 1v1 — zwraca kod, żeby
  // można było od razu przekazać go osobie wyzywającej (przez zaproszenie),
  // a przyjmujący wyzwanie od razu wchodzi do lobby jako host.
  async function createDuelRoom() {
    const code = generateRoomCode();
    const ref = doc(db, "rooms", code);
    await setDoc(ref, {
      code,
      hostId: playerId,
      target: 10,
      status: "lobby",
      players: [{ id: playerId, uid: user?.uid || null, name: name.trim() || user?.displayName || "Gracz", authed: !!user, avatarUrl: stats?.avatarUrl || null }],
      deck: [],
      deckIndex: 0,
      currentPlayerId: null,
      currentCard: null,
      startSeconds: 0,
      timelines: {},
      lastResult: null,
      winnerIds: [],
      createdAt: serverTimestamp(),
      expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      messages: [],
      joinLocked: false,
    });
    setRoomId(code);
    rememberRecentRoom(code, "POKÓJ 1V1", Date.now() + 24 * 60 * 60 * 1000);
    return code;
  }

  async function startPractice() {
    if (!name.trim() && !user) return setError("Podaj swoje imię.");
    setBusy(true);
    setError("");
    try {
      const basePool = await getLiveLibraryPool(practiceFilterMode === "categories" ? selectedCategories : []);
      const categoryFilterActive = !selectedCategories.includes("wszystkie") && selectedCategories.length > 0;
      const decadeFilterActive = !selectedPracticeDecades.includes("wszystkie") && selectedPracticeDecades.length > 0;

      let pool = basePool;
      if (practiceFilterMode === "decades") {
        // W widoku dekad nie ma osobnego przełącznika Religijne, więc zachowujemy
        // dotychczasową zasadę "Wszystkie" i nie wrzucamy ich do puli automatycznie.
        pool = basePool.filter((song) => !normCategories(song.categories).includes("religijne"));
        if (decadeFilterActive) pool = pool.filter((song) => matchesPracticeDecades(song, selectedPracticeDecades));
      } else {
        pool = categoryFilterActive
          ? basePool.filter((song) => normCategories(song.categories).some((category) => selectedCategories.includes(category)))
          : basePool.filter((song) => !normCategories(song.categories).includes("religijne"));
      }

      const target = practiceTarget && practiceTarget > 0 ? Number(practiceTarget) : 15;
      const needed = practiceVariant === "yearGuess" ? target : target + 7;
      if (pool.length < needed) {
        const filterNote = practiceFilterMode === "decades" && decadeFilterActive
          ? ` dla wybranych dekad (${selectedPracticeDecades.join(", ")})`
          : practiceFilterMode === "categories" && categoryFilterActive
            ? ` w wybranych kategoriach (${selectedCategories.join(", ")})`
            : "";
        setError(`Za mało utworów${filterNote} (masz ${pool.length}, potrzeba ${needed}).`);
        return;
      }

      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      const me = { id: playerId, uid: user?.uid || null, name: name.trim() || user?.displayName || "Gracz", authed: !!user, avatarUrl: stats?.avatarUrl || null };
      const commonPracticeData = {
        code,
        hostId: playerId,
        players: [me],
        winnerIds: [],
        messages: [],
        practiceMode: true,
        practiceVariant,
        practiceFilterMode,
        practiceDecades: practiceFilterMode === "decades" ? [...selectedPracticeDecades] : [],
        categories: practiceFilterMode === "categories" ? [...selectedCategories] : [],
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
      };

      if (practiceVariant === "yearGuess") {
        const songs = shuffle(pool).slice(0, target);
        await setDoc(ref, {
          ...commonPracticeData,
          target,
          status: "yearGuess",
          yearGuessMode: true,
          practiceYearGuessMode: true,
          gameSessionStartedAt: serverTimestamp(),
          yearGuessSongs: songs,
          yearGuessRoundIndex: 0,
          yearGuessScores: { [playerId]: 0 },
          yearGuessExactCounts: { [playerId]: 0 },
          yearGuessAnswers: {},
          yearGuessStartSeconds: randomStartSeconds(),
          yearGuessRoundStartedAtMs: Date.now(),
          yearGuessLastRound: null,
          yearGuessResultStartedAtMs: null,
          yearGuessGameOver: false,
        });
      } else {
        const deck = shuffle(pool).slice(0, needed);
        await setDoc(ref, {
          ...commonPracticeData,
          target,
          status: "playing",
          deck,
          deckIndex: 2,
          currentPlayerId: playerId,
          startingPlayerId: playerId,
          currentCard: deck[1],
          startSeconds: randomStartSeconds(),
          turnStartedAt: serverTimestamp(),
          timelines: { [playerId]: [deck[0]] },
          tokens: { [playerId]: 0 },
          lastResult: null,
          pendingGuess: null,
          votes: {},
          requiredApprovals: 0,
          resultAt: null,
          finishingRound: false,
          decisionTimes: {},
          gameStreaks: {},
          gameGuessStreaks: {},
          gameGuesses: {},
          gameBestStreaks: {},
          playedCards: [],
        });
      }
      setRoomId(code);
    } catch (e) {
      setError("Nie udało się rozpocząć treningu: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom(explicitCode, options = {}) {
    if (!user) {
      setShowAuthForm(true);
      setError("Zaloguj się lub załóż konto, aby dołączać do pokoi. Trening jest dostępny bez konta.");
      return false;
    }
    if (!name.trim()) { setError("Podaj swoje imię."); return false; }
    const code = (explicitCode || joinCode).trim().toUpperCase();
    if (!code) { setError("Podaj kod pokoju."); return false; }
    setBusy(true);
    setError("");
    try {
      if (user) checkQuickReturn(user.uid).catch(() => {});
      const ref = doc(db, "rooms", code);
      let joinedRoomData = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Nie znaleziono pokoju o tym kodzie.");
        const data = snap.data();
        joinedRoomData = data;
        if (options.yearGuessOnly && !data.yearGuessMode) {
          throw new Error("Ten kod prowadzi do zwykłego pokoju. Wpisz kod pokoju Zgadnij Rok.");
        }
        const players = Array.isArray(data.players) ? data.players : [];
        const already = players.some((p) => p.id === playerId);
        if (!already && (data.status !== "lobby" || data.joinLocked)) {
          throw new Error("Gra w tym pokoju już się rozpoczęła. Nie można dołączyć w trakcie rozgrywki.");
        }
        if (!already) {
          tx.update(ref, { players: [...players, { id: playerId, uid: user?.uid || null, name: name.trim(), authed: !!user, avatarUrl: stats?.avatarUrl || null }] });
        }
      });
      setRoomId(code);
      if (joinedRoomData && !joinedRoomData.practiceMode && !joinedRoomData.tournamentMode) {
        rememberRecentRoom(
          code,
          joinedRoomData.yearGuessMode ? "ZGADNIJ ROK" : "POKÓJ",
          toMillis(joinedRoomData.expireAt)
        );
      }
      return true;
    } catch (e) {
      setError(e.message || "Nie udało się dołączyć do pokoju.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Tworzenie pokoju dla trybu "Zgadnij Rok" — flaga ustawiona już od
  // razu przy tworzeniu (nie dopiero przy starcie gry), żeby lobby
  // wiedziało że ma pokazać inny ekran startu (bez wyboru liczby kart —
  // ten tryb ma zawsze 15 stałych rund).
  async function createYearGuessRoom() {
    if (!user) {
      setShowAuthForm(true);
      setError("Zaloguj się lub załóż konto, aby tworzyć pokoje.");
      return;
    }
    if (!name.trim()) return setError("Podaj swoje imię.");
    setBusy(true);
    setError("");
    try {
      checkQuickReturn(user.uid).catch(() => {});
      const code = generateRoomCode();
      const ref = doc(db, "rooms", code);
      await setDoc(ref, {
        code,
        hostId: playerId,
        status: "lobby",
        yearGuessMode: true,
        players: [{ id: playerId, uid: user?.uid || null, name: name.trim(), authed: !!user, avatarUrl: stats?.avatarUrl || null }],
        winnerIds: [],
        createdAt: serverTimestamp(),
        expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        messages: [],
        joinLocked: false,
      });
      setRoomId(code);
      rememberRecentRoom(code, "ZGADNIJ ROK", Date.now() + 24 * 60 * 60 * 1000);
    } catch (e) {
      setError("Nie udało się stworzyć pokoju: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  function copyCode() {
    if (!roomId) return;
    navigator.clipboard?.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function toggleCategory(slug) {
    setSelectedCategories((prev) => {
      if (slug === "wszystkie") return ["wszystkie"];
      const withoutAll = prev.filter((c) => c !== "wszystkie");
      const has = withoutAll.includes(slug);
      const next = has ? withoutAll.filter((c) => c !== slug) : [...withoutAll, slug];
      return next.length === 0 ? ["wszystkie"] : next;
    });
  }

  function togglePracticeDecade(key) {
    setSelectedPracticeDecades((prev) => {
      if (key === "wszystkie") return ["wszystkie"];
      const withoutAll = prev.filter((item) => item !== "wszystkie");
      const next = withoutAll.includes(key) ? withoutAll.filter((item) => item !== key) : [...withoutAll, key];
      return next.length ? next : ["wszystkie"];
    });
  }

  async function beginGame() {
    if (!room) return;
    if (!target || target < 1) {
      setError("Podaj liczbę kart do wygrania.");
      return;
    }
    setBusy(true);
    setError("");
    const ref = doc(db, "rooms", roomId);
    let joinLockHeld = false;
    try {
      // Najpierw przygotowujemy pulę. Dopiero tuż przed startem atomowo blokujemy
      // dołączanie i pobieramy ostateczną listę graczy. Dzięki temu nikt nie może
      // "wskoczyć" pomiędzy przygotowaniem talii a przejściem do rundy otwierającej.
      const basePool = await getLiveLibraryPool(selectedCategories);
      const filterActive = !selectedCategories.includes("wszystkie") && selectedCategories.length > 0;
      const pool = filterActive
        ? basePool.filter((s) => normCategories(s.categories).some((c) => selectedCategories.includes(c)))
        : basePool.filter((s) => !normCategories(s.categories).includes("religijne"));

      let players = [];
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Pokój już nie istnieje.");
        const data = snap.data();
        if (data.status !== "lobby" || data.joinLocked) throw new Error("Gra jest już uruchamiana albo została rozpoczęta.");
        players = Array.isArray(data.players) ? data.players : [];
        if (players.length < 2) throw new Error("Potrzeba minimum 2 graczy. Do gry solo użyj trybu Trening na ekranie głównym.");
        tx.update(ref, { joinLocked: true });
      });
      joinLockHeld = true;

      Object.keys(roomInviteSentTo).forEach((uid) => clearRoomInvite(uid, { fromUid: user?.uid, roomCode: roomId }).catch(() => {}));
      setRoomInviteSentTo({});

      const EXTRA_CARDS_PER_PLAYER = 7;
      const needed = players.length * (target + EXTRA_CARDS_PER_PLAYER);
      if (pool.length < needed + 1) {
        const catNote = filterActive ? ` w wybranych kategoriach (${selectedCategories.join(", ")})` : "";
        await updateDoc(ref, { joinLocked: false }).catch(() => {});
        joinLockHeld = false;
        setError(`Za mało utworów${catNote} (masz ${pool.length}, potrzeba ${needed + 1}: (${target}+${EXTRA_CARDS_PER_PLAYER}) × ${players.length} graczy + 1 na rundę otwierającą).`);
        return;
      }

      // +1 karta na minigrę "kto zaczyna" — osobna, nie wchodzi do talii rozgrywki
      const extended = shuffle(pool).slice(0, needed + 1);
      const openerCard = extended[0];
      const deck = extended.slice(1);
      const timelines = {};
      const tokens = {};
      players.forEach((p, i) => {
        timelines[p.id] = [deck[i]];
        tokens[p.id] = 1;
      });

      const decoys = shuffle(deck.filter((s) => s.id !== openerCard.id)).slice(0, 3);
      const shuffledOptions = shuffle([openerCard, ...decoys]);
      const openerCorrectIndex = shuffledOptions.findIndex((s) => s.id === openerCard.id);
      const openerOptions = shuffledOptions.map((s) => ({ artist: s.artist, title: s.title }));

      await updateDoc(ref, {
        status: "opener",
        joinLocked: true,
        target,
        categories: [...selectedCategories],
        gameSessionStartedAt: serverTimestamp(),
        deck,
        deckIndex: players.length + 1,
        currentCard: deck[players.length],
        startSeconds: randomStartSeconds(),
        timelines,
        tokens,
        lastResult: null,
        pendingGuess: null,
        votes: {},
        requiredApprovals: 0,
        resultAt: null,
        winnerIds: [],
        finishingRound: false,
        currentPlayerId: null,
        startingPlayerId: null,
        openerCard,
        openerOptions,
        openerCorrectIndex,
        openerStartSeconds: randomStartSeconds(),
        openerCreatedAt: serverTimestamp(),
        openerWinnerId: null,
        decisionTimes: {},
        gameStreaks: {},
        gameGuessStreaks: {},
        gameBestStreaks: {},
        playedCards: [],
      });
      joinLockHeld = false;
    } catch (e) {
      if (joinLockHeld) updateDoc(ref, { joinLocked: false }).catch(() => {});
      setError(e.message || "Nie udało się rozpocząć gry.");
    } finally {
      setBusy(false);
    }
  }

  async function answerOpener(index) {
    if (!room || room.status !== "opener" || room.openerWinnerId) return;
    try {
      const ref = doc(db, "rooms", roomId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "opener" || data.openerWinnerId) return;
        if (index !== data.openerCorrectIndex) return; // zła odpowiedź — nikt nie wygrywa
        tx.update(ref, {
          openerWinnerId: playerId,
          openerResolvedAt: serverTimestamp(),
        });
      });
    } catch (e) {
      setError("Błąd rundy otwierającej: " + e.message);
    }
  }

  // dopiero po chwili wyświetlania wyniku ("X zaczyna!") faktycznie
  // przechodzimy do właściwej gry — wywołuje to klient zwycięzcy
  async function finalizeOpenerStart() {
    try {
      const ref = doc(db, "rooms", roomId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "opener" || !data.openerWinnerId) return;
        tx.update(ref, {
          status: "playing",
          currentPlayerId: data.openerWinnerId,
          startingPlayerId: data.openerWinnerId,
          turnStartedAt: serverTimestamp(),
          // bonus za zwycięstwo w minigrze: zaczynający ma o 1 token więcej
          tokens: { ...(data.tokens || {}), [data.openerWinnerId]: Number(data.tokens?.[data.openerWinnerId] || 0) + 1 },
        });
      });
      if (user) awardXp(user.uid, 10).catch(() => {}); // wygrana minigra "kto zaczyna"
    } catch (e) {
      // ciche niepowodzenie
    }
  }

  // ============================================================
  // TRYB "ZGADNIJ ROK" — osobny tryb multiplayer, ta sama baza utworów
  // i system pokoi co zwykła gra. 15 stałych rund, każdy słucha tego
  // samego utworu i wpisuje rok wydania.
  // ============================================================
  const YEAR_GUESS_ROUNDS = 15;
  const YEAR_GUESS_RESULT_SECONDS = 10;

  function computeYearGuessPoints(guessYear, actualYear) {
    const diff = Math.abs(guessYear - actualYear);
    if (diff === 0) return 10;
    if (diff <= 3) return 8;
    if (diff <= 5) return 6;
    if (diff <= 8) return 4;
    if (diff <= 10) return 2;
    return 0;
  }

  async function beginYearGuessGame() {
    if (!room) return;
    setBusy(true);
    setError("");
    const ref = doc(db, "rooms", roomId);
    let joinLockHeld = false;
    try {
      const basePool = await getLiveLibraryPool(selectedCategories);
      const filterActive = !selectedCategories.includes("wszystkie") && selectedCategories.length > 0;
      const pool = filterActive
        ? basePool.filter((s) => normCategories(s.categories).some((c) => selectedCategories.includes(c)))
        : basePool.filter((s) => !normCategories(s.categories).includes("religijne"));

      let players = [];
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Pokój już nie istnieje.");
        const data = snap.data();
        if (data.status !== "lobby" || data.joinLocked) throw new Error("Gra jest już uruchamiana albo została rozpoczęta.");
        players = Array.isArray(data.players) ? data.players : [];
        if (players.length < 2) throw new Error("Potrzeba minimum 2 graczy.");
        tx.update(ref, { joinLocked: true });
      });
      joinLockHeld = true;

      Object.keys(roomInviteSentTo).forEach((uid) => clearRoomInvite(uid, { fromUid: user?.uid, roomCode: roomId }).catch(() => {}));
      setRoomInviteSentTo({});

      if (pool.length < YEAR_GUESS_ROUNDS) {
        const catNote = filterActive ? ` w wybranych kategoriach (${selectedCategories.join(", ")})` : "";
        await updateDoc(ref, { joinLocked: false }).catch(() => {});
        joinLockHeld = false;
        setError(`Za mało utworów${catNote} (masz ${pool.length}, potrzeba ${YEAR_GUESS_ROUNDS}).`);
        return;
      }

      const songs = shuffle(pool).slice(0, YEAR_GUESS_ROUNDS);
      const scores = {};
      const exactCounts = {};
      players.forEach((p) => { scores[p.id] = 0; exactCounts[p.id] = 0; });

      await updateDoc(ref, {
        status: "yearGuess",
        joinLocked: true,
        yearGuessMode: true,
        categories: [...selectedCategories],
        gameSessionStartedAt: serverTimestamp(),
        yearGuessSongs: songs,
        yearGuessRoundIndex: 0,
        yearGuessScores: scores,
        yearGuessExactCounts: exactCounts,
        yearGuessAnswers: {},
        yearGuessStartSeconds: randomStartSeconds(),
        yearGuessRoundStartedAtMs: Date.now(),
        yearGuessLastRound: null,
        yearGuessResultStartedAtMs: null,
        yearGuessGameOver: false,
        winnerIds: [],
      });
      joinLockHeld = false;
    } catch (e) {
      if (joinLockHeld) updateDoc(ref, { joinLocked: false }).catch(() => {});
      setError(e.message || "Nie udało się rozpocząć gry.");
    } finally {
      setBusy(false);
    }
  }

  // Wspólna logika rozstrzygania rundy — wywoływana WEWNĄTRZ transakcji,
  // więc bezpieczna niezależnie od tego, czy wyzwoli ją "wszyscy
  // odpowiedzieli" (submitYearGuessAnswer) czy upłynięcie 60s
  // (forceResolveYearGuessRound). Kolejny klient, który trafi na już
  // rozstrzygniętą rundę, po prostu nic nie robi (status już nie "yearGuess").
  function resolveYearGuessRoundInTx(tx, ref, data, answers) {
    const song = data.yearGuessSongs[data.yearGuessRoundIndex];
    const results = (data.players || []).map((p) => {
      const answer = answers[p.id];
      const guessYear = answer ? answer.year : null;
      const points = guessYear === null ? 0 : computeYearGuessPoints(guessYear, song.year);
      return { playerId: p.id, name: p.name, year: guessYear, diff: guessYear === null ? null : Math.abs(guessYear - song.year), points };
    });
    const newScores = { ...(data.yearGuessScores || {}) };
    const newExactCounts = { ...(data.yearGuessExactCounts || {}) };
    results.forEach((r) => {
      newScores[r.playerId] = (newScores[r.playerId] || 0) + r.points;
      if (r.diff === 0) newExactCounts[r.playerId] = (newExactCounts[r.playerId] || 0) + 1;
    });

    const isLastRound = data.yearGuessRoundIndex >= (data.yearGuessSongs.length - 1);
    const update = {
      status: "yearGuessResult",
      yearGuessAnswers: answers,
      yearGuessScores: newScores,
      yearGuessExactCounts: newExactCounts,
      yearGuessLastRound: { song, results },
      yearGuessResultStartedAtMs: Date.now(),
    };
    if (isLastRound) {
      const maxScore = Math.max(...Object.values(newScores));
      update.winnerIds = Object.keys(newScores).filter((id) => newScores[id] === maxScore);
      update.yearGuessGameOver = true;
    }
    tx.update(ref, update);
    return song; // do zliczenia odtworzenia PO zatwierdzeniu transakcji — patrz wywołujące funkcje
  }

  async function submitYearGuessAnswer(year) {
    if (!room || room.status !== "yearGuess") return;
    const ref = doc(db, "rooms", roomId);
    try {
      const resolvedSong = await withAuthRetry(() => runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "yearGuess") return null; // runda już rozstrzygnięta
        if (data.yearGuessAnswers?.[playerId]) return null; // już odpowiedział — nie da się zmienić
        const answers = { ...(data.yearGuessAnswers || {}), [playerId]: { year, submittedAt: Date.now() } };
        const activeIds = (data.players || []).map((p) => p.id);
        const allAnswered = activeIds.every((id) => answers[id]);
        if (allAnswered) {
          return resolveYearGuessRoundInTx(tx, ref, data, answers);
        } else {
          tx.update(ref, { yearGuessAnswers: answers });
          return null;
        }
      }));
      if (resolvedSong?.id) incrementSongPlayCount(resolvedSong.id).catch(() => {});
    } catch (e) {
      setError("Błąd zapisu odpowiedzi: " + e.message);
    }
  }

  async function forceResolveYearGuessRound() {
    if (!room || room.status !== "yearGuess") return;
    const ref = doc(db, "rooms", roomId);
    try {
      const resolvedSong = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "yearGuess") return null;
        return resolveYearGuessRoundInTx(tx, ref, data, data.yearGuessAnswers || {});
      });
      if (resolvedSong?.id) incrementSongPlayCount(resolvedSong.id).catch(() => {});
    } catch (e) {}
  }

  async function advanceYearGuessRound() {
    if (!room || room.status !== "yearGuessResult") return;
    const ref = doc(db, "rooms", roomId);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "yearGuessResult") return;
        if (data.yearGuessGameOver) {
          // Tak samo jak w klasycznej grze nadajemy nowy marker końca meczu.
          // Dzięki temu rewanż Zgadnij Rok w tym samym pokoju dostaje osobne
          // nagrody i osobny wpis rankingu zamiast wpadać pod marker poprzedniej gry.
          tx.update(ref, { status: "gameover", expireAt: new Date(Date.now() + 60 * 60 * 1000) });
          return;
        }
        tx.update(ref, {
          status: "yearGuess",
          yearGuessRoundIndex: data.yearGuessRoundIndex + 1,
          yearGuessAnswers: {},
          yearGuessStartSeconds: randomStartSeconds(),
          yearGuessRoundStartedAtMs: Date.now(),
          yearGuessResultStartedAtMs: null,
        });
      });
    } catch (e) {}
  }

  // 60s na rundę — jeśli czas minie zanim wszyscy odpowiedzą, KAŻDY klient
  // (niezależnie) spróbuje rozstrzygnąć rundę; transakcja gwarantuje że
  // faktycznie zrobi to tylko pierwszy, reszta trafi na już zmieniony status.
  useEffect(() => {
    if (!room || room.status !== "yearGuess" || !room.yearGuessRoundStartedAtMs) return;
    const remaining = 60000 - (Date.now() - room.yearGuessRoundStartedAtMs);
    if (remaining <= 0) { forceResolveYearGuessRound(); return; }
    const t = setTimeout(() => forceResolveYearGuessRound(), remaining + 200);
    return () => clearTimeout(t);
  }, [room?.status, room?.yearGuessRoundIndex, room?.yearGuessRoundStartedAtMs]);

  // Czytelne podsumowanie rundy: 10s na prawidłowy rok, odpowiedzi wszystkich
  // graczy i naliczone punkty. Wspólny timestamp w dokumencie pokoju sprawia,
  // że mobile i desktop widzą ten sam countdown i przechodzą dalej razem.
  useEffect(() => {
    if (!room || room.status !== "yearGuessResult") return;
    const startedAt = room.yearGuessResultStartedAtMs || Date.now();
    const resultSeconds = room.practiceYearGuessMode ? 4 : YEAR_GUESS_RESULT_SECONDS;
    const remaining = Math.max(0, resultSeconds * 1000 - (Date.now() - startedAt));
    if (remaining <= 0) { advanceYearGuessRound(); return; }
    const t = setTimeout(() => advanceYearGuessRound(), remaining + 120);
    return () => clearTimeout(t);
  }, [room?.status, room?.yearGuessRoundIndex, room?.yearGuessResultStartedAtMs, room?.practiceYearGuessMode]);

  // XP/HITCOIN na tych samych zasadach co zwykła gra (30 za udział, wygrana
  // wg tego samego wzoru skalowanego liczbą graczy, podium przy 3+ graczach)
  // — ale bez bonusów specyficznych dla kart/tokenów, których ten tryb nie ma.
  function computeYearGuessXp(gameRoom, forPlayerId) {
    const items = [{ label: "🎮 Udział w grze", amount: 30 }];
    const won = (gameRoom.winnerIds || []).includes(forPlayerId);
    const winXp = Math.max(100, ((gameRoom.players || []).length - 1) * 100);
    if (won) {
      items.push({ label: `🏆 Wygrana (${gameRoom.players.length} graczy)`, amount: winXp });
    } else if ((gameRoom.players || []).length >= 3) {
      const winnerSet = new Set(gameRoom.winnerIds || []);
      const ranked = Object.entries(gameRoom.yearGuessScores || {})
        .filter(([id]) => !winnerSet.has(id))
        .sort((a, b) => b[1] - a[1]);
      const myRank = ranked.findIndex(([id]) => id === forPlayerId);
      if (myRank === 0) items.push({ label: "🥈 2. miejsce", amount: Math.round(winXp / 2) });
      else if (myRank === 1) items.push({ label: "🥉 3. miejsce", amount: Math.round(winXp / 4) });
    }
    const total = items.reduce((sum, it) => sum + it.amount, 0);
    return { items, total };
  }

  function computeYearGuessHitcoin(gameRoom, forPlayerId) {
    const items = [{ label: "🎮 Udział w grze", amount: 10 }];
    const won = (gameRoom.winnerIds || []).includes(forPlayerId);
    const winHc = Math.max(20, ((gameRoom.players || []).length - 1) * 20);
    if (won) {
      items.push({ label: `🏆 Wygrana (${gameRoom.players.length} graczy)`, amount: winHc });
    } else if ((gameRoom.players || []).length >= 3) {
      const winnerSet = new Set(gameRoom.winnerIds || []);
      const ranked = Object.entries(gameRoom.yearGuessScores || {})
        .filter(([id]) => !winnerSet.has(id))
        .sort((a, b) => b[1] - a[1]);
      const myRank = ranked.findIndex(([id]) => id === forPlayerId);
      if (myRank === 0) items.push({ label: "🥈 2. miejsce", amount: Math.round(winHc / 2) });
      else if (myRank === 1) items.push({ label: "🥉 3. miejsce", amount: Math.round(winHc / 4) });
    }
    const total = items.reduce((sum, it) => sum + it.amount, 0);
    return { items, total };
  }

  function togglePlay() {
    const win = iframeRef.current && iframeRef.current.contentWindow;
    const willPlay = !isPlaying;
    setIsPlaying(willPlay);

    if (playIntervalRef.current) clearInterval(playIntervalRef.current);

    if (willPlay) {
      setPlayElapsed(0);
      const startAt = screen === "opener" ? room.openerStartSeconds : screen === "yearGuess" ? room.yearGuessStartSeconds : room.startSeconds;
      if (win) {
        win.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [startAt, true] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [100] }), "*");
        win.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
      }
      const startedAt = Date.now();
      playIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startedAt) / 1000;
        if (elapsed >= PLAY_CAP_SECONDS) {
          setPlayElapsed(PLAY_CAP_SECONDS);
          setIsPlaying(false);
          clearInterval(playIntervalRef.current);
          if (win) win.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
        } else {
          setPlayElapsed(elapsed);
        }
      }, 200);
    } else {
      if (win) win.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*");
    }
  }

  async function confirmPlacement() {
    if (chosenSlot === null || !room) return;
    setBusy(true);
    const artist = guessArtist.trim();
    const title = guessTitle.trim();
    const hasGuess = artist.length > 0 || title.length > 0;
    try {
      const ref = doc(db, "rooms", roomId);
      let capturedResult = null;
      let instantGuessAwardedTo = null;
      await withAuthRetry(() => runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "playing") return; // runda już się rozstrzygnęła (np. timeout) — nie dokładamy karty drugi raz
        const timeline = data.timelines[data.currentPlayerId] || [];
        const sorted = [...timeline].sort((a, b) => a.year - b.year);
        const before = sorted[chosenSlot - 1];
        const after = sorted[chosenSlot];
        const card = data.currentCard;
        const correct = (!before || before.year <= card.year) && (!after || card.year <= after.year);
        const newTimelines = { ...data.timelines };
        if (correct) newTimelines[data.currentPlayerId] = [...timeline, card];
        capturedResult = { correct, card, practiceMode: !!data.practiceMode, leagueMode: !!data.leagueMode, tournamentMode: !!data.tournamentMode };

        // podsumowanie gry: czas decyzji, seria trafień, playlista wieczoru
        const elapsed = Date.now() - (toMillis(data.turnStartedAt) || Date.now());
        const newDecisionTimes = { ...(data.decisionTimes || {}) };
        newDecisionTimes[data.currentPlayerId] = [...(newDecisionTimes[data.currentPlayerId] || []), elapsed];
        const prevStreak = data.gameStreaks?.[data.currentPlayerId] || 0;
        const newStreak = correct ? prevStreak + 1 : 0;
        capturedResult.newPlacementStreak = newStreak;
        const newGameStreaks = { ...(data.gameStreaks || {}), [data.currentPlayerId]: newStreak };
        const prevBest = data.gameBestStreaks?.[data.currentPlayerId] || 0;
        const newGameBestStreaks = { ...(data.gameBestStreaks || {}), [data.currentPlayerId]: Math.max(prevBest, newStreak) };
        const newPlayedCards = [...(data.playedCards || []), { ...card, correct, playerId: data.currentPlayerId, guessedCorrect: null }];
        const summaryFields = {
          decisionTimes: newDecisionTimes,
          gameStreaks: newGameStreaks,
          gameBestStreaks: newGameBestStreaks,
          playedCards: newPlayedCards,
        };

        const players = data.players;
        if (hasGuess && players.length > 1) {
          tx.update(ref, {
            status: "voting",
            lastResult: { correct, card, chosenSlot },
            timelines: newTimelines,
            pendingGuess: { artist, title },
            votes: {},
            requiredApprovals: requiredApprovals(players.length),
            votingStartedAt: serverTimestamp(),
            resultAt: null,
            ...summaryFields,
          });
        } else {
          // brak zgadywania, albo gra solo — bez głosowania (a w solo od razu przyznajemy token)
          if (hasGuess) instantGuessAwardedTo = data.currentPlayerId;
          const playedCardsWithGuess = hasGuess
            ? newPlayedCards.map((pc, i) => (i === newPlayedCards.length - 1 ? { ...pc, guessedCorrect: true } : pc))
            : newPlayedCards;
          const newGuessStreak = hasGuess ? (data.gameGuessStreaks?.[data.currentPlayerId] || 0) + 1 : data.gameGuessStreaks?.[data.currentPlayerId];
          if (hasGuess) capturedResult.newGuessStreak = newGuessStreak;
          tx.update(ref, {
            status: "roundResult",
            lastResult: { correct, card, tokenAwarded: hasGuess, chosenSlot },
            timelines: newTimelines,
            pendingGuess: null,
            resultAt: serverTimestamp(),
            ...summaryFields,
            playedCards: playedCardsWithGuess,
            ...(hasGuess ? { [`gameGuessStreaks.${data.currentPlayerId}`]: newGuessStreak } : {}),
            ...(hasGuess ? { [`gameGuesses.${data.currentPlayerId}`]: increment(1) } : {}),
            ...(hasGuess ? { [`tokens.${data.currentPlayerId}`]: increment(1) } : {}),
          });
        }
      }));
      if (capturedResult && (!capturedResult.practiceMode || capturedResult.leagueMode || capturedResult.tournamentMode) && capturedResult.card?.id) {
        incrementSongPlayCount(capturedResult.card.id).catch(() => {});
      }
      if (user && capturedResult && (!capturedResult.practiceMode || capturedResult.leagueMode)) {
        recordCardGuess(user.uid, capturedResult.card.year, capturedResult.correct, capturedResult.card.artist, capturedResult.card.videoId).catch(() => {});
        if (capturedResult.correct) {
          let xp = 10; // poprawne umieszczenie
          if (capturedResult.newPlacementStreak === 5) xp += 15; // seria 5 poprawnych z rzędu
          awardXp(user.uid, xp).catch(() => {});
        }
      }
      if (user && instantGuessAwardedTo === user.uid && (!capturedResult?.practiceMode || capturedResult?.leagueMode)) {
        recordSuccessfulGuess(user.uid, capturedResult?.card?.videoId, capturedResult?.card?.year).catch(() => {});
        bumpWeeklyChallengeProgress(user.uid, "guessesCorrect", 1).catch(() => {});
        let xp = 20; // trafione zgadywanie
        if (capturedResult.newGuessStreak === 5) xp += 30; // seria 5 trafionych zgadywań z rzędu
        awardXp(user.uid, xp).catch(() => {});
        if (capturedResult.newGuessStreak) updateLongestGuessStreak(user.uid, capturedResult.newGuessStreak).catch(() => {});
      }
    } catch (e) {
      setError("Błąd zatwierdzania: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function buyCard() {
    if (!room || (room.tokens?.[playerId] || 0) < BUY_CARD_TOKENS) return;
    setBusy(true);
    try {
      const ref = doc(db, "rooms", roomId);
      let capturedBought = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "playing") return; // runda już się rozstrzygnęła — bez sensu kupować kartę do minionej tury
        if ((data.tokens?.[data.currentPlayerId] || 0) < BUY_CARD_TOKENS) return;
        if (data.deckIndex >= data.deck.length) return; // brak kart w talii do kupienia

        const boughtCard = data.deck[data.deckIndex];
        capturedBought = boughtCard;
        const timeline = data.timelines[data.currentPlayerId] || [];
        const newTimelines = { ...data.timelines, [data.currentPlayerId]: [...timeline, boughtCard] };

        const prevStreak = data.gameStreaks?.[data.currentPlayerId] || 0;
        const newStreak = prevStreak + 1; // kupiona karta zawsze trafiona
        const prevBest = data.gameBestStreaks?.[data.currentPlayerId] || 0;
        const newPlayedCards = [...(data.playedCards || []), { ...boughtCard, correct: true, playerId: data.currentPlayerId, bought: true, guessedCorrect: null }];

        const update = {
          timelines: newTimelines,
          deckIndex: data.deckIndex + 1,
          [`tokens.${data.currentPlayerId}`]: increment(-BUY_CARD_TOKENS),
          [`gameStreaks.${data.currentPlayerId}`]: newStreak,
          [`gameBestStreaks.${data.currentPlayerId}`]: Math.max(prevBest, newStreak),
          playedCards: newPlayedCards,
          lastBoughtCard: { playerId: data.currentPlayerId, card: boughtCard, at: serverTimestamp() },
        };

        // kupiona karta może dopełnić cel — nie kończymy gry od razu,
        // tylko oznaczamy rundę do dogrania (jak przy normalnym trafieniu celu)
        if (newTimelines[data.currentPlayerId].length >= data.target) {
          update.finishingRound = true;
        }

        tx.update(ref, update);
      });
      if (capturedBought) {
        setBoughtCardReveal(capturedBought);
        setBoughtCardRevealed(false);
        if ((!room?.practiceMode || room?.leagueMode) && capturedBought.id) incrementSongPlayCount(capturedBought.id).catch(() => {});
        if (user && (!room?.practiceMode || room?.leagueMode)) {
          const ref2 = doc(db, "userStats", user.uid);
          updateDoc(ref2, { cardsBought: increment(1) }).catch(() => {});
        }
      }
    } catch (e) {
      setError("Błąd kupowania karty: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function castVote(accept) {
    if (!room || room.status !== "voting") return;
    if (playerId === room.currentPlayerId) return; // nie głosujesz na własne zgadywanie
    if (room.votes && room.votes[playerId] !== undefined) return; // już zagłosowano
    setBusy(true);
    try {
      const ref = doc(db, "rooms", roomId);
      let awardedGuessTo = null;
      let awardedGuessVideoId = null;
      let awardedGuessYear = null;
      let newGuessStreakValue = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "voting") return;
        if (data.votes && data.votes[playerId] !== undefined) return;
        const newVotes = { ...(data.votes || {}), [playerId]: accept };
        const approvals = Object.values(newVotes).filter((v) => v === true).length;
        const rejections = Object.values(newVotes).filter((v) => v === false).length;
        const totalVoters = data.players.length - 1;
        const remaining = totalVoters - (approvals + rejections);
        const required = data.requiredApprovals;

        if (approvals >= required) {
          const guesser = data.players.find((p) => p.id === data.currentPlayerId);
          if (guesser?.authed) {
            awardedGuessTo = data.currentPlayerId;
            awardedGuessVideoId = data.lastResult?.card?.videoId;
            awardedGuessYear = data.lastResult?.card?.year;
          }
          const playedCards = data.playedCards || [];
          const updatedPlayedCards = playedCards.map((pc, i) => (i === playedCards.length - 1 ? { ...pc, guessedCorrect: true } : pc));
          const newStreak = (data.gameGuessStreaks?.[data.currentPlayerId] || 0) + 1;
          newGuessStreakValue = newStreak;
          tx.update(ref, {
            status: "roundResult",
            votes: newVotes,
            lastResult: { ...data.lastResult, tokenAwarded: true },
            resultAt: serverTimestamp(),
            [`tokens.${data.currentPlayerId}`]: increment(1),
            playedCards: updatedPlayedCards,
            [`gameGuessStreaks.${data.currentPlayerId}`]: newStreak,
            [`gameGuesses.${data.currentPlayerId}`]: increment(1),
          });
        } else if (approvals + remaining < required) {
          const playedCards = data.playedCards || [];
          const updatedPlayedCards = playedCards.map((pc, i) => (i === playedCards.length - 1 ? { ...pc, guessedCorrect: false } : pc));
          tx.update(ref, {
            status: "roundResult",
            votes: newVotes,
            lastResult: { ...data.lastResult, tokenAwarded: false },
            resultAt: serverTimestamp(),
            playedCards: updatedPlayedCards,
            [`gameGuessStreaks.${data.currentPlayerId}`]: 0,
          });
        } else {
          tx.update(ref, { votes: newVotes });
        }
      });
      if (awardedGuessTo) {
        recordSuccessfulGuess(awardedGuessTo, awardedGuessVideoId, awardedGuessYear).catch(() => {});
        bumpWeeklyChallengeProgress(awardedGuessTo, "guessesCorrect", 1).catch(() => {});
        let xp = 20; // trafione zgadywanie
        if (newGuessStreakValue === 5) xp += 30; // seria 5 trafionych zgadywań z rzędu
        awardXp(awardedGuessTo, xp).catch(() => {});
        if (newGuessStreakValue) updateLongestGuessStreak(awardedGuessTo, newGuessStreakValue).catch(() => {});
      }
    } catch (e) {
      setError("Błąd głosowania: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  // Awaryjne rozstrzygnięcie głosowania — wywoływane WYŁĄCZNIE przez gracza,
  // który zgadywał, i tylko gdy minęło już 20s+8s bez rozstrzygnięcia (patrz
  // komentarz przy liczniku głosowania). Traktuje wszystkie BRAKUJĄCE głosy
  // jako "TAK", dokładnie tak jak zrobiłby to każdy pojedynczy automatyczny
  // głos — różnica jest tylko taka, że nie czekamy aż zawiodące urządzenie
  // samo się obudzi.
  async function forceResolveVoting() {
    if (!room || room.status !== "voting" || playerId !== room.currentPlayerId) return;
    const ref = doc(db, "rooms", roomId);
    let awardedGuessTo = null;
    let awardedGuessVideoId = null;
    let awardedGuessYear = null;
    let newGuessStreakValue = null;
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "voting") return;
        const newVotes = { ...(data.votes || {}) };
        data.players.forEach((p) => {
          if (p.id !== data.currentPlayerId && newVotes[p.id] === undefined) newVotes[p.id] = true;
        });
        const approvals = Object.values(newVotes).filter((v) => v === true).length;
        const required = data.requiredApprovals;

        if (approvals >= required) {
          const guesser = data.players.find((p) => p.id === data.currentPlayerId);
          if (guesser?.authed) {
            awardedGuessTo = data.currentPlayerId;
            awardedGuessVideoId = data.lastResult?.card?.videoId;
            awardedGuessYear = data.lastResult?.card?.year;
          }
          const playedCards = data.playedCards || [];
          const updatedPlayedCards = playedCards.map((pc, i) => (i === playedCards.length - 1 ? { ...pc, guessedCorrect: true } : pc));
          const newStreak = (data.gameGuessStreaks?.[data.currentPlayerId] || 0) + 1;
          newGuessStreakValue = newStreak;
          tx.update(ref, {
            status: "roundResult",
            votes: newVotes,
            lastResult: { ...data.lastResult, tokenAwarded: true },
            resultAt: serverTimestamp(),
            [`tokens.${data.currentPlayerId}`]: increment(1),
            playedCards: updatedPlayedCards,
            [`gameGuessStreaks.${data.currentPlayerId}`]: newStreak,
            [`gameGuesses.${data.currentPlayerId}`]: increment(1),
          });
        } else {
          const playedCards = data.playedCards || [];
          const updatedPlayedCards = playedCards.map((pc, i) => (i === playedCards.length - 1 ? { ...pc, guessedCorrect: false } : pc));
          tx.update(ref, {
            status: "roundResult",
            votes: newVotes,
            lastResult: { ...data.lastResult, tokenAwarded: false },
            resultAt: serverTimestamp(),
            playedCards: updatedPlayedCards,
            [`gameGuessStreaks.${data.currentPlayerId}`]: 0,
          });
        }
      });
      if (awardedGuessTo) {
        recordSuccessfulGuess(awardedGuessTo, awardedGuessVideoId, awardedGuessYear).catch(() => {});
        bumpWeeklyChallengeProgress(awardedGuessTo, "guessesCorrect", 1).catch(() => {});
        let xp = 20;
        if (newGuessStreakValue === 5) xp += 30;
        awardXp(awardedGuessTo, xp).catch(() => {});
        if (newGuessStreakValue) updateLongestGuessStreak(awardedGuessTo, newGuessStreakValue).catch(() => {});
      }
    } catch (e) {
      // ciche niepowodzenie — spróbuje ponownie przy kolejnym "tick" licznika
    }
  }

  const boughtNoticeFiredRef = useRef(null);
  const boughtNoticeTimerRef = useRef(null);
  useEffect(() => {
    const at = toMillis(room?.lastBoughtCard?.at);
    if (!at || boughtNoticeFiredRef.current === at) return;
    boughtNoticeFiredRef.current = at;
    // Po odświeżeniu strony nie pokazujemy starego zakupu sprzed wielu sekund.
    if (Date.now() - at > 15000) return;
    const buyerName = room.players.find((p) => p.id === room.lastBoughtCard.playerId)?.name || "Gracz";
    // Zdarzenie jest współdzielone w Firestore, więc widzi je każdy klient
    // pokoju — również osoba, która właśnie kupiła kartę.
    setSharedBoughtNotice({ name: buyerName, card: room.lastBoughtCard.card });
    clearTimeout(boughtNoticeTimerRef.current);
    boughtNoticeTimerRef.current = setTimeout(() => setSharedBoughtNotice(null), 4000);
    return () => clearTimeout(boughtNoticeTimerRef.current);
  }, [toMillis(room?.lastBoughtCard?.at)]);

  const ytValidatorRef = useRef(null);

  // Wspólny komunikat po automatycznej podmianie. Sam toast ze starego UI
  // może nie być widoczny w nowych layoutach, ale stan zostawiamy, bo korzysta
  // z niego również klasyczny widok i panel administracyjny.
  function notifyBrokenLinkHandled(card) {
    setBrokenLinkNotice(card);
    setTimeout(() => setBrokenLinkNotice(null), 4000);
  }

  // Standardowa rozgrywka + trening + Playlista dnia + mecze turniejowe.
  // Wszystkie te tryby korzystają z room.currentCard, więc jedna transakcja
  // obsługuje je niezależnie od tego, czy renderuje się mobile czy desktop.
  async function handleBrokenRoomLink(card) {
    if (!room || !roomId || !card) return;
    try {
      const ref = doc(db, "rooms", roomId);
      let claimed = false;
      let swapped = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (!data || data.status !== "playing") return;
        if (!data.currentCard || data.currentCard.id !== card.id) return; // ktoś już obsłużył tę kartę
        if (data.brokenLinkHandledVideoId === card.videoId) return;
        claimed = true;
        if (data.deckIndex >= data.deck.length) {
          // Nawet jeśli skończył się zapas kart, zgłoszenie nadal ma trafić do
          // panelu admina. Znacznik w pokoju chroni przed wielokrotnym raportem
          // tego samego linku przez kilka telefonów.
          tx.update(ref, { brokenLinkHandledVideoId: card.videoId });
          return;
        }
        swapped = true;
        tx.update(ref, {
          currentCard: data.deck[data.deckIndex],
          deckIndex: data.deckIndex + 1,
          startSeconds: randomStartSeconds(),
          turnStartedAt: serverTimestamp(),
          brokenLinkHandledVideoId: card.videoId,
        });
      });
      if (claimed) logBrokenLink(card).catch(() => {});
      if (swapped) notifyBrokenLinkHandled(card);
    } catch (e) {
      // ciche niepowodzenie — gracz może ręcznie skorzystać z wymiany za token
    }
  }

  // Runda otwierająca korzysta z osobnej karty (openerCard), więc po
  // potwierdzonym błędzie bierzemy nową kartę z zapasu talii pokoju i
  // resetujemy zegar minigry. Transakcja zabezpiecza przed kilkukrotną reakcją
  // kilku telefonów jednocześnie.
  // Zgadnij Rok losuje wszystkie utwory na start (bez zapasowej talii jak
  // w klasycznej grze) — dlatego zamiennik trzeba dociągnąć z tej samej puli
  // (z uwzględnieniem kategorii ustawionych przy starcie), pomijając utwory
  // już wykorzystane w TEJ rozgrywce. Reset odpowiedzi jest celowy: skoro
  // podmieniamy utwór w trakcie rundy, każdy ma dostać szansę na nowo.
  async function handleBrokenYearGuessLink(card) {
    if (!room || !roomId || !card) return;
    try {
      const cats = room.categories || [];
      const basePool = await getLiveLibraryPool(cats);
      const filterActive = !cats.includes("wszystkie") && cats.length > 0;
      const pool = filterActive
        ? basePool.filter((s) => normCategories(s.categories).some((c) => cats.includes(c)))
        : basePool.filter((s) => !normCategories(s.categories).includes("religijne"));
      const usedIds = new Set((room.yearGuessSongs || []).map((s) => s.id));
      const candidates = pool.filter((s) => s.year && s.videoId && !usedIds.has(s.id));
      if (candidates.length === 0) return; // brak zamiennika — zostaje jak jest
      const replacement = candidates[Math.floor(Math.random() * candidates.length)];

      const ref = doc(db, "rooms", roomId);
      let claimed = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (!data || data.status !== "yearGuess") return;
        const currentSong = data.yearGuessSongs?.[data.yearGuessRoundIndex];
        if (!currentSong || currentSong.id !== card.id) return; // ktoś już obsłużył tę kartę
        if (data.brokenLinkHandledVideoId === card.videoId) return;
        claimed = true;
        const newSongs = [...data.yearGuessSongs];
        newSongs[data.yearGuessRoundIndex] = replacement;
        tx.update(ref, {
          yearGuessSongs: newSongs,
          yearGuessStartSeconds: randomStartSeconds(),
          yearGuessRoundStartedAtMs: Date.now(),
          yearGuessAnswers: {},
          brokenLinkHandledVideoId: card.videoId,
        });
      });
      if (claimed) logBrokenLink(card).catch(() => {});
    } catch (e) {
      // ciche niepowodzenie — runda po prostu zostaje z zepsutym linkiem do tej rundy
    }
  }

  async function handleBrokenOpenerLink(card) {
    if (!room || !roomId || !card) return;
    try {
      const ref = doc(db, "rooms", roomId);
      let replacement = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (!data || data.status !== "opener" || data.openerWinnerId) return;
        if (!data.openerCard || data.openerCard.videoId !== card.videoId) return;
        if (!Array.isArray(data.deck) || data.deckIndex >= data.deck.length) return;

        // Bierzemy kartę z zapasu już przefiltrowanej talii pokoju. Dzięki temu
        // zachowujemy wybrane kategorie i nie dokładamy do gry duplikatu, który
        // później wróciłby jeszcze raz jako zwykła karta.
        replacement = data.deck[data.deckIndex];
        const decoys = shuffle(data.deck.filter((s) => (s.id || s.videoId) !== (replacement.id || replacement.videoId))).slice(0, 3);
        const shuffledOptions = shuffle([replacement, ...decoys]);
        tx.update(ref, {
          deckIndex: data.deckIndex + 1,
          openerCard: replacement,
          openerOptions: shuffledOptions.map((s) => ({ artist: s.artist, title: s.title })),
          openerCorrectIndex: shuffledOptions.findIndex((s) => (s.id || s.videoId) === (replacement.id || replacement.videoId)),
          openerStartSeconds: randomStartSeconds(),
          openerCreatedAt: serverTimestamp(),
          openerWinnerId: null,
          openerResolvedAt: null,
        });
      });
      if (replacement) {
        logBrokenLink(card).catch(() => {});
        notifyBrokenLinkHandled(card);
      }
    } catch (e) {
      // ciche niepowodzenie — minigra pozostaje bez automatycznej podmiany
    }
  }

  // HIT RUSH nie ma pokoju w Firestore, więc po potwierdzonym błędzie
  // podmieniamy tylko bieżącą kartę runu, nie zmieniając wyniku ani combo.
  // Uszkodzony link w kampanii: zgłoszenie do panelu admina + podmiana na
  // zapasowe pytanie/utwór (bez żadnej kary dla gracza).
  function handleBrokenCampaignLink(card) {
    if (!card) return;
    logBrokenLink(card).catch(() => {});
    notifyBrokenLinkHandled(card);
    campaign.replaceBrokenCard(card);
  }

  function handleBrokenHitRushLink(card) {
    if (!card) return;
    logBrokenLink(card).catch(() => {});
    notifyBrokenLinkHandled(card);
    setHitRush((prev) => {
      if (!prev || !prev.running || !prev.currentCard || prev.currentCard.videoId !== card.videoId) return prev;
      const usedIds = new Set(prev.usedIds || []);
      usedIds.add(card.id || card.videoId);
      const nextCard = (prev.pickFn || pickNextHitRushSong)(prev.pool || [], prev.referenceCard.year, prev.combo, usedIds);
      if (!nextCard) return { ...prev, running: false, timeLeft: 0 };
      usedIds.add(nextCard.id || nextCard.videoId);
      return {
        ...prev,
        currentCard: nextCard,
        currentStartSeconds: randomStartSeconds(),
        usedIds,
        feedback: null,
        answerReady: false,
      };
    });
  }

  // Piosenka dnia jest wspólna dla wszystkich graczy. Gdy link okaże się
  // martwy, transakcyjnie podmieniamy wpis dla bieżącego dnia, dzięki czemu
  // kolejni gracze dostaną już działający utwór zamiast ponownie trafiać na
  // ten sam uszkodzony film.
  async function handleBrokenDailySongLink(card) {
    if (!card) return;
    try {
      const dayKey = currentDayKey();
      const pool = await getDailyFeaturesPool();
      const ref = doc(db, "dailySongs", dayKey);
      let replacement = null;
      let replacedByUs = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const data = snap.data();
        if (data.videoId !== card.videoId) {
          replacement = data; // inny klient zdążył już podmienić utwór
          return;
        }
        const candidates = (pool || []).filter((s) => s?.videoId && s.videoId !== card.videoId);
        if (!candidates.length) return;
        const next = candidates[Math.floor(Math.random() * candidates.length)];
        replacement = {
          videoId: next.videoId,
          artist: next.artist,
          title: next.title,
          year: next.year,
          startSeconds: Math.floor(Math.random() * 61) + 15,
        };
        replacedByUs = true;
        tx.set(ref, replacement);
      });
      if (replacement) setDailySong(replacement);
      if (replacedByUs) {
        logBrokenLink(card).catch(() => {});
        notifyBrokenLinkHandled(card);
      }
    } catch (e) {
      // ciche niepowodzenie — Piosenka dnia pozostaje bez automatycznej podmiany
    }
  }

  // Oficjalne IFrame API YouTube ładujemy tylko raz. Validator jest całkowicie
  // niezależny od widocznych odtwarzaczy i służy wyłącznie do onError.
  useEffect(() => {
    if (window.YT && window.YT.Player) return;
    if (document.getElementById("youtube-iframe-api-script")) return;
    const tag = document.createElement("script");
    tag.id = "youtube-iframe-api-script";
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }, []);

  // GLOBALNY host validatora. Nie jest już częścią żadnego konkretnego JSX-a,
  // więc wcześniejszy return MobilePlayingView/DesktopPlayingView nie może go
  // usunąć. Host jest odtwarzany również po destroy(), bo YouTube IFrame API
  // zastępuje wskazany element własnym iframe'em.
  useEffect(() => {
    const ensureHost = () => {
      let host = document.getElementById("broken-link-validator");
      if (host) return host;
      host = document.createElement("div");
      host.id = "broken-link-validator";
      Object.assign(host.style, {
        position: "fixed",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: "0",
        pointerEvents: "none",
        top: "-9999px",
        left: "-9999px",
      });
      document.body.appendChild(host);
      return host;
    };
    ensureHost();
    return () => {
      try { ytValidatorRef.current?.destroy?.(); } catch (e) {}
      ytValidatorRef.current = null;
      document.getElementById("broken-link-validator")?.remove();
    };
  }, []);

  const brokenValidationMode =
    screen === "opener" && room?.openerCard && !room?.openerWinnerId
      ? "opener"
      : screen === "playing" && room?.currentCard
        ? "room"
        : screen === "yearGuess" && room?.yearGuessSongs?.[room.yearGuessRoundIndex] && !room?.yearGuessAnswers?.[playerId]
          ? "yearGuess"
          : screen === "hitRush" && hitRush?.running && hitRush?.currentCard && !hitRush?.feedback
            ? "hitRush"
            : screen === "home" && showDailySong && dailySong && !dailyResult
              ? "dailySong"
              : screen === "campaignPlay" && campaign.currentCard
                ? "campaign"
                : null;

  const brokenValidationCard =
    brokenValidationMode === "opener"
      ? room?.openerCard
      : brokenValidationMode === "room"
        ? room?.currentCard
        : brokenValidationMode === "yearGuess"
          ? room?.yearGuessSongs?.[room.yearGuessRoundIndex]
          : brokenValidationMode === "hitRush"
            ? hitRush?.currentCard
            : brokenValidationMode === "dailySong"
              ? dailySong
              : brokenValidationMode === "campaign"
                ? campaign.currentCard
                : null;

  // Jeden validator dla wszystkich ekranów odtwarzania. Błąd musi wystąpić
  // dwa razy dla TEJ SAMEJ karty. Dopiero wtedy logujemy ją do brokenLinks i
  // uruchamiamy właściwy dla danego trybu mechanizm podmiany.
  useEffect(() => {
    if (!brokenValidationMode || !brokenValidationCard?.videoId) {
      setPlaybackUx({ status: "idle", mode: null, cardId: null });
      return;
    }
    let cancelled = false;
    let attempts = 0;
    let errorCount = 0;
    let replacementTimer = null;
    let readyTimer = null;
    const currentMode = brokenValidationMode;
    const currentCard = brokenValidationCard;
    const currentCardId = currentCard.id || currentCard.videoId;
    let confirmedFired = false;

    setPlaybackUx({ status: "loading", mode: currentMode, cardId: currentCardId });

    const ensureValidatorHost = () => {
      let host = document.getElementById("broken-link-validator");
      if (host) return host;
      host = document.createElement("div");
      host.id = "broken-link-validator";
      Object.assign(host.style, {
        position: "fixed",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: "0",
        pointerEvents: "none",
        top: "-9999px",
        left: "-9999px",
      });
      document.body.appendChild(host);
      return host;
    };

    const reactToConfirmedError = () => {
      if (cancelled || confirmedFired) return;
      confirmedFired = true;
      if (currentMode === "room") handleBrokenRoomLink(currentCard);
      else if (currentMode === "opener") handleBrokenOpenerLink(currentCard);
      else if (currentMode === "yearGuess") handleBrokenYearGuessLink(currentCard);
      else if (currentMode === "hitRush") handleBrokenHitRushLink(currentCard);
      else if (currentMode === "dailySong") handleBrokenDailySongLink(currentCard);
      else if (currentMode === "campaign") handleBrokenCampaignLink(currentCard);
    };

    const markReady = () => {
      if (cancelled) return;
      setPlaybackUx((prev) =>
        prev.cardId === currentCardId
          ? { status: "ready", mode: currentMode, cardId: currentCardId }
          : prev
      );
    };

    const createValidator = () => {
      if (cancelled) return;
      try {
        if (ytValidatorRef.current) {
          ytValidatorRef.current.destroy?.();
          ytValidatorRef.current = null;
        }
        ensureValidatorHost();
        ytValidatorRef.current = new window.YT.Player("broken-link-validator", {
          videoId: currentCard.videoId,
          playerVars: { autoplay: 1, mute: 1, controls: 0, playsinline: 1 },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              try {
                event.target?.mute?.();
                event.target?.playVideo?.();
              } catch (e) {}
              clearTimeout(readyTimer);
              readyTimer = setTimeout(markReady, 300);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if ([1, 3, 5].includes(event.data)) markReady();
            },
            onError: () => {
              if (cancelled) return;
              clearTimeout(readyTimer);
              errorCount += 1;
              if (errorCount === 1) {
                setPlaybackUx({ status: "retrying", mode: currentMode, cardId: currentCardId });
                setTimeout(() => {
                  if (!cancelled) createValidator();
                }, 2500);
              } else {
                setPlaybackUx({ status: "replacing", mode: currentMode, cardId: currentCardId });
                replacementTimer = setTimeout(reactToConfirmedError, 1100);
              }
            },
          },
        });
      } catch (e) {
        // ciche niepowodzenie — automatyczne wykrywanie spróbuje ponownie
      }
    };

    const tryAttach = () => {
      if (cancelled) return;
      ensureValidatorHost();
      if (!window.YT || !window.YT.Player) {
        attempts += 1;
        if (attempts < 40) setTimeout(tryAttach, 250);
        else markReady();
        return;
      }
      createValidator();
    };

    tryAttach();
    return () => {
      cancelled = true;
      clearTimeout(replacementTimer);
      clearTimeout(readyTimer);
      try { ytValidatorRef.current?.destroy?.(); } catch (e) {}
      ytValidatorRef.current = null;
      // destroy() usuwa iframe z DOM — przygotuj pusty host pod następną kartę
      ensureValidatorHost();
    };
  }, [brokenValidationMode, brokenValidationCard?.id, brokenValidationCard?.videoId]);

  async function swapSong() {
    if (!room || (room.tokens?.[playerId] || 0) < SWAP_SONG_TOKENS) return;
    setBusy(true);
    try {
      const ref = doc(db, "rooms", roomId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if ((data.tokens?.[data.currentPlayerId] || 0) < SWAP_SONG_TOKENS) return;
        if (data.deckIndex >= data.deck.length) return; // brak kart w talii do wymiany
        tx.update(ref, {
          currentCard: data.deck[data.deckIndex],
          deckIndex: data.deckIndex + 1,
          startSeconds: randomStartSeconds(),
          turnStartedAt: serverTimestamp(),
          [`tokens.${data.currentPlayerId}`]: increment(-SWAP_SONG_TOKENS),
        });
      });
    } catch (e) {
      setError("Błąd wymiany piosenki: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleTimeout() {
    try {
      const ref = doc(db, "rooms", roomId);
      let capturedCard = null;
      let capturedPracticeMode = false;
      let capturedLeagueMode = false;
      let capturedTournamentMode = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "playing") return; // ktoś już zdążył zatwierdzić/kupić
        const card = data.currentCard;
        capturedCard = card;
        capturedPracticeMode = !!data.practiceMode;
        capturedLeagueMode = !!data.leagueMode;
        capturedTournamentMode = !!data.tournamentMode;
        const elapsed = Date.now() - (toMillis(data.turnStartedAt) || Date.now());
        const newDecisionTimes = { ...(data.decisionTimes || {}) };
        newDecisionTimes[data.currentPlayerId] = [...(newDecisionTimes[data.currentPlayerId] || []), elapsed];
        const newPlayedCards = [...(data.playedCards || []), { ...card, correct: false, playerId: data.currentPlayerId, timedOut: true, guessedCorrect: null }];
        tx.update(ref, {
          status: "roundResult",
          lastResult: { correct: false, card, timedOut: true },
          pendingGuess: null,
          resultAt: serverTimestamp(),
          decisionTimes: newDecisionTimes,
          [`gameStreaks.${data.currentPlayerId}`]: 0,
          [`gameGuessStreaks.${data.currentPlayerId}`]: 0,
          playedCards: newPlayedCards,
        });
      });
      if (capturedCard && (!capturedPracticeMode || capturedLeagueMode || capturedTournamentMode) && capturedCard.id) {
        incrementSongPlayCount(capturedCard.id).catch(() => {});
      }
      if (user && capturedCard && (!capturedPracticeMode || capturedLeagueMode)) {
        recordCardGuess(user.uid, capturedCard.year, false, capturedCard.artist, capturedCard.videoId).catch(() => {});
      }
    } catch (e) {
      // ciche niepowodzenie — najwyżej gracz sam kliknie coś innego
    }
  }

  async function nextRound() {
    setBusy(true);
    try {
      const ref = doc(db, "rooms", roomId);
      let gameOverInfo = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        if (data.status !== "roundResult") return; // ktoś już zdążył przejść dalej
        const players = data.players;
        const idx = players.findIndex((p) => p.id === data.currentPlayerId);
        const nextIdx = (idx + 1) % players.length;

        const someoneReachedTarget = Object.values(data.timelines).some((t) => t.length >= data.target);
        const finishingRound = data.finishingRound || someoneReachedTarget;
        const deckExhausted = data.deckIndex >= data.deck.length
          // Kampania: koniec po zadanej liczbie ocenianych kart (talia zawiera
          // też zapas na uszkodzone linki, więc sama talia nie wyznacza końca).
          || (!!data.campaignMode && !!data.campaignScoredCount && (data.playedCards || []).filter((c) => !c.bought).length >= data.campaignScoredCount);
        // runda kończy się, gdy tura wraca do gracza, który zaczynał —
        // wtedy wszyscy mieli dokładnie tyle samo tur
        const lapWillComplete = players[nextIdx].id === data.startingPlayerId;

        if (deckExhausted || (finishingRound && lapWillComplete)) {
          let best = 0;
          players.forEach((p) => {
            const len = (data.timelines[p.id] || []).length;
            if (len > best) best = len;
          });
          let contenders = players.filter((p) => (data.timelines[p.id] || []).length === best);

          if (contenders.length > 1) {
            let bestTokens = 0;
            contenders.forEach((p) => {
              const t = data.tokens?.[p.id] || 0;
              if (t > bestTokens) bestTokens = t;
            });
            const byTokens = contenders.filter((p) => (data.tokens?.[p.id] || 0) === bestTokens);
            if (byTokens.length > 0) contenders = byTokens;
          }

          if (contenders.length > 1) {
            let bestGuesses = 0;
            contenders.forEach((p) => {
              const g = data.gameGuesses?.[p.id] || 0;
              if (g > bestGuesses) bestGuesses = g;
            });
            const byGuesses = contenders.filter((p) => (data.gameGuesses?.[p.id] || 0) === bestGuesses);
            if (byGuesses.length > 0) contenders = byGuesses;
          }

          const winnerIds = contenders.map((p) => p.id);
          tx.update(ref, {
            status: "gameover",
            winnerIds,
            expireAt: new Date(Date.now() + 60 * 60 * 1000), // TTL: zakończone gry znikają po 1h
          });

          if (!data.practiceMode) {
            const historyRef = doc(db, GAME_HISTORY_COLLECTION, gameHistoryDocumentId(roomId, data));
            tx.set(historyRef, {
              ...buildGameHistoryRecord(data, roomId, winnerIds),
              finishedAt: serverTimestamp(),
              finishedAtMs: Date.now(),
            });
          }
          gameOverInfo = { winnerIds, players, practiceMode: !!data.practiceMode, leagueMode: !!data.leagueMode, tournamentMode: !!data.tournamentMode, gameGuesses: data.gameGuesses || {} };
          return;
        }

        tx.update(ref, {
          status: "playing",
          currentPlayerId: players[nextIdx].id,
          currentCard: data.deck[data.deckIndex],
          deckIndex: data.deckIndex + 1,
          startSeconds: randomStartSeconds(),
          turnStartedAt: serverTimestamp(),
          lastResult: null,
          pendingGuess: null,
          votes: {},
          resultAt: null,
          finishingRound,
        });
      });
      if (gameOverInfo && (!gameOverInfo.practiceMode || gameOverInfo.leagueMode || gameOverInfo.tournamentMode)) {
        gameOverInfo.players
          .filter((p) => p.authed)
          .forEach((p) => {
            recordGameResult(p.id, gameOverInfo.winnerIds.includes(p.id)).catch(() => {});
            // Statystyki sezonowe MUSZĄ być liczone tu, w tym samym,
            // niezawodnym miejscu co dożywotnie statystyki (wywoływanym
            // przez KTÓREGOKOLWIEK gracza, którego klient akurat kończy
            // grę) — a nie w osobnym efekcie na WŁASNYM kliencie każdego
            // gracza z osobna. Ten drugi sposób zawodził, gdy ktoś zamknął
            // appkę zaraz po końcu gry: dożywotnie statystyki i tak się
            // zapisywały (bo robił to KTOŚ INNY), ale sezonowe — nie,
            // bo nikt nie uruchomił efektu na JEGO własnym urządzeniu.
            // Stąd rozjazd między sumą sezonów a kafelkiem dożywotnich
            // statystyk.
            bumpWeeklyChallengeProgress(p.id, "gamesPlayed", 1).catch(() => {});
            if (gameOverInfo.winnerIds.includes(p.id)) {
              bumpWeeklyChallengeProgress(p.id, "gamesWon", 1).catch(() => {});
            }
            updateSeasonProgress(p.id, {
              won: gameOverInfo.winnerIds.includes(p.id),
              guessesCorrect: gameOverInfo.gameGuesses?.[p.id] || 0,
            }).catch(() => {});
          });
      }
    } catch (e) {
      setError("Błąd przechodzenia dalej: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  function leaveRoom() {
    const rememberThisRoom = roomId && user?.uid && room && !room.practiceMode && !room.tournamentMode && room.status !== "gameover";
    if (rememberThisRoom) {
      rememberRecentRoom(roomId, room.yearGuessMode ? "ZGADNIJ ROK" : "POKÓJ", toMillis(room.expireAt));
    } else if (roomId && room?.status === "gameover") {
      forgetRecentRoom(roomId);
    }
    Object.keys(roomInviteSentTo).forEach((uid) => clearRoomInvite(uid, { fromUid: user?.uid, roomCode: roomId }).catch(() => {}));
    setRoomInviteSentTo({});
    setRoomId(null);
    setRoom(null);
    setScreen("home");
    setChosenSlot(null);
    setIsPlaying(false);
    setError("");
    setShowChat(false);
    setChatInput("");
    setBoughtCardReveal(null);
    setBoughtCardRevealed(false);
    setSharedBoughtNotice(null);
    setGameEndReveal(null);
    setShowGameEndRevealPopup(false);
  }

  async function returnToRecentRoom() {
    if (!recentRoom?.code || busy) return;
    const joined = await joinRoom(recentRoom.code);
    if (joined) setJoinCode("");
  }

  async function kickPlayer(targetId) {
    if (!isHost || !room || targetId === playerId) return;
    try {
      const ref = doc(db, "rooms", roomId);
      await updateDoc(ref, { players: room.players.filter((p) => p.id !== targetId) });
    } catch (e) {
      setError("Nie udało się wyrzucić gracza: " + e.message);
    }
  }

  function goHome() {
    if (roomId) {
      leaveRoom();
    } else {
      setScreen("home");
      setShowStats(false);
      setShowLeaderboard(false);
      setShowAdminPanel(false);
      setShowAchievements(false);
      setViewingPlayer(null);
      setShowProposeForm(false);
    }
  }

  async function sendChatMessage() {
    const text = chatInput.trim();
    if (!text || !roomId) return;
    try {
      const ref = doc(db, "rooms", roomId);
      await updateDoc(ref, {
        messages: arrayUnion({ playerId, name: name || user?.displayName || "Gracz", text, ts: Date.now() }),
      });
      setChatInput("");
    } catch (e) {
      setError("Nie udało się wysłać wiadomości. Spróbuj ponownie.");
    }
  }

  useEffect(() => {
    if (showChat && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
    if (showChat) {
      setChatSeenCount(room?.messages?.length || 0);
    }
  }, [showChat, room?.messages?.length]);

  async function playAgain() {
    setBusy(true);
    setGameEndReveal(null);
    setShowGameEndRevealPopup(false);
    try {
      const ref = doc(db, "rooms", roomId);
      await updateDoc(ref, {
        status: "lobby",
        deck: [],
        deckIndex: 0,
        currentPlayerId: null,
        startingPlayerId: null,
        currentCard: null,
        timelines: {},
        lastResult: null,
        winnerIds: [],
        finishingRound: false,
        openerCard: null,
        openerOptions: [],
        openerWinnerId: null,
        openerCreatedAt: null,
        joinLocked: false,
      });
    } finally {
      setBusy(false);
    }
  }

  const isHost = room && room.hostId === playerId;
  const isMyTurn = room && room.currentPlayerId === playerId;
  const turnPlayerName = room && room.players.find((p) => p.id === room.currentPlayerId)?.name;
  const turnTimeline =
    room && room.currentPlayerId && room.timelines[room.currentPlayerId]
      ? [...room.timelines[room.currentPlayerId]].sort((a, b) => a.year - b.year)
      : [];

  const displayedPlayerId = viewedPlayerId || room?.currentPlayerId;
  const displayedPlayerName = room && room.players.find((p) => p.id === displayedPlayerId)?.name;
  const viewedTimeline =
    room && displayedPlayerId && room.timelines[displayedPlayerId]
      ? [...room.timelines[displayedPlayerId]].sort((a, b) => a.year - b.year)
      : [];

  const desktopLevelInfo = levelFromXp(stats?.xp || 0);
  const desktopSongPoolSize = totalSongCount ?? effectivePool.length;
  const achievementProgress = stats ? getAchievementProgress(stats, desktopLevelInfo.level) : [];
  const desktopAchievementClaimed = achievementProgress.filter((item) => item.claimed).length;
  const desktopWeeklyChallenges = stats ? getWeeklyChallenges(stats) : [];
  const desktopCurrentWeekly = (() => {
    const candidate = desktopWeeklyChallenges.find((item) => !item.claimed) || desktopWeeklyChallenges[0];
    if (!candidate) return { title: 'Zagraj 3 gry', progressLabel: '0 / 3', progressPct: 0, reward: '+50 XP', achievementClaimed: desktopAchievementClaimed };
    return {
      title: candidate.desc,
      progressLabel: `${Math.min(candidate.progress || 0, candidate.target || 0)} / ${candidate.target || 0}`,
      progressPct: candidate.target ? Math.round(((candidate.progress || 0) / candidate.target) * 100) : 0,
      reward: `+${candidate.xp || 0} XP${candidate.hitcoin ? ` +${candidate.hitcoin} 🪙` : ''}`,
      achievementClaimed: desktopAchievementClaimed,
    };
  })();
  const desktopDecadeEntries = stats?.decades
    ? Object.entries(stats.decades).map(([label, value]) => ({
        label,
        correct: value.correct || 0,
        total: value.total || 0,
        pct: value.total ? Math.round((value.correct / value.total) * 100) : 0,
      }))
    : [];
  const desktopDecadesWithGames = desktopDecadeEntries.filter((item) => item.total > 0);
  const desktopBestDecades = [...desktopDecadesWithGames].sort((a, b) => b.pct - a.pct || a.label.localeCompare(b.label)).slice(0, 4);
  const desktopWorstDecades = [...desktopDecadesWithGames].sort((a, b) => a.pct - b.pct || a.label.localeCompare(b.label)).slice(0, 4);
  const desktopArtistPerformance = stats ? topArtists(stats, 5, 2) : { best: [], worst: [] };

  const adminPanelContent = showAdminPanel ? (
          <div className="hit-admin-panel-content w-full flex flex-col gap-5">
            {adminUnlocked && <DartsLab />}
            {adminUnlocked && <EchoLab user={user} />}
            {adminUnlocked && <AdventBeta testJump songs={effectivePool} />}
            {adminUnlocked && <ChristmasImport pool={librarySongs} refresh={refreshLibrary} />}
            <div className="hit-admin-header flex items-center justify-between">
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24 }}>PANEL ADMINA</h2>
              <button onClick={() => setShowAdminPanel(false)} className="text-xs" style={{ color: "var(--muted)" }}>
                ← Wróć
              </button>
            </div>

            {error && (
              <div className="w-full rounded-lg p-3 text-sm" style={{ background: "rgba(232,97,93,0.12)", border: "1px solid var(--bad)", color: "var(--bad)" }}>
                {error}
                <button onClick={() => setError("")} style={{ marginLeft: 10, textDecoration: "underline" }}>ukryj</button>
              </div>
            )}

            <section
              className="w-full rounded-2xl p-4"
              style={{
                background: "linear-gradient(135deg, rgba(101,76,255,0.12), rgba(224,74,255,0.10))",
                border: "1px solid rgba(155,113,255,0.42)",
                boxShadow: "0 12px 30px rgba(0,0,0,.20), 0 0 24px rgba(135,88,255,.08)",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p style={{ fontSize: 10, letterSpacing: ".16em", fontWeight: 800, color: "#b991ff", textTransform: "uppercase", marginBottom: 4 }}>HIT MATCH · ADMIN LAB</p>
                  <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: ".04em", margin: 0 }}>REMIX DECKS <span style={{ color: "#f062ff" }}>51–60</span></h3>
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>Test build: wszystkie levele otwarte · 0 gwiazdek · 0 XP · 0 HITCOIN · bez rankingu.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminPanel(false);
                    setScreen("hitMatchLab");
                  }}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold"
                  style={{
                    background: "linear-gradient(90deg, #755cff, #d24cf1)",
                    color: "#fff",
                    boxShadow: "0 8px 22px rgba(126,83,255,.28)",
                  }}
                >
                  URUCHOM LAB →
                </button>
              </div>
            </section>

            <button
              onClick={() => {
                setShowProposals((v) => !v);
                if (!proposals) loadProposals();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
            >
              💡 Propozycje utworów od graczy {proposals ? `(${proposals.length})` : ""}
            </button>

            {showProposals && (
              <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
                {!proposals ? (
                  <p style={{ fontSize: 12, color: "var(--muted)" }}>Ładowanie…</p>
                ) : proposals.length === 0 ? (
                  <p style={{ fontSize: 12, color: "var(--muted)" }}>Brak oczekujących propozycji.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {proposals.map((p) => (
                      <div key={p.id} className="rounded-lg p-3" style={{ background: "var(--surface2)" }}>
                        {proposalEditingId === p.id ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="off" type="text" value={proposalEditDraft.artist} onChange={(e) => setProposalEditDraft({ ...proposalEditDraft, artist: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                              <input autoComplete="off" type="text" value={proposalEditDraft.title} onChange={(e) => setProposalEditDraft({ ...proposalEditDraft, title: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                            </div>
                            <input autoComplete="off" type="text" value={proposalEditDraft.url} onChange={(e) => setProposalEditDraft({ ...proposalEditDraft, url: e.target.value })} placeholder="Link YouTube" />
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="one-time-code" type="number" value={proposalEditDraft.year} onChange={(e) => setProposalEditDraft({ ...proposalEditDraft, year: e.target.value })} style={{ width: 90 }} />
                              <input autoComplete="off" type="text" value={proposalEditDraft.categoriesText} onChange={(e) => setProposalEditDraft({ ...proposalEditDraft, categoriesText: e.target.value })} placeholder="kategorie;po;średniku" className="flex-1" style={{ minWidth: 140 }} />
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleSaveProposalEdit(p.id)} disabled={adminBusy} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                                <Save size={12} /> Zapisz
                              </button>
                              <button onClick={() => setProposalEditingId(null)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs" style={{ border: "1px solid #33294f", color: "var(--muted)" }}>
                                <X size={12} /> Anuluj
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              <p style={{ fontSize: 13 }}>
                                <strong>{p.artist}</strong> — {p.title} ({p.year})
                              </p>
                              <p style={{ fontSize: 10, color: "var(--muted)" }}>
                                {(p.categories || []).join(", ")} · zgłosił: {p.submittedBy}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleAcceptProposal(p)} disabled={adminBusy} style={{ color: "var(--good)" }} title="Akceptuj">
                                <Check size={18} />
                              </button>
                              <button
                                onClick={() => {
                                  setProposalEditingId(p.id);
                                  setProposalEditDraft({
                                    artist: p.artist,
                                    title: p.title,
                                    year: p.year,
                                    url: `https://www.youtube.com/watch?v=${p.videoId}`,
                                    videoId: p.videoId,
                                    categoriesText: (p.categories || []).join(";"),
                                  });
                                }}
                                style={{ color: "var(--accent)" }}
                                title="Edytuj"
                              >
                                <Pencil size={16} />
                              </button>
                              <button onClick={() => handleRejectProposal(p.id)} disabled={adminBusy} style={{ color: "var(--bad)" }} title="Odrzuć">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🧹 Sprzątanie pokojów</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Usuwa zakończone gry (starsze niż 1h od końca), porzucone/nieukończone pokoje (starsze niż 24h) i sesje treningowe (starsze niż 3h). Bardzo stare pokoje sprzed tej funkcji usuwa, jeśli mają ponad 7 dni. Nie rusza statystyk graczy — te żyją osobno.
              </p>
              <button
                onClick={handleCleanupRooms}
                disabled={cleanupBusy}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
              >
                {cleanupBusy
                  ? cleanupProgress
                    ? `Usuwanie… ${cleanupProgress.done}/${cleanupProgress.total}`
                    : "Sprawdzam pokoje…"
                  : "Wyczyść stare pokoje"}
              </button>
              {cleanupResult && (
                <p style={{ fontSize: 12, marginTop: 8, color: "var(--good)" }}>
                  ✓ Usunięto {cleanupResult.deleted} z {cleanupResult.totalRooms} sprawdzonych pokojów.
                </p>
              )}
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🧊 Dopełnij zamrożenie Sezonu 0</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Zamraża na stałe wynik Sezonu 0 dla wszystkich graczy, którzy jeszcze go nie mają (top 3 ma to już zrobione wcześniej i nie zostanie tknięte). Bez tego wynik Sezonu 0 rośnie bez końca wraz z kolejnymi grami — po tym zamrożeniu przestanie się zmieniać.
              </p>
              <button
                onClick={async () => {
                  setSeasonZeroFreezeBusy(true);
                  setSeasonZeroFreezeResult(null);
                  try {
                    const res = await freezeSeasonZeroForRemainingPlayers();
                    setSeasonZeroFreezeResult(res);
                  } catch (e) {
                    setSeasonZeroFreezeResult({ error: e.message });
                  } finally {
                    setSeasonZeroFreezeBusy(false);
                  }
                }}
                disabled={seasonZeroFreezeBusy}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
              >
                {seasonZeroFreezeBusy ? "Zamrażam…" : "Dopełnij zamrożenie Sezonu 0"}
              </button>
              {seasonZeroFreezeResult && (
                <p style={{ fontSize: 12, marginTop: 8, color: seasonZeroFreezeResult.error ? "var(--bad)" : "var(--good)" }}>
                  {seasonZeroFreezeResult.error
                    ? `Błąd: ${seasonZeroFreezeResult.error}`
                    : `✓ Zamrożono ${seasonZeroFreezeResult.frozen} nowych, pominięto ${seasonZeroFreezeResult.skippedAlready} już zamrożonych i ${seasonZeroFreezeResult.skippedNoGames} bez gier sprzed sezonów.`}
                </p>
              )}
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
                🚨 Zgłoszone uszkodzone linki
              </p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Gra sama wykrywa, gdy YouTube nie może wczytać filmu (usunięty/prywatny/wyłączone osadzanie), automatycznie losuje nową kartę i zapisuje to tutaj do przejrzenia.
              </p>
              <button
                onClick={() => {
                  setShowBrokenLinkReports((v) => !v);
                  if (!brokenLinkReports) loadBrokenLinkReports();
                }}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
              >
                {showBrokenLinkReports ? "Ukryj" : "Pokaż zgłoszenia"} {brokenLinkReports ? `(${brokenLinkReports.length})` : ""}
              </button>
              {showBrokenLinkReports && (
                <div className="flex flex-col gap-2 mt-3">
                  {!brokenLinkReports ? (
                    <p style={{ fontSize: 12, color: "var(--muted)" }}>Ładowanie…</p>
                  ) : brokenLinkReports.length === 0 ? (
                    <p style={{ fontSize: 12, color: "var(--muted)" }}>Brak zgłoszeń — nic nie zawiodło (jeszcze 🙂).</p>
                  ) : (
                    brokenLinkReports.map((r) => (
                      <div key={r.id} className="rounded-lg p-3" style={{ background: "var(--surface2)" }}>
                        {brokenLinkEditingId === r.id ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="off" type="text" value={brokenLinkEditDraft.artist} onChange={(e) => setBrokenLinkEditDraft({ ...brokenLinkEditDraft, artist: e.target.value })} className="flex-1" style={{ minWidth: 100 }} placeholder="Wykonawca" />
                              <input autoComplete="off" type="text" value={brokenLinkEditDraft.title} onChange={(e) => setBrokenLinkEditDraft({ ...brokenLinkEditDraft, title: e.target.value })} className="flex-1" style={{ minWidth: 100 }} placeholder="Tytuł" />
                            </div>
                            <input autoComplete="off" type="text" value={brokenLinkEditDraft.url} onChange={(e) => setBrokenLinkEditDraft({ ...brokenLinkEditDraft, url: e.target.value })} placeholder="Nowy link YouTube" />
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="one-time-code" type="number" value={brokenLinkEditDraft.year} onChange={(e) => setBrokenLinkEditDraft({ ...brokenLinkEditDraft, year: e.target.value })} style={{ width: 90 }} placeholder="Rok" />
                              <input autoComplete="off" type="text" value={brokenLinkEditDraft.categoriesText} onChange={(e) => setBrokenLinkEditDraft({ ...brokenLinkEditDraft, categoriesText: e.target.value })} placeholder="kategorie;po;średniku" className="flex-1" style={{ minWidth: 140 }} />
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleSaveBrokenLinkEdit(r)} disabled={brokenLinkBusy} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                                <Save size={12} /> Zapisz (odrzuci zgłoszenie)
                              </button>
                              <button onClick={() => setBrokenLinkEditingId(null)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs" style={{ border: "1px solid #33294f", color: "var(--muted)" }}>
                                <X size={12} /> Anuluj
                              </button>
                            </div>
                          </div>
                        ) : (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <p style={{ fontSize: 13 }}>
                              <strong>{r.artist}</strong> — {r.title} {r.year ? `(${r.year})` : ""}
                            </p>
                            <a
                              href={`https://www.youtube.com/watch?v=${r.videoId}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: 10, color: "var(--accent)" }}
                            >
                              sprawdź na YouTube ↗
                            </a>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setBrokenLinkEditingId(r.id);
                                setBrokenLinkEditDraft({
                                  artist: r.artist,
                                  title: r.title,
                                  year: r.year || "",
                                  url: `https://www.youtube.com/watch?v=${r.videoId}`,
                                  categoriesText: "",
                                });
                              }}
                              style={{ color: "var(--accent)" }}
                              title="Edytuj link"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Na pewno usunąć "${r.artist} — ${r.title}" z bazy? Tego nie da się cofnąć.`)) handleDeleteBrokenSong(r);
                              }}
                              disabled={brokenLinkBusy}
                              style={{ color: "var(--bad)" }}
                              title="Usuń z bazy"
                            >
                              <Trash2 size={16} />
                            </button>
                            <button onClick={() => handleDismissBrokenLink(r.id)} disabled={brokenLinkBusy} style={{ color: "var(--muted)" }} title="Odrzuć zgłoszenie">
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>


            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🏆 Turniej</p>
              {activeTournament ? (
                <div className="flex flex-col gap-2">
                  <p style={{ fontSize: 13 }}>
                    Aktywny turniej: {activeTournament.status === "signup" ? `zapisy (${activeTournament.signups.length}/${activeTournament.maxPlayers})` : activeTournament.status === "active" ? "w trakcie" : "zakończony"}
                  </p>
                  {activeTournament.status === "signup" && (
                    <button
                      onClick={async () => {
                        if (!window.confirm("Anulować turniej? Nikt nie zapłacił jeszcze wpisowego, więc nic nie trzeba zwracać.")) return;
                        await cancelTournament(activeTournament.id);
                        setActiveTournament(null);
                      }}
                      className="px-4 py-2 rounded-lg text-sm font-bold self-start"
                      style={{ background: "var(--surface2)", border: "1px solid var(--bad)", color: "var(--bad)" }}
                    >
                      Anuluj turniej
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase" style={{ color: "var(--muted)" }}>Liczba graczy</label>
                  <select value={adminNewTournament.maxPlayers} onChange={(e) => setAdminNewTournament({ ...adminNewTournament, maxPlayers: e.target.value })}>
                    <option value="4">4 graczy</option>
                    <option value="8">8 graczy</option>
                  </select>
                  <label className="text-xs uppercase" style={{ color: "var(--muted)", marginTop: 4 }}>Wpisowe (XP)</label>
                  <input autoComplete="one-time-code"
                    type="number"
                    value={adminNewTournament.entryFee}
                    onChange={(e) => setAdminNewTournament({ ...adminNewTournament, entryFee: e.target.value })}
                  />
                  <button
                    onClick={async () => {
                      try {
                        const id = await createTournament("playlist_duel", parseInt(adminNewTournament.maxPlayers, 10), parseInt(adminNewTournament.entryFee, 10), user.uid);
                        setActiveTournament(await fetchTournament(id));
                      } catch (e) {
                        setError("Błąd tworzenia turnieju: " + e.message);
                      }
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-bold mt-2"
                    style={{ background: "var(--gold)", color: "#1a1428" }}
                  >
                    Stwórz turniej
                  </button>
                </div>
              )}
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(125,255,239,0.4)", boxShadow: "0 0 22px rgba(125,255,239,0.15)" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🏟️ Liga (każdy z każdym)</p>
              {activeLeague ? (
                <div className="flex flex-col gap-2">
                  <p style={{ fontSize: 13 }}>
                    Status: <strong>{activeLeague.status === "signup" ? "zapisy otwarte" : activeLeague.status === "active" ? "w trakcie" : "zakończona"}</strong>
                    {" · "}Zapisanych: <strong>{activeLeague.signups.length}</strong>
                    {activeLeague.status === "active" && <> {" · "}Kolejka <strong>{activeLeague.rounds.length}</strong> z <strong>{activeLeague.pairingSchedule?.length || "?"}</strong></>}
                  </p>
                  {activeLeague.status === "signup" && (
                    <>
                      <button
                        onClick={async () => {
                          try {
                            const pool = await getDailyFeaturesPool();
                            await startLeagueManually(activeLeague.id, pool);
                            setActiveLeague(await fetchTournament(activeLeague.id));
                          } catch (e) {
                            setError("Błąd startu ligi: " + e.message);
                          }
                        }}
                        disabled={activeLeague.signups.length < 3}
                        className="px-4 py-2 rounded-lg text-sm font-bold self-start"
                        style={{ background: "var(--good)", color: "#0a1a12" }}
                      >
                        Wystartuj ligę teraz ({activeLeague.signups.length} zapisanych)
                      </button>
                      {activeLeague.signups.length < 3 && <p style={{ fontSize: 11, color: "var(--muted)" }}>Potrzeba minimum 3 zapisanych graczy.</p>}
                      <button
                        onClick={async () => {
                          if (!window.confirm("Anulować ligę? Nikt nie zapłacił jeszcze wpisowego, więc nic nie trzeba zwracać.")) return;
                          await cancelTournament(activeLeague.id);
                          setActiveLeague(null);
                        }}
                        className="px-4 py-2 rounded-lg text-sm font-bold self-start"
                        style={{ background: "var(--surface2)", border: "1px solid var(--bad)", color: "var(--bad)" }}
                      >
                        Anuluj ligę
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p style={{ fontSize: 11, color: "var(--muted)" }}>Otwarta dla dowolnej liczby chętnych, bez wpisowego — startujesz ją ręcznie, kiedy uznasz że zapisy się zamykają.</p>
                  <button
                    onClick={async () => {
                      try {
                        const id = await createLeague("playlist_duel", user.uid);
                        setActiveLeague(await fetchTournament(id));
                      } catch (e) {
                        setError("Błąd tworzenia ligi: " + e.message);
                      }
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-bold mt-2"
                    style={{ background: "#7dffef", color: "#0a1a12" }}
                  >
                    Stwórz ligę
                  </button>
                </div>
              )}
            </section>


            <section className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(255,95,201,0.4)", boxShadow: "0 0 22px rgba(255,95,201,0.15)" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🔬 Analiza puli losowania</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Sprawdza, czy losowanie faktycznie korzysta z całej biblioteki, czy jakaś jej część nigdy (albo prawie nigdy) nie wypada.
                Pokazuje pełną listę utworów od najrzadziej granych — przejrzyj ją i sprawdź, czy skupiają się tam akurat starsze utwory.
              </p>
              <button
                onClick={handleAnalyzePool}
                disabled={poolAnalysisBusy}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid #ff5fc9", color: "#ff5fc9" }}
              >
                {poolAnalysisBusy ? "Analizuję…" : "Analizuj pulę"}
              </button>
              {poolAnalysis && (
                <div className="mt-3 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-3">
                    <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface2)" }}>
                      <p style={{ fontSize: 18, fontWeight: "bold" }}>{poolAnalysis.total}</p>
                      <p style={{ fontSize: 10, color: "var(--muted)" }}>UTWORÓW W BAZIE</p>
                    </div>
                    <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface2)" }}>
                      <p style={{ fontSize: 18, fontWeight: "bold", color: poolAnalysis.neverPlayedPct > 50 ? "var(--bad)" : "var(--text)" }}>
                        {poolAnalysis.neverPlayed} ({poolAnalysis.neverPlayedPct}%)
                      </p>
                      <p style={{ fontSize: 10, color: "var(--muted)" }}>NIGDY NIE WYPADŁO</p>
                    </div>
                    <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface2)" }}>
                      <p style={{ fontSize: 18, fontWeight: "bold" }}>{poolAnalysis.totalPlays}</p>
                      <p style={{ fontSize: 10, color: "var(--muted)" }}>WSZYSTKICH ODTWORZEŃ</p>
                    </div>
                    <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface2)" }}>
                      <p style={{ fontSize: 18, fontWeight: "bold" }}>{poolAnalysis.avgPlays}</p>
                      <p style={{ fontSize: 10, color: "var(--muted)" }}>ŚREDNIO/UTWÓR</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowLeastPlayed((v) => !v)}
                    className="px-3 py-2 rounded-lg text-xs font-bold self-start"
                    style={{ background: "var(--surface2)", border: "1px solid #ff5fc9", color: "#ff5fc9" }}
                  >
                    {showLeastPlayed ? "Ukryj" : "Pokaż"} 60 najrzadziej granych
                  </button>
                  <div>
                    <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>Dla porównania — 15 NAJCZĘŚCIEJ granych:</p>
                    <div className="flex flex-col gap-1">
                      {poolAnalysis.mostPlayed.map((s) => (
                        <div key={s.id} className="flex items-center justify-between text-xs" style={{ padding: "3px 0", borderBottom: "1px solid #1a1428" }}>
                          <span>
                            {s.artist} — {s.title}
                            {s.addedAt ? (
                              <span style={{ color: "var(--muted)" }}> · dodano {new Date(s.addedAt).toLocaleDateString("pl-PL")}</span>
                            ) : (
                              <span style={{ color: "var(--muted)", fontStyle: "italic" }}> · starszy wpis</span>
                            )}
                          </span>
                          <span style={{ color: "var(--good)" }}>{s.timesPlayed || 0}×</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {showLeastPlayed && (
                    <div className="flex flex-col gap-1" style={{ maxHeight: 400, overflowY: "auto" }}>
                      {poolAnalysis.leastPlayed.map((s) => (
                        <div key={s.id} className="flex items-center justify-between text-xs" style={{ padding: "3px 0", borderBottom: "1px solid #1a1428" }}>
                          <span>
                            {s.artist} — {s.title} <span style={{ color: "var(--muted)" }}>({s.year})</span>
                            {s.addedAt ? (
                              <span style={{ color: "var(--muted)" }}> · dodano {new Date(s.addedAt).toLocaleDateString("pl-PL")}</span>
                            ) : (
                              <span style={{ color: "var(--muted)", fontStyle: "italic" }}> · data dodania nieznana (starszy wpis)</span>
                            )}
                          </span>
                          <span style={{ color: (s.timesPlayed || 0) === 0 ? "var(--bad)" : "var(--muted)" }}>{s.timesPlayed || 0}×</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>


            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>📤 Eksportuj bazę do CSV</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Pobiera całą bibliotekę ({effectivePool.length} utworów) w tym samym formacie, co import poniżej — przydatne jako kopia zapasowa.
              </p>
              <button
                onClick={handleExportCsv}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
              >
                Pobierz CSV
              </button>
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(255,95,201,0.4)", boxShadow: "0 0 22px rgba(255,95,201,0.15)" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🔁 Znajdź duplikaty</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Ten sam utwór dodany do bazy dwa razy (np. ręcznie i przez propozycję) ma podwójną szansę na wylosowanie w każdej talii —
                niewidoczne "faworyzowanie" niektórych piosenek. Skanuje pełną bibliotekę i pokazuje, co się powtarza; usuwanie zrób ręcznie
                poniżej (przycisk 🗑 przy utworze), żeby na pewno zostawić właściwą kopię.
              </p>
              <button
                onClick={handleFindDuplicates}
                disabled={duplicateScanBusy}
                className="px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid #ff5fc9", color: "#ff5fc9" }}
              >
                {duplicateScanBusy ? "Skanuję..." : "Skanuj bibliotekę"}
              </button>
              {duplicateSongs !== null && (
                <div className="mt-3 flex flex-col gap-2">
                  {duplicateSongs.length === 0 ? (
                    <p style={{ fontSize: 12, color: "var(--good)" }}>✓ Brak duplikatów — każdy utwór jest w bazie tylko raz.</p>
                  ) : (
                    <>
                      <p style={{ fontSize: 12, color: "#ff5fc9", fontWeight: "bold" }}>
                        Znaleziono {duplicateSongs.length} zduplikowanych utworów ({duplicateSongs.reduce((sum, g) => sum + g.length - 1, 0)} nadmiarowych kopii):
                      </p>
                      {duplicateSongs.map((group) => (
                        <div key={group[0].videoId} className="rounded-lg p-2" style={{ background: "var(--surface2)" }}>
                          <p style={{ fontSize: 12, fontWeight: "bold" }}>
                            {group[0].artist} – {group.map((s) => s.title).join(" / ")} ({group.length}×)
                          </p>
                          <p style={{ fontSize: 10, color: "var(--muted)" }}>videoId: {group[0].videoId}</p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {group.map((s) => (
                              <button
                                key={s.id}
                                onClick={async () => {
                                  await handleAdminDelete(s.id);
                                  setDuplicateSongs((prev) =>
                                    prev
                                      .map((g) => g.filter((x) => x.id !== s.id))
                                      .filter((g) => g.length > 1)
                                  );
                                }}
                                className="px-2 py-1 rounded text-xs"
                                style={{ background: "var(--surface)", border: "1px solid var(--bad)", color: "var(--bad)" }}
                              >
                                🗑 usuń "{s.title}" ({s.year})
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </section>


            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>📥 Import z CSV (masowo)</p>
              <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                Format wierszy: <code>url;wykonawca;tytuł;rok;kategorie;po;średniku</code>. Duplikaty (po linku YouTube) są pomijane automatycznie.
              </p>
              <input autoComplete="off" type="file" accept=".csv,text/csv" onChange={handleImportFilePick} style={{ fontSize: 12, marginBottom: 8 }} />
              <textarea
                rows={5}
                value={importCsvText}
                onChange={(e) => setImportCsvText(e.target.value)}
                placeholder="Wklej tu zawartość pliku CSV, albo wybierz plik powyżej…"
                className="w-full"
              />
              <button
                onClick={handleImportCsv}
                disabled={importBusy || !importCsvText.trim()}
                className="mt-2 px-4 py-2 rounded-lg text-sm font-bold"
                style={{ background: "var(--good)", color: "#0d1f1a" }}
              >
                {importBusy
                  ? migrateProgress
                    ? `Importowanie… ${migrateProgress.done}/${migrateProgress.total}`
                    : "Sprawdzam duplikaty…"
                  : "Importuj do bazy"}
              </button>
              {importResult && (
                <p style={{ fontSize: 12, marginTop: 8, color: "var(--good)" }}>
                  ✓ Dodano {importResult.added} nowych utworów. Pominięto: {importResult.skippedDup} duplikatów, {importResult.skippedBad} błędnych wierszy (z {importResult.totalRows} w pliku).
                </p>
              )}
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Dodaj nowy utwór</p>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2 flex-wrap">
                  <input autoComplete="off" type="text" placeholder="Wykonawca" value={adminNewSong.artist} onChange={(e) => setAdminNewSong({ ...adminNewSong, artist: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                  <input autoComplete="off" type="text" placeholder="Tytuł" value={adminNewSong.title} onChange={(e) => setAdminNewSong({ ...adminNewSong, title: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                </div>
                <input autoComplete="off" type="text" placeholder="Link YouTube" value={adminNewSong.url} onChange={(e) => setAdminNewSong({ ...adminNewSong, url: e.target.value })} />
                <div className="flex gap-2 flex-wrap">
                  <input autoComplete="one-time-code" type="number" placeholder="Rok" value={adminNewSong.year} onChange={(e) => setAdminNewSong({ ...adminNewSong, year: e.target.value })} style={{ width: 90 }} />
                  <input autoComplete="off" type="text" placeholder="kategorie;po;średniku" value={adminNewSong.categories} onChange={(e) => setAdminNewSong({ ...adminNewSong, categories: e.target.value })} className="flex-1" style={{ minWidth: 140 }} />
                </div>
                <button onClick={handleAdminAdd} disabled={adminBusy} className="px-4 py-2 rounded-lg text-sm font-bold" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                  + Dodaj
                </button>
              </div>
            </section>

            <div className="hit-admin-filterbar">
              <label className="hit-admin-searchbox">
                <Search size={16} color="var(--muted)" />
                <input autoComplete="off" type="text" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} placeholder="Szukaj po wykonawcy lub tytule…" />
              </label>
              <label className="hit-admin-category-filter">
                <span>KATEGORIA</span>
                <select value={adminCategoryFilter} onChange={(e) => setAdminCategoryFilter(e.target.value)}>
                  <option value="all">Wszystkie kategorie</option>
                  <option value="__none__">Bez kategorii</option>
                  {Array.from(new Set([
                    ...CATEGORIES.map((c) => c.slug),
                    ...ADMIN_ONLY_CATEGORIES.map((c) => c.slug),
                    ...(librarySongs || []).flatMap((song) => normCategories(song.categories).filter(Boolean)),
                  ])).sort((a, b) => a.localeCompare(b, "pl")).map((slug) => {
                    const known = [...CATEGORIES, ...ADMIN_ONLY_CATEGORIES].find((c) => c.slug === slug);
                    return <option key={slug} value={slug}>{known?.label || slug}</option>;
                  })}
                </select>
              </label>
            </div>

            <p className="hit-admin-library-count" style={{ fontSize: 11, color: "var(--muted)" }}>
              {librarySongs ? `${librarySongs.length} utworów w bazie` : "Ładowanie…"}
            </p>

            {(() => {
              const filtered = (librarySongs || [])
                .filter((s) => {
                  const songCategories = normCategories(s.categories).filter(Boolean);
                  const matchesCategory = adminCategoryFilter === "all"
                    ? true
                    : adminCategoryFilter === "__none__"
                      ? songCategories.length === 0
                      : songCategories.includes(adminCategoryFilter);
                  if (!matchesCategory) return false;

                  const q = adminSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (s.artist || "").toLowerCase().includes(q) || (s.title || "").toLowerCase().includes(q);
                })
                .sort((a, b) => (a.artist || "").localeCompare(b.artist || "") || (a.title || "").localeCompare(b.title || ""));
              const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_PAGE_SIZE));
              const page = Math.min(adminPage, totalPages);
              const pageItems = filtered.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);

              return (
                <>
                  <p style={{ fontSize: 11, color: "var(--muted)" }}>
                    {filtered.length} wyników — strona {page}/{totalPages}
                  </p>

                  <div className="flex flex-col gap-2">
                    {pageItems.map((s) => (
                      <div key={s.id} className="rounded-lg p-3" style={{ background: "var(--surface2)" }}>
                        {adminEditingId === s.id ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="off" type="text" value={adminEditDraft.artist} onChange={(e) => setAdminEditDraft({ ...adminEditDraft, artist: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                              <input autoComplete="off" type="text" value={adminEditDraft.title} onChange={(e) => setAdminEditDraft({ ...adminEditDraft, title: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                            </div>
                            <input autoComplete="off" type="text" value={adminEditDraft.url} onChange={(e) => setAdminEditDraft({ ...adminEditDraft, url: e.target.value })} placeholder="Link YouTube" />
                            <div className="flex gap-2 flex-wrap">
                              <input autoComplete="one-time-code" type="number" value={adminEditDraft.year} onChange={(e) => setAdminEditDraft({ ...adminEditDraft, year: e.target.value })} style={{ width: 90 }} />
                              <input autoComplete="off" type="text" value={adminEditDraft.categoriesText} onChange={(e) => setAdminEditDraft({ ...adminEditDraft, categoriesText: e.target.value })} placeholder="kategorie;po;średniku" className="flex-1" style={{ minWidth: 140 }} />
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleAdminSave(s.id)} disabled={adminBusy} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                                <Save size={12} /> Zapisz
                              </button>
                              <button onClick={() => setAdminEditingId(null)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs" style={{ border: "1px solid #33294f", color: "var(--muted)" }}>
                                <X size={12} /> Anuluj
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              <p style={{ fontSize: 13 }}>
                                <strong>{s.artist}</strong> — {s.title} ({s.year})
                              </p>
                              <p style={{ fontSize: 10, color: "var(--muted)" }}>
                                {(s.categories || []).join(", ") || "brak kategorii"}
                                {" · "}
                                <span style={{ color: RARITY_INFO[effectiveRarity(s)].color }}>{RARITY_INFO[effectiveRarity(s)].label}</span>
                              </p>
                            </div>
                            <div className="flex gap-2 items-center">
                              <button
                                onClick={async () => {
                                  const newVal = !s.isDiamond;
                                  await updateSongInDb(s.id, { isDiamond: newVal });
                                  const base = librarySongs && librarySongs.length > 0 ? librarySongs : await fetchAllSongsFromDb();
                                  const next = base.map((x) => (x.id === s.id ? { ...x, isDiamond: newVal } : x));
                                  setLibrarySongs(next);
                                  saveLibraryCache(next);
                                }}
                                title={s.isDiamond ? "Cofnij Diament" : "Ustaw jako Diament"}
                                style={{ color: s.isDiamond ? "#7dffef" : "var(--muted)", fontSize: 16 }}
                              >
                                💎
                              </button>
                              <button
                                onClick={() => {
                                  setAdminEditingId(s.id);
                                  setAdminEditDraft({
                                    artist: s.artist,
                                    title: s.title,
                                    year: s.year,
                                    url: `https://www.youtube.com/watch?v=${s.videoId}`,
                                    categoriesText: (s.categories || []).join(";"),
                                  });
                                }}
                                style={{ color: "var(--accent)" }}
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Na pewno usunąć "${s.artist} — ${s.title}"? Tego nie da się cofnąć.`)) handleAdminDelete(s.id);
                                }}
                                disabled={adminBusy}
                                style={{ color: "var(--bad)" }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 flex-wrap mt-2">
                      <button
                        onClick={() => setAdminPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold"
                        style={{ background: page <= 1 ? "#231d38" : "var(--surface2)", color: page <= 1 ? "var(--muted)" : "var(--text)", border: "1px solid #33294f" }}
                      >
                        ← Poprzednia
                      </button>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>
                        Strona {page} / {totalPages}
                      </span>
                      <button
                        onClick={() => setAdminPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold"
                        style={{ background: page >= totalPages ? "#231d38" : "var(--surface2)", color: page >= totalPages ? "var(--muted)" : "var(--text)", border: "1px solid #33294f" }}
                      >
                        Następna →
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

  ) : null;

  // Zliczamy wyłącznie aktywną rozgrywkę na zalogowanym koncie.
  // HUB HIT MATCH, lobby, menu, kolekcja, ranking i Admin Lab nie naliczają czasu.
  const gameplayActive = isActiveGameplay(screen, {
    hitMatchPlaying,
    hitRushRunning: !!hitRush?.running && !hitRushResult,
    showDailySong,
    dailySong: !!dailySong,
    dailyResult: !!dailyResult,
  });
  const onPlaytimeSaved = useCallback((seconds) => {
    setStats((current) => current
      ? { ...current, activePlaySeconds:Math.max(0,Number(current.activePlaySeconds||0))+seconds }
      : current);
  }, []);
  usePlayTimeTracking(user?.uid || null, gameplayActive, onPlaytimeSaved);

  const useDesktopSessionViews = viewportWidth >= 1280;
  const useMobileSessionViews = viewportWidth < 1280;
  const useDesktopRedesign = viewportWidth >= 1280 && screen === "home";

  const renderSessionUx = (content) => (
    <>
      {content}
      {error && (
        <div
          role="alert"
          style={{ position: "fixed", left: "50%", bottom: "calc(18px + env(safe-area-inset-bottom))", transform: "translateX(-50%)", zIndex: 400, width: "min(92vw, 420px)", padding: "12px 16px", borderRadius: 14, background: "rgba(40,10,12,0.96)", border: "1px solid var(--bad)", color: "#ffb3b0", fontSize: 13, boxShadow: "0 10px 30px rgba(0,0,0,.5)", display: "flex", alignItems: "center", gap: 10 }}
        >
          <span style={{ flex: 1 }}>{error}</span>
          <button onClick={() => setError("")} style={{ color: "#ffb3b0", textDecoration: "underline", flexShrink: 0 }}>ukryj</button>
        </div>
      )}
      <GlobalSessionUx
        playbackUx={playbackUx}
        sharedBoughtNotice={sharedBoughtNotice}
        boughtCardReveal={boughtCardReveal}
        boughtCardRevealed={boughtCardRevealed}
        onRevealBoughtCard={() => setBoughtCardRevealed(true)}
        onCloseBoughtCard={() => {
          setBoughtCardReveal(null);
          setBoughtCardRevealed(false);
        }}
        cardSize={viewportWidth < 640 ? 190 : 220}
      />
      <RoomInviteModal invite={incomingChallenge ? null : incomingRoomInvite} busy={roomInviteBusyUid === user?.uid} onAccept={handleAcceptRoomInvite} onDecline={handleDeclineRoomInvite} />
      <TournamentNoticePopup notice={tournamentNotice} onClose={() => setTournamentNotice(null)} onOpen={tournamentNotice?.leagueId ? openLeagueHub : openTournamentHub} />
      <RewardNoticePopup notice={rewardNotice} onClose={() => { setRewardNotice(null); setRewardClaimError(""); }} onClaim={handleClaimRewardNotice} claimBusy={rewardClaimBusy} claimError={rewardClaimError} />
      {gameEndReveal && showGameEndRevealPopup && <GameEndRevealPopup data={gameEndReveal} onClose={() => setShowGameEndRevealPopup(false)} levelFromXp={levelFromXp} />}
    </>
  );

  // ----- HIT MATCH: osobny, responsywny moduł arcade -----
  if (screen === "hitMatch") {
    return renderSessionUx(
      <HitMatchView
        onPlayingChange={setHitMatchPlaying}
        onBack={() => {
          setHitMatchPlaying(false);
          setScreen("home");
        }}
      />
    );
  }

  // ----- HIT MATCH LAB: dostęp wyłącznie z Panelu Admina -----
  if (screen === "hitMatchLab") {
    return renderSessionUx(
      <HitMatchView
        labMode
        onBack={() => {
          setScreen("home");
          if (adminUnlocked) setShowAdminPanel(true);
        }}
      />
    );
  }

  // ----- Kampania: te same ekrany na mobile i desktopie -----
  if (screen === "gameover" && room?.campaignMode) {
    return renderSessionUx(<div className="cmp-page"><p>Zapisuję wynik etapu…</p></div>);
  }
  if (screen === "campaignHome" && campaign.progress) {
    return renderSessionUx(
      <CampaignHomeView
        progress={campaign.progress}
        onSelectChapter={campaign.selectChapter}
        onLeaderboard={campaign.openLeaderboard}
        onBack={goHome}
      />
    );
  }
  if (screen === "campaignMap" && campaign.progress) {
    return renderSessionUx(
      <CampaignMapView
        chapter={campaign.chapter}
        progress={campaign.progress}
        onSelectStage={campaign.selectStage}
        onLeaderboard={campaign.openLeaderboard}
        onBack={campaign.backToCampaignHome}
      />
    );
  }
  if (screen === "campaignLeaderboard") {
    return renderSessionUx(<CampaignLeaderboardView rows={campaign.leaderboard} myUid={user?.uid} onBack={campaign.backToCampaignHome} />);
  }
  if (screen === "campaignStage" && campaign.progress) {
    const stage = getCampaignStage(campaign.chapter, campaign.selectedStageId);
    if (stage) {
      return renderSessionUx(
        <CampaignStageView
          chapter={campaign.chapter}
          stage={stage}
          progress={campaign.progress}
          busy={busy}
          onStart={() => campaign.startStage(stage.id)}
          onBack={campaign.backToMap}
        />
      );
    }
  }
  if (screen === "campaignPlay" && campaign.play && campaign.run) {
    const stage = getCampaignStage(campaign.chapter, campaign.run.stageId);
    return renderSessionUx(
      <CampaignPlayView
        stage={stage}
        run={campaign.run}
        play={campaign.play}
        onAnswerQuiz={campaign.answerQuiz}
        onSubmitYear={campaign.submitYear}
        onNext={campaign.nextQuestion}
        onExit={campaign.abortRun}
      />
    );
  }
  if (screen === "campaignIntermission" && campaign.run) {
    const stage = getCampaignStage(campaign.chapter, campaign.run.stageId);
    return renderSessionUx(
      <CampaignIntermissionView stage={stage} run={campaign.run} busy={busy} onContinue={campaign.continueRun} onExit={campaign.abortRun} />
    );
  }
  if (screen === "campaignResult" && campaign.run && campaign.outcome) {
    const stage = getCampaignStage(campaign.chapter, campaign.run.stageId);
    const idx = campaign.chapter.stages.findIndex((s) => s.id === stage.id);
    const nextStage = campaign.chapter.stages[idx + 1] || null;
    const chapterIdx = CAMPAIGN.chapters.findIndex((c) => c.id === campaign.chapter.id);
    const nextChapter = CAMPAIGN.chapters[chapterIdx + 1] || null;
    return renderSessionUx(
      <CampaignResultView
        stage={stage}
        outcome={campaign.outcome}
        nextStage={nextStage}
        nextChapter={nextChapter}
        onRetry={() => campaign.startStage(stage.id)}
        onNext={() => nextStage && campaign.selectStage(nextStage.id)}
        onNextChapter={() => nextChapter && campaign.selectChapter(nextChapter.id)}
        onMap={campaign.backToMap}
        onRetrySave={campaign.retrySubmit}
      />
    );
  }
  // zabezpieczenie: ekran kampanii bez danych (np. po odświeżeniu) → wróć do mapy/domu
  if (typeof screen === "string" && screen.startsWith("campaign") && !["campaignHome", "campaignMap"].includes(screen)) {
    return renderSessionUx(
      <div className="cmp-page">
        <p>Ta sesja kampanii wygasła.</p>
        <button className="cmp-btn primary" onClick={campaign.openCampaign}>Wróć do kampanii</button>
      </div>
    );
  }

  if (useDesktopSessionViews && screen === "competitionHub") {
    return renderSessionUx(
      <DesktopCompetitionHubView
        tournament={activeTournament || lastCompletedTournament}
        league={activeLeague || lastCompletedLeague}
        busy={tournamentBusy}
        onCup={openTournamentHub}
        onLeague={openLeagueHub}
        onHome={() => setScreen("home")}
      />
    );
  }

  if (useDesktopSessionViews && screen === "tournamentHub") {
    return renderSessionUx(
      <DesktopTournamentHubView
        tournament={activeTournament || lastCompletedTournament}
        lastCompleted={lastCompletedTournament}
        user={user}
        busy={busy}
        tournamentBusy={tournamentBusy}
        notificationPermission={tournamentNotificationPermission}
        onEnableNotifications={enableTournamentNotifications}
        onSignUp={handleTournamentSignUp}
        onStartMatch={startTournamentMatch}
        onHome={() => setScreen("home")}
        onRefresh={openTournamentHub}
        onOpenLeague={openLeagueHub}
      />
    );
  }

  if (useDesktopSessionViews && screen === "leagueHub") {
    return renderSessionUx(
      <DesktopLeagueHubView
        league={activeLeague || lastCompletedLeague}
        user={user}
        busy={tournamentBusy}
        onSignUp={handleLeagueSignUp}
        onStartMatch={startLeagueMatch}
        onHome={() => setScreen("home")}
        onRefresh={openLeagueHub}
        onOpenTournament={openTournamentHub}
        notificationPermission={tournamentNotificationPermission}
        onEnableNotifications={enableTournamentNotifications}
        onOpenSchedule={() => setScreen("leagueSchedule")}
      />
    );
  }

  if (useDesktopSessionViews && screen === "leagueSchedule" && (activeLeague || lastCompletedLeague)) {
    return renderSessionUx(
      <DesktopLeagueScheduleView
        league={activeLeague || lastCompletedLeague}
        user={user}
        onBack={() => setScreen("leagueHub")}
      />
    );
  }

  if (useDesktopSessionViews && screen === "hitRushMenu") {
    return renderSessionUx(
      <DesktopHitRushMenuView
        stats={stats}
        bonusEvery={HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}
        bonusSchedule={HIT_RUSH_CONFIG.TIME_BONUS_SCHEDULE}
        wrongPenalty={HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY}
        onStart={startHitRush}
        onLeaderboard={() => {
          setScreen("hitRushLeaderboard");
          loadHitRushLeaderboard("weekly");
        }}
        onHome={goHome}
      />
    );
  }

  if (useDesktopSessionViews && screen === "hitRush" && hitRush && !hitRushResult) {
    return renderSessionUx(
      <DesktopHitRushGameView
        hitRush={hitRush}
        iframeRef={hitRushIframeRef}
        onReplay={replayHitRushAudio}
        onAnswer={answerHitRush}
        onExit={() => {
          if (hitRush.campaign) { campaign.abortRun(); return; }
          setHitRush(null);
          setHitRushResult(null);
          setScreen("hitRushMenu");
        }}
        roundSeconds={hitRush.roundSeconds || HIT_RUSH_CONFIG.ROUND_SECONDS}
        bonusEvery={HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}
        bonusSchedule={HIT_RUSH_CONFIG.TIME_BONUS_SCHEDULE}
        wrongPenalty={HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY}
        difficulty={difficultyLabel(hitRush.combo)}
      />
    );
  }

  if (useDesktopSessionViews && screen === "hitRush" && hitRushResult) {
    return (
      <DesktopHitRushResultView
        result={hitRushResult}
        onAgain={startHitRush}
        onLeaderboard={() => {
          setScreen("hitRushLeaderboard");
          loadHitRushLeaderboard("weekly");
        }}
        onHome={goHome}
      />
    );
  }

  if (useDesktopSessionViews && screen === "hitRushLeaderboard") {
    return (
      <DesktopHitRushLeaderboardView
        rows={hitRushLeaderboard}
        period={hitRushLeaderboardPeriod}
        onPeriod={loadHitRushLeaderboard}
        onBack={() => setScreen("hitRushMenu")}
        onHome={goHome}
        onViewProfile={viewPlayerProfile}
        viewingPlayer={viewingPlayer}
        onCloseProfile={() => setViewingPlayer(null)}
        levelFromXp={levelFromXp}
      />
    );
  }

  if (useDesktopSessionViews && screen === "home" && showDailySong && dailySong) {
    return renderSessionUx(
      <DesktopDailySongView
        song={dailySong}
        alreadyPlayed={dailyAlreadyPlayed}
        result={dailyResult}
        leaderboard={dailySongLeaderboard.map((player) => ({ ...player, isCurrentUser: player.uid === user?.uid }))}
        isPlaying={dailyIsPlaying}
        playElapsed={dailyPlayElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={dailyIframeRef}
        onTogglePlay={toggleDailyPlay}
        guessArtist={dailyGuessArtist}
        setGuessArtist={setDailyGuessArtist}
        guessTitle={dailyGuessTitle}
        setGuessTitle={setDailyGuessTitle}
        guessYear={dailyGuessYear}
        setGuessYear={setDailyGuessYear}
        busy={dailyBusy}
        onSubmit={submitDailyGuess}
        onHome={closeDailySong}
      />
    );
  }

  if (useDesktopSessionViews && screen === "practiceSetup") {
    return (
      <DesktopPracticeSetupView
        practiceTarget={practiceTarget}
        setPracticeTarget={setPracticeTarget}
        practiceVariant={practiceVariant}
        setPracticeVariant={setPracticeVariant}
        practiceFilterMode={practiceFilterMode}
        setPracticeFilterMode={setPracticeFilterMode}
        selectedPracticeDecades={selectedPracticeDecades}
        onTogglePracticeDecade={togglePracticeDecade}
        selectedCategories={selectedCategories}
        categories={CATEGORIES}
        onToggleCategory={toggleCategory}
        songPool={seasonalPool(effectivePool, practiceFilterMode === "categories" ? selectedCategories : [])}
        busy={busy}
        onStart={startPractice}
        onHome={() => setScreen("home")}
      />
    );
  }

  if (useDesktopSessionViews && screen === "dailyPlaylistHub") {
    return (
      <DesktopDailyPlaylistHubView
        alreadyPlayed={dailyPlaylistAlreadyPlayed}
        dailyBoard={dailyPlaylistDailyBoard}
        weeklyBoard={dailyPlaylistWeeklyBoard}
        allTimeBoard={dailyPlaylistAllTimeBoard}
        busy={busy || dailyPlaylistBusy}
        onStart={startDailyPlaylistGame}
        canResume={!!dailyPlaylistResumeRoom}
        onResume={resumeDailyPlaylistGame}
        onHome={() => setScreen("home")}
        onViewProfile={viewPlayerProfile}
        viewingPlayer={viewingPlayer}
        onCloseProfile={() => setViewingPlayer(null)}
        levelFromXp={levelFromXp}
      />
    );
  }

  if (useDesktopSessionViews && screen === "lobby" && room) {
    return (
      <DesktopLobbyView
        room={room}
        roomId={roomId}
        playerId={playerId}
        isHost={isHost}
        copied={copied}
        onCopy={copyCode}
        onLeave={leaveRoom}
        target={target}
        setTarget={setTarget}
        selectedCategories={selectedCategories}
        categories={CATEGORIES}
        onToggleCategory={toggleCategory}
        songPool={seasonalPool(effectivePool, selectedCategories)}
        busy={busy}
        onStart={beginGame}
        onStartYearGuess={beginYearGuessGame}
        onKick={(player) => {
          if (window.confirm(`Wyrzucić gracza ${player.name} z pokoju?`)) kickPlayer(player.id);
        }}
        playerLevels={playerLevels}
        levelFromXp={levelFromXp}
        onlinePlayers={onlinePlayers}
        roomInviteSentTo={roomInviteSentTo}
        roomInviteBusyUid={roomInviteBusyUid}
        onInviteToRoom={handleSendRoomInvite}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useDesktopSessionViews && screen === "opener" && room?.openerCard) {
    return renderSessionUx(
      <DesktopOpenerView
        room={room}
        openerPhase={openerPhase}
        openerCountdownNum={openerCountdownNum}
        isPlaying={isPlaying}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        openerLockedOut={openerLockedOut}
        setOpenerLockedOut={setOpenerLockedOut}
        onAnswer={answerOpener}
        openerRevealCountdown={openerRevealCountdown}
        onLeave={leaveRoom}
      />
    );
  }

  if (useDesktopSessionViews && screen === "yearGuess" && room?.yearGuessSongs) {
    return renderSessionUx(
      <DesktopYearGuessView
        room={room}
        playerId={playerId}
        isPlaying={isPlaying}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        onSubmit={submitYearGuessAnswer}
        onLeave={leaveRoom}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useDesktopSessionViews && screen === "yearGuessResult" && room?.yearGuessLastRound) {
    return renderSessionUx(
      <DesktopYearGuessResultView
        room={room}
        playerId={playerId}
        onLeave={leaveRoom}
        resultDurationSeconds={room?.practiceYearGuessMode ? 4 : YEAR_GUESS_RESULT_SECONDS}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (
    useDesktopSessionViews &&
    (screen === "playing" || screen === "voting" || screen === "roundResult") &&
    room?.currentCard
  ) {
    return renderSessionUx(
      <DesktopPlayingView
        screen={screen}
        room={room}
        playerId={playerId}
        isMyTurn={isMyTurn}
        turnPlayerName={turnPlayerName}
        decisionLeft={decisionLeft}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        isPlaying={isPlaying}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        guessArtist={guessArtist}
        setGuessArtist={setGuessArtist}
        guessTitle={guessTitle}
        setGuessTitle={setGuessTitle}
        onSwapSong={swapSong}
        onBuyCard={buyCard}
        swapCost={SWAP_SONG_TOKENS}
        buyCost={BUY_CARD_TOKENS}
        chosenSlot={chosenSlot}
        setChosenSlot={setChosenSlot}
        turnTimeline={turnTimeline}
        viewedTimeline={viewedTimeline}
        displayedPlayerId={displayedPlayerId}
        displayedPlayerName={displayedPlayerName}
        setViewedPlayerId={setViewedPlayerId}
        onConfirmPlacement={confirmPlacement}
        busy={busy}
        playerLevels={playerLevels}
        levelFromXp={levelFromXp}
        votingCountdown={votingCountdown}
        onVote={castVote}
        advanceCountdown={advanceCountdown}
        onLeave={leaveRoom}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useDesktopSessionViews && screen === "gameover" && room?.leagueMode) {
    return renderSessionUx(
      <DesktopLeagueMatchResultView
        room={room}
        playerId={playerId}
        league={activeLeague || lastCompletedLeague}
        user={user}
        onLeagueBack={() => { leaveRoom(); setTimeout(() => openLeagueHub(), 80); }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useDesktopSessionViews && screen === "gameover" && room?.tournamentMode) {
    return renderSessionUx(
      <DesktopTournamentMatchResultView
        room={room}
        playerId={playerId}
        onTournamentBack={() => { leaveRoom(); setTimeout(() => openTournamentHub(), 80); }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useDesktopSessionViews && screen === "gameover" && room?.practiceMode && !room?.dailyPlaylistMode && !room?.tournamentMode && !room?.leagueMode) {
    return (
      <DesktopPracticeResultView
        room={room}
        playerId={playerId}
        onAgain={() => {
          leaveRoom();
          setTimeout(() => setScreen("practiceSetup"), 80);
        }}
        onHome={leaveRoom}
      />
    );
  }

  if (useDesktopSessionViews && screen === "gameover" && room?.dailyPlaylistMode) {
    return (
      <DesktopDailyPlaylistResultView
        room={room}
        playerId={playerId}
        onBackToRankings={() => {
          leaveRoom();
          setTimeout(() => openDailyPlaylistHub(), 80);
        }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "home" && showDailySong && dailySong) {
    return renderSessionUx(
      <MobileDailySongView
        song={dailySong}
        alreadyPlayed={dailyAlreadyPlayed}
        result={dailyResult}
        leaderboard={dailySongLeaderboard.map((player) => ({ ...player, isCurrentUser: player.uid === user?.uid }))}
        isPlaying={dailyIsPlaying}
        playElapsed={dailyPlayElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={dailyIframeRef}
        onTogglePlay={toggleDailyPlay}
        guessArtist={dailyGuessArtist}
        setGuessArtist={setDailyGuessArtist}
        guessTitle={dailyGuessTitle}
        setGuessTitle={setDailyGuessTitle}
        guessYear={dailyGuessYear}
        setGuessYear={setDailyGuessYear}
        busy={dailyBusy}
        onSubmit={submitDailyGuess}
        onHome={closeDailySong}
      />
    );
  }

  if (useMobileSessionViews && screen === "competitionHub") {
    return renderSessionUx(
      <MobileCompetitionHubView
        tournament={activeTournament || lastCompletedTournament}
        league={activeLeague || lastCompletedLeague}
        busy={tournamentBusy}
        onCup={openTournamentHub}
        onLeague={openLeagueHub}
        onHome={() => setScreen("home")}
      />
    );
  }

  if (useMobileSessionViews && screen === "tournamentHub") {
    return (
      <MobileTournamentHubView
        tournament={activeTournament || lastCompletedTournament}
        lastCompleted={lastCompletedTournament}
        user={user}
        busy={busy}
        tournamentBusy={tournamentBusy}
        notificationPermission={tournamentNotificationPermission}
        onEnableNotifications={enableTournamentNotifications}
        onSignUp={handleTournamentSignUp}
        onStartMatch={startTournamentMatch}
        onHome={() => setScreen("home")}
        onRefresh={openTournamentHub}
        onOpenLeague={openLeagueHub}
      />
    );
  }

  if (useMobileSessionViews && screen === "leagueHub") {
    return (
      <MobileLeagueHubView
        league={activeLeague || lastCompletedLeague}
        user={user}
        busy={tournamentBusy}
        onSignUp={handleLeagueSignUp}
        onStartMatch={startLeagueMatch}
        onHome={() => setScreen("home")}
        onRefresh={openLeagueHub}
        onOpenTournament={openTournamentHub}
        notificationPermission={tournamentNotificationPermission}
        onEnableNotifications={enableTournamentNotifications}
        onOpenSchedule={() => setScreen("leagueSchedule")}
      />
    );
  }

  if (useMobileSessionViews && screen === "leagueSchedule" && (activeLeague || lastCompletedLeague)) {
    return (
      <MobileLeagueScheduleView
        league={activeLeague || lastCompletedLeague}
        user={user}
        onBack={() => setScreen("leagueHub")}
      />
    );
  }

  if (useMobileSessionViews && screen === "hitRushMenu") {
    return renderSessionUx(
      <MobileHitRushMenuView
        stats={stats}
        bonusEvery={HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}
        bonusSchedule={HIT_RUSH_CONFIG.TIME_BONUS_SCHEDULE}
        wrongPenalty={HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY}
        onStart={startHitRush}
        onLeaderboard={() => {
          setScreen("hitRushLeaderboard");
          loadHitRushLeaderboard("weekly");
        }}
        onHome={goHome}
      />
    );
  }

  if (useMobileSessionViews && screen === "hitRush" && hitRush && !hitRushResult) {
    return renderSessionUx(
      <MobileHitRushGameView
        hitRush={hitRush}
        iframeRef={hitRushIframeRef}
        onReplay={replayHitRushAudio}
        onAnswer={answerHitRush}
        onExit={() => {
          if (hitRush.campaign) { campaign.abortRun(); return; }
          setHitRush(null);
          setHitRushResult(null);
          setScreen("hitRushMenu");
        }}
        roundSeconds={hitRush.roundSeconds || HIT_RUSH_CONFIG.ROUND_SECONDS}
        bonusEvery={HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}
        bonusSchedule={HIT_RUSH_CONFIG.TIME_BONUS_SCHEDULE}
        wrongPenalty={HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY}
        difficulty={difficultyLabel(hitRush.combo)}
      />
    );
  }

  if (useMobileSessionViews && screen === "hitRush" && hitRushResult) {
    return (
      <MobileHitRushResultView
        result={hitRushResult}
        onAgain={startHitRush}
        onLeaderboard={() => {
          setScreen("hitRushLeaderboard");
          loadHitRushLeaderboard("weekly");
        }}
        onHome={goHome}
      />
    );
  }

  if (useMobileSessionViews && screen === "hitRushLeaderboard") {
    return (
      <MobileHitRushLeaderboardView
        rows={hitRushLeaderboard}
        period={hitRushLeaderboardPeriod}
        onPeriod={loadHitRushLeaderboard}
        onBack={() => setScreen("hitRushMenu")}
        onHome={goHome}
      />
    );
  }

  if (useMobileSessionViews && screen === "practiceSetup") {
    return (
      <MobilePracticeSetupView
        practiceTarget={practiceTarget}
        setPracticeTarget={setPracticeTarget}
        practiceVariant={practiceVariant}
        setPracticeVariant={setPracticeVariant}
        practiceFilterMode={practiceFilterMode}
        setPracticeFilterMode={setPracticeFilterMode}
        selectedPracticeDecades={selectedPracticeDecades}
        onTogglePracticeDecade={togglePracticeDecade}
        selectedCategories={selectedCategories}
        categories={CATEGORIES}
        onToggleCategory={toggleCategory}
        songPool={seasonalPool(effectivePool, practiceFilterMode === "categories" ? selectedCategories : [])}
        busy={busy}
        onStart={startPractice}
        onHome={() => setScreen("home")}
      />
    );
  }

  if (useMobileSessionViews && screen === "dailyPlaylistHub") {
    return (
      <MobileDailyPlaylistHubView
        alreadyPlayed={dailyPlaylistAlreadyPlayed}
        dailyBoard={dailyPlaylistDailyBoard}
        weeklyBoard={dailyPlaylistWeeklyBoard}
        allTimeBoard={dailyPlaylistAllTimeBoard}
        busy={busy || dailyPlaylistBusy}
        onStart={startDailyPlaylistGame}
        canResume={!!dailyPlaylistResumeRoom}
        onResume={resumeDailyPlaylistGame}
        onHome={() => setScreen("home")}
      />
    );
  }

  if (useMobileSessionViews && screen === "lobby" && room) {
    return (
      <MobileLobbyView
        room={room}
        roomId={roomId}
        playerId={playerId}
        isHost={isHost}
        copied={copied}
        onCopy={copyCode}
        onLeave={leaveRoom}
        target={target}
        setTarget={setTarget}
        selectedCategories={selectedCategories}
        categories={CATEGORIES}
        onToggleCategory={toggleCategory}
        songPool={seasonalPool(effectivePool, selectedCategories)}
        busy={busy}
        onStart={beginGame}
        onStartYearGuess={beginYearGuessGame}
        onKick={(player) => {
          if (window.confirm(`Wyrzucić gracza ${player.name} z pokoju?`)) kickPlayer(player.id);
        }}
        playerLevels={playerLevels}
        levelFromXp={levelFromXp}
        onlinePlayers={onlinePlayers}
        roomInviteSentTo={roomInviteSentTo}
        roomInviteBusyUid={roomInviteBusyUid}
        onInviteToRoom={handleSendRoomInvite}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useMobileSessionViews && screen === "opener" && room?.openerCard) {
    return renderSessionUx(
      <MobileOpenerView
        room={room}
        openerPhase={openerPhase}
        openerCountdownNum={openerCountdownNum}
        isPlaying={isPlaying}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        openerLockedOut={openerLockedOut}
        setOpenerLockedOut={setOpenerLockedOut}
        onAnswer={answerOpener}
        openerRevealCountdown={openerRevealCountdown}
        onLeave={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "yearGuess" && room?.yearGuessSongs) {
    return renderSessionUx(
      <MobileYearGuessView
        room={room}
        playerId={playerId}
        isPlaying={isPlaying}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        onSubmit={submitYearGuessAnswer}
        onLeave={leaveRoom}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useMobileSessionViews && screen === "yearGuessResult" && room?.yearGuessLastRound) {
    return renderSessionUx(
      <MobileYearGuessResultView
        room={room}
        playerId={playerId}
        onLeave={leaveRoom}
        resultDurationSeconds={room?.practiceYearGuessMode ? 4 : YEAR_GUESS_RESULT_SECONDS}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (
    useMobileSessionViews &&
    (screen === "playing" || screen === "voting" || screen === "roundResult") &&
    room?.currentCard
  ) {
    return renderSessionUx(
      <MobilePlayingView
        screen={screen}
        room={room}
        playerId={playerId}
        isMyTurn={isMyTurn}
        turnPlayerName={turnPlayerName}
        decisionLeft={decisionLeft}
        playElapsed={playElapsed}
        playCapSeconds={PLAY_CAP_SECONDS}
        isPlaying={isPlaying}
        iframeRef={iframeRef}
        onTogglePlay={togglePlay}
        guessArtist={guessArtist}
        setGuessArtist={setGuessArtist}
        guessTitle={guessTitle}
        setGuessTitle={setGuessTitle}
        onSwapSong={swapSong}
        onBuyCard={buyCard}
        swapCost={SWAP_SONG_TOKENS}
        buyCost={BUY_CARD_TOKENS}
        chosenSlot={chosenSlot}
        setChosenSlot={setChosenSlot}
        turnTimeline={turnTimeline}
        viewedTimeline={viewedTimeline}
        displayedPlayerId={displayedPlayerId}
        displayedPlayerName={displayedPlayerName}
        setViewedPlayerId={setViewedPlayerId}
        onConfirmPlacement={confirmPlacement}
        busy={busy}
        playerLevels={playerLevels}
        levelFromXp={levelFromXp}
        votingCountdown={votingCountdown}
        onVote={castVote}
        advanceCountdown={advanceCountdown}
        onLeave={leaveRoom}
        chatInput={chatInput}
        setChatInput={setChatInput}
        onSendChat={sendChatMessage}
      />
    );
  }

  if (useMobileSessionViews && screen === "gameover" && room?.dailyPlaylistMode) {
    return (
      <MobileDailyPlaylistResultView
        room={room}
        playerId={playerId}
        onBackToRankings={() => {
          leaveRoom();
          setTimeout(() => openDailyPlaylistHub(), 80);
        }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "gameover" && room?.leagueMode) {
    return renderSessionUx(
      <MobileLeagueMatchResultView
        room={room}
        playerId={playerId}
        league={activeLeague || lastCompletedLeague}
        user={user}
        onLeagueBack={() => { leaveRoom(); setTimeout(() => openLeagueHub(), 80); }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "gameover" && room?.tournamentMode) {
    return renderSessionUx(
      <MobileTournamentMatchResultView
        room={room}
        playerId={playerId}
        onTournamentBack={() => { leaveRoom(); setTimeout(() => openTournamentHub(), 80); }}
        onLeave={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "gameover" && room?.practiceMode && !room?.dailyPlaylistMode && !room?.tournamentMode && !room?.leagueMode) {
    return (
      <MobilePracticeResultView
        room={room}
        playerId={playerId}
        onAgain={() => {
          leaveRoom();
          setTimeout(() => setScreen("practiceSetup"), 80);
        }}
        onHome={leaveRoom}
      />
    );
  }

  if (useMobileSessionViews && screen === "gameover" && room && !room.practiceMode && !room.dailyPlaylistMode) {
    return (
      <>
        <MobileGameOverView
          room={room}
          playerId={playerId}
          isHost={isHost}
          onPlayAgain={playAgain}
          onLeave={leaveRoom}
          onTournamentBack={room.tournamentMode ? () => {
            leaveRoom();
            setTimeout(() => openTournamentHub(), 80);
          } : undefined}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onSendChat={sendChatMessage}
          gameEndReveal={gameEndReveal}
        />
        {gameEndReveal && showGameEndRevealPopup && <GameEndRevealPopup data={gameEndReveal} onClose={() => setShowGameEndRevealPopup(false)} levelFromXp={levelFromXp} />}
      </>
    );
  }

  async function loadYearGuessLeaderboardData(period = "weekly") {
    if (!user?.uid) return { leaderboard: [], position: null };
    try {
      if (period === "weekly") {
        processYearGuessWeeklyRewardsIfNeeded().catch((e) => console.error("Błąd rozliczania nagród tygodniowych Zgadnij Rok:", e));
      }
      const [leaderboard, position] = await Promise.all([
        getYearGuessLeaderboard(10, period),
        getYearGuessLeaderboardPosition(user.uid, period),
      ]);
      return { leaderboard, position };
    } catch (e) {
      setError("Nie udało się wczytać rankingu Zgadnij Rok: " + (e?.message || "błąd Firebase"));
      return { leaderboard: [], position: null };
    }
  }

  async function loadDesktopLeaderboard(sortBy = "gamesWon") {
    setLeaderboardSort(sortBy);
    setLeaderboard(null);
    try {
      const list = await getLeaderboard(10, sortBy);
      setLeaderboard(list);
    } catch (e) {
      try {
        await new Promise((resolve) => setTimeout(resolve, 500));
        const list = await getLeaderboard(10, sortBy);
        setLeaderboard(list);
      } catch (e2) {
        setLeaderboard([]);
        setError("Nie udało się wczytać rankingu: " + e2.message);
      }
    }
  }

  if (useDesktopRedesign) {
    return (
      <>
      <DesktopAppView
        onLogout={handleLogout}
        onSellDuplicates={handleSellAllDuplicates}
        onSellDuplicate={handleSellDuplicate}
        adventBanner={<AdventBeta songs={effectivePool} onOpen={ensureLibraryLoaded} />}
        onEnsureLibrary={ensureLibraryLoaded}
        albumSellBusy={albumSellBusy}
        seasonLeaderboard={seasonLeaderboard}
        seasonLeaderboardSort={seasonLeaderboardSort}
        seasonLeaderboardKey={seasonLeaderboardKey}
        seasonLeaderboardPosition={seasonLeaderboardPosition}
        onGetSeasonLeaderboardPosition={loadMySeasonLeaderboardPosition}
        onLoadSeasonLeaderboard={openSeasonLeaderboard}
        user={user}
        authChecked={authChecked}
        authMode={authMode}
        setAuthMode={setAuthMode}
        authUsername={authUsername}
        setAuthUsername={setAuthUsername}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authBusy={authBusy}
        authError={authError}
        onAuthSubmit={handleAuthSubmit}
        playerName={name.trim() || user?.displayName || "Gracz"}
        stats={stats}
        onlinePlayers={onlinePlayers}
        levelInfo={desktopLevelInfo}
        songPoolSize={desktopSongPoolSize}
        songs={Array.isArray(librarySongs) ? librarySongs : []}
        libraryLoading={librarySongs === null || librarySongs === undefined}
        hitcoin={myHitcoin ?? stats?.hitcoin ?? 0}
        todayKey={currentDayKey()}
        joinCode={joinCode}
        setJoinCode={setJoinCode}
        actionBusy={busy}
        appError={error}
        onClearAppError={() => setError("")}
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        recentRoom={user && recentRoom?.uid === user.uid ? recentRoom : null}
        onReturnRecentRoom={returnToRecentRoom}
        onForgetRecentRoom={() => forgetRecentRoom()}
        onPractice={() => setScreen("practiceSetup")}
        onCreateYearGuessRoom={createYearGuessRoom}
        onJoinYearGuessRoom={() => joinRoom(undefined, { yearGuessOnly: true })}
        onLoadYearGuessLeaderboard={loadYearGuessLeaderboardData}
        onHitRush={() => setScreen("hitRushMenu")}
        onHitMatch={() => setScreen("hitMatch")}
        onCampaign={campaign.openCampaign}
        onDailySong={openDailySong}
        onDailyPlaylist={openDailyPlaylistHub}
        onTournament={openTournamentOrLeagueHub}
        activeTournament={activeTournament}
        activeLeague={activeLeague}
        lastCompletedTournament={lastCompletedTournament}
        lastCompletedLeague={lastCompletedLeague}
        weeklySummary={{ current: desktopCurrentWeekly, achievementClaimed: desktopAchievementClaimed }}
        totalAchievements={ACHIEVEMENTS.length}
        achievementClaimed={desktopAchievementClaimed}
        achievementProgress={achievementProgress}
        onClaimAchievement={handleClaimAchievement}
        currentWeekly={desktopCurrentWeekly}
        weeklyChallenges={desktopWeeklyChallenges}
        onClaimWeeklyChallenge={handleClaimWeeklyChallengeReward}
        decadeEntries={desktopDecadeEntries}
        bestDecades={desktopBestDecades}
        worstDecades={desktopWorstDecades}
        bestArtists={desktopArtistPerformance.best}
        worstArtists={desktopArtistPerformance.worst}
        h2hOpponents={h2hOpponents}
        h2hExpanded={h2hExpanded}
        onLoadHeadToHead={loadHeadToHeadStats}
        onToggleHeadToHead={(opponentId) => setH2hExpanded((current) => current === opponentId ? null : opponentId)}
        gameHistory={gameHistory}
        gameHistoryLoading={gameHistoryLoading}
        gameHistoryHasMore={gameHistoryHasMore}
        onLoadGameHistory={loadGameHistory}
        onLoadMoreGameHistory={loadMoreGameHistory}
        leaderboard={leaderboard}
        leaderboardSort={leaderboardSort}
        leaderboardPosition={leaderboardPosition}
        onLoadLeaderboard={loadDesktopLeaderboard}
        viewingPlayer={viewingPlayer}
        onViewProfile={viewPlayerProfile}
        onCloseProfile={() => setViewingPlayer(null)}
        levelFromXp={levelFromXp}
        packConfigs={PACKS}
        packBusy={packShopBusy}
        packOpenResult={packOpenResult}
        onBuyPack={buyPack}
        onClearPackResult={() => setPackOpenResult(null)}
        onOpenDailyReward={() => {
          if (stats?.lastDailyHitcoinDate !== currentDayKey()) setShowDailyWheel(true);
        }}
        challengeSentTo={challengeSentTo}
        challengeBusy={challengeBusy}
        onAvatarUpload={handleAvatarUpload}
        avatarUploadBusy={avatarUploadBusy}
        adminUnlocked={adminUnlocked}
        onAdmin={() => {
          if (adminUnlocked) setShowAdminPanel(true);
          else setShowAdminLogin(true);
        }}
        onChallenge={handleSendChallenge}
        proposeDraft={proposeDraft}
        setProposeDraft={setProposeDraft}
        categories={CATEGORIES}
        onToggleProposeCategory={toggleProposeCategory}
        onSubmitProposal={handleSubmitProposal}
        proposeBusy={proposeBusy}
        proposeError={proposeError}
        proposeSuccess={proposeSuccess}
      />

      {showAdminLogin ? (
        <div className="desk-admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Logowanie administratora">
          <div className="desk-admin-login-card">
            <div className="desk-admin-modal-eyebrow">TRYB ADMINISTRATORA</div>
            <h2>PANEL ADMINA</h2>
            <p>Podaj hasło administratora, aby otworzyć panel bez opuszczania nowego interfejsu.</p>
            <input autoComplete="off"
              autoFocus
              type="password"
              value={adminPasswordInput}
              onChange={(e) => setAdminPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && unlockAdmin()}
              placeholder="Hasło admina"
            />
            {adminError ? <div className="desk-admin-login-error">{adminError}</div> : null}
            <div className="desk-admin-login-actions">
              <button type="button" className="ghost" onClick={() => { setShowAdminLogin(false); setAdminError(""); }}>ANULUJ</button>
              <button type="button" className="primary" onClick={unlockAdmin}>OTWÓRZ PANEL</button>
            </div>
          </div>
        </div>
      ) : null}

      {showAdminPanel ? (
        <div className="desk-admin-modal-backdrop admin-panel" role="dialog" aria-modal="true" aria-label="Panel administratora">
          <div
            className="desk-admin-modal-card"
            style={{
              '--bg': '#05060d', '--surface': 'rgba(12,12,28,0.98)', '--surface2': 'rgba(18,18,42,0.98)',
              '--accent': '#4fd6ff', '--accent2': '#8b5cf6', '--accent3': '#ff5fc9', '--gold': '#f5c451',
              '--text': '#f2edff', '--muted': '#8f879f', '--good': '#2af598', '--bad': '#ff3868'
            }}
          >
            {adminPanelContent}
          </div>
        </div>
      ) : null}
      <DuelChallengeModal challenge={incomingChallenge} busy={challengeBusy} onAccept={handleAcceptChallenge} onDecline={handleDeclineChallenge} />
      <RoomInviteModal invite={incomingChallenge ? null : incomingRoomInvite} busy={roomInviteBusyUid === user?.uid} onAccept={handleAcceptRoomInvite} onDecline={handleDeclineRoomInvite} />
      <TournamentNoticePopup notice={tournamentNotice} onClose={() => setTournamentNotice(null)} onOpen={tournamentNotice?.leagueId ? openLeagueHub : openTournamentHub} />
      <RewardNoticePopup notice={rewardNotice} onClose={() => { setRewardNotice(null); setRewardClaimError(""); }} onClaim={handleClaimRewardNotice} claimBusy={rewardClaimBusy} claimError={rewardClaimError} />
      {gameEndReveal && showGameEndRevealPopup && <GameEndRevealPopup data={gameEndReveal} onClose={() => setShowGameEndRevealPopup(false)} levelFromXp={levelFromXp} />}
      </>
    );
  }

  const useMobileRedesign = viewportWidth < 1280 && screen === "home" && !showDailySong;

  if (useMobileRedesign) {
    return (
      <>
      <MobileAppView
        onLogout={handleLogout}
        onSellDuplicates={handleSellAllDuplicates}
        onSellDuplicate={handleSellDuplicate}
        adventBanner={<AdventBeta songs={effectivePool} onOpen={ensureLibraryLoaded} />}
        onEnsureLibrary={ensureLibraryLoaded}
        albumSellBusy={albumSellBusy}
        seasonLeaderboard={seasonLeaderboard}
        seasonLeaderboardSort={seasonLeaderboardSort}
        seasonLeaderboardKey={seasonLeaderboardKey}
        seasonLeaderboardPosition={seasonLeaderboardPosition}
        onGetSeasonLeaderboardPosition={loadMySeasonLeaderboardPosition}
        onLoadSeasonLeaderboard={openSeasonLeaderboard}
        user={user}
        authChecked={authChecked}
        authMode={authMode}
        setAuthMode={setAuthMode}
        authUsername={authUsername}
        setAuthUsername={setAuthUsername}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authBusy={authBusy}
        authError={authError}
        onAuthSubmit={handleAuthSubmit}
        playerName={name.trim() || user?.displayName || "Gracz"}
        stats={stats}
        onlinePlayers={onlinePlayers}
        levelInfo={desktopLevelInfo}
        songPoolSize={desktopSongPoolSize}
        songs={Array.isArray(librarySongs) ? librarySongs : []}
        libraryLoading={librarySongs === null || librarySongs === undefined}
        hitcoin={myHitcoin ?? stats?.hitcoin ?? 0}
        todayKey={currentDayKey()}
        joinCode={joinCode}
        setJoinCode={setJoinCode}
        actionBusy={busy}
        appError={error}
        onClearAppError={() => setError("")}
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        recentRoom={user && recentRoom?.uid === user.uid ? recentRoom : null}
        onReturnRecentRoom={returnToRecentRoom}
        onForgetRecentRoom={() => forgetRecentRoom()}
        onPractice={() => setScreen("practiceSetup")}
        onHitRush={() => setScreen("hitRushMenu")}
        onHitMatch={() => setScreen("hitMatch")}
        onCampaign={campaign.openCampaign}
        onDailySong={openDailySong}
        onDailyPlaylist={openDailyPlaylistHub}
        onTournament={openTournamentOrLeagueHub}
        onCreateYearGuessRoom={createYearGuessRoom}
        onJoinYearGuessRoom={() => joinRoom(undefined, { yearGuessOnly: true })}
        onLoadYearGuessLeaderboard={loadYearGuessLeaderboardData}
        activeTournament={activeTournament}
        activeLeague={activeLeague}
        lastCompletedTournament={lastCompletedTournament}
        lastCompletedLeague={lastCompletedLeague}
        weeklySummary={{ current: desktopCurrentWeekly, achievementClaimed: desktopAchievementClaimed }}
        totalAchievements={ACHIEVEMENTS.length}
        achievementClaimed={desktopAchievementClaimed}
        achievementProgress={achievementProgress}
        onClaimAchievement={handleClaimAchievement}
        currentWeekly={desktopCurrentWeekly}
        weeklyChallenges={desktopWeeklyChallenges}
        onClaimWeeklyChallenge={handleClaimWeeklyChallengeReward}
        decadeEntries={desktopDecadeEntries}
        bestDecades={desktopBestDecades}
        worstDecades={desktopWorstDecades}
        bestArtists={desktopArtistPerformance.best}
        worstArtists={desktopArtistPerformance.worst}
        h2hOpponents={h2hOpponents}
        h2hExpanded={h2hExpanded}
        onLoadHeadToHead={loadHeadToHeadStats}
        onToggleHeadToHead={(opponentId) => setH2hExpanded((current) => current === opponentId ? null : opponentId)}
        gameHistory={gameHistory}
        gameHistoryLoading={gameHistoryLoading}
        gameHistoryHasMore={gameHistoryHasMore}
        onLoadGameHistory={loadGameHistory}
        onLoadMoreGameHistory={loadMoreGameHistory}
        leaderboard={leaderboard}
        leaderboardSort={leaderboardSort}
        leaderboardPosition={leaderboardPosition}
        onLoadLeaderboard={loadDesktopLeaderboard}
        viewingPlayer={viewingPlayer}
        onViewProfile={viewPlayerProfile}
        onCloseProfile={() => setViewingPlayer(null)}
        levelFromXp={levelFromXp}
        packConfigs={PACKS}
        packBusy={packShopBusy}
        packOpenResult={packOpenResult}
        onBuyPack={buyPack}
        onClearPackResult={() => setPackOpenResult(null)}
        onOpenDailyReward={() => {
          setDailyWheelResult(null);
          setShowDailyWheel(true);
        }}
        challengeSentTo={challengeSentTo}
        challengeBusy={challengeBusy}
        onAvatarUpload={handleAvatarUpload}
        avatarUploadBusy={avatarUploadBusy}
        adminUnlocked={adminUnlocked}
        onAdmin={() => {
          if (adminUnlocked) setShowAdminPanel(true);
          else setShowAdminLogin(true);
        }}
        onChallenge={handleSendChallenge}
        proposeDraft={proposeDraft}
        setProposeDraft={setProposeDraft}
        categories={CATEGORIES}
        onToggleProposeCategory={toggleProposeCategory}
        onSubmitProposal={handleSubmitProposal}
        proposeBusy={proposeBusy}
        proposeError={proposeError}
        proposeSuccess={proposeSuccess}
      />

      {showDailyWheel ? (
        <MobileDailyRewardModal
          claimed={stats?.lastDailyHitcoinDate === currentDayKey()}
          spinning={dailyWheelSpinning}
          busy={dailyWheelBusy}
          result={dailyWheelResult}
          rewards={DAILY_REWARD_SEGMENTS}
          wheel={<DailyWheel rotation={dailyWheelRotation} spinning={dailyWheelSpinning} />}
          onClaim={handleSpinDailyWheel}
          onClose={() => {
            if (dailyWheelSpinning) return;
            setShowDailyWheel(false);
            setDailyWheelResult(null);
          }}
        />
      ) : null}

      {showAdminLogin ? (
        <div className="desk-admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Logowanie administratora">
          <div className="desk-admin-login-card">
            <div className="desk-admin-modal-eyebrow">TRYB ADMINISTRATORA</div>
            <h2>PANEL ADMINA</h2>
            <p>Podaj hasło administratora, aby otworzyć panel bez opuszczania mobilnego interfejsu.</p>
            <input autoComplete="off"
              autoFocus
              type="password"
              value={adminPasswordInput}
              onChange={(e) => setAdminPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && unlockAdmin()}
              placeholder="Hasło admina"
            />
            {adminError ? <div className="desk-admin-login-error">{adminError}</div> : null}
            <div className="desk-admin-login-actions">
              <button type="button" className="ghost" onClick={() => { setShowAdminLogin(false); setAdminError(""); }}>ANULUJ</button>
              <button type="button" className="primary" onClick={unlockAdmin}>OTWÓRZ PANEL</button>
            </div>
          </div>
        </div>
      ) : null}

      {showAdminPanel ? (
        <div className="desk-admin-modal-backdrop admin-panel" role="dialog" aria-modal="true" aria-label="Panel administratora">
          <div
            className="desk-admin-modal-card"
            style={{
              '--bg': '#05060d', '--surface': 'rgba(12,12,28,0.98)', '--surface2': 'rgba(18,18,42,0.98)',
              '--accent': '#4fd6ff', '--accent2': '#8b5cf6', '--accent3': '#ff5fc9', '--gold': '#f5c451',
              '--text': '#f2edff', '--muted': '#8f879f', '--good': '#2af598', '--bad': '#ff3868'
            }}
          >
            {adminPanelContent}
          </div>
        </div>
      ) : null}
      <DuelChallengeModal challenge={incomingChallenge} busy={challengeBusy} onAccept={handleAcceptChallenge} onDecline={handleDeclineChallenge} />
      <RoomInviteModal invite={incomingChallenge ? null : incomingRoomInvite} busy={roomInviteBusyUid === user?.uid} onAccept={handleAcceptRoomInvite} onDecline={handleDeclineRoomInvite} />
      <TournamentNoticePopup notice={tournamentNotice} onClose={() => setTournamentNotice(null)} onOpen={tournamentNotice?.leagueId ? openLeagueHub : openTournamentHub} />
      <RewardNoticePopup notice={rewardNotice} onClose={() => { setRewardNotice(null); setRewardClaimError(""); }} onClaim={handleClaimRewardNotice} claimBusy={rewardClaimBusy} claimError={rewardClaimError} />
      {gameEndReveal && showGameEndRevealPopup && <GameEndRevealPopup data={gameEndReveal} onClose={() => setShowGameEndRevealPopup(false)} levelFromXp={levelFromXp} />}
      </>
    );
  }

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center"
      style={{
        background:
          "radial-gradient(ellipse 850px 600px at 8% -5%, rgba(0,230,195,0.20), transparent 60%), radial-gradient(ellipse 800px 650px at 100% 0%, rgba(139,92,246,0.18), transparent 55%), radial-gradient(ellipse 750px 550px at 50% 115%, rgba(255,95,201,0.10), transparent 55%), var(--bg)",
        color: "var(--text)",
        fontFamily: "'Space Mono', monospace",
        padding: "32px 16px 64px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&display=swap');
        :root {
          --bg: #05060d; --surface: rgba(12,12,28,0.92); --surface2: rgba(18,18,42,0.95);
          --accent: #4fd6ff; --accent2: #8b5cf6; --accent3: #ff5fc9; --gold: #f5c451;
          --good: #2af598; --bad: #ff3868;
          --text: #f4eefc; --muted: #9c8fc2;
        }
        @keyframes spin-record { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes slide-fade-in {
          from { opacity: 0; transform: translateY(-24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-pop-in {
          0% { opacity: 0; transform: scale(0.7); }
          70% { transform: scale(1.06); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes bg-drift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 18px -4px var(--accent), 0 0 34px -12px var(--accent2); }
          50% { box-shadow: 0 0 28px -2px var(--accent), 0 0 48px -8px var(--accent2); }
        }
        @keyframes card-reveal-flash {
          0% { opacity: 0; transform: scale(0.85) rotateY(90deg); }
          60% { opacity: 1; transform: scale(1.08) rotateY(0deg); }
          100% { opacity: 1; transform: scale(1) rotateY(0deg); }
        }
        @keyframes reveal-glow-burst {
          0% { opacity: 0; transform: scale(0.6); }
          40% { opacity: 1; transform: scale(1.15); }
          100% { opacity: 0; transform: scale(1.5); }
        }
        button { transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease; }
        .btn-grad {
          background: linear-gradient(115deg, var(--accent), var(--accent2) 55%, var(--accent3));
          background-size: 220% 220%;
          color: #0a0410;
          box-shadow: 0 0 20px -4px var(--accent), 0 0 34px -10px var(--accent2), 0 6px 18px -8px rgba(0,0,0,0.6);
          animation: bg-drift 5s ease infinite;
          border: 1px solid rgba(255,255,255,0.15);
        }
        .btn-grad:hover { filter: brightness(1.12); transform: translateY(-2px); box-shadow: 0 0 30px -2px var(--accent), 0 0 50px -6px var(--accent3), 0 10px 24px -8px rgba(0,0,0,0.6); }
        .btn-grad:active { transform: translateY(0); }
        .card-glow {
          position: relative;
          background: var(--surface);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 0 0 1px rgba(0,230,195,0.25), 0 0 30px -14px var(--accent2), 0 16px 34px -20px rgba(0,0,0,0.75);
          transition: box-shadow 0.2s ease, transform 0.2s ease;
        }
        .card-glow::before {
          content: ""; position: absolute; top: 0; left: 16px; right: 16px; height: 2px; border-radius: 2px;
          background: linear-gradient(90deg, transparent, var(--accent), var(--accent3), var(--accent2), transparent);
          opacity: 0.9;
        }
        .row-hover { transition: transform 0.15s ease, background 0.15s ease; }
        .row-hover:hover { transform: translateX(2px); background: var(--surface2) !important; }
        .slot-btn { transition: all 0.15s ease; }
        .slot-btn:hover { background: linear-gradient(115deg, var(--accent), var(--accent2), var(--accent3)) !important; color: #0a0410 !important; box-shadow: 0 0 16px -2px var(--accent); }
        .pulse-cta { animation: pulse-glow 2.4s ease-in-out infinite; }
        input[type="text"], input[type="number"], input[type="password"], textarea {
          background: var(--surface2); border: 1px solid rgba(139,92,246,0.35); color: var(--text);
          border-radius: 8px; padding: 8px 10px; font-family: 'Space Mono', monospace;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        input:focus, textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(0,230,195,0.25); }

        /* --- redesign strony głównej (hs = home screen) --- */
        .hs-wrap { position: relative; }
        .hs-bg { content: ""; position: fixed; inset: 0; height: 100vh; background: url(${homeBg}) center top / cover no-repeat; opacity: 0.5; z-index: 0; pointer-events: none; -webkit-mask-image: linear-gradient(to bottom, black 45%, transparent 85%); mask-image: linear-gradient(to bottom, black 45%, transparent 85%); }
        .hs-content { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 16px; }
        .hs-hero-grid { display: grid; grid-template-columns: 1fr 1.1fr; gap: 16px; }
        .hs-hero-left {
          border-radius: 18px; background: #100a1cdd; border: 1px solid rgba(180,120,255,0.5);
          box-shadow: 0 0 40px rgba(139,92,246,0.35); padding: 22px 26px; display: flex; flex-direction: column; justify-content: center;
        }
        .hs-hero-right {
          position: relative; border-radius: 18px; overflow: hidden;
          background: #100a1c url(${heroBanner}) center / 100% 100% no-repeat;
          aspect-ratio: 1738 / 905; padding: 26px; display: flex; flex-direction: column; justify-content: center;
        }
        .hs-eyebrow { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #b98bff; margin-bottom: 6px; font-weight: 700; }
        .hs-h1 { font-family: 'Bebas Neue', sans-serif; font-size: 30px; margin: 0 0 6px; line-height: 1.1; }
        .hs-h1 span { color: var(--accent3); }
        .hs-sub { color: #b8b8d0; font-size: 12px; margin: 0 0 16px; }
        .hs-btn-wrap { position: relative; height: 52px; max-width: 280px; }
        .hs-cut { clip-path: polygon(15px 0, calc(100% - 15px) 0, 100% 15px, 100% calc(100% - 15px), calc(100% - 15px) 100%, 15px 100%, 0 calc(100% - 15px), 0 15px); }
        .hs-glow { position: absolute; inset: -4px; border-radius: 16px; background: linear-gradient(90deg,#ee17f8,#7d1de8,#2a68f9); filter: blur(20px); opacity: 0.65; }
        .hs-rim { position: absolute; inset: 0; background: linear-gradient(90deg,#ff8bf0,#b18bff,#7fd4ff); }
        .hs-fillbtn { position: absolute; inset: 1.5px; background: linear-gradient(90deg,#c60ee0,#5d0dd0,#0e4ce8); transition: filter 0.15s ease; overflow: hidden; }
        .hs-fillbtn::after { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 55%; background: linear-gradient(180deg, rgba(255,255,255,0.4), rgba(255,255,255,0) 100%); }
        .hs-btn-wrap:hover .hs-fillbtn { filter: brightness(1.15); }
        .hs-btnlabel { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 10px; font-family: 'Bebas Neue', sans-serif; font-size: 17px; letter-spacing: 0.5px; z-index: 3; color: #fff; }
        .hs-join-row { display: flex; gap: 8px; margin-top: 18px; }
        .hs-input {
          height: 38px; border-radius: 0 !important; background: #0e0e22 !important;
          border: 1.3px solid rgba(79,214,255,0.6) !important; color: #fff; font-size: 12px;
          clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
        }
        .hs-input:focus { border-color: #4fd6ff !important; }
        .hs-join-btn {
          height: 38px; padding: 0 16px; border: 1.3px solid #4fd6ff; cursor: pointer;
          font-size: 12px; font-weight: 800; letter-spacing: 0.3px; color: #4fd6ff; white-space: nowrap;
          background: rgba(79,214,255,0.1);
          clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
        }
        .hs-join-btn:hover { background: rgba(79,214,255,0.2); }
        .hs-tiles-row { display: flex; align-items: stretch; gap: 12px; flex-wrap: wrap; }
        .hs-tile-slot { position: relative; flex: 1; min-width: 140px; height: 104px; }
        .hs-tile-glow { position: absolute; inset: -8px; filter: blur(16px); opacity: 0.55; border-radius: 12px; z-index: 0; }
        .hs-tile-rim {
          position: absolute; inset: 0; z-index: 1;
          clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px);
        }
        .hs-tile {
          position: absolute; inset: 1.5px; z-index: 2; border: none; padding: 10px 8px;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          text-align: center; gap: 4px; background: #0c0c1c;
          clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px);
        }
        .hs-tile img.hs-icon { height: 58px; }
        .hs-tile .hs-t { font-family: 'Bebas Neue', sans-serif; font-size: 15px; letter-spacing: 0.5px; color: #fff; }
        .hs-tile .hs-d { font-size: 10px; color: #9d9db8; }
        .hs-tile-slot.cyan .hs-tile-glow, .hs-tile-slot.cyan .hs-tile-rim { background: #4fd6ff; }
        .hs-tile-slot.pink .hs-tile-glow, .hs-tile-slot.pink .hs-tile-rim { background: #ff5fc9; }
        .hs-tile-slot.violet .hs-tile-glow, .hs-tile-slot.violet .hs-tile-rim { background: #a56bff; }
        .hs-tile-slot.gold .hs-tile-glow, .hs-tile-slot.gold .hs-tile-rim { background: #f5c451; }
        .hs-tile-slot.gold .hs-t { color: #ffcf6b; }
        .hs-tile-slot.green .hs-tile-glow, .hs-tile-slot.green .hs-tile-rim { background: #2af598; }
        .hs-tile-slot.green .hs-t { color: #7dffc4; }
        .hs-badge {
          position: absolute; top: -10px; left: 50%; transform: translateX(-50%);
          background: linear-gradient(90deg,#f5c451,#ffb020); color: #3a2400; font-size: 8px; font-weight: 900;
          letter-spacing: 0.4px; padding: 2px 9px; border-radius: 999px; white-space: nowrap; z-index: 2;
        }
        .hs-arrow {
          position: absolute; bottom: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 900;
          background: rgba(255,255,255,0.06); border: 1px solid currentColor;
        }
        .hs-side-card { border-radius: 12px; background: #0c0c1cdd; border: 1px solid #2a2a4a; padding: 12px 14px; display: flex; align-items: center; gap: 12px; }
        .hs-stats-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
        .hs-stat-tile {
          border-radius: 10px; padding: 12px 12px; min-height: 78px; background: #0c0c1cdd;
          border: 1.5px solid; display: flex; align-items: center; gap: 10px; text-align: left;
        }
        .hs-stat-tile img { height: 30px; flex-shrink: 0; }
        .hs-stat-tile .hs-lbl { font-size: 10px; color: #9d9db8; text-transform: uppercase; letter-spacing: 0.5px; }
        .hs-stat-tile .hs-val { font-size: 17px; font-weight: 800; font-family: 'Bebas Neue', sans-serif; }
        .hs-xp-bar { width: 42px; height: 5px; border-radius: 4px; background: rgba(255,255,255,0.15); overflow: hidden; display: inline-block; vertical-align: middle; }
        .hs-xp-bar > div { height: 100%; background: linear-gradient(90deg,#4f8cff,#8b5cf6); }

        .hs-bottom-nav { display: none; }
        @media (max-width: 860px) {
          .hs-bottom-nav {
            display: flex; justify-content: space-around; align-items: center;
            position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
            background: rgba(8,8,18,0.94); border-top: 1px solid #26264a;
            backdrop-filter: blur(6px); padding: 8px 6px calc(8px + env(safe-area-inset-bottom));
          }
          .hs-nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; background: none; border: none; padding: 0; position: relative; }
          .hs-nav-item img { height: 22px; filter: grayscale(1) brightness(1.7) opacity(0.5); }
          .hs-nav-item span { font-size: 9px; color: #7d7d96; font-weight: 700; }
          .hs-nav-item.active img { filter: none; }
          .hs-nav-item.active span { color: #ff5fc9; }
          .hs-nav-item.active::after { content: ""; position: absolute; bottom: -8px; width: 22px; height: 3px; border-radius: 2px; background: linear-gradient(90deg,#ff5fc9,#4f8cff); left: 50%; transform: translateX(-50%); }
          .hs-page { padding-bottom: 70px; }
        }
        .hs-footer-full { width: 100%; height: 78px; background: url(${footerStrip}) center / contain no-repeat; margin-top: 4px; }

        @media (max-width: 860px) {
          .hs-hero-grid { grid-template-columns: 1fr; }
          .hs-hero-right { aspect-ratio: auto; min-height: 170px; }
          .hs-stats-grid { grid-template-columns: repeat(2, 1fr); }
          .hs-tiles-row { flex-wrap: wrap; }
          .hs-tile-slot { min-width: calc(50% - 6px); flex: 0 0 calc(50% - 6px); height: 118px; }
          .hs-tile img.hs-icon { height: 54px; }
          .hs-h1 { font-size: 24px; }
        }
      `}</style>



      <div className="w-full flex flex-col items-center hs-page" style={{ maxWidth: screen === "home" ? 1200 : 720 }}>
        <div className="w-full" style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
          <button onClick={goHome} className="flex items-center gap-2" style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }} title="Strona główna">
            <img src={logoImg} alt="" style={{ height: 56 }} />
            <span
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 24,
                letterSpacing: 0.5,
                background: "linear-gradient(90deg, #ff8bec, #7fb8ff)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                filter: "drop-shadow(0 0 8px rgba(255,95,201,0.5))",
              }}
            >
              HITSTERIADA
            </span>
          </button>
          <div style={{ flex: 1 }} />
          <button
            onClick={() => setShowOnlineList((v) => !v)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "#12122a", border: "1px solid #1fd97a", color: "#7dffb0", fontSize: 12, cursor: "pointer" }}
          >
            🟢 {onlinePlayers.length} online
          </button>
          {roomId && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(roomId).catch(() => {});
                setError("");
                setCopiedRoomCode(true);
                setTimeout(() => setCopiedRoomCode(false), 1500);
              }}
              title="Kliknij, żeby skopiować"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "#12122a", border: "1px solid #f5c451", color: "var(--gold)", fontSize: 12, cursor: "pointer", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: 1 }}
            >
              🔑 {copiedRoomCode ? "Skopiowano!" : roomId}
            </button>
          )}
          {user && myXp !== null && (
            <button
              onClick={screen === "home" ? openStats : undefined}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", borderRadius: 999, background: "#12122a", border: "1px solid var(--accent)", color: "var(--accent)", fontSize: 12, cursor: screen === "home" ? "pointer" : "default", fontFamily: "'Bebas Neue', sans-serif" }}
            >
              ⭐ LVL {levelFromXp(myXp).level}
              <span className="hs-xp-bar"><div style={{ width: `${Math.round((levelFromXp(myXp).currentLevelXp / levelFromXp(myXp).xpForNextLevel) * 100)}%` }} /></span>
            </button>
          )}
          {user && stats && (
            <button
              onClick={screen === "home" ? openStats : undefined}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "#12122a", border: "1px solid #a56bff", color: "#c9a8ff", fontSize: 12, cursor: screen === "home" ? "pointer" : "default" }}
            >
              ♪ {stats.guessesCorrect || 0}
            </button>
          )}
          {user && myHitcoin !== null && (
            <button
              onClick={screen === "home" ? () => setScreen("packShop") : undefined}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "#12122a", border: "1px solid var(--gold)", color: "var(--gold)", fontSize: 12, cursor: screen === "home" ? "pointer" : "default" }}
            >
              <img src={iconHitcoin} alt="" style={{ height: 14 }} /> {myHitcoin}
            </button>
          )}
          {user && (
            <button
              onClick={screen === "home" ? openStats : undefined}
              title={user.displayName}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: stats?.avatarUrl ? `url(${stats.avatarUrl}) center/cover no-repeat` : "linear-gradient(135deg,#ff5fc9,#4f8cff)",
                border: "2px solid rgba(255,255,255,0.4)",
                cursor: screen === "home" ? "pointer" : "default",
                flexShrink: 0,
              }}
            />
          )}
        </div>

        {showOnlineList && (
          <div className="w-full rounded-xl p-3 mb-6" style={{ background: "var(--surface2)", maxWidth: 340 }}>
            {onlinePlayers.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 12, textAlign: "center" }}>Nikt inny teraz nie jest online.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {onlinePlayers.map((p) => {
                  const isMe = p.playerId === playerId;
                  const canChallenge = user && p.uid && !isMe;
                  return (
                    <div key={p.playerId} className="flex items-center justify-between text-sm">
                      <span>
                        {p.name} {isMe && <span style={{ color: "var(--muted)", fontSize: 10 }}>(Ty)</span>}
                        {!p.uid && !isMe && <span style={{ color: "var(--muted)", fontSize: 10 }}> · gość</span>}
                      </span>
                      {canChallenge &&
                        (challengeSentTo?.uid === p.uid ? (
                          <span style={{ color: "var(--accent)", fontSize: 11 }}>Czekam na odpowiedź…</span>
                        ) : (
                          <button
                            onClick={() => handleSendChallenge(p)}
                            disabled={challengeBusy || !!challengeSentTo}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold"
                            style={{ background: "var(--surface)", border: "1px solid var(--accent)", color: "var(--accent)" }}
                          >
                            ⚔️ Wyzwij
                          </button>
                        ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="w-full rounded-lg p-3 mb-4 text-sm" style={{ background: "rgba(232,97,93,0.12)", border: "1px solid var(--bad)", color: "var(--bad)" }}>
            {error}
          </div>
        )}

        {screen === "home" && showStats && (
          <div className="w-full flex flex-col gap-5 hs-subview">
            <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 30px rgba(79,214,255,0.18)" }}>
              <div className="flex items-center gap-3 mb-3">
                <label style={{ position: "relative", cursor: user ? "pointer" : "default", flexShrink: 0 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: stats?.avatarUrl ? `url(${stats.avatarUrl}) center/cover no-repeat` : "linear-gradient(135deg,#ff5fc9,#4f8cff)",
                      border: "2px solid rgba(255,255,255,0.4)",
                      opacity: avatarUploadBusy ? 0.5 : 1,
                    }}
                  />
                  {user && (
                    <>
                      <div style={{ position: "absolute", bottom: -2, right: -2, width: 20, height: 20, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, border: "2px solid #0c0c1c" }}>
                        📷
                      </div>
                      <input autoComplete="off"
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        disabled={avatarUploadBusy}
                        onChange={(e) => e.target.files?.[0] && handleAvatarUpload(e.target.files[0])}
                      />
                    </>
                  )}
                </label>
                <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24 }}>TWOJE STATYSTYKI</h2>
              </div>
              {!stats ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Brak jeszcze żadnych rozegranych gier.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {(() => {
                    const { level, currentLevelXp, xpForNextLevel } = levelFromXp(stats.xp);
                    return <LevelBar level={level} currentLevelXp={currentLevelXp} xpForNextLevel={xpForNextLevel} size="big" />;
                  })()}
                  {(() => {
                    const today = currentDayKey();
                    const alreadyClaimed = stats.lastDailyHitcoinDate === today;
                    return (
                      <button
                        onClick={() => {
                          if (alreadyClaimed) return;
                          setShowDailyWheel(true);
                        }}
                        disabled={alreadyClaimed}
                        className="w-full rounded-2xl p-4 flex items-center justify-between"
                        style={{ background: "#0c0c1c", border: `1.3px solid ${alreadyClaimed ? "#33294f" : "var(--gold)"}`, boxShadow: alreadyClaimed ? "none" : "0 0 22px rgba(245,196,81,0.4)", opacity: alreadyClaimed ? 0.6 : 1 }}
                      >
                        <div className="text-left">
                          <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: alreadyClaimed ? "var(--muted)" : "var(--gold)", display: "flex", alignItems: "center", gap: 6 }}>
                            🎡 Nagroda dnia
                          </p>
                          <p style={{ fontSize: 11, color: "var(--muted)" }}>{alreadyClaimed ? "Odebrane — wróć jutro" : "Kliknij, żeby zakręcić kołem"}</p>
                        </div>
                        {!alreadyClaimed && <span style={{ color: "var(--gold)", fontSize: 22 }}>→</span>}
                      </button>
                    );
                  })()}
                  {(() => {
                    const { level } = levelFromXp(stats.xp);
                    const duelWins = (h2hOpponents || []).reduce((sum, h) => sum + (h.wins?.[user.uid] || 0), 0);
                    const maxDuelsWithSamePerson = (h2hOpponents || []).reduce((max, h) => Math.max(max, h.gamesPlayed || 0), 0);
                    const achievementStats = { ...stats, duelWins, maxDuelsWithSamePerson };
                    const progress = getAchievementProgress(achievementStats, level);
                    const unclaimed = progress.filter((a) => a.qualifies && !a.claimed);
                    const claimedCount = progress.filter((a) => a.claimed).length;
                    return (
                      <button
                        onClick={() => {
                          setShowStats(false);
                          setShowAchievements(true);
                        }}
                        className="w-full rounded-2xl p-4 flex items-center justify-between"
                        style={{ background: "#0c0c1c", border: "1.3px solid var(--gold)", boxShadow: "0 0 22px rgba(245,196,81,0.4)" }}
                      >
                        <div className="text-left flex items-center gap-3">
                          <img src={glMedal} alt="" style={{ height: 32 }} />
                          <div>
                            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: "var(--gold)" }}>Osiągnięcia</p>
                            <p style={{ fontSize: 11, color: "var(--muted)" }}>
                              {claimedCount}/{progress.length} odebranych
                              {unclaimed.length > 0 ? ` · ${unclaimed.length} czeka na odbiór!` : ""}
                            </p>
                          </div>
                        </div>
                        <span style={{ color: "var(--gold)", fontSize: 22 }}>→</span>
                      </button>
                    );
                  })()}
                  <button
                    onClick={() => {
                      setShowStats(false);
                      openAlbum();
                    }}
                    className="w-full rounded-2xl p-4 flex items-center justify-between"
                    style={{ background: "#0c0c1c", border: "1.3px solid #4fd6ff", boxShadow: "0 0 22px rgba(79,214,255,0.4)" }}
                  >
                    <div className="text-left flex items-center gap-3">
                      <img src={glKolekcja} alt="" style={{ height: 32 }} />
                      <div>
                        <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: "#4fd6ff" }}>Album</p>
                        <p style={{ fontSize: 11, color: "var(--muted)" }}>{Object.keys(stats.cardCollection || {}).length} unikalnych kart</p>
                      </div>
                    </div>
                    <span style={{ color: "#7dffef", fontSize: 22 }}>→</span>
                  </button>
                  {(() => {
                    const challenges = getWeeklyChallenges(stats);
                    const doneCount = challenges.filter((c) => c.claimed).length;
                    return (
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => setShowWeeklyChallenges((v) => !v)}
                          className="w-full flex items-center justify-between"
                          style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                        >
                          <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>
                            🎯 Wyzwania tygodnia ({doneCount}/5)
                          </span>
                          <span style={{ color: "var(--muted)", fontSize: 14 }}>{showWeeklyChallenges ? "▲" : "▼"}</span>
                        </button>
                        {showWeeklyChallenges &&
                          challenges.map((c) => {
                          const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
                          return (
                            <div
                              key={c.id}
                              className="w-full rounded-xl p-3"
                              style={{ background: "#0c0c1c", border: `1px solid rgba(165,107,255,${c.claimed ? 0.15 : 0.35})`, boxShadow: c.claimed ? "none" : "0 0 16px rgba(165,107,255,0.15)", opacity: c.claimed ? 0.6 : 1 }}
                            >
                              <div className="flex items-center justify-between mb-1 gap-2">
                                <span style={{ fontSize: 12, fontWeight: "bold" }}>{c.desc}</span>
                                {c.claimed ? (
                                  <span style={{ fontSize: 11, color: "var(--good)", flexShrink: 0 }}>✓ Odebrane</span>
                                ) : c.done ? (
                                  <button
                                    onClick={() => handleClaimWeeklyChallengeReward(c.id)}
                                    style={{ fontSize: 11, fontWeight: "bold", color: "#3a2400", background: "var(--gold)", borderRadius: 8, padding: "3px 10px", flexShrink: 0 }}
                                  >
                                    Odbierz +{c.xp} XP{c.hitcoin ? ` +${c.hitcoin} 🪙` : ""}
                                  </button>
                                ) : (
                                  <span style={{ fontSize: 11, color: "var(--muted)", flexShrink: 0 }}>
                                    {Math.min(c.progress, c.target)} / {c.target}
                                  </span>
                                )}
                              </div>
                              {!c.claimed && (
                                <div className="w-full rounded-full" style={{ height: 6, background: "#0d0a17", overflow: "hidden" }}>
                                  <div style={{ height: "100%", width: `${pct}%`, background: c.done ? "var(--good)" : "var(--accent2)" }} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                  <div className="flex gap-4 flex-wrap">
                    <StatBox label="Rozegrane gry" value={stats.gamesPlayed || 0} />
                    <StatBox label="Wygrane" value={stats.gamesWon || 0} />
                    <StatBox
                      label="% wygranych"
                      value={stats.gamesPlayed ? Math.round(((stats.gamesWon || 0) / stats.gamesPlayed) * 100) + "%" : "—"}
                    />
                    <StatBox
                      label="Trafność kart"
                      value={stats.cardsTotal ? Math.round(((stats.cardsCorrect || 0) / stats.cardsTotal) * 100) + "%" : "—"}
                    />
                    <StatBox
                      label="Rekordowy streak"
                      value={
                        <span className="flex items-center gap-1.5">
                          {stats.longestStreak || 0} <img src={achSeria} alt="" style={{ height: 20 }} />
                        </span>
                      }
                    />
                    <StatBox label="🎧 Odgadnięte wykonawcy/tytuły" value={stats.guessesCorrect || 0} />
                    <StatBox label="🎵 Przesłuchane piosenki" value={`${(stats.heardSongs || []).length}/${totalSongCount ?? effectivePool.length}`} />
                    <StatBox label="🔎 Odgadnięte piosenki" value={`${(stats.guessedSongs || []).length}/${totalSongCount ?? effectivePool.length}`} />
                    <StatBox label="📀 Dodane do bazy" value={stats.songsAdded || 0} />
                  </div>

                  {stats.decades && Object.keys(stats.decades).length > 0 && (
                    <div>
                      <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Skuteczność wg dekad</p>
                      <div className="flex flex-col gap-1">
                        {Object.entries(stats.decades)
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([label, d]) => (
                            <div key={label} className="flex items-center justify-between text-sm">
                              <span>{label}</span>
                              <span style={{ color: "var(--accent)" }}>
                                {d.correct}/{d.total} ({Math.round((d.correct / d.total) * 100)}%)
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {(() => {
                    const { best, worst } = topArtists(stats, 5, 2);
                    if (!best.length && !worst.length) return null;
                    return (
                      <div className="flex flex-col gap-4 md:flex-row">
                        {best.length > 0 && (
                          <div className="flex-1">
                            <p style={{ color: "var(--good)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Najlepiej zgadujesz</p>
                            <div className="flex flex-col gap-1">
                              {best.map((a) => (
                                <div key={a.name} className="flex items-center justify-between text-sm">
                                  <span>{a.name}</span>
                                  <span style={{ color: "var(--good)" }}>
                                    {a.correct}/{a.total} ({Math.round(a.pct * 100)}%)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {worst.length > 0 && (
                          <div className="flex-1">
                            <p style={{ color: "var(--bad)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Najgorzej zgadujesz</p>
                            <div className="flex flex-col gap-1">
                              {worst.map((a) => (
                                <div key={a.name} className="flex items-center justify-between text-sm">
                                  <span>{a.name}</span>
                                  <span style={{ color: "var(--bad)" }}>
                                    {a.correct}/{a.total} ({Math.round(a.pct * 100)}%)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {stats.cardsTotal > 0 && topArtists(stats, 5, 2).best.length === 0 && (
                    <p style={{ color: "var(--muted)", fontSize: 11 }}>
                      Statystyki wg wykonawcy pojawią się, gdy trafisz co najmniej dwa razy na tego samego artystę.
                    </p>
                  )}
                </div>
              )}
            </section>

            {h2hOpponents && h2hOpponents.length > 0 && (
              <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(255,95,201,0.4)", boxShadow: "0 0 30px rgba(255,95,201,0.15)" }}>
                <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, marginBottom: 4 }}>⚔️ POJEDYNKI 1V1</h2>
                <p style={{ color: "var(--muted)", fontSize: 11, marginBottom: 10 }}>
                  Liczą się tylko gry, w których graliście dokładnie we dwójkę.
                </p>
                <div className="flex flex-col gap-2">
                  {h2hOpponents.map((h2h) => {
                    const oppId = h2h.uids.find((id) => id !== user.uid);
                    const oppName = h2h.names?.[oppId] || "Gracz";
                    const myWins = h2h.wins?.[user.uid] || 0;
                    const oppWins = h2h.wins?.[oppId] || 0;
                    const expanded = h2hExpanded === oppId;
                    const pct = (correct, total) => (total > 0 ? Math.round((correct / total) * 100) : null);
                    const myGuessPct = pct(h2h.guessesCorrect?.[user.uid] || 0, h2h.guessesAttempted?.[user.uid] || 0);
                    const oppGuessPct = pct(h2h.guessesCorrect?.[oppId] || 0, h2h.guessesAttempted?.[oppId] || 0);
                    const myPlacePct = pct(h2h.placementCorrect?.[user.uid] || 0, h2h.placementTotal?.[user.uid] || 0);
                    const oppPlacePct = pct(h2h.placementCorrect?.[oppId] || 0, h2h.placementTotal?.[oppId] || 0);
                    const myAvgSpeed = h2h.decisionCount?.[user.uid] ? Math.round((h2h.decisionTimeSumMs[user.uid] / h2h.decisionCount[user.uid]) / 1000) : null;
                    const oppAvgSpeed = h2h.decisionCount?.[oppId] ? Math.round((h2h.decisionTimeSumMs[oppId] / h2h.decisionCount[oppId]) / 1000) : null;
                    return (
                      <div key={oppId} className="rounded-xl p-3" style={{ background: "var(--surface2)" }}>
                        <button onClick={() => setH2hExpanded(expanded ? null : oppId)} className="w-full flex items-center justify-between">
                          <span style={{ fontSize: 13, fontWeight: "bold" }}>vs {oppName}</span>
                          <span style={{ fontSize: 13, color: "var(--accent)" }}>
                            {myWins} : {oppWins} <span style={{ color: "var(--muted)", fontSize: 11 }}>({h2h.gamesPlayed} gier)</span>
                          </span>
                        </button>
                        {expanded && (
                          <div className="flex flex-col gap-1 mt-3 text-left" style={{ fontSize: 12 }}>
                            <div className="flex justify-between"><span style={{ color: "var(--muted)" }}>Skuteczność zgadywania</span><span>{myGuessPct ?? "—"}% vs {oppGuessPct ?? "—"}%</span></div>
                            <div className="flex justify-between"><span style={{ color: "var(--muted)" }}>Trafność umieszczania</span><span>{myPlacePct ?? "—"}% vs {oppPlacePct ?? "—"}%</span></div>
                            <div className="flex justify-between"><span style={{ color: "var(--muted)" }}>Średnia szybkość</span><span>{myAvgSpeed ?? "—"}s vs {oppAvgSpeed ?? "—"}s</span></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <button
              onClick={() => setShowStats(false)}
              className="w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.35)", color: "#4fd6ff" }}
            >
              ← Wróć
            </button>
          </div>
        )}

        {screen === "home" && showAchievements && stats && (
          <div className="w-full flex flex-col gap-5">
            {(() => {
              const { level } = levelFromXp(stats.xp);
              const duelWins = (h2hOpponents || []).reduce((sum, h) => sum + (h.wins?.[user.uid] || 0), 0);
              const maxDuelsWithSamePerson = (h2hOpponents || []).reduce((max, h) => Math.max(max, h.gamesPlayed || 0), 0);
              const achievementStats = { ...stats, duelWins, maxDuelsWithSamePerson };
              const progress = getAchievementProgress(achievementStats, level);
              const unclaimed = progress.filter((a) => a.qualifies && !a.claimed);
              const claimedCount = progress.filter((a) => a.claimed).length;
              const grouped = {};
              progress.forEach((a) => {
                (grouped[a.category] = grouped[a.category] || []).push(a);
              });
              return (
                <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 26px rgba(245,196,81,0.18)" }}>
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, marginBottom: 4, color: "var(--gold)", display: "flex", alignItems: "center", gap: 8 }}>
                    <img src={achOsiagniecia} alt="" style={{ height: 28 }} /> OSIĄGNIĘCIA ({claimedCount}/{progress.length})
                  </h2>

                  {unclaimed.length > 0 && (
                    <div className="flex flex-col gap-2 mb-4 mt-3">
                      <p style={{ fontSize: 11, color: "var(--good)", textTransform: "uppercase" }}>Do odebrania!</p>
                      {unclaimed.map((a) => (
                        <div key={a.id} className="flex items-center justify-between rounded-lg p-2.5" style={{ background: "rgba(42,245,152,0.1)", border: "1px solid var(--good)" }}>
                          <div className="flex items-center gap-2.5">
                            <img src={achDoOdebrania} alt="" style={{ height: 26 }} />
                            <div>
                              <p style={{ fontSize: 13, fontWeight: "bold" }}>{a.name}</p>
                              <p style={{ fontSize: 11, color: "var(--muted)" }}>{a.desc}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleClaimAchievement(a)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap"
                            style={{ background: "var(--good)", color: "#0d1f1a" }}
                          >
                            Odbierz +{a.xp} XP
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    {Object.entries(grouped).map(([cat, items]) => (
                      <details key={cat} className="rounded-lg" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.2)" }}>
                        <summary className="px-3 py-2 text-xs font-bold cursor-pointer" style={{ color: "var(--muted)" }}>
                          {cat} ({items.filter((a) => a.claimed).length}/{items.length})
                        </summary>
                        <div className="flex flex-col gap-1 px-3 pb-3">
                          {items.map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between text-xs"
                              style={{ opacity: a.claimed ? 1 : a.qualifies ? 1 : 0.4 }}
                            >
                              <span className="flex items-center gap-1.5">
                                <img src={a.claimed ? achOdebrane : a.qualifies ? achDoOdebrania : achZablokowane} alt="" style={{ height: 16 }} /> {a.name}
                              </span>
                              <span style={{ color: "var(--muted)" }}>{a.desc}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              );
            })()}
            <button
              onClick={() => {
                setShowAchievements(false);
                setShowStats(true);
              }}
              className="w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.35)", color: "var(--gold)" }}
            >
              ← Wróć
            </button>
          </div>
        )}

        {screen === "home" && showLeaderboard && !viewingPlayer && (
          <div className="w-full flex flex-col gap-5">
            <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 26px rgba(245,196,81,0.18)" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, marginBottom: 12, color: "var(--gold)" }}>RANKING GRACZY</h2>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => openLeaderboard("gamesWon")}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold"
                  style={{ background: leaderboardSort === "gamesWon" ? "var(--accent)" : "var(--surface2)", color: leaderboardSort === "gamesWon" ? "#1a1428" : "var(--muted)" }}
                >
                  🏆 Wygrane
                </button>
                <button
                  onClick={() => openLeaderboard("guessesCorrect")}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold"
                  style={{ background: leaderboardSort === "guessesCorrect" ? "var(--accent)" : "var(--surface2)", color: leaderboardSort === "guessesCorrect" ? "#1a1428" : "var(--muted)" }}
                >
                  🎧 Zgadywanie
                </button>
              </div>
              {!leaderboard ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Ładowanie…</p>
              ) : leaderboard.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Brak jeszcze żadnych wyników.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {leaderboard.map((p, i) => (
                    <button
                      key={p.uid}
                      onClick={() => viewPlayerProfile(p)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg w-full text-left"
                      style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.2)" }}
                    >
                      <div className="flex items-center gap-3">
                        <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: i === 0 ? "var(--accent)" : "var(--muted)", width: 24 }}>
                          {i === 0 ? <Crown size={18} /> : `#${i + 1}`}
                        </span>
                        <span>{p.username}</span>
                        <span style={{ fontSize: 10, color: "var(--accent2)", background: "var(--surface)", padding: "1px 6px", borderRadius: 8 }}>
                          lvl {levelFromXp(p.xp).level}
                        </span>
                      </div>
                      <span style={{ color: "var(--accent)", fontFamily: "'Bebas Neue', sans-serif", fontSize: 18 }}>
                        {leaderboardSort === "gamesWon" ? `${p.gamesWon || 0} wygranych` : `${p.guessesCorrect || 0} zgadniętych`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <button
              onClick={() => setShowLeaderboard(false)}
              className="w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.35)", color: "var(--gold)" }}
            >
              ← Wróć
            </button>
          </div>
        )}

        {screen === "home" && showLeaderboard && viewingPlayer && (
          <div className="w-full flex flex-col gap-5">
            <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 26px rgba(245,196,81,0.18)" }}>
              <div className="flex items-center gap-3 mb-3">
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: viewingPlayer.stats?.avatarUrl ? `url(${viewingPlayer.stats.avatarUrl}) center/cover no-repeat` : "linear-gradient(135deg,#ff5fc9,#4f8cff)",
                    border: "2px solid rgba(255,255,255,0.4)",
                    flexShrink: 0,
                  }}
                />
                <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: "var(--gold)" }}>{viewingPlayer.username}</h2>
              </div>
              {!viewingPlayer.stats ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Brak jeszcze żadnych rozegranych gier.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {(() => {
                    const { level, currentLevelXp, xpForNextLevel } = levelFromXp(viewingPlayer.stats.xp);
                    return <LevelBar level={level} currentLevelXp={currentLevelXp} xpForNextLevel={xpForNextLevel} size="big" />;
                  })()}
                  <div className="flex gap-4 flex-wrap">
                    <StatBox label="Rozegrane gry" value={viewingPlayer.stats.gamesPlayed || 0} />
                    <StatBox label="Wygrane" value={viewingPlayer.stats.gamesWon || 0} />
                    <StatBox
                      label="% wygranych"
                      value={viewingPlayer.stats.gamesPlayed ? Math.round(((viewingPlayer.stats.gamesWon || 0) / viewingPlayer.stats.gamesPlayed) * 100) + "%" : "—"}
                    />
                    <StatBox
                      label="Trafność kart"
                      value={viewingPlayer.stats.cardsTotal ? Math.round(((viewingPlayer.stats.cardsCorrect || 0) / viewingPlayer.stats.cardsTotal) * 100) + "%" : "—"}
                    />
                    <StatBox
                      label="Rekordowy streak"
                      value={
                        <span className="flex items-center gap-1.5">
                          {viewingPlayer.stats.longestStreak || 0} <img src={achSeria} alt="" style={{ height: 20 }} />
                        </span>
                      }
                    />
                    <StatBox label="🎧 Odgadnięte wykonawcy/tytuły" value={viewingPlayer.stats.guessesCorrect || 0} />
                    <StatBox label="📀 Dodane do bazy" value={viewingPlayer.stats.songsAdded || 0} />
                  </div>
                  <div>
                    <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Kolekcja kart</p>
                    <div className="flex flex-wrap gap-3">
                      {(() => {
                        const owned = viewingPlayer.stats.cardsByRarity || {};
                        const totals = {};
                        RARITY_ORDER.forEach((r) => (totals[r] = 0));
                        effectivePool.forEach((s) => {
                          totals[effectiveRarity(s)]++;
                        });
                        const totalOwned = RARITY_ORDER.reduce((sum, r) => sum + (owned[r] || 0), 0);
                        const totalAll = RARITY_ORDER.reduce((sum, r) => sum + totals[r], 0);
                        return (
                          <>
                            <StatBox label="Łącznie" value={`${totalOwned}/${totalAll}`} />
                            {RARITY_ORDER.map((r) => (
                              <StatBox
                                key={r}
                                label={<span style={{ color: RARITY_INFO[r].color }}>{RARITY_INFO[r].icon} {RARITY_INFO[r].label}</span>}
                                value={`${owned[r] || 0}/${totals[r]}`}
                              />
                            ))}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                  {viewingPlayer.stats.decades && Object.keys(viewingPlayer.stats.decades).length > 0 && (
                    <div>
                      <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Skuteczność wg dekad</p>
                      <div className="flex flex-col gap-1">
                        {Object.entries(viewingPlayer.stats.decades)
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([label, d]) => (
                            <div key={label} className="flex items-center justify-between text-sm">
                              <span>{label}</span>
                              <span style={{ color: "var(--accent)" }}>
                                {d.correct}/{d.total} ({Math.round((d.correct / d.total) * 100)}%)
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
            <button
              onClick={() => setViewingPlayer(null)}
              className="w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.35)", color: "var(--gold)" }}
            >
              ← Wróć do rankingu
            </button>
          </div>
        )}

        {screen === "home" && adminPanelContent}

        {screen === "home" && !showStats && !showLeaderboard && !showAdminPanel && !showAchievements && (
          <div className="w-full flex flex-col gap-5">
            <Minis legacy user={user} />
            <details className="miniMore"><summary>WIĘCEJ</summary><AdventBeta songs={effectivePool} onOpen={ensureLibraryLoaded} /></details>
            {/* PASEK TOŻSAMOŚCI — kompaktowy, jedna linia zamiast całej formy */}
            <section
              className="w-full rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap"
              style={{ background: "var(--surface2)", border: user ? "1px solid #22304f" : "1px dashed #33294f" }}
            >
              {user ? (
                <>
                  <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 16 }}>Cześć, {user.displayName}!</span>
                  <button onClick={handleLogout} className="flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
                    <LogOut size={13} /> Wyloguj
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span style={{ color: "var(--muted)", fontSize: 12 }}>Imię:</span>
                    <input autoComplete="off" type="text" value={name} onChange={(e) => saveName(e.target.value)} placeholder="np. Kasia" style={{ width: 120, fontSize: 12, padding: "4px 8px" }} />
                  </div>
                  <button onClick={() => setShowAuthForm((v) => !v)} className="text-xs font-bold" style={{ color: "var(--accent)", textDecoration: "underline" }}>
                    {showAuthForm ? "Zwiń" : "Zaloguj się"}
                  </button>
                </>
              )}
            </section>

            {!user && showAuthForm && (
              <section className="w-full rounded-2xl p-5 card-glow" style={{ background: "var(--surface)", border: "1px solid #22304f" }}>
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={() => setAuthMode("login")}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{ background: authMode === "login" ? "var(--accent)" : "var(--surface2)", color: authMode === "login" ? "#1a1428" : "var(--muted)" }}
                  >
                    Zaloguj
                  </button>
                  <button
                    onClick={() => setAuthMode("register")}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{ background: authMode === "register" ? "var(--accent)" : "var(--surface2)", color: authMode === "register" ? "#1a1428" : "var(--muted)" }}
                  >
                    Zarejestruj
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  <input autoComplete="username" type="text" value={authUsername} onChange={(e) => setAuthUsername(e.target.value)} placeholder="Login" />
                  <input autoComplete="current-password"
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Hasło (wymyśl inne niż wszędzie indziej!)"
                  />
                  <button
                    onClick={handleAuthSubmit}
                    disabled={authBusy}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-bold"
                    style={{ background: "var(--good)", color: "#0d1f1a" }}
                  >
                    <LogIn size={16} /> {authMode === "login" ? "Zaloguj się" : "Zarejestruj się"}
                  </button>
                  {authError && <p style={{ color: "var(--bad)", fontSize: 12 }}>{authError}</p>}
                  <p style={{ color: "var(--muted)", fontSize: 11 }}>
                    Konto zapisuje Twój postęp, statystyki, kolekcję i nagrody. Bez konta możesz wypróbować Trening; pozostałe tryby wymagają zalogowania.
                  </p>
                </div>
              </section>
            )}

            {/* REDESIGN — hero + tryby gry + postęp, na realnych assetach i danych */}
            <div className="hs-wrap">
              <div className="hs-bg" />
              <div className="hs-content">

                {/* HERO */}
                <div className="hs-hero-grid">
                  <div className="hs-hero-left">
                    <div className="hs-eyebrow">⟡ Graj teraz</div>
                    <h1 className="hs-h1">Twój utwór. <span>Twoja zasada.</span></h1>
                    <p className="hs-sub">Stwórz pokój lub dołącz do gry i baw się muzyką!</p>
                    <div className="hs-btn-wrap">
                      <button
                        onClick={createRoom}
                        disabled={busy}
                        style={{ position: "absolute", inset: 0, background: "none", border: "none", cursor: "pointer", padding: 0, zIndex: 4 }}
                        aria-label="Stwórz pokój"
                      />
                      <div className="hs-glow" />
                      <div className="hs-rim hs-cut" />
                      <div className="hs-fillbtn hs-cut" />
                      <div className="hs-btnlabel">STWÓRZ POKÓJ</div>
                    </div>
                    <div className="hs-join-row">
                      <input autoComplete="off"
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="KOD POKOJU"
                        maxLength={4}
                        className="hs-input flex-1"
                        style={{ textAlign: "center", fontSize: 13, letterSpacing: 2 }}
                      />
                      <button onClick={() => joinRoom()} disabled={busy} className="hs-join-btn">
                        Dołącz
                      </button>
                    </div>
                  </div>
                  <div className="hs-hero-right">
                    <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, margin: "0 0 6px", maxWidth: 220 }}>
                      Muzyka łączy.<br /><span style={{ color: "#4fd6ff" }}>Hity zostają.</span>
                    </h2>
                    <p style={{ fontSize: 12, color: "#d8d8ea", maxWidth: 220, margin: 0 }}>Rywalizuj, odkrywaj, zdobywaj i wspinaj się na szczyt rankingu!</p>
                  </div>
                </div>

                {/* TRYBY GRY + karty boczne */}
                <div>
                  <p style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Tryby gry</p>
                  <div className="hs-tiles-row">
                    <div className="hs-tile-slot cyan">
                      <div className="hs-tile-glow" />
                      <div className="hs-tile-rim" />
                      <button onClick={() => setScreen("practiceSetup")} className="hs-tile">
                        <img className="hs-icon" src={glTrening} alt="" />
                        <div className="hs-t">TRENING</div>
                        <div className="hs-arrow" style={{ color: "#4fd6ff" }}>›</div>
                      </button>
                    </div>
                    <div className="hs-tile-slot green">
                      <div className="hs-tile-glow" />
                      <div className="hs-tile-rim" />
                      <button onClick={() => user ? setScreen("hitRushMenu") : setShowAuthForm(true)} className="hs-tile">
                        <img className="hs-icon" src={glHitRush} alt="" />
                        <div className="hs-t">HIT RUSH</div>
                        <div className="hs-arrow" style={{ color: "#2af598" }}>›</div>
                      </button>
                    </div>
                    <div className="hs-tile-slot violet">
                      <div className="hs-tile-glow" />
                      <div className="hs-tile-rim" />
                      <div className="hs-badge">NOWOŚĆ</div>
                      <button onClick={() => user ? setScreen("hitMatch") : setShowAuthForm(true)} className="hs-tile">
                        <img className="hs-icon" src={glHitMatch} alt="" />
                        <div className="hs-t">HIT MATCH</div>
                        <div className="hs-d">50 poziomów · muzyczne match-3</div>
                        <div className="hs-arrow" style={{ color: "#a56bff" }}>›</div>
                      </button>
                    </div>
                    {user && (
                      <div className="hs-tile-slot pink">
                        <div className="hs-tile-glow" />
                        <div className="hs-tile-rim" />
                        <button onClick={openDailySong} disabled={dailyBusy} className="hs-tile">
                          <img className="hs-icon" src={glPiosenka} alt="" />
                          <div className="hs-t">PIOSENKA DNIA</div>
                          <div className="hs-arrow" style={{ color: "#ff5fc9" }}>›</div>
                        </button>
                      </div>
                    )}
                    {user && (
                      <div className="hs-tile-slot violet">
                        <div className="hs-tile-glow" />
                        <div className="hs-tile-rim" />
                        <button onClick={openDailyPlaylistHub} disabled={dailyPlaylistBusy} className="hs-tile">
                          <img className="hs-icon" src={glPlaylista} alt="" />
                          <div className="hs-t">PLAYLISTA DNIA</div>
                          <div className="hs-arrow" style={{ color: "#a56bff" }}>›</div>
                        </button>
                      </div>
                    )}
                    <div className="hs-tile-slot gold">
                      <div className="hs-tile-glow" />
                      <div className="hs-tile-rim" />
                      <div className="hs-badge">★ PREMIUM</div>
                      <button onClick={openTournamentOrLeagueHub} disabled={tournamentBusy} className="hs-tile" style={{ cursor: "pointer" }}>
                        <img className="hs-icon" src={glTurniej} alt="" />
                        <div className="hs-t">TURNIEJ</div>
                        <div className="hs-d">
                          {activeTournament
                            ? activeTournament.status === "signup" ? `Puchar: ${activeTournament.signups.length}/${activeTournament.maxPlayers} zapisanych` : "Puchar trwa!"
                            : activeLeague
                            ? activeLeague.status === "signup" ? `Liga: ${activeLeague.signups.length} zapisanych` : `Liga trwa · kolejka ${activeLeague.rounds?.length || 1}`
                            : (lastCompletedTournament || lastCompletedLeague)
                            ? "Zobacz ostatnie wyniki"
                            : "Puchar i Liga"}
                        </div>
                        <div className="hs-arrow" style={{ color: "#f5c451" }}>›</div>
                      </button>
                    </div>
                  </div>
                </div>

                {user && stats && (
                  <button
                    onClick={() => {
                      if (stats.lastDailyHitcoinDate === currentDayKey()) return;
                      setShowDailyWheel(true);
                    }}
                    className="hs-side-card"
                    style={{ width: "100%", textAlign: "left" }}
                  >
                    <img src={glPrezent} alt="" style={{ height: 34, filter: "drop-shadow(0 0 8px rgba(79,224,192,0.4))" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>NAGRODA DNIA</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{stats.lastDailyHitcoinDate === currentDayKey() ? "Odebrane — wróć jutro" : "Kliknij, żeby zakręcić kołem"}</div>
                    </div>
                    {stats.lastDailyHitcoinDate !== currentDayKey() && (
                      <span style={{ borderRadius: 8, border: "1px solid #4fe0c0", color: "#4fe0c0", fontSize: 11, padding: "6px 12px", fontWeight: 700 }}>🎡</span>
                    )}
                  </button>
                )}

                {/* TWÓJ POSTĘP */}
                {user && stats && (
                  <div>
                    <p style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Twój postęp</p>
                    <div className="hs-stats-grid">
                      <button onClick={openAlbum} className="hs-stat-tile" style={{ borderColor: "#4fd6ff", boxShadow: "0 0 20px rgba(79,214,255,0.5)" }}>
                        <img src={glKolekcja} alt="" />
                        <div><div className="hs-lbl">Kolekcja</div><div className="hs-val">{Object.keys(stats.cardCollection || {}).length}/{totalSongCount ?? effectivePool.length}</div></div>
                      </button>
                      <button onClick={() => setShowAchievements(true)} className="hs-stat-tile" style={{ borderColor: "#a56bff", boxShadow: "0 0 20px rgba(165,107,255,0.5)" }}>
                        <img src={glMedal} alt="" />
                        <div><div className="hs-lbl">Osiągnięcia</div><div className="hs-val">{getAchievementProgress(stats, levelFromXp(stats.xp).level).filter((a) => a.qualifies).length}/{ACHIEVEMENTS.length}</div></div>
                      </button>
                      <button onClick={openStats} className="hs-stat-tile" style={{ borderColor: "#4fd6ff", boxShadow: "0 0 20px rgba(79,214,255,0.5)" }}>
                        <img src={glStatystyki} alt="" />
                        <div><div className="hs-lbl">Statystyki</div><div className="hs-val">{stats.gamesPlayed ? Math.round(((stats.gamesWon || 0) / stats.gamesPlayed) * 100) + "%" : "—"}</div></div>
                      </button>
                      <button onClick={() => openLeaderboard()} className="hs-stat-tile" style={{ borderColor: "#f5c451", boxShadow: "0 0 20px rgba(245,196,81,0.5)" }}>
                        <img src={glKorona} alt="" />
                        <div><div className="hs-lbl">Ranking</div><div className="hs-val">TOP 10</div></div>
                      </button>
                      <button onClick={() => setScreen("packShop")} className="hs-stat-tile" style={{ borderColor: "#4fe0c0", boxShadow: "0 0 20px rgba(79,224,192,0.5)" }}>
                        <img src={glKoszyk} alt="" />
                        <div><div className="hs-lbl">Sklep</div><div className="hs-val">Nowe!</div></div>
                      </button>
                      <button onClick={() => setShowOnlineList((v) => !v)} className="hs-stat-tile" style={{ borderColor: "#ff5fc9", boxShadow: "0 0 20px rgba(255,95,201,0.5)" }}>
                        <img src={glOsoba} alt="" />
                        <div><div className="hs-lbl">Społeczność</div><div className="hs-val">{onlinePlayers.length}</div></div>
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {user && (
              <>
                <button
                  onClick={() => setShowProposeForm((v) => !v)}
                  className="hs-side-card"
                  style={{ width: "100%", textAlign: "left", borderColor: "#4fe0c0", boxShadow: "0 0 18px rgba(79,224,192,0.35)", cursor: "pointer" }}
                >
                  <img src={iconZaproponuj} alt="" style={{ height: 30, filter: "drop-shadow(0 0 8px rgba(79,224,192,0.4))" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--good)" }}>ZAPROPONUJ NOWY UTWÓR</div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>Masz pomysł na hit?</div>
                  </div>
                  <span style={{ color: "var(--good)", fontSize: 18 }}>{showProposeForm ? "▲" : "›"}</span>
                </button>

                {showProposeForm && (
                  <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
                    {proposeSuccess ? (
                      <p style={{ color: "var(--good)", fontSize: 13, textAlign: "center" }}>✓ Dzięki! Propozycja czeka na zatwierdzenie.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2 flex-wrap">
                          <input autoComplete="off" type="text" placeholder="Wykonawca" value={proposeDraft.artist} onChange={(e) => setProposeDraft({ ...proposeDraft, artist: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                          <input autoComplete="off" type="text" placeholder="Tytuł" value={proposeDraft.title} onChange={(e) => setProposeDraft({ ...proposeDraft, title: e.target.value })} className="flex-1" style={{ minWidth: 100 }} />
                        </div>
                        <input autoComplete="off" type="text" placeholder="Link YouTube" value={proposeDraft.url} onChange={(e) => setProposeDraft({ ...proposeDraft, url: e.target.value })} />
                        <input autoComplete="one-time-code" type="number" placeholder="Rok" value={proposeDraft.year} onChange={(e) => setProposeDraft({ ...proposeDraft, year: e.target.value })} style={{ width: 90 }} />

                        <p style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", marginTop: 4 }}>Kategorie (min. 1)</p>
                        <div className="flex flex-wrap gap-2">
                          {CATEGORIES.map((c) => {
                            const active = proposeDraft.categories.includes(c.slug);
                            return (
                              <button
                                key={c.slug}
                                type="button"
                                onClick={() => toggleProposeCategory(c.slug)}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold"
                                style={{ background: active ? "var(--accent)" : "var(--surface2)", color: active ? "#1a1428" : "var(--muted)" }}
                              >
                                {c.label}
                              </button>
                            );
                          })}
                        </div>

                        {proposeError && <p style={{ color: "var(--bad)", fontSize: 12 }}>{proposeError}</p>}
                        <button onClick={handleSubmitProposal} disabled={proposeBusy} className="px-4 py-2 rounded-lg text-sm font-bold mt-1" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                          Wyślij propozycję
                        </button>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {adminUnlocked ? (
              <button
                onClick={() => setShowAdminPanel(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
              >
                <img src={iconAdmin} alt="" style={{ height: 20 }} /> Panel admina ({effectivePool.length} utworów)
              </button>
            ) : showAdminLogin ? (
              <div className="w-full rounded-xl p-3 flex gap-2 items-center flex-wrap" style={{ background: "var(--surface2)", border: "1px solid #33294f" }}>
                <input autoComplete="off"
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && unlockAdmin()}
                  placeholder="Hasło admina"
                  className="flex-1"
                  style={{ minWidth: 120 }}
                />
                <button onClick={unlockAdmin} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: "var(--accent)", color: "#1a1428" }}>
                  Odblokuj
                </button>
                {adminError && <span style={{ color: "var(--bad)", fontSize: 11 }}>{adminError}</span>}
              </div>
            ) : (
              <button
                onClick={() => setShowAdminLogin(true)}
                className="self-center text-xs"
                style={{ color: "var(--muted)" }}
              >
                🔐 Tryb admina
              </button>
            )}
          </div>
        )}

        {screen === "dailyPlaylistHub" && (
          <div className="w-full flex flex-col gap-5">
            <button onClick={() => setScreen("home")} className="self-start flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
              ← Wróć
            </button>

            <section className="w-full rounded-2xl p-5 card-glow" style={{ background: "var(--surface)", border: "1px solid #22304f" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                <img src={iconPlaylistaDnia} alt="" style={{ height: 28 }} /> PLAYLISTA DNIA
              </h2>
              <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 14 }}>
                10 tych samych piosenek dla wszystkich graczy dzisiaj — ułóż je poprawnie na osi czasu, jedna po drugiej.
              </p>
              {dailyPlaylistAlreadyPlayed ? (
                <div className="rounded-xl p-4 text-center" style={{ background: "var(--surface2)" }}>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: "var(--accent)" }}>
                    Dzisiejszy wynik: {dailyPlaylistAlreadyPlayed.score} / 10
                  </p>
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>Wróć jutro po kolejną playlistę!</p>
                </div>
              ) : dailyPlaylistResumeRoom ? (
                <button onClick={resumeDailyPlaylistGame} disabled={busy} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  KONTYNUUJ DZISIEJSZĄ GRĘ
                </button>
              ) : (
                <button onClick={startDailyPlaylistGame} disabled={busy} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  ZAGRAJ
                </button>
              )}
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>🏆 Ranking dnia</p>
              {dailyPlaylistDailyBoard.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 12 }}>Nikt jeszcze dziś nie grał — możesz być pierwszy!</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {dailyPlaylistDailyBoard.map((e, i) => (
                    <div key={e.uid} className="flex items-center justify-between text-sm">
                      <span>
                        #{i + 1} {e.name}
                      </span>
                      <span style={{ color: "var(--accent)" }}>{e.score} / 10</span>
                    </div>
                  ))}
                </div>
              )}
              <p style={{ color: "var(--muted)", fontSize: 10, marginTop: 8 }}>Przy remisie decyduje czas wykonania — kto szybszy, wyżej.</p>
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>📆 Ranking tygodnia</p>
              {dailyPlaylistWeeklyBoard.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 12 }}>Brak jeszcze wyników w tym tygodniu.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {dailyPlaylistWeeklyBoard.map((e, i) => (
                    <div key={e.uid} className="flex items-center justify-between text-sm">
                      <span>
                        #{i + 1} {e.name} <span style={{ color: "var(--muted)", fontSize: 10 }}>({e.gamesPlayed} gier)</span>
                      </span>
                      <span style={{ color: "var(--accent)" }}>{e.score} pkt</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
                <p style={{ color: "var(--muted)", fontSize: 10, margin: 0 }}>Nagrody za tydzień (od poniedziałku):</p>
                {WEEKLY_RANKING_REWARDS.map((reward) => (
                  <div key={reward.place} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 10, color: "var(--text)" }}>
                    <span>{reward.place === 1 ? "🥇" : reward.place === 2 ? "🥈" : "🥉"} {reward.place}. miejsce</span>
                    <strong>+{reward.xp} XP</strong>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "var(--gold)" }}>+{reward.hitcoin}<img src={iconHitcoin} alt="HITCOIN" style={{ width: 14, height: 14 }} /></span>
                  </div>
                ))}
                <p style={{ color: "var(--muted)", fontSize: 9, margin: 0 }}>Nagroda czeka do ręcznego odebrania po zakończeniu tygodnia.</p>
              </div>
            </section>

            <section className="w-full rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid #2a2340" }}>
              <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>⭐ Ranking wszech czasów</p>
              {dailyPlaylistAllTimeBoard.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 12 }}>Brak jeszcze żadnych wyników.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {dailyPlaylistAllTimeBoard.map((e, i) => (
                    <div key={e.uid} className="flex items-center justify-between text-sm">
                      <span>
                        #{i + 1} {e.username} <span style={{ color: "var(--muted)", fontSize: 10 }}>({e.playlistGamesPlayed || 0} gier)</span>
                      </span>
                      <span style={{ color: "var(--gold)" }}>{e.playlistTotalScore || 0} pkt</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {screen === "tournamentHub" && activeTournament && (
          <div className="w-full flex flex-col gap-5">
            <button onClick={() => setScreen("home")} className="self-start flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
              ← Wróć
            </button>

            <section className="w-full rounded-2xl p-5 card-glow" style={{ background: "var(--surface)", border: "1px solid var(--gold)" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, marginBottom: 8, color: "var(--gold)", display: "flex", alignItems: "center", gap: 8 }}>
                <img src={iconTurniej} alt="" style={{ height: 28 }} /> TURNIEJ
              </h2>
              <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 14 }}>
                Wpisowe: {activeTournament.entryFee} XP — przegrani tracą je na koniec turnieju, zwycięzca zgarnia całą pulę.
              </p>

              {activeTournament.status === "signup" && (() => {
                const alreadyIn = activeTournament.signups.some((p) => p.uid === user?.uid);
                return (
                  <>
                    <p style={{ fontSize: 13, marginBottom: 10 }}>
                      Zapisanych: <strong>{activeTournament.signups.length}/{activeTournament.maxPlayers}</strong>
                    </p>
                    <div className="flex flex-col gap-1 mb-4">
                      {activeTournament.signups.map((p) => (
                        <p key={p.uid} style={{ fontSize: 13, color: "var(--muted)" }}>
                          • {p.name} {p.uid === user?.uid && <span style={{ color: "var(--accent)" }}>(Ty)</span>}
                        </p>
                      ))}
                    </div>
                    {alreadyIn ? (
                      <p style={{ color: "var(--good)", fontSize: 13 }}>✓ Jesteś zapisany — czekamy na resztę.</p>
                    ) : (
                      <button onClick={handleTournamentSignUp} disabled={tournamentBusy} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                        ZAPISZ SIĘ ({activeTournament.entryFee} XP wpisowego)
                      </button>
                    )}
                  </>
                );
              })()}

              {activeTournament.status === "active" &&
                activeTournament.rounds.map((round) => (
                  <div key={round.roundNumber} className="mb-4">
                    <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
                      {round.matches.length === 1 ? "Finał" : `Runda ${round.roundNumber}`}
                    </p>
                    <div className="flex flex-col gap-2">
                      {round.matches.map((m) => {
                        const isMine = user && (m.player1.uid === user.uid || m.player2?.uid === user.uid);
                        const myResult = m.player1.uid === user?.uid ? m.player1Result : m.player2Result;
                        const canPlay = isMine && !m.winnerUid && !myResult;
                        return (
                          <div key={m.matchId} className="rounded-xl p-3" style={{ background: "var(--surface2)" }}>
                            <div className="flex items-center justify-between text-sm">
                              <span style={{ fontWeight: m.winnerUid === m.player1.uid ? "bold" : "normal", color: m.winnerUid === m.player1.uid ? "var(--good)" : "var(--text)" }}>
                                {m.player1.name} {m.player1Result && `(${m.player1Result.score}/10)`}
                              </span>
                              <span style={{ color: "var(--muted)", fontSize: 11 }}>vs</span>
                              <span style={{ fontWeight: m.winnerUid === m.player2?.uid ? "bold" : "normal", color: m.winnerUid === m.player2?.uid ? "var(--good)" : "var(--text)" }}>
                                {m.player2 ? `${m.player2.name} ${m.player2Result ? `(${m.player2Result.score}/10)` : ""}` : "wolny los"}
                              </span>
                            </div>
                            {canPlay && (
                              <button
                                onClick={() => startTournamentMatch(m, round.roundNumber)}
                                disabled={busy}
                                className="w-full mt-2 py-2 rounded-lg text-xs font-bold"
                                style={{ background: "var(--good)", color: "#0d1f1a" }}
                              >
                                Zagraj swój mecz
                              </button>
                            )}
                            {isMine && myResult && !m.winnerUid && (
                              <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>Zagrałeś — czekamy na przeciwnika.</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

              {activeTournament.status === "completed" && (
                <div className="text-center">
                  <p style={{ fontSize: 32 }}>🏆</p>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "var(--gold)" }}>
                    {activeTournament.signups.find((p) => p.uid === activeTournament.winnerUid)?.name} wygrywa turniej!
                  </p>
                  {activeTournament.winnerUid === user?.uid ? (
                    <p style={{ color: "var(--good)", fontSize: 13, marginTop: 6 }}>Zgarniasz {(activeTournament.signups.length - 1) * activeTournament.entryFee} XP!</p>
                  ) : (
                    <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>Tracisz {activeTournament.entryFee} XP wpisowego.</p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {screen === "album" && (
          <div className="w-full flex flex-col gap-5">
            <button onClick={() => setScreen("home")} className="self-start flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
              ← Wróć
            </button>

            {!albumSongs ? (
              <p style={{ color: "var(--muted)", fontSize: 13, textAlign: "center" }}>Wczytuję kolekcję…</p>
            ) : (
              (() => {
                const myCollection = stats?.cardCollection || {};
                const bySongId = new Map(albumSongs.map((s) => [s.id, s]));
                const counts = {};
                RARITY_ORDER.forEach((r) => (counts[r] = { owned: 0, total: 0 }));
                albumSongs.forEach((s) => {
                  const r = effectiveRarity(s);
                  counts[r].total++;
                  if (myCollection[s.id]) counts[r].owned++;
                });
                const totalOwned = Object.keys(myCollection).length;
                const totalDuplicates = Object.values(myCollection).reduce((sum, c) => sum + Math.max(0, c - 1), 0);

                const tabSongs = albumSongs.filter((s) => effectiveRarity(s) === albumSelectedRarity);
                const visibleSongs = albumOnlyOwned ? tabSongs.filter((s) => myCollection[s.id]) : tabSongs;
                const shown = visibleSongs.slice(0, albumVisibleCount);

                return (
                  <>
                    <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 26px rgba(79,214,255,0.18)" }}>
                      <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, marginBottom: 4, color: "#4fd6ff", display: "flex", alignItems: "center", gap: 8 }}>
                        <img src={achAlbum} alt="" style={{ height: 28 }} /> ALBUM
                      </h2>
                      <p style={{ fontSize: 13, marginBottom: 10 }}>
                        Kolekcja: {totalOwned}/{albumSongs.length}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {RARITY_ORDER.map((r) => (
                          <span key={r} style={{ fontSize: 10, color: RARITY_INFO[r].color }}>
                            {RARITY_INFO[r].icon} {counts[r].owned}/{counts[r].total}
                          </span>
                        ))}
                      </div>
                      {totalDuplicates > 0 && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Sprzedać wszystkie duplikaty (${totalDuplicates} kart)? Zostanie po 1 sztuce każdej.`)) handleSellAllDuplicates();
                          }}
                          disabled={albumSellBusy}
                          className="px-4 py-2 rounded-lg text-xs font-bold"
                          style={{ background: "var(--surface2)", border: "1px solid var(--gold)", color: "var(--gold)" }}
                        >
                          Sprzedaj wszystkie duplikaty ({totalDuplicates})
                        </button>
                      )}
                    </section>

                    <div className="flex flex-wrap gap-2">
                      {RARITY_ORDER.map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            setAlbumSelectedRarity(r);
                            setAlbumVisibleCount(60);
                          }}
                          className="px-3 py-1.5 rounded-full text-xs font-bold"
                          style={{
                            background: albumSelectedRarity === r ? RARITY_INFO[r].color : "var(--surface2)",
                            color: albumSelectedRarity === r ? "#0a0410" : RARITY_INFO[r].color,
                          }}
                        >
                          {RARITY_INFO[r].icon} {RARITY_INFO[r].label}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-2 text-xs" style={{ color: "var(--muted)" }}>
                      <input autoComplete="off" type="checkbox" checked={albumOnlyOwned} onChange={(e) => setAlbumOnlyOwned(e.target.checked)} />
                      Pokaż tylko zdobyte
                    </label>

                    <div className="flex flex-wrap gap-2 justify-center">
                      {shown.map((s) => {
                        const owned = myCollection[s.id] || 0;
                        return owned ? (
                          <div key={s.id} style={{ position: "relative" }}>
                            <CollectibleCard song={s} size={100} onClick={() => setZoomedCard(s)} />
                            {owned > 1 && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: 4,
                                  right: 4,
                                  fontSize: 9,
                                  background: "var(--surface)",
                                  border: "1px solid var(--gold)",
                                  color: "var(--gold)",
                                  borderRadius: 999,
                                  padding: "1px 6px",
                                  fontWeight: "bold",
                                }}
                              >
                                ×{owned}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div
                            key={s.id}
                            style={{
                              width: 100,
                              height: 130,
                              borderRadius: 10,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "rgba(20,26,38,0.5)",
                              border: "1px dashed #33294f",
                            }}
                          >
                            <span style={{ fontSize: 18, color: "var(--muted)" }}>🔒 ?</span>
                          </div>
                        );
                      })}
                    </div>

                    {visibleSongs.length > albumVisibleCount && (
                      <button
                        onClick={() => setAlbumVisibleCount((v) => v + 60)}
                        className="self-center px-4 py-2 rounded-lg text-xs font-bold"
                        style={{ background: "var(--surface2)", border: "1px solid #33294f", color: "var(--muted)" }}
                      >
                        Pokaż więcej ({visibleSongs.length - albumVisibleCount} pozostało)
                      </button>
                    )}
                  </>
                );
              })()
            )}
          </div>
        )}

        {screen === "packShop" && (
          <div className="w-full flex flex-col gap-5">
            <button
              onClick={() => {
                setScreen("home");
                setPackOpenResult(null);
              }}
              className="self-start flex items-center gap-1 text-xs"
              style={{ color: "var(--muted)" }}
            >
              ← Wróć
            </button>

            {!packOpenResult ? (
              <>
                <div className="w-full text-center">
                  <img src={iconSklep} alt="" style={{ height: 48, margin: "0 auto 6px" }} />
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 36, letterSpacing: 3, color: "#4fd6ff", textShadow: "0 0 20px rgba(79,214,255,0.5)" }}>
                    SKLEP
                  </h2>
                  <p style={{ color: "var(--muted)", fontSize: 12 }}>3 dostępne paczki z kartami do Twojego albumu</p>
                </div>

                <div className="w-full flex flex-wrap gap-6 md:gap-10 justify-center" style={{ scrollbarWidth: "none" }}>
                  {[
                    { key: "50", name: "PODSTAWOWA", img: packPodstawowa },
                    { key: "75", name: "ROZSZERZONA", img: packRozszerzona },
                    { key: "100", name: "PREMIUM", img: packPremium },
                  ].map(({ key, name, img }) => {
                    const config = PACKS[key];
                    return (
                      <div key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                        <img
                          src={img}
                          alt={name}
                          className="h-44 md:h-64"
                          style={{ width: "auto", filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.55))" }}
                        />
                        <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, marginTop: 12, letterSpacing: 1 }}>{name}</p>
                        <p style={{ fontSize: 12, color: "var(--muted)" }}>{config.cards} kart</p>
                        <button
                          onClick={() => buyPack(key)}
                          disabled={packShopBusy || (myHitcoin ?? 0) < config.price}
                          className="mt-3 px-5 py-2 rounded-full text-base font-bold flex items-center gap-2"
                          style={{
                            background: "var(--surface2)",
                            border: "1px solid var(--gold)",
                            color: "var(--gold)",
                            opacity: (myHitcoin ?? 0) < config.price ? 0.5 : 1,
                          }}
                        >
                          <img src={iconHitcoin} alt="" style={{ height: 18 }} /> {config.price}
                        </button>
                        <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>{(config.diamondChance * 100).toFixed(1)}% szans na Diament</p>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 26px rgba(245,196,81,0.18)" }}>
                {showConfetti && <Confetti />}
                <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, marginBottom: 4, textAlign: "center" }}>Kliknij, żeby odkryć kartę</h2>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {packOpenResult.map((item, i) => {
                    const revealed = packRevealedIndices.has(i);
                    const rarity = effectiveRarity(item.song);
                    const glowColor = REVEAL_GLOW_COLORS[rarity];
                    return (
                      <div key={i} style={{ position: "relative" }}>
                        {revealed && glowColor && (
                          <div
                            style={{
                              position: "absolute",
                              inset: -20,
                              borderRadius: "50%",
                              background: `radial-gradient(circle, ${glowColor}, transparent 70%)`,
                              animation: "reveal-glow-burst 0.8s ease-out",
                              pointerEvents: "none",
                            }}
                          />
                        )}
                        <div style={{ position: "relative", animation: revealed ? "card-reveal-flash 0.5s ease" : "none" }}>
                          {revealed ? (
                            <div className="flex flex-col items-center">
                              <CollectibleCard song={item.song} size={130} onClick={() => setZoomedCard(item.song)} />
                              {item.isDuplicate && <p style={{ fontSize: 9, color: "var(--muted)", marginTop: 4 }}>masz już tę kartę</p>}
                            </div>
                          ) : (
                            <CardBack
                              size={130}
                              glowColor={glowColor}
                              onClick={() => {
                                setPackRevealedIndices((prev) => new Set(prev).add(i));
                                if (rarity === "diamentowa") {
                                  setShowConfetti(true);
                                  setTimeout(() => setShowConfetti(false), 2500);
                                }
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {packRevealedIndices.size === packOpenResult.length && (
                  <button
                    onClick={() => setPackOpenResult(null)}
                    className="w-full mt-5 py-3 rounded-xl text-sm font-bold btn-grad"
                  >
                    Gotowe
                  </button>
                )}
              </section>
            )}
          </div>
        )}

        {screen === "practiceSetup" && (
          <div className="w-full flex flex-col gap-5">
            <button onClick={() => setScreen("home")} className="self-start flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
              ← Wróć
            </button>

            <section className="w-full rounded-2xl p-5 card-glow" style={{ background: "var(--surface)", border: "1px solid #22304f" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, marginBottom: 12 }}>🎯 USTAWIENIA TRENINGU</h2>

              <div className="flex items-center gap-2 mb-4">
                <label className="text-xs uppercase" style={{ color: "var(--muted)" }}>Kart do zebrania:</label>
                <input autoComplete="one-time-code" type="number" min={1} value={practiceTarget} onChange={(e) => setPracticeTarget(parseInt(e.target.value, 10) || "")} style={{ width: 60 }} />
              </div>

              <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Kategorie</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {[{ slug: "wszystkie", label: "Wszystkie" }, ...CATEGORIES].map((c) => {
                  const active = selectedCategories.includes(c.slug);
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => toggleCategory(c.slug)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold"
                      style={{ background: active ? "var(--accent)" : "var(--surface2)", color: active ? "#1a1428" : "var(--muted)" }}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>

              <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 14 }}>
                {(() => {
                  const filterActive = !selectedCategories.includes("wszystkie") && selectedCategories.length > 0;
                  const nonReligijne = seasonalPool(effectivePool).filter((s) => !normCategories(s.categories).includes("religijne"));
                  const count = filterActive
                    ? seasonalPool(effectivePool, selectedCategories).filter((s) => normCategories(s.categories).some((c) => selectedCategories.includes(c))).length
                    : nonReligijne.length;
                  return filterActive
                    ? `${count} utworów pasuje do wybranych kategorii (z ${effectivePool.length} w całej bibliotece).`
                    : `Trenujesz z biblioteką ${count} utworów (bez kategorii Religijne — dodaj ją ręcznie, jeśli chcesz ją włączyć).`;
                })()}
              </p>

              <button onClick={startPractice} disabled={busy} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                ROZPOCZNIJ TRENING
              </button>
            </section>
          </div>
        )}

        {screen === "hitRushMenu" && (
          <div className="w-full flex flex-col items-center" style={{ maxWidth: 460, gap: 10 }}>
            <img src={glHitRush} alt="" style={{ height: 56, filter: "drop-shadow(0 0 14px rgba(42,245,152,0.5))" }} />
            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, color: "#2af598", marginTop: -10, marginBottom: -2 }}>HIT RUSH</p>

            <div
              className="w-full flex flex-col items-center justify-center text-center"
              style={{ aspectRatio: "1672 / 941", backgroundImage: `url(${hitrushMenuDesc})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", padding: "24% 13%", minHeight: 0 }}
            >
              <p style={{ fontSize: 13, color: "#e4defa", lineHeight: 1.5 }}>
                Zgadnij, czy grany utwór jest <span style={{ color: "#4fd6ff" }}>wcześniejszy</span> czy{" "}
                <span style={{ color: "#ff5fc9" }}>późniejszy</span> od karty referencyjnej.
              </p>
            </div>
            <button
              onClick={() => setShowHitRushFaq(true)}
              className="flex items-center gap-1.5"
              style={{ background: "none", border: "none", color: "var(--muted)", fontSize: 11, padding: 0, marginTop: -4 }}
            >
              <span
                style={{ width: 16, height: 16, borderRadius: "50%", border: "1px solid var(--muted)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, flexShrink: 0 }}
              >
                i
              </span>
              Jak grać?
            </button>

            {stats && (
              <div className="w-full grid grid-cols-2 gap-3">
                <div
                  className="flex flex-col items-center justify-center text-center"
                  style={{ aspectRatio: "1448 / 1086", backgroundImage: `url(${hitrushMenuBlue})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", padding: "32% 12%", minHeight: 0 }}
                >
                  <p style={{ fontSize: 9.5, color: "#9fd8ff", textTransform: "uppercase", letterSpacing: 0.3 }}>Twój rekord</p>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#bfeeff" }}>
                    {stats.hitRushBestScore || 0} <span style={{ fontSize: 11 }}>PKT</span>
                  </p>
                </div>
                <div
                  className="flex flex-col items-center justify-center text-center"
                  style={{ aspectRatio: "1448 / 1086", backgroundImage: `url(${hitrushMenuPink})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", padding: "32% 12%", minHeight: 0 }}
                >
                  <p style={{ fontSize: 9.5, color: "#ffb3ec", textTransform: "uppercase", letterSpacing: 0.3 }}>Najlepsze combo</p>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#ffd7f3" }}>🔥 {stats.hitRushBestCombo || 0}</p>
                </div>
              </div>
            )}

            <button
              onClick={startHitRush}
              className="w-full flex items-center justify-center font-bold"
              style={{ aspectRatio: "2172 / 724", backgroundImage: `url(${hitrushMenuStart})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", border: "none", color: "#fff", fontSize: 22, fontFamily: "'Bebas Neue', sans-serif" }}
            >
              ▶ START
            </button>
            <button
              onClick={() => {
                setScreen("hitRushLeaderboard");
                loadHitRushLeaderboard("weekly");
              }}
              className="w-full flex items-center justify-center font-bold"
              style={{ aspectRatio: "2172 / 724", backgroundImage: `url(${hitrushMenuGold})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", border: "none", color: "#ffd98a", fontSize: 15, marginBottom: -10 }}
            >
              🏆 Ranking Hit Rush
            </button>
            <button
              onClick={goHome}
              className="w-full flex items-center justify-center font-bold"
              style={{ aspectRatio: "2172 / 724", backgroundImage: `url(${hitrushMenuBlueThin})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", border: "none", color: "#bfeeff", fontSize: 15 }}
            >
              ← Wróć
            </button>
          </div>
        )}

        {screen === "hitRush" && hitRush && !hitRushResult && (
          <div className="w-full flex flex-col items-center gap-3">
            <div style={{ width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
              <iframe
                key={hitRush.currentCard.videoId}
                ref={hitRushIframeRef}
                title="hitrush-audio"
                width="280"
                height="158"
                src={`https://www.youtube.com/embed/${hitRush.currentCard.videoId}?enablejsapi=1&autoplay=1&mute=0&start=${hitRush.currentStartSeconds}&controls=0&modestbranding=1&rel=0&playsinline=1`}
                allow="autoplay; encrypted-media"
                style={{ border: "none" }}
                onLoad={unlockHitRushAudio}
              />
            </div>

            <div
              className="w-full rounded-xl flex items-center justify-around"
              style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 20px rgba(79,214,255,0.15)", padding: "10px 6px" }}
            >
              <div className="text-center">
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: hitRush.timeLeft <= 10 ? "var(--bad)" : "#fff", textShadow: hitRush.timeLeft <= 10 ? "0 0 14px rgba(232,97,93,0.7)" : "none" }}>
                  ⏱ {hitRush.timeLeft}s
                </p>
                <p style={{ fontSize: 9, color: "var(--muted)", textTransform: "uppercase" }}>Czas</p>
              </div>
              <div className="text-center">
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: "#2af598" }}>{hitRush.score}</p>
                <p style={{ fontSize: 9, color: "var(--muted)", textTransform: "uppercase" }}>Wynik</p>
              </div>
              <div className="text-center" style={{ minWidth: 74 }}>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "var(--gold)" }}>
                  🔥 {hitRush.combo % HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}/{HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO}
                </p>
                <div className="w-full rounded-full" style={{ height: 4, background: "#0d0a17", overflow: "hidden", marginTop: 2 }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${((hitRush.combo % HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO) / HIT_RUSH_CONFIG.TIME_BONUS_EVERY_COMBO) * 100}%`,
                      background: "linear-gradient(90deg,#ff5fc9,#f5c451)",
                    }}
                  />
                </div>
                <p style={{ fontSize: 9, color: "var(--muted)", textTransform: "uppercase" }}>Następny bonus +{nextHitRushTimeBonus(hitRush.combo).seconds}s</p>
              </div>
            </div>

            <div
              className="rounded-full"
              style={{
                padding: "4px 18px",
                border: `1.3px solid ${{ easy: "#4fd6ff", normal: "#a56bff", hard: "#ff5fc9", expert: "#f5c451", insane: "var(--bad)" }[difficultyLabel(hitRush.combo)]}`,
                color: { easy: "#4fd6ff", normal: "#a56bff", hard: "#ff5fc9", expert: "#f5c451", insane: "var(--bad)" }[difficultyLabel(hitRush.combo)],
                fontSize: 12,
                fontWeight: "bold",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              {{ easy: "Łatwo", normal: "Normalnie", hard: "Trudno", expert: "Ekspert", insane: "Szaleństwo" }[difficultyLabel(hitRush.combo)]}
            </div>

            <div
              className="w-full flex flex-col items-center justify-center text-center"
              style={{
                aspectRatio: "1448 / 1086",
                backgroundImage: `url(${hitrushFrameRef})`,
                backgroundSize: "100% 100%",
                backgroundRepeat: "no-repeat",
                padding: "17% 13%",
              }}
            >
              <p style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>Karta referencyjna</p>
              <p style={{ fontSize: 17, fontWeight: "bold", marginTop: 6, lineHeight: 1.2 }}>{hitRush.referenceCard.artist}</p>
              <p style={{ fontSize: 13, color: "var(--muted)" }}>{hitRush.referenceCard.title}</p>
              <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 38, background: "linear-gradient(90deg,#4fd6ff,#a56bff,#ff5fc9)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                {hitRush.referenceCard.year}
              </p>
            </div>

            <button
              onClick={replayHitRushAudio}
              className="flex items-center justify-center font-bold"
              style={{
                width: "62%",
                maxWidth: 240,
                aspectRatio: "2172 / 724",
                backgroundImage: `url(${hitrushMenuBlueThin})`,
                backgroundSize: "100% 100%",
                backgroundRepeat: "no-repeat",
                border: "none",
                color: "#bfeeff",
                fontSize: 14,
              }}
            >
              ▶ ODTWÓRZ
            </button>

            <div style={{ minHeight: 44, textAlign: "center" }}>
              {hitRush.feedback ? (
                <div style={{ animation: "scale-pop-in 0.25s ease" }}>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: hitRush.feedback.correct ? "var(--good)" : "var(--bad)" }}>
                    {hitRush.feedback.correct ? "✓ DOBRZE" : "✕ ŹLE"} — {hitRush.feedback.year}
                  </p>
                  {hitRush.feedback.correct ? (
                    <p style={{ fontSize: 13, color: "#2af598" }}>
                      +{hitRush.feedback.points} pkt{hitRush.feedback.timeBonus > 0 ? ` · +${hitRush.feedback.timeBonus}s COMBO ${hitRush.combo}!` : ""}
                    </p>
                  ) : (
                    <p style={{ fontSize: 13, color: "var(--bad)" }}>−{hitRush.feedback.timePenalty || HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY}s · combo od zera</p>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: 12, color: hitRush.answerReady ? "var(--good)" : "var(--muted)" }}>
                  {hitRush.answerReady ? "Możesz odpowiadać." : "Uruchamiam fragment… zegar czeka."}
                </p>
              )}
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => answerHitRush("earlier")}
                disabled={!!hitRush.feedback || !hitRush.answerReady}
                className="flex-1 flex items-center justify-center font-bold"
                style={{
                  aspectRatio: "1672 / 941",
                  backgroundImage: `url(${hitrushFrameBlue})`,
                  backgroundSize: "100% 100%",
                  backgroundRepeat: "no-repeat",
                  border: "none",
                  color: "#bfeeff",
                  fontSize: 16,
                  opacity: hitRush.feedback || !hitRush.answerReady ? 0.5 : 1,
                }}
              >
                ← WCZEŚNIEJ
              </button>
              <button
                onClick={() => answerHitRush("later")}
                disabled={!!hitRush.feedback || !hitRush.answerReady}
                className="flex-1 flex items-center justify-center font-bold"
                style={{
                  aspectRatio: "1672 / 941",
                  backgroundImage: `url(${hitrushFramePink})`,
                  backgroundSize: "100% 100%",
                  backgroundRepeat: "no-repeat",
                  border: "none",
                  color: "#ffd7f3",
                  fontSize: 16,
                  opacity: hitRush.feedback || !hitRush.answerReady ? 0.5 : 1,
                }}
              >
                PÓŹNIEJ →
              </button>
            </div>
          </div>
        )}

        {screen === "hitRush" && hitRushResult && (
          <div className="w-full flex flex-col items-center gap-4">
            <section className="w-full rounded-2xl p-6 text-center" style={{ background: "#0c0c1c", border: "1px solid rgba(42,245,152,0.4)", boxShadow: "0 0 30px rgba(42,245,152,0.25)" }}>
              <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: "#2af598" }}>HIT RUSH</p>
              <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 52 }}>{hitRushResult.score} pkt</p>
              {hitRushResult.isNewBest && <p style={{ color: "var(--gold)", fontWeight: "bold", marginTop: 4 }}>🏆 NOWY REKORD!</p>}
              {hitRushResult.rank && (
                <p style={{ color: "var(--muted)", marginTop: 4, textTransform: "uppercase" }}>
                  Ranga: <span style={{ color: "var(--gold)", fontWeight: "bold" }}>{hitRushResult.rank}</span>
                </p>
              )}
              <div className="flex justify-center gap-4 mt-3" style={{ fontSize: 13, color: "var(--muted)" }}>
                <span>✓ {hitRushResult.correct}</span>
                <span>✕ {hitRushResult.wrong}</span>
                <span>🔥 Best {hitRushResult.bestCombo}</span>
              </div>
              {hitRushResult.pending ? (
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>Zapisuję wynik…</p>
              ) : hitRushResult.guestNoSave ? (
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>Zaloguj się, żeby zapisywać wyniki i zdobywać nagrody.</p>
              ) : hitRushResult.saveError ? (
                <p style={{ fontSize: 12, color: "var(--bad)", marginTop: 10 }}>Nie udało się zapisać wyniku.</p>
              ) : (
                <div className="flex justify-center gap-4 mt-3">
                  {hitRushResult.xpGain > 0 && <span style={{ color: "#a56bff", fontSize: 13 }}>+{hitRushResult.xpGain} XP</span>}
                  {hitRushResult.hitcoinGain > 0 && <span style={{ color: "var(--gold)", fontSize: 13 }}>+{hitRushResult.hitcoinGain} HITCOIN</span>}
                </div>
              )}
            </section>
            <button onClick={startHitRush} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              ZAGRAJ PONOWNIE
            </button>
            <button
              onClick={() => {
                setScreen("hitRushLeaderboard");
                loadHitRushLeaderboard("weekly");
              }}
              className="w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.35)", color: "var(--gold)" }}
            >
              🏆 Zobacz ranking
            </button>
            <button onClick={goHome} className="w-full py-3 rounded-xl text-sm font-bold" style={{ background: "#0c0c1c", border: "1px solid rgba(42,245,152,0.35)", color: "#2af598" }}>
              ← Wróć
            </button>
          </div>
        )}

        {screen === "hitRushLeaderboard" && (
          <div className="w-full flex flex-col gap-4">
            <button onClick={() => setScreen("hitRushMenu")} className="self-start text-xs" style={{ color: "var(--gold)" }}>
              ← Wróć
            </button>
            <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 30px rgba(245,196,81,0.18)" }}>
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: "var(--gold)", marginBottom: 12 }}>🏆 RANKING HIT RUSH</h2>
              <div className="flex gap-2 mb-3">
                {[
                  ["daily", "Dzienny"],
                  ["weekly", "Tygodniowy"],
                  ["alltime", "Wszech czasów"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => loadHitRushLeaderboard(key)}
                    className="px-3 py-2 rounded-lg text-xs font-bold"
                    style={{
                      background: hitRushLeaderboardPeriod === key ? "var(--gold)" : "var(--surface2)",
                      color: hitRushLeaderboardPeriod === key ? "#3a2400" : "var(--muted)",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {hitRushLeaderboardPeriod === "weekly" && (
                <div style={{ display: "grid", gap: 5, marginBottom: 10 }}>
                  {WEEKLY_RANKING_REWARDS.map((reward) => (
                    <div key={reward.place} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 10, color: "var(--text)" }}>
                      <span>{reward.place === 1 ? "🥇" : reward.place === 2 ? "🥈" : "🥉"} {reward.place}. miejsce</span>
                      <strong>+{reward.xp} XP</strong>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "var(--gold)" }}>+{reward.hitcoin}<img src={iconHitcoin} alt="HITCOIN" style={{ width: 14, height: 14 }} /></span>
                    </div>
                  ))}
                  <span style={{ fontSize: 9, color: "var(--muted)" }}>Po zakończeniu tygodnia nagrodę odbierasz ręcznie.</span>
                </div>
              )}
              {hitRushLeaderboardPeriod === "daily" && <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 10 }}>Tylko dla rywalizacji — bez nagród.</p>}
              {hitRushLeaderboard === null ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Ładowanie…</p>
              ) : hitRushLeaderboard.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Brak jeszcze wyników w tym okresie.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {hitRushLeaderboard.map((entry, i) => (
                    <div key={entry.uid} className="flex items-center justify-between text-sm" style={{ padding: "6px 4px", borderBottom: "1px solid #1a1428" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 24, textAlign: "center" }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}</span>
                        <span style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, background: entry.avatarUrl ? `url(${entry.avatarUrl}) center/cover no-repeat` : "linear-gradient(135deg,#9a47ff,#32d8ff)", border: "1px solid rgba(255,255,255,.22)" }}>
                          {!entry.avatarUrl ? (entry.name || "G").slice(0, 1).toUpperCase() : null}
                        </span>
                        {entry.name}
                      </span>
                      <span style={{ color: "var(--gold)", fontWeight: "bold" }}>{entry.score} pkt</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {screen === "lobby" && room && (
          <div className="w-full flex flex-col gap-5">
            <button
              onClick={leaveRoom}
              className="self-start flex items-center gap-1 text-xs"
              style={{ color: "var(--accent)" }}
            >
              ← Wróć
            </button>

            <section className="w-full rounded-2xl p-5 flex flex-col items-center" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 26px rgba(79,214,255,0.18)" }}>
              <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase" }}>Kod pokoju</p>
              <div className="flex items-center gap-2">
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 44, letterSpacing: 4, color: "var(--accent)" }}>{roomId}</span>
                <button onClick={copyCode} style={{ color: "var(--muted)" }}>
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
              <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 4 }}>Prześlij ten kod znajomym, żeby dołączyli</p>
            </section>

            <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(165,107,255,0.4)", boxShadow: "0 0 26px rgba(165,107,255,0.18)" }}>
              <div className="flex items-center gap-2 mb-3">
                <Users size={16} color="#a56bff" />
                <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20 }}>GRACZE ({room.players.length})</h2>
              </div>
              <div className="flex flex-col gap-1">
                {room.players.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 text-sm">
                    <span>{p.name}</span>
                    {p.id === room.hostId && <span style={{ color: "#a56bff", fontSize: 10 }}>HOST</span>}
                    {p.id === playerId && <span style={{ color: "var(--muted)", fontSize: 10 }}>(Ty)</span>}
                    {p.authed && playerLevels[p.id] !== undefined && (
                      <span style={{ fontSize: 10, color: "#a56bff", background: "var(--surface2)", padding: "1px 6px", borderRadius: 8 }}>
                        lvl {levelFromXp(playerLevels[p.id]).level}
                      </span>
                    )}
                    {isHost && p.id !== playerId && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Wyrzucić gracza ${p.name} z pokoju?`)) kickPlayer(p.id);
                        }}
                        style={{ marginLeft: "auto", fontSize: 10, color: "var(--bad)", background: "none", border: "1px solid var(--bad)", borderRadius: 8, padding: "2px 7px" }}
                      >
                        Wyrzuć
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {isHost ? (
              <section className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 26px rgba(245,196,81,0.18)" }}>
                <div className="flex items-center gap-2 mb-4">
                  <label className="text-xs uppercase" style={{ color: "var(--muted)" }}>Kart do wygrania:</label>
                  <input autoComplete="one-time-code"
                    type="number"
                    min={1}
                    value={target}
                    onChange={(e) => {
                      const v = e.target.value;
                      setTarget(v === "" ? "" : parseInt(v, 10));
                    }}
                    style={{ width: 60 }}
                  />
                </div>

                <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8 }}>Kategorie</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {[{ slug: "wszystkie", label: "Wszystkie" }, ...CATEGORIES].map((c) => {
                    const active = selectedCategories.includes(c.slug);
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => toggleCategory(c.slug)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold"
                        style={{ background: active ? "var(--accent)" : "var(--surface2)", color: active ? "#1a1428" : "var(--muted)" }}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 6 }}>
                  {(() => {
                    const filterActive = !selectedCategories.includes("wszystkie") && selectedCategories.length > 0;
                    const nonReligijne = seasonalPool(effectivePool).filter((s) => !normCategories(s.categories).includes("religijne"));
                    const count = filterActive
                      ? seasonalPool(effectivePool, selectedCategories).filter((s) => normCategories(s.categories).some((c) => selectedCategories.includes(c))).length
                      : nonReligijne.length;
                    return filterActive
                      ? `${count} utworów pasuje do wybranych kategorii (z ${effectivePool.length} w całej bibliotece).`
                      : `Gracie z biblioteką ${count} utworów (bez kategorii Religijne — dodaj ją ręcznie, jeśli chcesz ją włączyć).`;
                  })()}
                </p>
                <button
                  onClick={beginGame}
                  disabled={busy || !target || room.players.length < 2}
                  className="w-full mt-4 py-3 rounded-xl text-lg font-bold flex items-center justify-center gap-2 btn-grad pulse-cta"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  ROZPOCZNIJ GRĘ <ChevronRight size={20} />
                </button>
                {!target && <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 6, textAlign: "center" }}>Podaj liczbę kart do wygrania</p>}
                {target && room.players.length < 2 && (
                  <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 6, textAlign: "center" }}>
                    Potrzeba minimum 2 graczy — do gry solo użyj Treningu na ekranie głównym.
                  </p>
                )}
              </section>
            ) : (
              <p style={{ color: "var(--muted)", fontSize: 13, textAlign: "center" }}>Czekasz, aż {room.players.find((p) => p.id === room.hostId)?.name} rozpocznie grę…</p>
            )}
          </div>
        )}

        {screen === "opener" && room && room.openerCard && (
          <div className="w-full flex flex-col items-center gap-6">
            {openerPhase === "countdown" ? (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "var(--bg)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 60,
                }}
              >
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: "var(--muted)", marginBottom: 16, letterSpacing: 2 }}>
                  KTO ZACZYNA?
                </p>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 160, color: "var(--accent)", lineHeight: 1 }}>
                  {openerCountdownNum}
                </p>
              </div>
            ) : (
              <>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, textAlign: "center" }}>KTO ZACZYNA?</p>
                <div className="w-full rounded-2xl p-5 flex flex-col items-center" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 26px rgba(79,214,255,0.18)" }}>
                  <Vinyl spinning={isPlaying} revealed={!!room.openerWinnerId} progress={playElapsed / PLAY_CAP_SECONDS} />
                  <div style={{ width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
                    <iframe
                      key={"opener-" + room.openerCard.id}
                      ref={iframeRef}
                      title="opener-player"
                      width="280"
                      height="158"
                      src={`https://www.youtube.com/embed/${room.openerCard.videoId}?enablejsapi=1&autoplay=1&mute=1&start=${room.openerStartSeconds}&controls=0&modestbranding=1&rel=0`}
                      allow="autoplay; encrypted-media"
                      style={{ border: "none" }}
                    />
                  </div>
                  {!isPlaying && (
                    <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 10, textAlign: "center" }}>
                      Wideo już gra wyciszone — kliknij, żeby usłyszeć dźwięk
                    </p>
                  )}
                  <button
                    onClick={togglePlay}
                    className="mt-2 flex items-center gap-2 px-8 py-3 rounded-full text-base font-bold"
                    style={{ background: "var(--accent)", color: "#1a1428" }}
                  >
                    <Play size={20} />
                    {isPlaying ? `Gra… (${Math.ceil(PLAY_CAP_SECONDS - playElapsed)}s)` : "🔊 Włącz dźwięk"}
                  </button>
                </div>

                {room.openerWinnerId ? (
                  <div className="w-full flex flex-col items-center gap-2">
                    <p style={{ color: "var(--good)", fontSize: 18, fontWeight: "bold", textAlign: "center" }}>
                      {room.players.find((p) => p.id === room.openerWinnerId)?.name} zgadł(a) pierwszy(a) i zaczyna! <span style={{ color: "var(--accent)" }}>+1 token</span>
                    </p>
                    <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 44, color: "var(--accent)" }}>
                      {openerRevealCountdown ?? 5}
                    </p>
                  </div>
                ) : (
                  <>
                    <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase" }}>Kto pierwszy zaznaczy poprawną odpowiedź, zaczyna grę</p>
                    <div className="w-full grid grid-cols-1 gap-2">
                      {room.openerOptions.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setOpenerLockedOut(true);
                            answerOpener(i);
                          }}
                          disabled={openerLockedOut}
                          className="w-full py-3 rounded-xl text-sm font-bold text-left px-4"
                          style={{
                            background: openerLockedOut ? "#1a1428" : "#0c0c1c",
                            color: openerLockedOut ? "var(--muted)" : "var(--text)",
                            border: `1px solid ${openerLockedOut ? "#33294f" : "rgba(79,214,255,0.35)"}`,
                          }}
                        >
                          {opt.artist} — {opt.title}
                        </button>
                      ))}
                    </div>
                    {openerLockedOut && <p style={{ color: "var(--muted)", fontSize: 11 }}>Odpowiedziałeś(aś) — czekaj na wynik…</p>}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {(screen === "playing" || screen === "voting" || screen === "roundResult") && room && room.currentCard && (
          <div className="w-full flex flex-col items-center gap-6">
            <div className="w-full rounded-2xl p-5 flex flex-col items-center" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 26px rgba(79,214,255,0.18)" }}>
              <p style={{ color: "var(--accent)", fontSize: 12, textTransform: "uppercase", letterSpacing: 2 }}>Tura gracza</p>
              <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 30 }}>
                {isMyTurn ? "Twoja kolej!" : turnPlayerName}
              </p>

              {screen === "playing" && (
                <p style={{ color: decisionLeft <= 10 ? "var(--bad)" : "var(--muted)", fontSize: 13, fontWeight: "bold" }}>
                  ⏱ {decisionLeft}s na decyzję
                </p>
              )}

              <Vinyl spinning={isPlaying} revealed={screen === "roundResult"} progress={playElapsed / PLAY_CAP_SECONDS} />

              <div style={{ width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
                <iframe
                  key={room.currentCard.id}
                  ref={iframeRef}
                  title="player"
                  width="280"
                  height="158"
                  src={`https://www.youtube.com/embed/${room.currentCard.videoId}?enablejsapi=1&autoplay=1&mute=1&start=${room.startSeconds}&controls=0&modestbranding=1&rel=0`}
                  allow="autoplay; encrypted-media"
                  style={{ border: "none" }}
                />
              </div>

              <button onClick={togglePlay} className="mt-4 flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold" style={{ background: "var(--accent)", color: "#1a1428" }}>
                <Play size={16} />
                {isPlaying ? `Gra… (${Math.ceil(PLAY_CAP_SECONDS - playElapsed)}s)` : playElapsed >= PLAY_CAP_SECONDS ? "Odtwórz ponownie" : "Odtwórz dźwięk"}
              </button>
            </div>

            {screen === "playing" && isMyTurn && !room.practiceMode && (
              <div className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(165,107,255,0.4)", boxShadow: "0 0 22px rgba(165,107,255,0.15)" }}>
                <div className="flex items-center justify-between mb-2">
                  <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase" }}>Zgadnij wykonawcę i tytuł (opcjonalnie, +1 token)</p>
                  <span style={{ color: "var(--accent)", fontSize: 12, fontWeight: "bold", display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <img src={iconToken} alt="" style={{ height: 14 }} /> {room.tokens?.[playerId] || 0}
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <input autoComplete="off" type="text" value={guessArtist} onChange={(e) => setGuessArtist(e.target.value)} placeholder="Wykonawca" className="flex-1" style={{ minWidth: 120 }} />
                  <input autoComplete="off" type="text" value={guessTitle} onChange={(e) => setGuessTitle(e.target.value)} placeholder="Tytuł" className="flex-1" style={{ minWidth: 120 }} />
                </div>
                <p style={{ color: "var(--muted)", fontSize: 10, marginTop: 4 }}>
                  Inni gracze zagłosują, czy Twoja odpowiedź się liczy — zostaw puste, jeśli nie zgadujesz.
                </p>

                <div className="flex gap-2 mt-3 flex-wrap">
                  <button
                    onClick={swapSong}
                    disabled={busy || (room.tokens?.[playerId] || 0) < SWAP_SONG_TOKENS}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: (room.tokens?.[playerId] || 0) < SWAP_SONG_TOKENS ? "#33294f" : "var(--surface2)",
                      color: (room.tokens?.[playerId] || 0) < SWAP_SONG_TOKENS ? "var(--muted)" : "var(--text)",
                      border: "1px solid #33294f",
                    }}
                  >
                    🔁 Wymień piosenkę ({SWAP_SONG_TOKENS} <img src={iconToken} alt="" style={{ height: 12, display: "inline", verticalAlign: "middle" }} />)
                  </button>
                  <button
                    onClick={buyCard}
                    disabled={busy || (room.tokens?.[playerId] || 0) < BUY_CARD_TOKENS}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: (room.tokens?.[playerId] || 0) < BUY_CARD_TOKENS ? "#33294f" : "var(--good)",
                      color: (room.tokens?.[playerId] || 0) < BUY_CARD_TOKENS ? "var(--muted)" : "#0d1f1a",
                    }}
                  >
                    🎁 Kup kartę w ciemno ({BUY_CARD_TOKENS} <img src={iconToken} alt="" style={{ height: 12, display: "inline", verticalAlign: "middle" }} />)
                  </button>
                </div>
              </div>
            )}

            {screen === "playing" && isMyTurn && (
              <div className="w-full">
                <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", marginBottom: 10 }}>Gdzie umieszczasz tę piosenkę?</p>
                <div className="flex flex-wrap items-center gap-2">
                  <SlotButton index={0} chosen={chosenSlot} onPick={setChosenSlot} label="najstarsza" />
                  {turnTimeline.map((c, i) => (
                    <React.Fragment key={c.id}>
                      <TimelineCard year={c.year} title={c.title} artist={c.artist} onHold={setHeldCard} onRelease={clearHeldCard} />
                      <SlotButton index={i + 1} chosen={chosenSlot} onPick={setChosenSlot} label="tutaj" />
                    </React.Fragment>
                  ))}
                </div>
                <button
                  onClick={confirmPlacement}
                  disabled={chosenSlot === null || busy}
                  className={`w-full mt-5 py-3 rounded-xl text-lg font-bold ${chosenSlot !== null ? "btn-grad" : ""}`}
                  style={{
                    background: chosenSlot === null ? "#232f4d" : undefined,
                    color: chosenSlot === null ? "var(--muted)" : undefined,
                    fontFamily: "'Bebas Neue', sans-serif",
                  }}
                >
                  ZATWIERDŹ MIEJSCE
                </button>
              </div>
            )}

            {screen === "playing" && !isMyTurn && (
              <div className="w-full">
                <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", marginBottom: 10, textAlign: "center" }}>
                  Oś czasu gracza {displayedPlayerName} <span style={{ fontSize: 10 }}>(kliknij gracza poniżej, żeby zmienić)</span>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {viewedTimeline.map((c) => (
                    <TimelineCard key={c.id} year={c.year} title={c.title} artist={c.artist} onHold={setHeldCard} onRelease={clearHeldCard} />
                  ))}
                </div>
              </div>
            )}

            {screen === "voting" && room.pendingGuess && (
              <div className="w-full rounded-2xl p-5" style={{ background: "#0c0c1c", border: "1px solid rgba(255,95,201,0.4)", boxShadow: "0 0 26px rgba(255,95,201,0.18)" }}>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, textAlign: "center", marginBottom: 10 }}>
                  {isMyTurn ? "Czekasz na głosy…" : `Czy ${turnPlayerName} zgadł(a) poprawnie?`}
                </p>
                <div className="rounded-lg p-3 mb-2" style={{ background: "var(--surface2)" }}>
                  <p style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase" }}>Prawidłowa odpowiedź</p>
                  <p style={{ fontSize: 15 }}>{room.lastResult.card.artist} — „{room.lastResult.card.title}"</p>
                </div>
                <div className="rounded-lg p-3 mb-3" style={{ background: "var(--surface2)" }}>
                  <p style={{ fontSize: 10, color: "var(--accent)", textTransform: "uppercase" }}>Odpowiedź gracza</p>
                  <p style={{ fontSize: 15 }}>{room.pendingGuess.artist || "—"} — „{room.pendingGuess.title || "—"}"</p>
                </div>
                <p style={{ color: "var(--muted)", fontSize: 11, textAlign: "center", marginBottom: 4 }}>
                  Potrzeba {room.requiredApprovals} głos{room.requiredApprovals === 1 ? "u" : "ów"} na TAK
                  {" · "}oddano {Object.keys(room.votes || {}).length}/{room.players.length - 1}
                </p>
                {votingCountdown !== null && (
                  <p style={{ color: votingCountdown <= 5 ? "var(--bad)" : "var(--muted)", fontSize: 11, textAlign: "center", marginBottom: 10 }}>
                    ⏱ {votingCountdown}s (brak głosu = TAK)
                  </p>
                )}
                {!isMyTurn && (room.votes?.[playerId] === undefined ? (
                  <div className="flex gap-3">
                    <button onClick={() => castVote(true)} disabled={busy} className="flex-1 py-3 rounded-xl text-sm font-bold" style={{ background: "var(--good)", color: "#0d1f1a" }}>
                      ✓ TAK, zalicza się
                    </button>
                    <button onClick={() => castVote(false)} disabled={busy} className="flex-1 py-3 rounded-xl text-sm font-bold" style={{ background: "var(--bad)", color: "#2a1414" }}>
                      ✗ NIE
                    </button>
                  </div>
                ) : (
                  <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 12 }}>Twój głos: {room.votes[playerId] ? "TAK" : "NIE"}</p>
                ))}
              </div>
            )}

            {screen === "roundResult" && room.lastResult && (() => {
              const ownerId = room.currentPlayerId;
              const ownerName = room.players.find((p) => p.id === ownerId)?.name || "Gracz";
              const r = room.lastResult;

              const resultBox = (isCorrect, delayS) => (
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    background: isCorrect ? "rgba(42,245,152,0.15)" : "rgba(255,56,104,0.15)",
                    border: `2px solid ${isCorrect ? "var(--good)" : "var(--bad)"}`,
                    boxShadow: `0 0 18px -3px ${isCorrect ? "var(--good)" : "var(--bad)"}`,
                    animation: `scale-pop-in 0.4s ease ${delayS}s both`,
                  }}
                >
                  {isCorrect ? <Check size={28} color="var(--good)" strokeWidth={3.5} /> : <X size={28} color="var(--bad)" strokeWidth={3.5} />}
                </div>
              );

              const resultRow = (label, isCorrect, delayS) => (
                <div
                  className="w-full flex items-center justify-between rounded-xl px-4 py-2.5"
                  style={{ background: "var(--surface2)", animation: `slide-fade-in 0.4s ease ${delayS - 0.1}s both` }}
                >
                  <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 0.5 }}>{label}</span>
                  {resultBox(isCorrect, delayS)}
                </div>
              );

              const ownerTimeline = [...(room.timelines[ownerId] || [])].sort((a, b) => a.year - b.year);
              const hasGhost = !r.timedOut && !r.correct && r.chosenSlot !== undefined && r.chosenSlot !== null;
              const displayCards = hasGhost
                ? (() => {
                    const withGhost = [...ownerTimeline];
                    withGhost.splice(r.chosenSlot, 0, { ...r.card, __ghost: true });
                    return withGhost;
                  })()
                : ownerTimeline;

              return (
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(5,8,16,0.92)",
                    backdropFilter: "blur(4px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 97,
                    padding: 16,
                    overflowY: "auto",
                  }}
                >
                  <div className="w-full flex flex-col items-center gap-2.5" style={{ maxWidth: 380 }}>
                    <p
                      style={{
                        fontFamily: "'Bebas Neue', sans-serif",
                        fontSize: 44,
                        fontWeight: "bold",
                        textAlign: "center",
                        letterSpacing: 1,
                        color: "var(--text)",
                        textShadow: "0 0 20px rgba(0,230,195,0.45)",
                        animation: "slide-fade-in 0.45s ease both",
                        lineHeight: 1,
                      }}
                    >
                      {ownerName}
                    </p>

                    {r.bought ? (
                      resultRow("🎁 KUPIONA KARTA", true, 0.2)
                    ) : r.timedOut ? (
                      resultRow("OŚ CZASU", false, 0.2)
                    ) : (
                      <>
                        {resultRow("OŚ CZASU", r.correct, 0.2)}
                        {r.tokenAwarded !== undefined && resultRow("TYTUŁ I WYKONAWCA", r.tokenAwarded, 0.35)}
                      </>
                    )}

                    <div
                      className="rounded-2xl p-6 text-center"
                      style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 30px rgba(245,196,81,0.25)", minWidth: 220, marginTop: 8, animation: "scale-pop-in 0.5s ease 0.5s both" }}
                    >
                      <p style={{ fontSize: 13, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{r.card.artist}</p>
                      <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 56, color: "var(--accent)", lineHeight: 1 }}>{r.card.year}</p>
                      <p style={{ fontSize: 15, marginTop: 8 }}>„{r.card.title}"</p>
                    </div>

                    {!r.timedOut && displayCards.length > 0 && (
                      <div className="w-full" style={{ animation: "slide-fade-in 0.5s ease 0.65s both" }}>
                        <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", marginBottom: 8, textAlign: "center" }}>
                          Oś czasu gracza {ownerName}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {displayCards.map((c, i) => {
                            const isPlacedCard = !c.__ghost && r.correct && c.videoId === r.card.videoId && c.year === r.card.year;
                            const highlight = c.__ghost ? "var(--bad)" : isPlacedCard ? "var(--good)" : null;
                            return <TimelineCard key={c.__ghost ? "ghost" : c.id || i} year={c.year} title={c.title} artist={c.artist} highlight={highlight} />;
                          })}
                        </div>
                      </div>
                    )}

                    <p style={{ color: "var(--muted)", fontSize: 13 }}>Kolejny gracz za {advanceCountdown ?? 5}…</p>
                  </div>
                </div>
              );
            })()}

            <div className="w-full flex flex-wrap gap-2 justify-center">
              {room.players.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setViewedPlayerId(p.id)}
                  className="px-3 py-1 rounded-full text-xs"
                  style={{
                    background: displayedPlayerId === p.id ? "var(--accent)" : "var(--surface2)",
                    color: displayedPlayerId === p.id ? "#1a1428" : "var(--muted)",
                    border: p.id === room.currentPlayerId ? "1px solid var(--accent)" : "1px solid transparent",
                    cursor: "pointer",
                  }}
                >
                  {p.name}: {(room.timelines[p.id] || []).length}/{room.target} ·{" "}
                  <img src={iconToken} alt="" style={{ height: 11, display: "inline", verticalAlign: "middle" }} />
                  {room.tokens?.[p.id] || 0}
                  {p.authed && playerLevels[p.id] !== undefined && ` · lvl ${levelFromXp(playerLevels[p.id]).level}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === "gameover" && room && room.winnerIds && room.winnerIds.length > 0 && (
          <div className="w-full flex flex-col items-center gap-5 text-center">
            {showConfetti && <Confetti />}
            <Trophy size={48} color="var(--accent)" />
            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 34 }}>
              {room.winnerIds.length > 1
                ? `REMIS: ${room.winnerIds.map((id) => room.players.find((p) => p.id === id)?.name).join(" i ")}!`
                : `${room.players.find((p) => p.id === room.winnerIds[0])?.name} WYGRYWA!`}
            </p>
            {room.winnerIds.map((id) => (
              <p key={id} style={{ color: "var(--muted)", fontSize: 13 }}>
                {room.winnerIds.length > 1 && <strong style={{ color: "var(--text)" }}>{room.players.find((p) => p.id === id)?.name}: </strong>}
                Oś czasu: {(room.timelines[id] || []).map((c) => c.year).sort((a, b) => a - b).join(" → ")}
              </p>
            ))}

            {room.players.length >= 3 && (() => {
              const winnerSet = new Set(room.winnerIds);
              const rest = computeFinalStandings(room).filter((p) => !winnerSet.has(p.id));
              if (rest.length === 0) return null;
              return (
                <div className="w-full flex flex-col gap-2" style={{ maxWidth: 320 }}>
                  {rest[0] && (
                    <div className="flex items-center justify-between rounded-xl px-4 py-2" style={{ background: "var(--surface2)", border: "1px solid #c0c0c0" }}>
                      <span className="flex items-center gap-2">
                        <img src={ach2Miejsce} alt="" style={{ height: 22 }} /> 2. miejsce — {rest[0].name}
                      </span>
                      <span style={{ color: "var(--muted)", fontSize: 12 }}>{(room.timelines[rest[0].id] || []).length} kart</span>
                    </div>
                  )}
                  {rest[1] && (
                    <div className="flex items-center justify-between rounded-xl px-4 py-2" style={{ background: "var(--surface2)", border: "1px solid var(--gold)" }}>
                      <span className="flex items-center gap-2">
                        <img src={ach3Miejsce} alt="" style={{ height: 22 }} /> 3. miejsce — {rest[1].name}
                      </span>
                      <span style={{ color: "var(--muted)", fontSize: 12 }}>{(room.timelines[rest[1].id] || []).length} kart</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {(() => {
              // najszybszy gracz — najniższy średni czas decyzji
              const avgTimes = Object.entries(room.decisionTimes || {})
                .filter(([, times]) => times.length > 0)
                .map(([id, times]) => ({ id, avg: times.reduce((a, b) => a + b, 0) / times.length }));
              const fastest = avgTimes.length ? avgTimes.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;

              // najdłuższa seria trafień w tej rozgrywce
              const streakEntries = Object.entries(room.gameBestStreaks || {}).filter(([, s]) => s > 0);
              const bestStreak = streakEntries.length ? streakEntries.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;

              if (!fastest && !bestStreak) return null;

              return (
                <div className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(79,214,255,0.4)", boxShadow: "0 0 22px rgba(79,214,255,0.15)" }}>
                  <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Podsumowanie gry</p>
                  <div className="flex gap-3 flex-wrap justify-center">
                    {fastest && (
                      <StatBox
                        label={
                          <span className="flex items-center gap-1">
                            <img src={achNajszybszy} alt="" style={{ height: 12 }} /> Najszybszy gracz
                          </span>
                        }
                        value={`${room.players.find((p) => p.id === fastest.id)?.name} (${(fastest.avg / 1000).toFixed(1)}s)`}
                      />
                    )}
                    {bestStreak && (
                      <StatBox
                        label={
                          <span className="flex items-center gap-1">
                            <img src={achSeria} alt="" style={{ height: 12 }} /> Najdłuższa seria
                          </span>
                        }
                        value={`${room.players.find((p) => p.id === bestStreak[0])?.name}: ${bestStreak[1]} z rzędu`}
                      />
                    )}
                  </div>
                </div>
              );
            })()}

            {user && !room.practiceMode && (() => {
              const fallbackXp = computeGameEndXp(room, playerId);
              const items = gameEndReveal?.xpItems?.length ? gameEndReveal.xpItems : fallbackXp.items;
              const total = items.reduce((sum, item) => sum + item.amount, 0);
              if (!items.length) return null;
              return (
                <div className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(165,107,255,0.4)", boxShadow: "0 0 22px rgba(165,107,255,0.15)" }}>
                  <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>⭐ Zdobyte XP</p>
                  <div className="flex flex-col gap-1 text-left">
                    {items.map((it, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span>{it.label}</span>
                        <span style={{ color: it.amount >= 0 ? "var(--good)" : "var(--bad)" }}>
                          {it.amount >= 0 ? "+" : ""}
                          {it.amount} XP
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between text-sm mt-1 pt-1" style={{ borderTop: "1px solid #33294f", fontWeight: "bold" }}>
                      <span>Razem</span>
                      <span style={{ color: "var(--accent)" }}>
                        {total >= 0 ? "+" : ""}
                        {total} XP
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {user && !room.practiceMode && gameEndReveal && (gameEndReveal.hitcoinTotal > 0 || gameEndReveal.card) && (
              <div className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(245,196,81,0.4)", boxShadow: "0 0 22px rgba(245,196,81,0.18)" }}>
                <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)", marginBottom: 8, display: "flex", alignItems: "center", gap: 5 }}>
                  <img src={iconHitcoin} alt="" style={{ height: 14 }} /> Zdobyty HITCOIN
                </p>
                <div className="flex flex-col gap-1 text-left mb-3">
                  {gameEndReveal.hitcoinItems.map((it, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span>{it.label}</span>
                      <span style={{ color: "var(--gold)", display: "flex", alignItems: "center", gap: 4 }}>
                        +{it.amount} <img src={iconHitcoin} alt="" style={{ height: 13 }} />
                      </span>
                    </div>
                  ))}
                  {gameEndReveal.hitcoinItems.length > 1 && (
                    <div className="flex items-center justify-between text-sm mt-1 pt-1" style={{ borderTop: "1px solid #33294f", fontWeight: "bold" }}>
                      <span>Razem</span>
                      <span style={{ color: "var(--gold)", display: "flex", alignItems: "center", gap: 4 }}>
                        +{gameEndReveal.hitcoinTotal} <img src={iconHitcoin} alt="" style={{ height: 13 }} />
                      </span>
                    </div>
                  )}
                </div>
                {gameEndReveal.card && (
                  <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: "var(--surface2)" }}>
                    <CollectibleCard song={gameEndReveal.card.song} size={64} onClick={() => setZoomedCard(gameEndReveal.card.song)} />
                    <div className="text-left flex-1">
                      <p style={{ fontSize: 13, fontWeight: "bold" }}>{gameEndReveal.card.song.artist} — {gameEndReveal.card.song.title}</p>
                      <p style={{ fontSize: 11, color: RARITY_INFO[effectiveRarity(gameEndReveal.card.song)].color }}>
                        {RARITY_INFO[effectiveRarity(gameEndReveal.card.song)].label}
                        {gameEndReveal.card.isDuplicate && <span style={{ color: "var(--muted)" }}> · masz już tę kartę</span>}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {room.playedCards && room.playedCards.length > 0 && (
              <div className="w-full rounded-2xl p-4" style={{ background: "#0c0c1c", border: "1px solid rgba(255,95,201,0.4)", boxShadow: "0 0 22px rgba(255,95,201,0.15)" }}>
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--muted)" }}>
                    🎵 {showOnlyMyPlaylist ? "Twoja playlista" : "Playlista wieczoru"} (
                    {showOnlyMyPlaylist ? room.playedCards.filter((c) => c.playerId === playerId).length : room.playedCards.length})
                  </p>
                  <button
                    onClick={() => setShowOnlyMyPlaylist((v) => !v)}
                    className="px-3 py-1 rounded-full text-xs font-bold"
                    style={{ background: "var(--surface2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
                  >
                    {showOnlyMyPlaylist ? "Pokaż wszystkich" : "Pokaż tylko moje"}
                  </button>
                </div>
                <div className="flex flex-col gap-1 text-left" style={{ maxHeight: 240, overflowY: "auto" }}>
                  {(showOnlyMyPlaylist ? room.playedCards.filter((c) => c.playerId === playerId) : room.playedCards).map((c, i) => {
                    const guessColor = showOnlyMyPlaylist
                      ? c.guessedCorrect === true
                        ? "rgba(42,245,152,0.18)"
                        : c.guessedCorrect === false
                        ? "rgba(255,56,104,0.18)"
                        : "var(--surface2)"
                      : "var(--surface2)";
                    return (
                      <a
                        key={i}
                        href={`https://www.youtube.com/watch?v=${c.videoId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between px-2 py-1.5 rounded"
                        style={{ background: guessColor, textDecoration: "none", color: "var(--text)" }}
                      >
                        <span style={{ fontSize: 12 }}>
                          {c.correct ? "✓" : "✗"} {c.artist} — {c.title}
                        </span>
                        <span style={{ fontSize: 11, color: "var(--accent)" }}>{c.year}</span>
                      </a>
                    );
                  })}
                </div>
                {showOnlyMyPlaylist && (
                  <p style={{ fontSize: 10, color: "var(--muted)", marginTop: 8 }}>
                    🟢 odgadnięty wykonawca/tytuł · 🔴 nieodgadnięty · szare = nie próbowano zgadywać
                  </p>
                )}
              </div>
            )}

            {isHost && !room.dailyPlaylistMode && !room.tournamentMode && (
              <button onClick={playAgain} className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold" style={{ background: "var(--accent)", color: "#1a1428" }}>
                <RotateCcw size={16} /> ZAGRAJ PONOWNIE
              </button>
            )}
            {room.dailyPlaylistMode && (
              <button
                onClick={() => {
                  leaveRoom();
                  openDailyPlaylistHub();
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold"
                style={{ background: "var(--accent)", color: "#1a1428" }}
              >
                🎶 Wróć do rankingów Playlisty dnia
              </button>
            )}
            {room.tournamentMode && (
              <button
                onClick={() => {
                  leaveRoom();
                  openTournamentHub();
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold"
                style={{ background: "var(--accent)", color: "#1a1428" }}
              >
                🏆 Wróć do turnieju
              </button>
            )}
            <button onClick={leaveRoom} className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold" style={{ background: "#0c0c1c", border: "1px solid var(--muted)", color: "var(--muted)" }}>
              <LogOut size={16} /> Opuść pokój
            </button>
          </div>
        )}

        {!["playing", "voting", "roundResult", "hitRush"].includes(screen) && (
          <div className="hs-bottom-nav">
            <button className={`hs-nav-item${screen === "home" && !showStats && !showAchievements && !showLeaderboard && !showAdminPanel ? " active" : ""}`} onClick={goHome}>
              <img src={glGraj} alt="" />
              <span>GRAJ</span>
            </button>
            <button className={`hs-nav-item${screen === "album" ? " active" : ""}`} onClick={openAlbum}>
              <img src={glKolekcja} alt="" />
              <span>KOLEKCJA</span>
            </button>
            <button className={`hs-nav-item${showAchievements ? " active" : ""}`} onClick={() => { setScreen("home"); setShowAchievements(true); }}>
              <img src={glPrezent} alt="" />
              <span>NAGRODY</span>
            </button>
            <button className={`hs-nav-item${screen === "packShop" ? " active" : ""}`} onClick={() => setScreen("packShop")}>
              <img src={glKoszyk} alt="" />
              <span>SKLEP</span>
            </button>
            <button className={`hs-nav-item${showStats ? " active" : ""}`} onClick={() => { setScreen("home"); openStats(); }}>
              <img src={glOsoba} alt="" />
              <span>PROFIL</span>
            </button>
          </div>
        )}
      </div>

      {zoomedCard && (
        <div
          onClick={() => setZoomedCard(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 110,
            padding: 24,
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ animation: "scale-pop-in 0.3s ease" }}>
            <CollectibleCard song={zoomedCard} size={Math.min(340, window.innerWidth * 0.8)} />
          </div>
        </div>
      )}

      {showDailyWheel && (
        useMobileSessionViews ? (
          <MobileDailyRewardModal
            claimed={stats?.lastDailyHitcoinDate === currentDayKey()}
            spinning={dailyWheelSpinning}
            busy={dailyWheelBusy}
            result={dailyWheelResult}
            rewards={DAILY_REWARD_SEGMENTS}
            wheel={<DailyWheel rotation={dailyWheelRotation} spinning={dailyWheelSpinning} />}
            onClaim={handleSpinDailyWheel}
            onClose={() => {
              if (dailyWheelSpinning) return;
              setShowDailyWheel(false);
              setDailyWheelResult(null);
            }}
          />
        ) : (
          <div
            onClick={() => {
              if (!dailyWheelSpinning) {
                setShowDailyWheel(false);
                setDailyWheelResult(null);
              }
            }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 120,
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="rounded-2xl p-6 flex flex-col items-center gap-5"
              style={{
                background: "#0c0c1c",
                border: "1px solid rgba(245,196,81,0.5)",
                boxShadow: "0 0 50px rgba(245,196,81,0.35)",
                maxWidth: 340,
                width: "100%",
                animation: "scale-pop-in 0.3s ease",
              }}
            >
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: "var(--gold)", textAlign: "center" }}>
                🎡 NAGRODA DNIA
              </h2>
              <DailyWheel rotation={dailyWheelRotation} spinning={dailyWheelSpinning} />
              {dailyWheelResult ? (
                <div style={{ textAlign: "center", animation: "scale-pop-in 0.4s ease" }}>
                  <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>Wygrałeś:</p>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: "var(--gold)", textShadow: "0 0 16px rgba(245,196,81,0.6)" }}>
                    {dailyWheelResult.label}
                  </p>
                  {dailyWheelResult.sublabel && <p style={{ fontSize: 12, color: "var(--muted)" }}>{dailyWheelResult.sublabel}</p>}
                  {dailyWheelResult.song && (
                    <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                      {dailyWheelResult.song.artist} – {dailyWheelResult.song.title}
                    </p>
                  )}
                  <button
                    onClick={() => {
                      setShowDailyWheel(false);
                      setDailyWheelResult(null);
                    }}
                    className="mt-4 px-6 py-2.5 rounded-xl text-sm font-bold btn-grad"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    Super!
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSpinDailyWheel}
                  disabled={dailyWheelBusy || dailyWheelSpinning}
                  className="px-8 py-3 rounded-xl text-base font-bold btn-grad"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", opacity: dailyWheelSpinning ? 0.7 : 1 }}
                >
                  {dailyWheelSpinning ? "Losowanie..." : "ZAKRĘĆ!"}
                </button>
              )}
            </div>
          </div>
        )
      )}

      {showHitRushFaq && (
        <div
          onClick={() => setShowHitRushFaq(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 120, padding: 20 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl p-6"
            style={{ background: "#0c0c1c", border: "1px solid rgba(42,245,152,0.4)", boxShadow: "0 0 30px rgba(42,245,152,0.25)", maxWidth: 380, width: "100%", maxHeight: "80vh", overflowY: "auto", animation: "scale-pop-in 0.25s ease" }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#2af598" }}>Jak grać w HIT RUSH?</h2>
              <button onClick={() => setShowHitRushFaq(false)} style={{ background: "none", border: "none", color: "var(--muted)", fontSize: 20, lineHeight: 1 }}>
                ✕
              </button>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 12, lineHeight: 1.5 }}>
              HIT RUSH to szybki tryb solo, w którym liczy się wiedza, refleks i seria poprawnych odpowiedzi.
            </p>
            <div className="flex flex-col gap-2.5" style={{ fontSize: 13, lineHeight: 1.4 }}>
              <p>🎵 Posłuchaj aktualnie granego utworu.</p>
              <p>⏪ Zdecyduj, czy został wydany wcześniej, czy później niż karta referencyjna.</p>
              <p>🔄 Po każdej odpowiedzi aktualny utwór staje się nową kartą referencyjną.</p>
              <p>🔥 Poprawne odpowiedzi budują combo i zwiększają zdobywane punkty.</p>
              <p>📈 Im większe combo, tym trudniejsze porównania — różnica między latami będzie coraz mniejsza.</p>
              <p>⏱️ Masz {HIT_RUSH_CONFIG.ROUND_SECONDS} sekund aktywnej gry. Zegar zatrzymuje się, gdy fragment jeszcze się uruchamia i podczas krótkiego wyniku odpowiedzi.</p>
              <p>⚡ Bonus czasu za serię: combo 5 = +7s, combo 10 = +8s, combo 15 i każde kolejne 5 trafień = +10s.</p>
              <p>❌ Błędna odpowiedź zeruje combo i odejmuje {HIT_RUSH_CONFIG.WRONG_ANSWER_TIME_PENALTY} sekundy.</p>
              <p>🏆 Zdobądź jak najwięcej punktów i pobij swój rekord!</p>
            </div>
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, fontStyle: "italic" }}>Mnożniki punktów pozostają bez zmian — wysoki wynik nadal nagradza długie, poprawne combo.</p>
          </div>
        </div>
      )}

      {incomingChallenge && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 24,
          }}
        >
          <div className="rounded-2xl p-6 text-center card-glow" style={{ background: "var(--surface)", maxWidth: 320 }}>
            <p style={{ fontSize: 32 }}>⚔️</p>
            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, marginTop: 4 }}>
              {incomingChallenge.fromName} wyzywa Cię na pojedynek!
            </p>
            <div className="flex gap-3 mt-5">
              <button
                onClick={handleAcceptChallenge}
                disabled={challengeBusy}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: "var(--good)", color: "#0d1f1a" }}
              >
                Przyjmij
              </button>
              <button
                onClick={handleDeclineChallenge}
                disabled={challengeBusy}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ border: "1px solid #33294f", color: "var(--muted)" }}
              >
                Odrzuć
              </button>
            </div>
          </div>
        </div>
      )}

      {gameEndReveal && showGameEndRevealPopup && (
        <GameEndRevealPopup data={gameEndReveal} onClose={() => setShowGameEndRevealPopup(false)} levelFromXp={levelFromXp} />
      )}

      {showDailySong && dailySong && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 98,
            padding: 16,
            overflowY: "auto",
          }}
        >
          <div className="rounded-2xl p-5 card-glow w-full" style={{ background: "var(--surface)", maxWidth: 380, maxHeight: "90vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-3">
              <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <img src={iconPiosenkaDnia} alt="" style={{ height: 26 }} /> PIOSENKA DNIA
              </p>
              <button onClick={closeDailySong} style={{ color: "var(--muted)" }}>
                <X size={20} />
              </button>
            </div>

            {!dailyAlreadyPlayed ? (
              <div className="flex flex-col items-center gap-4">
                <Vinyl spinning={dailyIsPlaying} revealed={false} progress={dailyPlayElapsed / PLAY_CAP_SECONDS} />
                <div style={{ width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}>
                  <iframe
                    key={"daily-" + dailySong.videoId}
                    ref={dailyIframeRef}
                    title="daily-player"
                    width="280"
                    height="158"
                    src={`https://www.youtube.com/embed/${dailySong.videoId}?enablejsapi=1&autoplay=1&mute=1&start=${dailySong.startSeconds}&controls=0&modestbranding=1&rel=0`}
                    allow="autoplay; encrypted-media"
                    style={{ border: "none" }}
                  />
                </div>
                <button onClick={toggleDailyPlay} className="flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold btn-grad">
                  <Play size={16} />
                  {dailyIsPlaying ? `Gra… (${Math.ceil(PLAY_CAP_SECONDS - dailyPlayElapsed)}s)` : "Odtwórz dźwięk"}
                </button>

                <div className="w-full flex flex-col gap-2">
                  <input autoComplete="off" type="text" value={dailyGuessArtist} onChange={(e) => setDailyGuessArtist(e.target.value)} placeholder="Wykonawca" />
                  <input autoComplete="off" type="text" value={dailyGuessTitle} onChange={(e) => setDailyGuessTitle(e.target.value)} placeholder="Tytuł" />
                  <input autoComplete="one-time-code" type="number" value={dailyGuessYear} onChange={(e) => setDailyGuessYear(e.target.value)} placeholder="Rok" />
                </div>
                <button onClick={submitDailyGuess} disabled={dailyBusy} className="w-full py-3 rounded-xl text-lg font-bold btn-grad" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  ZATWIERDŹ ODPOWIEDŹ
                </button>
                <p style={{ fontSize: 10, color: "var(--muted)" }}>Puste pola liczą się jako błędne — możesz zostawić to, czego nie wiesz.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-center">
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20 }}>
                  {dailyResult?.score === 3 ? "🎉 KOMPLET!" : dailyResult?.score > 0 ? "Nieźle!" : "Może jutro pójdzie lepiej"}
                </p>
                <div className="w-full rounded-lg p-3" style={{ background: "var(--surface2)" }}>
                  <p style={{ fontSize: 13 }}>
                    <strong>{dailySong.artist}</strong> — {dailySong.title}
                  </p>
                  <p style={{ color: "var(--accent)", fontFamily: "'Bebas Neue', sans-serif", fontSize: 22 }}>{dailySong.year}</p>
                </div>
                {dailyResult && (
                  <div className="w-full flex flex-col gap-1 text-left" style={{ fontSize: 12 }}>
                    <span style={{ color: dailyResult.correctArtist ? "var(--good)" : "var(--bad)" }}>
                      {dailyResult.correctArtist ? "✓" : "✗"} Wykonawca: {dailyResult.guessArtist || "—"}
                    </span>
                    <span style={{ color: dailyResult.correctTitle ? "var(--good)" : "var(--bad)" }}>
                      {dailyResult.correctTitle ? "✓" : "✗"} Tytuł: {dailyResult.guessTitle || "—"}
                    </span>
                    <span style={{ color: dailyResult.correctYear ? "var(--good)" : "var(--bad)" }}>
                      {dailyResult.correctYear ? "✓" : "✗"} Rok: {dailyResult.guessYear || "—"}
                    </span>
                  </div>
                )}
                {dailyResult?.streak !== undefined && (
                  <p style={{ fontSize: 12, color: "var(--accent2)" }}>🔥 Seria dni z rzędu: {dailyResult.streak}</p>
                )}

                {dailyResult?.xpEarned !== undefined && (
                  <p style={{ fontSize: 12, color: "var(--good)" }}>+{dailyResult.xpEarned} XP</p>
                )}
                <p style={{ fontSize: 11, color: "var(--muted)" }}>Wróć jutro po kolejną piosenkę!</p>
              </div>
            )}
                            <div className="w-full rounded-lg p-3 text-left" style={{ background: "var(--surface2)" }}>
                  <p style={{ fontFamily: "'Bebas Neue', sans-serif", color: "var(--accent)", fontSize: 17 }}>🏆 RANKING WSZECH CZASÓW</p>
                  {dailySongLeaderboard.length ? dailySongLeaderboard.map((player, index) => (
                    <div key={player.uid} className="flex justify-between gap-2" style={{ fontSize: 11, padding: "4px 0", borderBottom: "1px solid #33294f" }}>
                      <span>{index + 1}. {player.username || "Gracz"}{player.uid === user?.uid ? " (Ty)" : ""}</span>
                      <span>{Number(player.dailyPoints || 0)} pkt · 🔥 {Number(player.dailyLongestStreak || 0)}</span>
                    </div>
                  )) : <p style={{ fontSize: 11, color: "var(--muted)" }}>Ranking pojawi się po pierwszych wynikach.</p>}
                  <p style={{ fontSize: 9, color: "var(--muted)", marginTop: 5 }}>Suma punktów · rekordowa seria dni</p>
                </div>
          </div>
        </div>
      )}

      {sharedBoughtNotice && (
        <div
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 96,
            textAlign: "center",
            padding: "10px 18px",
            borderRadius: 12,
            background: "var(--surface)",
            border: "1px solid var(--accent)",
            color: "var(--text)",
            fontSize: 12,
            maxWidth: "90%",
          }}
        >
          <img src={achKupionaKarta} alt="" style={{ height: 16, display: "inline", verticalAlign: "middle", marginRight: 6 }} />
          {sharedBoughtNotice.name} kupił(a) kartę za tokeny!
        </div>
      )}

      {brokenLinkNotice && (
        <div
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 96,
            textAlign: "center",
            padding: "10px 18px",
            borderRadius: 12,
            background: "var(--surface)",
            border: "1px solid var(--bad)",
            color: "var(--text)",
            fontSize: 12,
            maxWidth: "90%",
          }}
        >
          ⚠ Ten utwór nie mógł się załadować — losujemy nowy.
        </div>
      )}

      {boughtCardReveal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 24,
          }}
        >
          <div className="rounded-2xl p-5 text-center card-glow" style={{ background: "var(--surface)", maxWidth: 320 }}>
            <p style={{ fontSize: 11, textTransform: "uppercase", color: "var(--good)", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
              <img src={achKupionaKarta} alt="" style={{ height: 16 }} /> Kupiona karta
            </p>
            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 40, color: "var(--accent)" }}>{boughtCardReveal.year}</p>
            <p style={{ fontSize: 15, fontWeight: "bold", marginTop: 4 }}>{boughtCardReveal.artist}</p>
            <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 2 }}>„{boughtCardReveal.title}"</p>
            <p style={{ fontSize: 10, color: "var(--muted)", marginTop: 10 }}>trafiła na Twoją oś czasu</p>
          </div>
        </div>
      )}

      {heldCard && (
        <div
          onClick={() => setHeldCard(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 24,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl p-5 text-center"
            style={{ background: "var(--surface)", border: "1px solid var(--accent)", maxWidth: 320 }}
          >
            <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 40, color: "var(--accent)" }}>{heldCard.year}</p>
            <p style={{ fontSize: 15, fontWeight: "bold", marginTop: 4 }}>{heldCard.artist}</p>
            <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 2 }}>„{heldCard.title}"</p>
            <p style={{ fontSize: 10, color: "var(--muted)", marginTop: 10 }}>(kliknij poza kartą, żeby zamknąć)</p>
          </div>
        </div>
      )}

      {roomId && room && screen !== "home" && (
        <>
          <button
            onClick={() => setShowChat((v) => !v)}
            style={{
              position: "fixed",
              bottom: 20,
              right: 20,
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "var(--accent)",
              color: "#1a1428",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              zIndex: 90,
              border: "none",
            }}
          >
            <MessageCircle size={24} />
            {(() => {
              const unread = Math.max(0, (room.messages?.length || 0) - chatSeenCount);
              return unread > 0 ? (
                <span
                  style={{
                    position: "absolute",
                    top: -2,
                    right: -2,
                    background: "var(--bad)",
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: "bold",
                    borderRadius: "50%",
                    width: 18,
                    height: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null;
            })()}
          </button>

          {showChat && (
            <div
              style={{
                position: "fixed",
                bottom: 88,
                right: 20,
                width: "min(360px, calc(100vw - 40px))",
                height: "min(480px, calc(100vh - 140px))",
                background: "var(--surface)",
                border: "1px solid #2a2340",
                borderRadius: 16,
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                zIndex: 90,
                overflow: "hidden",
              }}
            >
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid #2a2340" }}>
                <p style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18 }}>Czat pokoju</p>
                <button onClick={() => setShowChat(false)} style={{ color: "var(--muted)" }}>
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-2">
                {(!room.messages || room.messages.length === 0) && (
                  <p style={{ color: "var(--muted)", fontSize: 12, textAlign: "center", marginTop: 20 }}>
                    Brak wiadomości — napisz coś pierwszy!
                  </p>
                )}
                {(room.messages || [])
                  .slice()
                  .sort((a, b) => a.ts - b.ts)
                  .map((m, i) => (
                    <div
                      key={i}
                      className="rounded-lg px-3 py-2"
                      style={{
                        background: m.playerId === playerId ? "var(--accent)" : "var(--surface2)",
                        color: m.playerId === playerId ? "#061018" : "var(--text)",
                        alignSelf: m.playerId === playerId ? "flex-end" : "flex-start",
                        maxWidth: "85%",
                      }}
                    >
                      <p
                        style={{
                          fontSize: 10,
                          color: m.playerId === playerId ? "#0a2420" : "var(--accent)",
                          fontWeight: "bold",
                          marginBottom: 2,
                        }}
                      >
                        {m.name}
                      </p>
                      <p style={{ fontSize: 13, wordBreak: "break-word" }}>{m.text}</p>
                    </div>
                  ))}
                <div ref={chatEndRef} />
              </div>

              <div className="flex items-center gap-2 px-3 py-3" style={{ borderTop: "1px solid #2a2340" }}>
                <input autoComplete="off"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
                  placeholder="Napisz wiadomość…"
                  className="flex-1"
                  maxLength={300}
                />
                <button
                  onClick={sendChatMessage}
                  disabled={!chatInput.trim()}
                  style={{ color: chatInput.trim() ? "var(--accent)" : "var(--muted)" }}
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
