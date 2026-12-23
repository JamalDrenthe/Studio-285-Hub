import { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Lightbulb,
  MessageSquare,
  Mic,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Repeat,
  Share2,
  Sliders,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import type {
  AccountSubTab,
  ActivityEvent,
  AudioPoll,
  CollabRadarItem,
  DawSession,
  NavView,
  StorageMetrics,
  UserProfile,
} from '../types/studio285';
import { demoAudioEngine } from '../services/demoAudioEngine';
import { calculateEffectiveRoundTripMs, calculatePollPercentages } from '../utils/studioLogic';
import type { DawHandoffPayload } from '../services/dawBridge';
import { GlowCard } from '../components/visuals/GlowCard';

interface OverviewViewProps {
  profile: UserProfile;
  sessions: DawSession[];
  activeSessionId: string;
  activities: ActivityEvent[];
  audioPoll: AudioPoll;
  collabRadar: CollabRadarItem[];
  storageMetrics: StorageMetrics;
  exportedWavCount: number;
  recordedVocalsCount: number;
  onSelectSession: (id: string) => void;
  onToggleTrackMute: (sessionId: string, trackId: string) => void;
  onToggleTrackSolo: (sessionId: string, trackId: string) => void;
  onOpenNewSession: () => void;
  onOpenDawHandoff: (payload: DawHandoffPayload) => void;
  onVotePoll: (choice: 'A' | 'B') => void;
  onToggleCollabMatch: (id: string) => void;
  onNavigate: (view: NavView, subTab?: AccountSubTab) => void;
  onToast: (msg: string) => void;
}

function TrackWaveformSvg({
  type,
  dimmed,
  isPlaying,
}: {
  type: 'vocal' | 'double' | 'adlibs' | 'harmony' | 'instrumental';
  color: 'cyan' | 'violet' | 'amber' | 'emerald' | 'slate';
  dimmed: boolean;
  isPlaying: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `wfGrad-${uid}`;
  const glowId = `wfGlow-${uid}`;

  if (type === 'double') {
    const waveA =
      'M0,22 C36,6 64,6 100,22 C136,38 164,38 200,22 C236,6 264,6 300,22 C336,38 364,38 400,22 C436,8 464,10 500,22';
    const waveB =
      'M0,22 C36,36 64,36 100,22 C136,8 164,8 200,22 C236,36 264,36 300,22 C336,8 364,8 400,22 C436,34 464,32 500,22';
    return (
      <svg
        viewBox="0 0 500 44"
        preserveAspectRatio="none"
        className={`h-9 w-full transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-95'}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="52%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <path d={waveA} fill="none" stroke={`url(#${gradId})`} strokeOpacity="0.24" strokeWidth="6" />
        <path d={waveB} fill="none" stroke="#818CF8" strokeOpacity="0.2" strokeWidth="5" />
        <path d={waveA} fill="none" stroke={`url(#${gradId})`} strokeWidth="1.9" />
        <path d={waveB} fill="none" stroke="#A78BFA" strokeOpacity="0.82" strokeWidth="1.5" />
      </svg>
    );
  }

  if (type === 'harmony') {
    const h1 =
      'M0,22 C30,8 55,34 90,22 C125,10 155,34 190,22 C225,8 255,36 290,22 C325,8 355,34 395,22 C430,10 465,30 500,22';
    const h2 =
      'M0,22 C35,34 65,10 100,22 C135,36 165,10 205,22 C240,34 270,8 310,22 C345,36 380,10 420,22 C455,32 475,14 500,22';
    const h3 =
      'M0,22 C42,14 78,28 122,22 C166,14 202,30 248,22 C292,14 334,28 380,22 C426,14 462,28 500,22';
    return (
      <svg
        viewBox="0 0 500 44"
        preserveAspectRatio="none"
        className={`h-9 w-full transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-95'}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="48%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <path d={h1} fill="none" stroke={`url(#${gradId})`} strokeOpacity="0.22" strokeWidth="5.5" />
        <path d={h1} fill="none" stroke={`url(#${gradId})`} strokeWidth="1.75" />
        <path d={h2} fill="none" stroke="#8B5CF6" strokeOpacity="0.82" strokeWidth="1.5" />
        <path d={h3} fill="none" stroke="#67E8F9" strokeOpacity="0.58" strokeWidth="1.1" />
      </svg>
    );
  }

  if (type === 'vocal') {
    const bars = 128;
    const sparkles = [
      { x: 96, y: 12, r: 1.4, c: '#67E8F9' },
      { x: 142, y: 31, r: 1.3, c: '#22D3EE' },
      { x: 178, y: 9, r: 1.7, c: '#E0F2FE' },
      { x: 224, y: 29, r: 1.2, c: '#67E8F9' },
      { x: 292, y: 13, r: 1.5, c: '#C084FC' },
      { x: 338, y: 30, r: 1.6, c: '#A855F7' },
      { x: 374, y: 11, r: 1.3, c: '#E879F9' },
      { x: 422, y: 27, r: 1.4, c: '#A855F7' },
    ];
    return (
      <svg
        viewBox="0 0 500 44"
        preserveAspectRatio="none"
        className={`h-10 w-full transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-100'}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="46%" stopColor="#38BDF8" />
            <stop offset="72%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <radialGradient id={glowId} cx="46%" cy="50%" r="48%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity={isPlaying ? '0.32' : '0.22'} />
            <stop offset="55%" stopColor="#A855F7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#060913" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="500" height="44" fill={`url(#${glowId})`} />
        <line x1="0" y1="22" x2="500" y2="22" stroke={`url(#${gradId})`} strokeOpacity="0.55" strokeWidth="1" />
        {Array.from({ length: bars }).map((_, idx) => {
          const t = idx / bars;
          const phrase =
            Math.sin(t * Math.PI * 3.2) * 0.45 +
            Math.sin(t * Math.PI * 7.8 + 0.6) * 0.35 +
            0.55;
          const fine = Math.abs(Math.sin(idx * 0.72) * Math.cos(idx * 0.27));
          const amp = Math.min(0.95, Math.max(0.08, phrase * (0.45 + fine * 0.65)));
          const h = amp * 36;
          const x = t * 500;
          return (
            <rect
              key={idx}
              x={x}
              y={(44 - h) / 2}
              width="2.1"
              height={h}
              rx="1"
              fill={`url(#${gradId})`}
              fillOpacity={0.7 + fine * 0.3}
            />
          );
        })}
        {sparkles.map((sp, i) => (
          <circle key={i} cx={sp.x} cy={sp.y} r={sp.r} fill={sp.c} fillOpacity="0.88" />
        ))}
      </svg>
    );
  }

  if (type === 'adlibs') {
    const bars = 120;
    return (
      <svg
        viewBox="0 0 500 44"
        preserveAspectRatio="none"
        className={`h-9 w-full transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-90'}`}
      >
        <line x1="0" y1="22" x2="500" y2="22" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
        {Array.from({ length: bars }).map((_, idx) => {
          const inBurst =
            (idx >= 18 && idx <= 30) ||
            (idx >= 44 && idx <= 56) ||
            (idx >= 72 && idx <= 84) ||
            (idx >= 94 && idx <= 106);
          if (!inBurst) return null;
          const localCenter = idx < 36 ? 24 : idx < 64 ? 50 : idx < 90 ? 78 : 100;
          const dist = Math.abs(idx - localCenter) / 6.5;
          const env = Math.max(0.1, Math.cos((dist * Math.PI) / 2));
          const mod = 0.55 + Math.abs(Math.sin(idx * 1.45)) * 0.45;
          const h = env * mod * 30;
          return (
            <rect
              key={idx}
              x={(idx / bars) * 500}
              y={(44 - h) / 2}
              width="2.2"
              height={h}
              rx="1"
              fill={idx > 70 ? '#A5B4FC' : '#93C5FD'}
              fillOpacity="0.85"
            />
          );
        })}
      </svg>
    );
  }

  // Instrumental full-spectrum rhythmic waveform
  const bars = 140;
  return (
    <svg
      viewBox="0 0 500 44"
      preserveAspectRatio="none"
      className={`h-9 w-full transition-opacity duration-200 ${dimmed ? 'opacity-20' : 'opacity-85'}`}
    >
      <line x1="0" y1="22" x2="500" y2="22" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
      {Array.from({ length: bars }).map((_, idx) => {
        const beatHit = idx % 8 === 0 ? 0.92 : idx % 4 === 0 ? 0.68 : 0.34;
        const grain = Math.abs(Math.sin(idx * 0.63) * Math.cos(idx * 0.21)) * 0.55;
        const amp = Math.min(0.92, beatHit * 0.62 + grain);
        const h = Math.max(2, amp * 30);
        return (
          <rect
            key={idx}
            x={(idx / bars) * 500}
            y={(44 - h) / 2}
            width="1.9"
            height={h}
            rx="0.9"
            fill={idx % 8 === 0 ? '#CBD5E1' : '#94A3B8'}
            fillOpacity={idx % 8 === 0 ? 0.78 : 0.48}
          />
        );
      })}
    </svg>
  );
}

function LuminousAnalyticsGraph() {
  const uid = useId().replace(/:/g, '');
  const cyanCurveId = `anCyan-${uid}`;
  const goldCurveId = `anGold-${uid}`;
  const violetCurveId = `anViolet-${uid}`;

  const cyanPath = 'M 0 84 C 46 60, 82 54, 128 62 C 174 70, 214 48, 258 58 C 304 68, 344 50, 390 36';
  const goldPath = 'M 0 92 C 52 98, 92 78, 138 66 C 186 52, 224 22, 272 34 C 316 44, 352 38, 390 10';
  const violetPath = 'M 0 104 C 48 64, 96 64, 146 74 C 194 84, 240 62, 286 38 C 328 18, 358 34, 390 48';

  const glowNodes = [
    { cx: 128, cy: 62, color: '#22D3EE' },
    { cx: 236, cy: 29, color: '#F5B731' },
    { cx: 318, cy: 28, color: '#C084FC' },
    { cx: 318, cy: 48, color: '#F5B731' },
  ];

  const sparkles = [
    { x: 64, y: 74, c: '#22D3EE' },
    { x: 102, y: 58, c: '#67E8F9' },
    { x: 184, y: 46, c: '#FDE68A' },
    { x: 214, y: 66, c: '#C084FC' },
    { x: 268, y: 42, c: '#67E8F9' },
    { x: 300, y: 18, c: '#E879F9' },
    { x: 356, y: 24, c: '#FDE68A' },
    { x: 372, y: 42, c: '#67E8F9' },
  ];

  return (
    <div className="relative rounded-xl bg-[#070C18]/92 border border-white/[0.06] px-2.5 pt-2 pb-1.5 overflow-hidden">
      <svg
        viewBox="0 0 390 112"
        className="w-full h-[108px] overflow-visible"
        aria-label="Wekelijkse opnames en exports neon lijngrafiek"
      >
        <defs>
          <linearGradient id={cyanCurveId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="58%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>
          <linearGradient id={goldCurveId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="45%" stopColor="#F5B731" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
          <linearGradient id={violetCurveId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="55%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#E879F9" />
          </linearGradient>
        </defs>

        {[24, 52, 80, 104].map((y) => (
          <line key={y} x1="0" y1={y} x2="390" y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}
        {[78, 156, 234, 312].map((x) => (
          <line key={x} x1={x} y1="8" x2={x} y2="106" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        ))}

        {/* Soft luminous outer glow paths */}
        <path d={violetPath} fill="none" stroke={`url(#${violetCurveId})`} strokeOpacity="0.24" strokeWidth="7.5" strokeLinecap="round" />
        <path d={cyanPath} fill="none" stroke={`url(#${cyanCurveId})`} strokeOpacity="0.26" strokeWidth="7.5" strokeLinecap="round" />
        <path d={goldPath} fill="none" stroke={`url(#${goldCurveId})`} strokeOpacity="0.28" strokeWidth="8" strokeLinecap="round" />

        {/* Crisp inner luminous neon curves */}
        <path d={violetPath} fill="none" stroke={`url(#${violetCurveId})`} strokeWidth="2.1" strokeLinecap="round" />
        <path d={cyanPath} fill="none" stroke={`url(#${cyanCurveId})`} strokeWidth="2.3" strokeLinecap="round" />
        <path d={goldPath} fill="none" stroke={`url(#${goldCurveId})`} strokeWidth="2.5" strokeLinecap="round" />

        {/* Fine starlight dust */}
        {sparkles.map((sp, i) => (
          <circle key={i} cx={sp.x} cy={sp.y} r="1.15" fill={sp.c} fillOpacity="0.78" />
        ))}

        {/* Highlighted luminous data nodes */}
        {glowNodes.map((node, i) => (
          <g key={i}>
            <circle cx={node.cx} cy={node.cy} r="9" fill={node.color} fillOpacity="0.2" />
            <circle cx={node.cx} cy={node.cy} r="4.8" fill={node.color} fillOpacity="0.55" />
            <circle cx={node.cx} cy={node.cy} r="2.4" fill="#FFFFFF" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function OverviewView({
  profile,
  sessions,
  activeSessionId,
  activities,
  audioPoll,
  collabRadar,
  storageMetrics,
  exportedWavCount,
  recordedVocalsCount,
  onSelectSession,
  onToggleTrackMute,
  onToggleTrackSolo,
  onOpenNewSession,
  onOpenDawHandoff,
  onVotePoll,
  onToggleCollabMatch,
  onNavigate,
  onToast,
}: OverviewViewProps) {
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [monitorGain, setMonitorGain] = useState(66);
  const [masterOut, setMasterOut] = useState(82);
  const [playheadPct, setPlayheadPct] = useState(32);
  const [activePollVersion, setActivePollVersion] = useState<'A' | 'B'>('A');
  const [pollPlaying, setPollPlaying] = useState(false);
  const [playingRadarId, setPlayingRadarId] = useState<string | null>(null);

  const { dspRenderMs } = calculateEffectiveRoundTripMs(
    profile.bufferSize,
    profile.sampleRate,
    profile.latencyOffsetMs
  );

  const pollStats = calculatePollPercentages(audioPoll.votesA, audioPoll.votesB);
  const hasSolo = activeSession.tracks.some((t) => t.solo);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setPlayheadPct((prev) => {
        const next = prev + 0.85;
        if (next >= 100) {
          if (isLooping) return 0;
          demoAudioEngine.stop();
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 80);
    return () => clearInterval(id);
  }, [isPlaying, isLooping]);

  useEffect(() => {
    return () => {
      demoAudioEngine.stop();
    };
  }, []);

  const handleToggleDawPlay = () => {
    if (isPlaying) {
      demoAudioEngine.stop();
      setIsPlaying(false);
    } else {
      setPollPlaying(false);
      setPlayingRadarId(null);
      demoAudioEngine.start({
        id: `daw-${activeSession.id}`,
        bpm: activeSession.bpm,
        musicalKey: activeSession.musicalKey,
        masterVolume: (masterOut / 100) * (monitorGain / 100),
      });
      setIsPlaying(true);
    }
  };

  const handlePauseDaw = () => {
    if (!isPlaying) return;
    demoAudioEngine.stop();
    setIsPlaying(false);
  };

  const handleMasterChange = (val: number) => {
    setMasterOut(val);
    if (isPlaying) {
      demoAudioEngine.updateConfig({ masterVolume: (val / 100) * (monitorGain / 100) });
    }
  };

  const handleMonitorChange = (val: number) => {
    setMonitorGain(val);
    if (isPlaying) {
      demoAudioEngine.updateConfig({ masterVolume: (masterOut / 100) * (val / 100) });
    }
  };

  const handleTogglePollAudio = (ver: 'A' | 'B') => {
    setActivePollVersion(ver);
    if (pollPlaying && activePollVersion === ver) {
      demoAudioEngine.stop();
      setPollPlaying(false);
      return;
    }
    setIsPlaying(false);
    setPlayingRadarId(null);
    demoAudioEngine.start({
      id: `poll-${ver}`,
      bpm: 126,
      musicalKey: 'Am',
      variant: ver === 'A' ? 'pollA' : 'pollB',
      masterVolume: 0.75,
    });
    setPollPlaying(true);
  };

  const handleToggleRadarAudio = (item: CollabRadarItem) => {
    if (playingRadarId === item.id) {
      demoAudioEngine.stop();
      setPlayingRadarId(null);
      return;
    }
    setIsPlaying(false);
    setPollPlaying(false);
    demoAudioEngine.start({
      id: `radar-${item.id}`,
      bpm: item.bpm,
      musicalKey: item.musicalKey,
      masterVolume: 0.72,
    });
    setPlayingRadarId(item.id);
  };

  const cloudPercent = Math.round((storageMetrics.cloudUsedGb / storageMetrics.cloudQuotaGb) * 100);

  return (
    <div className="space-y-5">
      {/* Welcome Header matching Desktop & Mobile Reference */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-white leading-tight">
            Welkom terug, {profile.displayName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Je workflow is gesynchroniseerd • Klaar voor je volgende track.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={profile.reducedMotion ? undefined : { scale: 1.03, y: -1 }}
          whileTap={profile.reducedMotion ? undefined : { scale: 0.97 }}
          onClick={onOpenNewSession}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-2xl border border-[#67E8F9]/60 bg-gradient-to-r from-[#22D3EE]/85 via-[#3B82F6]/90 to-[#A855F7]/90 px-5 py-2.5 sm:py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(34,211,238,0.38),0_0_40px_rgba(168,85,247,0.3)] hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Start nieuwe sessie</span>
        </motion.button>
      </div>

      {/* 5 KPI Cards: Mobile 2 + 3 layout, Desktop 5-col layout, all 3D GlowCards */}
      <section aria-label="Studio Kerncijfers" className="grid grid-cols-6 xl:grid-cols-5 gap-3">
        <GlowCard
          delay={0.02}
          maxTilt={4.5}
          reducedMotion={profile.reducedMotion}
          className="col-span-3 xl:col-span-1 rounded-2xl p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-300/90">
            <span className="truncate">Actieve Sessies</span>
            <Play className="h-4 w-4 text-[#22D3EE] shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {sessions.length}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#34D399] font-medium">+1 deze week</div>
        </GlowCard>

        <GlowCard
          delay={0.05}
          maxTilt={4.5}
          reducedMotion={profile.reducedMotion}
          className="col-span-3 xl:col-span-1 rounded-2xl p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-300/90">
            <span className="truncate">Opgenomen Vocals</span>
            <Mic className="h-4 w-4 text-[#A855F7] shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {recordedVocalsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#34D399] font-medium">+24% vs. vorige maand</div>
        </GlowCard>

        <GlowCard
          delay={0.08}
          maxTilt={4.5}
          reducedMotion={profile.reducedMotion}
          className="col-span-3 sm:col-span-2 xl:col-span-1 rounded-2xl p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-300/90">
            <span className="truncate">Geëxporteerde WAV's</span>
            <Download className="h-4 w-4 text-[#38BDF8] shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {exportedWavCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-slate-400 truncate">Stereo 32 bit float</div>
        </GlowCard>

        <GlowCard
          delay={0.11}
          maxTilt={4.5}
          reducedMotion={profile.reducedMotion}
          className="col-span-3 sm:col-span-2 xl:col-span-1 rounded-2xl p-3.5 sm:p-4"
        >
          <button
            type="button"
            onClick={() => onNavigate('account', 'billing')}
            className="w-full text-left cursor-pointer focus:outline-none"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-300/90">
              <span className="truncate">Lidmaatschap</span>
              <Award className="h-4 w-4 text-[#F5B731] shrink-0" />
            </div>
            <div className="mt-2 text-lg sm:text-2xl font-extrabold tracking-tight text-[#F5B731] whitespace-nowrap">
              {profile.tier}
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-amber-200/80 truncate">{profile.tierSubtitle}</div>
          </button>
        </GlowCard>

        <GlowCard
          delay={0.14}
          maxTilt={4.5}
          reducedMotion={profile.reducedMotion}
          className="col-span-6 sm:col-span-2 xl:col-span-1 rounded-2xl p-3.5 sm:p-4"
        >
          <button
            type="button"
            onClick={() => onNavigate('account', 'billing')}
            className="w-full text-left cursor-pointer focus:outline-none"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-300/90">
              <span className="truncate">Cloud opslag</span>
              <Cloud className="h-4 w-4 text-[#A855F7] shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-1 font-mono text-2xl font-bold text-white tabular-nums">
              <span className="whitespace-nowrap">{storageMetrics.cloudUsedGb} GB</span>
              <span className="text-xs font-normal text-slate-400 whitespace-nowrap">/ 1 TB</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1] relative">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] via-[#60A5FA] to-[#F5B731] shadow-[0_0_12px_rgba(34,211,238,0.85)]"
                style={{ width: `${cloudPercent}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>{cloudPercent}% benut</span>
              <span className="text-[#F5B731]">+{storageMetrics.localUsedMb} MB lokaal</span>
            </div>
          </button>
        </GlowCard>
      </section>

      {/* Main Split matching Desktop Reference: Left 7 cols DAW Preview, Right 5 cols Projecten + Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 cols: Interactive Vocal Studio / DAW Preview */}
        <GlowCard
          as="section"
          hero
          maxTilt={1.8}
          delay={0.06}
          reducedMotion={profile.reducedMotion}
          className="xl:col-span-7 rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Vocal Studio / DAW (Sessie Preview • {activeSession.title})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Kies actieve DAW sessie"
                  value={activeSession.id}
                  onChange={(e) => {
                    demoAudioEngine.stop();
                    setIsPlaying(false);
                    onSelectSession(e.target.value);
                  }}
                  className="rounded-xl border border-white/[0.1] bg-[#080E1E] px-2.5 py-1.5 text-[11px] font-medium text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.bpm} BPM • {s.musicalKey})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onOpenDawHandoff({
                      title: activeSession.title,
                      workspace:
                        activeSession.mode === 'Productie'
                          ? 'production'
                          : activeSession.mode === 'Visual Studio Suite'
                          ? 'visual'
                          : 'vocal',
                      assetId: activeSession.id,
                      presetId: activeSession.vocalChain,
                      bpm: activeSession.bpm,
                      musicalKey: activeSession.musicalKey,
                      storageMode: activeSession.storage,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/22 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Open in DAW →</span>
                </button>
              </div>
            </div>

            {/* Transport Bar matching Reference Screenshot */}
            <div className="rounded-xl border border-white/[0.08] bg-[#090F20]/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleDawPlay}
                  aria-label={isPlaying ? 'Pauzeer DAW sessie' : 'Speel DAW sessie af'}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    isPlaying
                      ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-[#22D3EE]'
                      : 'border-white/[0.12] bg-white/[0.05] text-white hover:border-[#22D3EE]/60'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 ml-0.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePauseDaw}
                  aria-label="Pauzeer weergave"
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    !isPlaying
                      ? 'border-white/[0.1] bg-white/[0.04] text-slate-300 hover:text-white'
                      : 'border-white/[0.16] bg-white/[0.08] text-white'
                  }`}
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('memo');
                    onToast('Microfoon opname geopend in VoiceNotes.');
                  }}
                  aria-label="Nieuwe vocal take opnemen"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/45 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsLooping((l) => !l)}
                  aria-label="Schakel loop in of uit"
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    isLooping
                      ? 'border-[#22D3EE]/45 bg-[#22D3EE]/12 text-[#22D3EE]'
                      : 'border-white/[0.1] bg-white/[0.04] text-slate-400'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Monitor / Volume Slider */}
              <div className="hidden sm:flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                <input
                  type="range"
                  aria-label="Monitor volume"
                  min={0}
                  max={100}
                  value={monitorGain}
                  onChange={(e) => handleMonitorChange(Number(e.target.value))}
                  className="studio-slider w-20"
                />
              </div>

              {/* BPM & Maatsoort */}
              <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span className="rounded-lg border border-white/[0.1] bg-[#060913] px-2.5 py-1 text-white whitespace-nowrap">
                  {activeSession.bpm} BPM
                </span>
                <span className="rounded-lg border border-white/[0.1] bg-[#060913] px-2 py-1 text-slate-200 whitespace-nowrap">
                  {activeSession.timeSignature}
                </span>
              </div>

              {/* Master Out */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-300 whitespace-nowrap">Master Out</span>
                <input
                  type="range"
                  aria-label="Master Out volume"
                  min={0}
                  max={100}
                  value={masterOut}
                  onChange={(e) => handleMasterChange(Number(e.target.value))}
                  className="studio-slider w-20"
                />
              </div>
            </div>

            {/* Multitrack Timeline */}
            <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#070C19]/95 overflow-hidden relative">
              {/* Bar Ruler */}
              <div className="flex border-b border-white/[0.07] bg-[#0A1124]/90 text-[10px] font-mono text-slate-500">
                <div className="w-32 sm:w-40 shrink-0 px-3 py-1.5 border-r border-white/[0.06]">
                  Sporen ({activeSession.tracks.length})
                </div>
                <div className="flex-1 grid grid-cols-6 px-2.5 py-1.5">
                  {[1, 2, 3, 4, 5, 6].map((bar) => (
                    <span key={bar}>{bar}</span>
                  ))}
                </div>
              </div>

              {/* Track Lanes + Moving Playhead */}
              <div className="relative divide-y divide-white/[0.06]">
                <div className="pointer-events-none absolute inset-y-0 left-32 sm:left-40 right-0 z-10">
                  <div
                    className="absolute top-0 bottom-0 w-[1.5px] bg-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.95)] transition-[left] duration-75"
                    style={{ left: `${playheadPct}%` }}
                  />
                </div>

                {activeSession.tracks.map((track, idx) => {
                  const effectivelyMuted = track.muted || (hasSolo && !track.solo);
                  const isLead = idx === 0;
                  return (
                    <div
                      key={track.id}
                      className={`relative flex items-center transition-colors ${
                        isLead ? 'bg-[#0C192E]/55' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      {isLead && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r-full bg-[#22D3EE] shadow-[0_0_10px_#22D3EE]"
                        />
                      )}
                      <div className="w-32 sm:w-40 shrink-0 flex items-center justify-between gap-1 border-r border-white/[0.06] pl-3 pr-2 py-2.5">
                        <span
                          className={`text-xs font-medium truncate ${
                            isLead ? 'text-white font-semibold' : 'text-slate-200'
                          }`}
                        >
                          {track.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleTrackMute(activeSession.id, track.id)}
                            aria-label={`Mute ${track.name}`}
                            aria-pressed={track.muted}
                            className={`h-5 w-5 rounded text-[9px] font-mono font-bold transition-colors cursor-pointer ${
                              track.muted
                                ? 'bg-rose-500/25 border border-rose-400/60 text-rose-300'
                                : 'bg-white/[0.05] border border-white/[0.08] text-slate-400 hover:text-white'
                            }`}
                          >
                            M
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleTrackSolo(activeSession.id, track.id)}
                            aria-label={`Solo ${track.name}`}
                            aria-pressed={track.solo}
                            className={`h-5 w-5 rounded text-[9px] font-mono font-bold transition-colors cursor-pointer ${
                              track.solo
                                ? 'bg-[#F5B731]/25 border border-[#F5B731]/70 text-[#F5B731]'
                                : 'bg-white/[0.05] border border-white/[0.08] text-slate-400 hover:text-white'
                            }`}
                          >
                            S
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 px-2 py-1">
                        <TrackWaveformSvg
                          type={track.waveformType}
                          color={track.color}
                          dimmed={effectivelyMuted}
                          isPlaying={isPlaying}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live FX Routing Footer Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 px-0.5">
            <span className="truncate">
              <strong className="text-slate-200 font-medium">Live FX Chain:</strong> {activeSession.vocalChain}
            </span>
            <span className="font-mono text-[11px] text-[#22D3EE] whitespace-nowrap">
              Routing: {activeSession.routing}
            </span>
          </div>
        </GlowCard>

        {/* Right 5 cols: Unified Studio285 Projecten + Analytics & Trends Glass Panel (matches reference height!) */}
        <GlowCard
          as="section"
          delay={0.1}
          maxTilt={2.2}
          reducedMotion={profile.reducedMotion}
          className="xl:col-span-5 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
        >
          {/* Top Block: Studio 285 Projecten */}
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">Studio 285 Projecten</h2>
                <div className="text-[11px] text-slate-400 mt-0.5">studio285.jamaldrenthe.com</div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-2.5 py-1 text-[11px] font-semibold text-[#34D399] whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                {activeSession.status}
              </span>
            </div>

            {/* Active Project Details */}
            <div className="mt-3">
              <div className="text-sm font-bold text-white">
                {activeSession.title} ({activeSession.mode})
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                3 staps workflow: account → opname → drop • {activeSession.bpm} BPM • {activeSession.musicalKey}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenDawHandoff({
                      title: activeSession.title,
                      workspace: activeSession.mode === 'Productie' ? 'production' : 'vocal',
                      assetId: activeSession.id,
                      presetId: activeSession.vocalChain,
                      bpm: activeSession.bpm,
                      musicalKey: activeSession.musicalKey,
                      storageMode: activeSession.storage,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span>Open Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('feed');
                    onToast(`Track "${activeSession.title}" geopend om te delen in de Quantum Feed.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-white/25 transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-slate-300" />
                  <span>Deel track</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#A855F7]/50 transition-colors cursor-pointer"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#A855F7]" />
                  <span>Bekijk presets</span>
                </button>
              </div>

              {/* Compact Quick Project Switcher */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {sessions.slice(0, 4).map((sess) => {
                  const isSelected = sess.id === activeSession.id;
                  return (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => onSelectSession(sess.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'border border-[#22D3EE]/45 bg-[#22D3EE]/12 text-[#22D3EE]'
                          : 'border border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white'
                      }`}
                    >
                      {sess.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07]" />

          {/* Bottom Block: Analytics & Trends */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h2 className="text-base font-bold text-white">Analytics & Trends</h2>
                <p className="text-xs text-slate-400">Wekelijkse opnames & exports</p>
              </div>
              <div className="flex items-center gap-2.5 text-[11px]">
                <span className="flex items-center gap-1 text-[#22D3EE]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                  Vocals
                </span>
                <span className="flex items-center gap-1 text-[#F5B731]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F5B731]" />
                  Exports
                </span>
              </div>
            </div>

            <LuminousAnalyticsGraph />

            <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#F5B731]/35 bg-[#F5B731]/10 px-3.5 py-2.5 text-xs text-amber-100">
              <Lightbulb className="h-4 w-4 text-[#F5B731] shrink-0" />
              <span>Je mixt 23% sneller dan vorige maand • Vocal timing 98% consistent</span>
            </div>
          </div>
        </GlowCard>
      </div>

      {/* Reference Bottom Row: Recente Activiteit & Exports (Left 7) + Systeem & Audio Status (Right 5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <GlowCard
          as="section"
          delay={0.14}
          reducedMotion={profile.reducedMotion}
          className="xl:col-span-7 rounded-2xl p-4 sm:p-5"
        >
          <h2 className="text-base font-bold text-white mb-3.5">Recente Activiteit & Exports</h2>
          <div className="divide-y divide-white/[0.06]">
            {activities.map((act) => (
              <div key={act.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      act.category === 'export'
                        ? 'bg-[#22D3EE]/12 border-[#22D3EE]/30 text-[#22D3EE]'
                        : act.category === 'take'
                        ? 'bg-rose-500/12 border-rose-500/30 text-rose-400'
                        : act.category === 'preset'
                        ? 'bg-[#F5B731]/12 border-[#F5B731]/30 text-[#F5B731]'
                        : 'bg-[#A855F7]/12 border-[#A855F7]/30 text-[#A855F7]'
                    }`}
                  >
                    {act.category === 'export' ? (
                      <Radio className="h-4 w-4" />
                    ) : act.category === 'take' ? (
                      <Mic className="h-4 w-4" />
                    ) : act.category === 'preset' ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <MessageSquare className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{act.title}</div>
                    <div className="text-xs text-slate-400 truncate">{act.subtitle}</div>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-400 shrink-0 whitespace-nowrap">
                  {act.timeAgo}
                </span>
              </div>
            ))}
          </div>
        </GlowCard>

        <GlowCard
          as="section"
          delay={0.16}
          reducedMotion={profile.reducedMotion}
          className="xl:col-span-5 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
        >
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-base font-bold text-white">Systeem & Audio Status</h2>
              <button
                type="button"
                onClick={() => onNavigate('account', 'audio')}
                className="text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer"
              >
                Kalibreren
              </button>
            </div>

            {/* 4 Horizontal Square Metric Tiles matching Reference */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1224]/85 p-3 text-center flex flex-col items-center justify-center">
                <Activity className="h-5 w-5 text-[#22D3EE]" />
                <div className="mt-2 font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  {dspRenderMs}ms
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Latency</div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0B1224]/85 p-3 text-center flex flex-col items-center justify-center">
                <BarChart3 className="h-5 w-5 text-[#818CF8]" />
                <div className="mt-2 font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  {profile.bufferSize} spls
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Buffer</div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0B1224]/85 p-3 text-center flex flex-col items-center justify-center">
                <Cloud className="h-5 w-5 text-[#34D399]" />
                <div className="mt-2 font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  100%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Cloud Sync</div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0B1224]/85 p-3 text-center flex flex-col items-center justify-center">
                <RefreshCw className="h-5 w-5 text-[#C084FC]" />
                <div className="mt-2 font-mono text-xs sm:text-[13px] font-bold text-white tabular-nums whitespace-nowrap">
                  18 Jan 2027
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Vernieuwing</div>
              </div>
            </div>
          </div>

          {/* Quantum Audio Engine Live Footer Strip */}
          <button
            type="button"
            onClick={() => onNavigate('account', 'audio')}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#090F1F]/90 px-3.5 py-2.5 text-left hover:border-[#22D3EE]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22D3EE]/12 border border-[#22D3EE]/30 text-[#22D3EE]">
                <Activity className="h-4 w-4" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-semibold text-white truncate">Quantum Audio Engine</div>
                <div className="font-mono text-[11px] text-[#34D399] tabular-nums">
                  v5.2 • Actief ({dspRenderMs}ms)
                </div>
              </div>
            </div>
            <span className="text-[11px] font-medium text-slate-400 shrink-0">48 kHz</span>
          </button>
        </GlowCard>
      </div>

      {/* Community Extensions Row: A/B Mix Poll + Sound First Collab Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlowCard
          as="section"
          delay={0.18}
          reducedMotion={profile.reducedMotion}
          className="lg:col-span-5 rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">Review Wachtrij & A/B Mix Poll</h2>
              <span className="font-mono text-[11px] text-[#F5B731] tabular-nums">
                {pollStats.total} stemmen
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {audioPoll.trackTitle}: {audioPoll.question}
            </p>

            <div className="mt-4 space-y-2.5">
              {(['A', 'B'] as const).map((ver) => {
                const label = ver === 'A' ? audioPoll.versionALabel : audioPoll.versionBLabel;
                const pct = ver === 'A' ? pollStats.percentA : pollStats.percentB;
                const isSelected = audioPoll.userVote === ver;
                const isThisPlaying = pollPlaying && activePollVersion === ver;

                return (
                  <div
                    key={ver}
                    className={`rounded-xl p-3 border transition-colors ${
                      isSelected
                        ? 'border-[#F5B731]/60 bg-[#F5B731]/10'
                        : 'border-white/[0.08] bg-[#090F1E]/85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePollAudio(ver)}
                        className="flex items-center gap-2 text-left text-xs font-semibold text-white hover:text-[#22D3EE] cursor-pointer"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#22D3EE]">
                          {isThisPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                        </span>
                        <span>{label}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onVotePoll(ver)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                          isSelected
                            ? 'bg-[#F5B731] text-[#060913]'
                            : 'border border-white/[0.12] text-slate-200 hover:border-[#F5B731]/60 hover:text-[#F5B731]'
                        }`}
                      >
                        {isSelected ? 'Gestemd' : `Stem ${ver}`}
                      </button>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            ver === 'A'
                              ? 'bg-gradient-to-r from-[#22D3EE] to-[#A855F7]'
                              : 'bg-[#F5B731]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-300 tabular-nums w-9 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl glass-subcard px-3.5 py-2.5 text-xs">
            <span className="text-slate-300">
              Vrijdagavond Feedback Room • <strong className="text-[#34D399]">18 leden live</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                onNavigate('feed');
                onToast('Je bent aangesloten bij de Vrijdagavond Feedback Room.');
              }}
              className="font-semibold text-[#22D3EE] hover:underline cursor-pointer whitespace-nowrap"
            >
              Deelnemen →
            </button>
          </div>
        </GlowCard>

        <GlowCard
          as="section"
          delay={0.2}
          reducedMotion={profile.reducedMotion}
          className="lg:col-span-7 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Collab Inbox & Sound Radar</h2>
              <p className="text-xs text-slate-400">
                Match direct op klank, BPM en toonsoort in plaats van volgersaantallen
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('account', 'chat')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#A855F7]/50 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#A855F7]" />
              <span>Open Studio Chat</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {collabRadar.map((item) => {
              const isSnipPlaying = playingRadarId === item.id;
              return (
                <div key={item.id} className="rounded-xl glass-subcard p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${item.avatarGradient} text-xs font-bold text-white`}
                      >
                        {item.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{item.creatorName}</div>
                        <div className="text-[11px] text-slate-400 truncate">{item.handle}</div>
                      </div>
                    </div>

                    <div className="mt-3 text-sm font-semibold text-white">{item.trackTitle}</div>
                    <div className="mt-1 font-mono text-[11px] text-[#22D3EE] tabular-nums">
                      {item.bpm} BPM • {item.musicalKey} ({item.camelot})
                    </div>
                    <div className="mt-1.5 text-[11px] text-amber-300 font-medium">
                      {item.seekingRole} • {item.vibe}
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRadarAudio(item)}
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isSnipPlaying
                          ? 'bg-[#22D3EE]/20 border border-[#22D3EE]/60 text-[#22D3EE]'
                          : 'bg-white/[0.06] border border-white/[0.1] text-white hover:border-[#22D3EE]/40'
                      }`}
                    >
                      {isSnipPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>{isSnipPlaying ? 'Stop' : 'Luister'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCollabMatch(item.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        item.matched
                          ? 'bg-[#10B981]/18 border border-[#10B981]/50 text-[#34D399]'
                          : 'bg-[#F5B731]/15 border border-[#F5B731]/50 text-[#F5B731] hover:bg-[#F5B731]/25'
                      }`}
                    >
                      {item.matched ? <CheckCircle2 className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                      <span>{item.matched ? 'Gematcht' : 'Match'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </GlowCard>
      </div>
    </div>
  );
}
