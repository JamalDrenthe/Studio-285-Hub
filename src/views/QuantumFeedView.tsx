import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  AudioWaveform,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  Heart,
  MessageCircle,
  MessageSquare,
  Mic,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type { FeedPost, UserProfile } from '../types/studio285';
import { CircularQuantumVisualizer } from '../components/visuals/CircularQuantumVisualizer';
import { GlowCard } from '../components/visuals/GlowCard';
import { demoAudioEngine } from '../services/demoAudioEngine';
import { formatTimecode } from '../utils/studioLogic';
import type { DawHandoffPayload } from '../services/dawBridge';

interface QuantumFeedViewProps {
  posts: FeedPost[];
  activePostId: string;
  profile: UserProfile;
  onSelectPost: (id: string) => void;
  onToggleLike: (id: string) => void;
  onAddComment: (postId: string, timeSec: number, text: string) => void;
  onAddFeedPost: (post: FeedPost) => void;
  onOpenDawHandoff: (payload: DawHandoffPayload) => void;
  onOpenChatWithCreator: (creatorName: string) => void;
  onToast: (msg: string) => void;
}

const COVERFLOW_FILTERS: { id: FeedPost['category']; label: string; icon?: 'dot' | 'trend' | 'users' | 'wand' }[] = [
  { id: 'Voor jou', label: 'Voor jou', icon: 'dot' },
  { id: 'Trending Beats', label: 'Trending Beats', icon: 'trend' },
  { id: 'Duetten', label: 'Duetten', icon: 'users' },
  { id: 'AI FX Picks', label: 'AI FX Picks', icon: 'wand' },
  { id: 'Volgend', label: 'Volgend', icon: 'users' },
];

const STUDIO_FILTERS: FeedPost['category'][] = [
  'Voor jou',
  'Trending Beats',
  'Duetten',
  'AI FX Picks',
  'Volgend',
  'Vocal Stems',
  'Live Sessions',
];

const FX_OPTIONS = ['Neural Pitch v5', 'AutoTune 2075', 'Harmony AI', 'Quantum Reverb'];

const COVERFLOW_TRENDING_CARDS = [
  {
    postId: 'fp-3',
    title: 'Neon Horizon',
    meta: '128 BPM • C#m',
    remixes: '2.4K remixes',
    art: 'synthwave' as const,
  },
  {
    postId: 'fp-2',
    title: 'Cyber Acoustic',
    meta: '120 BPM • Gmaj',
    remixes: '840 remixes',
    art: 'cyanwave' as const,
  },
  {
    postId: 'fp-4',
    title: 'Hyper Vocal Glow',
    meta: '132 BPM • Fm',
    remixes: '1.8K remixes',
    art: 'violetbars' as const,
  },
];

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function formatCompactLower(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function MiniBeatArtwork({ variant }: { variant: 'synthwave' | 'cyanwave' | 'violetbars' }) {
  if (variant === 'synthwave') {
    return (
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-gradient-to-b from-[#1E1B4B] via-[#581C87] to-[#0B1024]">
        <div className="absolute left-1/2 top-2.5 h-5 w-5 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F472B6] to-[#A855F7] shadow-[0_0_12px_rgba(244,114,182,0.8)]" />
        <div className="absolute inset-x-0 bottom-0 h-4 bg-[repeating-linear-gradient(0deg,rgba(34,211,238,0.45)_0px,rgba(34,211,238,0.45)_1px,transparent_1px,transparent_3px)]" />
      </div>
    );
  }
  if (variant === 'cyanwave') {
    return (
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#22D3EE]/35 bg-[#071529]">
        <div className="flex items-center gap-[2px] h-7">
          {[28, 62, 92, 48, 84, 38, 70, 32].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="w-[2.5px] rounded-full bg-gradient-to-t from-[#06B6D4] via-[#38BDF8] to-[#E0F2FE] shadow-[0_0_6px_rgba(34,211,238,0.7)]"
            />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#A855F7]/35 bg-gradient-to-br from-[#160F2E] via-[#1C123B] to-[#0B182E]">
      <div className="flex items-center gap-[2px] h-7">
        {[34, 58, 88, 74, 96, 62, 82, 40].map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}%` }}
            className={`w-[2.5px] rounded-full ${
              i < 4
                ? 'bg-gradient-to-t from-[#22D3EE] to-[#818CF8]'
                : 'bg-gradient-to-t from-[#A855F7] to-[#F472B6]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function MiniWaveTile({ active }: { active?: boolean }) {
  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
        active
          ? 'border-[#22D3EE]/60 bg-[#0A1D36] shadow-[0_0_16px_rgba(34,211,238,0.22)]'
          : 'border-white/[0.1] bg-[#0B1328]'
      }`}
    >
      <div className="flex items-center gap-[2px] h-6">
        {[36, 68, 92, 54, 84, 46, 72, 34].map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}%` }}
            className={`w-[2px] rounded-full ${
              i < 4
                ? 'bg-gradient-to-t from-[#22D3EE]/60 to-[#67E8F9]'
                : 'bg-gradient-to-t from-[#A855F7]/60 to-[#E879F9]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function QuantumFeedView({
  posts,
  activePostId,
  profile,
  onSelectPost,
  onToggleLike,
  onAddComment,
  onAddFeedPost,
  onOpenDawHandoff,
  onOpenChatWithCreator,
  onToast,
}: QuantumFeedViewProps) {
  const [selectedFilter, setSelectedFilter] = useState<FeedPost['category']>('Voor jou');
  const [layoutMode, setLayoutMode] = useState<'coverflow' | 'studio'>('coverflow');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(42);
  const [activeFxSet, setActiveFxSet] = useState<string[]>([
    'Neural Pitch v5',
    'AutoTune 2075',
    'Harmony AI',
    'Quantum Reverb',
  ]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [remixModalOpen, setRemixModalOpen] = useState(false);
  const [dropModalOpen, setDropModalOpen] = useState(false);

  // Remix modal state
  const [remixTitle, setRemixTitle] = useState('');
  const [remixRecording, setRemixRecording] = useState(false);
  const [remixSeconds, setRemixSeconds] = useState(0);
  const [remixFx, setRemixFx] = useState<string[]>(['Neural Pitch v5', 'Harmony AI']);

  // New Drop modal state
  const [dropTitle, setDropTitle] = useState('');
  const [dropBeatName, setDropBeatName] = useState('Midnight Drive');
  const [dropBpm, setDropBpm] = useState(126);
  const [dropKey, setDropKey] = useState('Am');
  const [dropCaption, setDropCaption] = useState('');
  const [dropCategory, setDropCategory] = useState<FeedPost['category']>('Collab Oproepen');

  const reducedMotion = profile.reducedMotion;
  const activePost = posts.find((p) => p.id === activePostId) ?? posts[0];
  const activeIndex = Math.max(
    0,
    posts.findIndex((p) => p.id === activePost.id)
  );
  const prevPost = posts[(activeIndex - 1 + posts.length) % posts.length];
  const nextPost = posts[(activeIndex + 1) % posts.length];

  const filteredPosts =
    selectedFilter === 'Voor jou'
      ? posts
      : posts.filter((p) => p.category === selectedFilter || p.id === activePost.id);

  useEffect(() => {
    setActiveFxSet(activePost.fxChain.length > 0 ? activePost.fxChain : FX_OPTIONS);
    setCurrentSec(Math.min(42, Math.floor(activePost.durationSec * 0.35)));
  }, [activePost.id, activePost.durationSec, activePost.fxChain]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentSec((prev) => (prev + 1 >= activePost.durationSec ? 0 : prev + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying, activePost.durationSec]);

  useEffect(() => {
    if (!remixRecording) return;
    const id = window.setInterval(() => {
      setRemixSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [remixRecording]);

  useEffect(() => {
    return () => {
      demoAudioEngine.stop();
    };
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      demoAudioEngine.stop();
      setIsPlaying(false);
    } else {
      demoAudioEngine.start({
        id: `feed-${activePost.id}`,
        bpm: activePost.bpm,
        musicalKey: activePost.musicalKey,
        masterVolume: 0.78,
      });
      setIsPlaying(true);
    }
  };

  const handleSwitchBeat = (post: FeedPost) => {
    onSelectPost(post.id);
    if (isPlaying) {
      demoAudioEngine.start({
        id: `feed-${post.id}`,
        bpm: post.bpm,
        musicalKey: post.musicalKey,
        masterVolume: 0.78,
      });
    }
  };

  const toggleFxBadge = (fx: string) => {
    setActiveFxSet((prev) =>
      prev.includes(fx) ? prev.filter((item) => item !== fx) : [...prev, fx]
    );
    onToast(`Live FX ${fx} bijgewerkt in de Quantum Player.`);
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    onAddComment(activePost.id, currentSec, clean);
    setCommentText('');
    onToast(`Tijdgebonden reactie geplaatst op ${formatTimecode(currentSec)}.`);
  };

  const handleStartStopRemixRec = () => {
    if (remixRecording) {
      setRemixRecording(false);
      demoAudioEngine.stop();
    } else {
      setRemixSeconds(0);
      setRemixRecording(true);
      demoAudioEngine.start({
        id: `remix-backing-${activePost.id}`,
        bpm: activePost.bpm,
        musicalKey: activePost.musicalKey,
        masterVolume: 0.65,
      });
    }
  };

  const handlePublishRemix = (e: React.FormEvent) => {
    e.preventDefault();
    demoAudioEngine.stop();
    setRemixRecording(false);
    const titleClean = remixTitle.trim() || `${activePost.beatName} (Vocal Remix door Jamal)`;
    const newPost: FeedPost = {
      id: `fp-${Date.now()}`,
      title: titleClean,
      beatName: activePost.beatName,
      creatorName: profile.displayName,
      creatorHandle: profile.handle,
      creatorInitials: 'JD',
      creatorGradient: 'from-[#22D3EE] via-[#3B82F6] to-[#A855F7]',
      originalBy: activePost.originalBy,
      bpm: activePost.bpm,
      musicalKey: activePost.musicalKey,
      durationSec: Math.max(45, remixSeconds || 68),
      category: 'Duetten',
      caption: `Direct ingezongen remix over ${activePost.beatName} met ${remixFx.join(', ')}.`,
      tags: [`#${activePost.beatName.replace(/\s+/g, '')}`, '#VocalRemix', '#Voisey2075'],
      fxChain: remixFx.length > 0 ? remixFx : ['Neural Pitch v5'],
      likes: 1,
      liked: true,
      shares: 0,
      remixCountLabel: 'Nieuwe drop',
      isLiveRemix: true,
      c2paMode: 'algorithmicallyEnhanced',
      allowRemix: true,
      splitRatio: '50 / 50',
      stems: [
        { name: `${titleClean} Lead.wav`, downloadable: true, license: '50 / 50 Duet Split' },
      ],
      lineage: [
        ...activePost.lineage,
        `Duet: ${profile.displayName} (${remixFx.join(' + ')})`,
      ],
      comments: [],
    };
    onAddFeedPost(newPost);
    setRemixTitle('');
    setRemixSeconds(0);
    setRemixModalOpen(false);
  };

  const handlePublishDrop = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = dropTitle.trim();
    if (!cleanTitle) return;
    const newPost: FeedPost = {
      id: `fp-${Date.now()}`,
      title: cleanTitle,
      beatName: dropBeatName.trim() || cleanTitle,
      creatorName: profile.displayName,
      creatorHandle: profile.handle,
      creatorInitials: 'JD',
      creatorGradient: 'from-[#F5B731] via-[#3B82F6] to-[#A855F7]',
      originalBy: profile.displayName,
      bpm: Number(dropBpm) || 126,
      musicalKey: dropKey,
      durationSec: 120,
      category: dropCategory,
      caption: dropCaption.trim() || 'Nieuwe Studio 285 drop beschikbaar voor remix en feedback.',
      tags: ['#Studio285', '#VocalRemix', '#Voisey2075'],
      fxChain: ['Neural Pitch v5', 'AutoTune 2075', 'Harmony AI', 'Quantum Reverb'],
      likes: 1,
      liked: true,
      shares: 0,
      remixCountLabel: 'Open voor remix',
      isLiveRemix: true,
      c2paMode: 'humanRecorded',
      allowRemix: true,
      splitRatio: '50 / 50',
      stems: [{ name: `${cleanTitle} Master.wav`, downloadable: true, license: '50 / 50 Split' }],
      lineage: [`Origineel: ${profile.displayName} (${dropBpm} BPM, ${dropKey})`],
      comments: [],
    };
    onAddFeedPost(newPost);
    setDropTitle('');
    setDropCaption('');
    setDropModalOpen(false);
  };

  const handleOpenDaw = () => {
    onOpenDawHandoff({
      title: activePost.title,
      workspace: 'vocal',
      assetId: activePost.id,
      presetId: activeFxSet.join(' + '),
      bpm: activePost.bpm,
      musicalKey: activePost.musicalKey,
      storageMode: 'Cloud Sync',
    });
  };

  const handleSharePost = () => {
    navigator.clipboard
      ?.writeText(`https://studio285.jamaldrenthe.com/feed/${activePost.id}`)
      .catch(() => {});
    onToast(`Tracklink voor "${activePost.title}" gekopieerd.`);
  };

  const waveformBars = 56;
  const progressRatio = currentSec / Math.max(1, activePost.durationSec);
  const displayCommentCount =
    activePost.id.startsWith('fp-') && activePost.id.length <= 4
      ? 1800 + activePost.comments.length
      : activePost.comments.length;

  return (
    <div className="space-y-4">
      {/* Top Mode Switcher + Quick Drop Bar (subtle, non-intrusive) */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div
          role="tablist"
          aria-label="Feed weergave"
          className="inline-flex rounded-full border border-white/[0.1] bg-[#0B1224]/85 p-0.5 text-[11px] backdrop-blur-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'coverflow'}
            onClick={() => setLayoutMode('coverflow')}
            className={`relative rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer ${
              layoutMode === 'coverflow' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {layoutMode === 'coverflow' && (
              <motion.span
                layoutId={reducedMotion ? undefined : 'feedLayoutTab'}
                className="absolute inset-0 rounded-full border border-[#22D3EE]/50 bg-[#12243E]/90 shadow-[0_0_14px_rgba(34,211,238,0.22)]"
              />
            )}
            <span className="relative z-10">Coverflow Focus</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'studio'}
            onClick={() => setLayoutMode('studio')}
            className={`relative rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer ${
              layoutMode === 'studio' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {layoutMode === 'studio' && (
              <motion.span
                layoutId={reducedMotion ? undefined : 'feedLayoutTab'}
                className="absolute inset-0 rounded-full border border-[#F5B731]/55 bg-[#2A1F0F]/90 shadow-[0_0_14px_rgba(245,183,49,0.2)]"
              />
            )}
            <span className="relative z-10">Studio 3 Koloms</span>
          </button>
        </div>

        <motion.button
          type="button"
          whileHover={reducedMotion ? undefined : { scale: 1.03 }}
          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
          onClick={() => setDropModalOpen(true)}
          className="inline-flex items-center gap-1 rounded-full border border-[#22D3EE]/45 bg-[#0E223A]/85 px-3 py-1 text-[11px] font-semibold text-[#67E8F9] hover:border-[#22D3EE] transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nieuwe Drop</span>
        </motion.button>
      </div>

      {/* ====================================================================
          MODE 1: COVERFLOW FOCUS (1 op 1 match met Referentie Afbeelding 1)
         ==================================================================== */}
      {layoutMode === 'coverflow' ? (
        <motion.div
          key="coverflow-view"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-3.5"
        >
          {/* Centered Hero Header matching Image 1 */}
          <div className="text-center space-y-1">
            <div className="text-[10.5px] font-bold tracking-[0.2em] text-[#22D3EE] uppercase">
              SOUNDSCAPE &amp; VOCAL REMIXES
            </div>
            <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-white leading-none">
              Quantum Feed
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-300/80">
              Ontdek beats, reageer met je stem en drop direct je remix • Voisey 2075
            </p>

            {/* Centered Icon Filter Pills matching Image 1 */}
            <div className="pt-1.5 flex flex-wrap items-center justify-center gap-2">
              {COVERFLOW_FILTERS.map((f) => {
                const isActive = selectedFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFilter(f.id)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isActive ? 'text-[#FDE68A]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'cfFilterActive'}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full border border-[#F5B731]/80 bg-[#2A1F0E]/85 shadow-[0_0_18px_rgba(245,183,49,0.28)]"
                      />
                    ) : (
                      <span className="absolute inset-0 rounded-full border border-white/[0.12] bg-[#0B1224]/75" />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      {f.icon === 'dot' && (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isActive ? 'bg-[#F5B731] shadow-[0_0_8px_#F5B731]' : 'bg-slate-400'
                          }`}
                        />
                      )}
                      {f.icon === 'trend' && <TrendingUp className="h-3.5 w-3.5" />}
                      {f.icon === 'users' && <Users className="h-3.5 w-3.5" />}
                      {f.icon === 'wand' && <Wand2 className="h-3.5 w-3.5" />}
                      <span>{f.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Fanned Coverflow Carousel Stage */}
          <div className="relative flex items-center justify-center py-0.5">
            {/* LEFT PEEKING BACKGROUND CARD */}
            {prevPost && prevPost.id !== activePost.id && (
              <motion.button
                type="button"
                aria-label={`Vorige track: ${prevPost.title}`}
                onClick={() => handleSwitchBeat(prevPost)}
                whileHover={reducedMotion ? undefined : { scale: 0.9, opacity: 0.68 }}
                className="hidden md:flex flex-col justify-between text-left w-[270px] h-[405px] -mr-14 rounded-3xl border border-white/[0.1] bg-[#0B1224]/70 p-4 opacity-40 blur-[1.2px] hover:blur-0 scale-[0.86] transition-all cursor-pointer relative z-10 overflow-hidden"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${prevPost.creatorGradient} text-xs font-bold text-white ring-2 ring-[#22D3EE]/50`}
                  >
                    {prevPost.creatorInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{prevPost.creatorName}</div>
                    <div className="text-[10px] text-slate-400 truncate">{prevPost.creatorHandle}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Beat: {prevPost.beatName} • {prevPost.bpm} BPM
                    </div>
                  </div>
                </div>
                <div className="my-auto flex items-center justify-center">
                  <div className="h-32 w-32 rounded-full border border-[#22D3EE]/45 bg-gradient-to-br from-[#22D3EE]/20 via-[#A855F7]/20 to-[#F5B731]/20 shadow-[0_0_40px_rgba(34,211,238,0.25)]" />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-300 line-clamp-2">{prevPost.caption}</p>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                      Neural Pitch v5
                    </span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                      AutoTune 2075
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white">
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#22D3EE]/50 to-[#A855F7]/40" />
                  </div>
                </div>
              </motion.button>
            )}

            {/* CENTER HERO COVERFLOW CARD with Luminous Cyan -> Violet -> Gold Border */}
            <div className="relative z-20 w-full max-w-[490px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePost.id}
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-[24px] p-[1.5px] bg-gradient-to-br from-[#22D3EE] via-[#A855F7]/75 to-[#F5B731] shadow-[0_0_46px_rgba(34,211,238,0.18),0_0_54px_rgba(245,183,49,0.12)]"
                >
                  <GlowCard
                    as="section"
                    hero
                    maxTilt={2.2}
                    reducedMotion={reducedMotion}
                    className="rounded-[22.5px] bg-[#0B1225]/95 p-4 space-y-2.5"
                  >
                    {/* Card Top Creator Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${activePost.creatorGradient} text-sm font-bold text-white ring-2 ring-[#A855F7]/70 shadow-[0_0_18px_rgba(168,85,247,0.35)]`}
                        >
                          {activePost.creatorInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {activePost.creatorName}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {activePost.creatorHandle}
                          </div>
                          <div className="font-mono text-[10.5px] text-slate-300/90 tabular-nums whitespace-nowrap">
                            Beat: {activePost.beatName} • {activePost.bpm} BPM • {activePost.musicalKey}
                          </div>
                        </div>
                      </div>

                      {activePost.isLiveRemix && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[9.5px] font-bold tracking-wider text-white uppercase pt-0.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_#F43F5E] animate-pulse" />
                          <span>LIVE REMIX</span>
                        </span>
                      )}
                    </div>

                    {/* Golden Attribution Pill */}
                    <div>
                      <span
                        title="C2PA 2.4 stem herkomst en creator attributie geverifieerd"
                        className="inline-flex items-center rounded-full border border-[#F5B731]/65 bg-gradient-to-r from-[#2D200C]/90 to-[#221912]/85 px-3 py-0.5 text-[11px] font-semibold text-[#FDE68A]"
                      >
                        Original by {activePost.originalBy}
                      </span>
                    </div>

                    {/* Central Luminous Quantum Sphere + Flowing Multi-Strand Waveform */}
                    <div className="relative flex items-center justify-center -mx-2">
                      <CircularQuantumVisualizer
                        active={isPlaying}
                        mode="sphere"
                        reducedMotion={reducedMotion}
                        width={450}
                        height={186}
                      />
                    </div>

                    {/* Caption + Cyan Hashtags */}
                    <p className="text-xs sm:text-[12.5px] text-slate-200 leading-relaxed md:pr-9">
                      {activePost.caption}{' '}
                      <span className="text-[#38BDF8] font-medium">
                        {activePost.tags.join(' ')}
                      </span>
                    </p>

                    {/* 4 Interactive FX Chips Row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {FX_OPTIONS.map((fx) => {
                        const enabled = activeFxSet.includes(fx);
                        return (
                          <motion.button
                            key={fx}
                            type="button"
                            whileHover={reducedMotion ? undefined : { y: -1 }}
                            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                            onClick={() => toggleFxBadge(fx)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                              enabled
                                ? 'border-white/[0.18] bg-white/[0.08] text-slate-100 shadow-[0_0_12px_rgba(34,211,238,0.14)]'
                                : 'border-white/[0.08] bg-[#080E1E]/80 text-slate-400 hover:text-white'
                            }`}
                          >
                            {fx}
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Bottom Waveform Scrubber + Open in DAW */}
                    <div className="flex items-center gap-2.5 pt-1">
                      <motion.button
                        type="button"
                        whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Pauzeer track' : 'Speel track af'}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.15] bg-white/[0.08] text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4 ml-0.5 fill-current" />
                        )}
                      </motion.button>

                      <div className="flex-1 min-w-0">
                        <div
                          role="slider"
                          tabIndex={0}
                          aria-label="Waveform tijdlijn"
                          aria-valuemin={0}
                          aria-valuemax={activePost.durationSec}
                          aria-valuenow={currentSec}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const ratio = Math.min(
                              1,
                              Math.max(0, (e.clientX - rect.left) / rect.width)
                            );
                            setCurrentSec(Math.round(ratio * activePost.durationSec));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowRight')
                              setCurrentSec((s) => Math.min(activePost.durationSec, s + 5));
                            if (e.key === 'ArrowLeft') setCurrentSec((s) => Math.max(0, s - 5));
                          }}
                          className="relative flex items-center gap-[2px] h-7 cursor-pointer"
                        >
                          {Array.from({ length: 42 }).map((_, idx) => {
                            const ratio = idx / 42;
                            const passed = ratio <= progressRatio;
                            const h =
                              20 + Math.abs(Math.sin(idx * 0.52) * Math.cos(idx * 0.21)) * 76;
                            return (
                              <span
                                key={idx}
                                style={{ height: `${h}%` }}
                                className={`flex-1 rounded-full ${
                                  passed
                                    ? 'bg-gradient-to-t from-[#22D3EE] to-[#67E8F9]'
                                    : 'bg-slate-500/45'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                          <span>{formatTimecode(currentSec)}</span>
                          <span>{formatTimecode(activePost.durationSec)}</span>
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        whileHover={reducedMotion ? undefined : { scale: 1.03 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                        onClick={handleOpenDaw}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/[0.16] bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                      >
                        <span>Open in DAW</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-300" />
                      </motion.button>
                    </div>
                  </GlowCard>
                </motion.div>
              </AnimatePresence>

              {/* FLOATING RIGHT VERTICAL GLASS ACTION DOCK (exact match to Image 1) */}
              <div className="mt-3 md:mt-0 md:absolute md:-right-10 md:top-[48%] md:-translate-y-1/2 z-30 flex md:flex-col items-center justify-center">
                <div className="rounded-2xl border border-white/[0.14] bg-[#11172B]/90 backdrop-blur-xl p-2 flex md:flex-col items-center gap-3 shadow-[0_14px_36px_rgba(0,0,0,0.65)]">
                  <motion.button
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                    onClick={() => onToggleLike(activePost.id)}
                    aria-label="Like track"
                    className="flex flex-col items-center gap-0.5 cursor-pointer group"
                  >
                    <Heart
                      className={`h-5 w-5 transition-transform group-hover:scale-110 ${
                        activePost.liked
                          ? 'fill-rose-500 text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.65)]'
                          : 'fill-rose-500/80 text-rose-400'
                      }`}
                    />
                    <span className="font-mono text-[10px] font-semibold text-slate-200 tabular-nums">
                      {formatCompact(activePost.likes)}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                    onClick={() => setCommentsOpen((o) => !o)}
                    aria-label="Toon tijdgebonden reacties"
                    className="flex flex-col items-center gap-0.5 text-slate-200 hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span className="font-mono text-[10px] font-semibold tabular-nums">
                      {formatCompact(displayCommentCount)}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                    onClick={handleSharePost}
                    aria-label="Deel track"
                    className="flex flex-col items-center gap-0.5 text-slate-200 hover:text-[#A855F7] transition-colors cursor-pointer"
                  >
                    <Share2 className="h-5 w-5" />
                    <span className="font-mono text-[10px] font-semibold tabular-nums">
                      {formatCompact(activePost.shares)}
                    </span>
                  </motion.button>

                  {/* Golden Vertical REMIX / DUET CTA + Floating Tooltip Callout */}
                  <div className="relative flex items-center">
                    <motion.button
                      type="button"
                      whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                      onClick={() => setRemixModalOpen(true)}
                      className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#F5B731]/85 bg-gradient-to-b from-[#6B4A14]/90 via-[#4B3411]/90 to-[#2D1F0B]/95 px-2 py-2.5 text-[#FDE68A] shadow-[0_0_24px_rgba(245,183,49,0.4)] hover:brightness-115 transition-all cursor-pointer"
                    >
                      <Mic className="h-4 w-4 text-[#F5B731]" />
                      <span className="text-[9px] font-extrabold leading-[1.15] tracking-wide text-center">
                        REMIX /
                        <br />
                        DUET
                      </span>
                    </motion.button>

                    {/* Attached Tooltip Callout: "Direct opnemen over beat" */}
                    <div className="hidden lg:flex items-center absolute left-full ml-3 whitespace-nowrap rounded-lg border border-white/[0.14] bg-[#10172B]/92 backdrop-blur-md px-3 py-1.5 text-[11px] font-medium text-slate-200 shadow-xl pointer-events-none">
                      <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 h-2.5 w-2.5 rotate-45 border-l border-b border-white/[0.14] bg-[#10172B]" />
                      <span>Direct opnemen over beat</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT PEEKING BACKGROUND CARD */}
            {nextPost && nextPost.id !== activePost.id && (
              <motion.button
                type="button"
                aria-label={`Volgende track: ${nextPost.title}`}
                onClick={() => handleSwitchBeat(nextPost)}
                whileHover={reducedMotion ? undefined : { scale: 0.9, opacity: 0.68 }}
                className="hidden md:flex flex-col justify-between text-left w-[270px] h-[405px] -ml-14 rounded-3xl border border-white/[0.1] bg-[#0B1224]/70 p-4 opacity-40 blur-[1.2px] hover:blur-0 scale-[0.86] transition-all cursor-pointer relative z-10 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold text-slate-300 truncate">
                    {nextPost.creatorName}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-300 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    LIVE REMIX
                  </span>
                </div>
                <div className="my-auto flex items-center justify-center">
                  <div className="h-32 w-32 rounded-full border border-[#A855F7]/45 bg-gradient-to-br from-[#A855F7]/20 via-[#F472B6]/20 to-[#F5B731]/20 shadow-[0_0_40px_rgba(168,85,247,0.25)]" />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-300 line-clamp-2">{nextPost.caption}</p>
                  <div className="flex items-center justify-end">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] text-white">
                      <span>Open in DAW</span>
                      <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </motion.button>
            )}
          </div>

          {/* Slide-Down Timestamped Comments Panel (when Comment icon clicked) */}
          <AnimatePresence>
            {commentsOpen && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden max-w-2xl mx-auto"
              >
                <GlowCard
                  reducedMotion={reducedMotion}
                  className="rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-white">
                      Tijdgebonden reacties ({activePost.comments.length}) • {activePost.title}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCommentsOpen(false)}
                      aria-label="Sluit reacties"
                      className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={`Plaats feedback op ${formatTimecode(currentSec)}...`}
                      aria-label="Plaats tijdgebonden reactie"
                      className="flex-1 rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#22D3EE] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE]/18 border border-[#22D3EE]/45 px-3 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/28 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Plaats</span>
                    </button>
                  </form>
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                    {activePost.comments.map((cm) => (
                      <div
                        key={cm.id}
                        className="flex items-start justify-between gap-2 rounded-xl bg-[#070B16]/85 border border-white/[0.06] px-3 py-2 text-xs"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => setCurrentSec(cm.timeSec)}
                            className="font-mono text-[11px] font-bold text-[#F5B731] hover:underline mr-2 cursor-pointer"
                          >
                            {formatTimecode(cm.timeSec)}
                          </button>
                          <span className="font-semibold text-white">{cm.author}</span>
                          <span className="text-slate-400 ml-1.5">{cm.handle}</span>
                          <p className="mt-0.5 text-slate-300">{cm.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-500 shrink-0">{cm.createdAt}</span>
                      </div>
                    ))}
                  </div>
                </GlowCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom 2-Section Strip (exact match to Image 1: Voisey 2075 Workflow + Trending Beats & Vocal Reacts) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end pt-1">
            {/* Left: Voisey 2075 Workflow */}
            <div className="lg:col-span-5 space-y-2">
              <div className="text-xs font-bold text-white px-0.5">Voisey 2075 Workflow:</div>
              <GlowCard
                reducedMotion={reducedMotion}
                delay={0.08}
                className="rounded-2xl p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    const next = posts[(activeIndex + 1) % posts.length];
                    if (next) handleSwitchBeat(next);
                    onToast('Stap 1: volgende beat geladen in de Coverflow.');
                  }}
                  className="flex-1 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0B1225]/90 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-[#22D3EE]/50 transition-colors cursor-pointer"
                >
                  <span className="text-slate-400 mr-1">1.</span>Kies Beat
                </button>
                <ArrowRight className="h-4 w-4 text-[#C084FC] shrink-0" />
                <button
                  type="button"
                  onClick={() => setRemixModalOpen(true)}
                  className="flex-1 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0B1225]/90 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-[#A855F7]/50 transition-colors cursor-pointer"
                >
                  <span className="text-[#C084FC] mr-1">2.</span>Zing in / AI FX
                </button>
                <ArrowRight className="h-4 w-4 text-[#22D3EE] shrink-0" />
                <button
                  type="button"
                  onClick={() => setDropModalOpen(true)}
                  className="flex-1 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0B1225]/90 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-[#F5B731]/50 transition-colors cursor-pointer"
                >
                  <span className="text-[#22D3EE] mr-1">3.</span>Drop in Feed
                </button>
              </GlowCard>
            </div>

            {/* Right: Trending Beats & Vocal Reacts Horizontal Strip */}
            <div className="lg:col-span-7 space-y-2">
              <div className="text-xs font-bold text-white px-0.5">
                Trending Beats &amp; Vocal Reacts
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {COVERFLOW_TRENDING_CARDS.map((card) => {
                  const targetPost = posts.find((p) => p.id === card.postId) ?? posts[0];
                  const isSelected = targetPost?.id === activePost.id;
                  return (
                    <motion.button
                      key={card.title}
                      type="button"
                      whileHover={reducedMotion ? undefined : { y: -2 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => {
                        if (targetPost) handleSwitchBeat(targetPost);
                      }}
                      className={`rounded-2xl p-2.5 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'glass-subcard border-[#22D3EE]/60 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                          : 'glass-subcard hover:border-white/[0.18]'
                      }`}
                    >
                      <MiniBeatArtwork variant={card.art} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{card.title}</div>
                        <div className="font-mono text-[10px] text-slate-400 truncate">
                          {card.meta}
                        </div>
                        <div className="text-[10px] text-slate-400/90 truncate">{card.remixes}</div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sub-Footer Quantum Audio Engine Line matching Image 1 */}
          <div className="text-center font-mono text-[11px] text-slate-400/90 pt-1">
            Quantum Audio Engine v5.2 • Actief (0.8ms) • Cloud Gesynchroniseerd
          </div>
        </motion.div>
      ) : (
        /* ====================================================================
           MODE 2: STUDIO 3 KOLOMS (1 op 1 match met Referentie Afbeelding 2)
           ==================================================================== */
        <motion.div
          key="studio-3col-view"
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-4"
        >
          {/* Left-Aligned Gradient Header + 7 Filter Pills matching Image 2 */}
          <div className="xl:pl-[25.5%] space-y-2.5">
            <div>
              <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight leading-tight">
                <span className="bg-gradient-to-r from-[#F5B731] via-[#FDE68A] to-[#38BDF8] bg-clip-text text-transparent">
                  Quantum Feed
                </span>
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-300/85">
                Soundscape &amp; Vocal Remixes • Ontdek, reageer met je stem &amp; remix direct
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {STUDIO_FILTERS.map((filter) => {
                const isActive = selectedFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSelectedFilter(filter)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive ? 'text-[#FDE68A]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'studioFilterActive'}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full border border-[#F5B731]/80 bg-[#2C1F0E]/85 shadow-[0_0_16px_rgba(245,183,49,0.28)]"
                      />
                    ) : (
                      <span className="absolute inset-0 rounded-full border border-white/[0.11] bg-[#0B1224]/75" />
                    )}
                    <span className="relative z-10">{filter}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Column Studio Arena */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-5 items-start">
            {/* LEFT COLUMN: Trending Beats & Vocal Reacts */}
            <GlowCard
              as="aside"
              reducedMotion={reducedMotion}
              delay={0.04}
              className="xl:col-span-3 rounded-2xl p-4 space-y-3"
            >
              <h2 className="text-sm font-bold text-white">Trending Beats &amp; Vocal Reacts</h2>
              <div className="space-y-2.5">
                {filteredPosts.map((post) => {
                  const isSelected = post.id === activePost.id;
                  return (
                    <motion.button
                      key={post.id}
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 2 }}
                      onClick={() => handleSwitchBeat(post)}
                      className={`w-full rounded-xl p-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        isSelected
                          ? 'border border-[#22D3EE]/55 bg-[#0E1E36]/90 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
                          : 'glass-subcard hover:border-white/[0.18]'
                      }`}
                    >
                      <MiniWaveTile active={isSelected} />
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-white truncate">
                          {post.beatName}
                        </div>
                        <div className="font-mono text-[9.5px] tracking-tight text-slate-400 tabular-nums whitespace-nowrap">
                          {post.bpm} BPM • {post.musicalKey} • {post.remixCountLabel}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </GlowCard>

            {/* CENTER COLUMN: Main Quantum Studio Feed Player (exact match to Image 2) */}
            <GlowCard
              as="section"
              hero
              maxTilt={1.8}
              reducedMotion={reducedMotion}
              delay={0.08}
              className="xl:col-span-6 rounded-2xl p-5 space-y-3"
            >
              {/* Creator Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${activePost.creatorGradient} text-sm font-bold text-white ring-2 ring-[#22D3EE]/70 shadow-[0_0_16px_rgba(34,211,238,0.35)]`}
                  >
                    {activePost.creatorInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-white truncate">
                      <span>{activePost.creatorName}</span>
                      <span className="text-slate-400 font-normal">• {activePost.creatorHandle}</span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                      Beat: {activePost.beatName} • {activePost.bpm} BPM • {activePost.musicalKey}
                    </div>
                  </div>
                </div>

                <span
                  title="C2PA 2.4 stem herkomst en creator attributie geverifieerd"
                  className="inline-flex items-center rounded-full border border-[#F5B731]/55 bg-[#2A1E0C]/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDE68A]"
                >
                  Original by {activePost.originalBy}
                </span>
              </div>

              {/* Central Cymatic Visualizer + Flanking Equalizer + 4 Floating FX Pills + Right Social Stack */}
              <div className="relative py-2 min-h-[268px] flex flex-col sm:flex-row items-center justify-center">
                {/* Main Canvas */}
                <div className="relative flex-1 flex items-center justify-center w-full sm:pr-14">
                  <CircularQuantumVisualizer
                    active={isPlaying}
                    mode="feed"
                    reducedMotion={reducedMotion}
                    width={430}
                    height={244}
                  />

                  {/* 4 Floating Interactive FX Pills positioned around Visualizer like Image 2 */}
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                    onClick={() => toggleFxBadge('Neural Pitch v5')}
                    className={`absolute top-5 left-2 sm:left-6 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                      activeFxSet.includes('Neural Pitch v5')
                        ? 'border-[#38BDF8]/55 bg-[#0F1F3A]/90 text-slate-100 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                        : 'border-white/[0.1] bg-[#0A1124]/85 text-slate-400'
                    }`}
                  >
                    <AudioWaveform className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>Neural Pitch v5</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                    onClick={() => toggleFxBadge('AutoTune 2075')}
                    className={`absolute top-2 right-2 sm:right-14 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                      activeFxSet.includes('AutoTune 2075')
                        ? 'border-[#22D3EE]/55 bg-[#0F1F3A]/90 text-slate-100 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                        : 'border-white/[0.1] bg-[#0A1124]/85 text-slate-400'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5 text-[#22D3EE]" />
                    <span>AutoTune 2075</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                    onClick={() => toggleFxBadge('Harmony AI')}
                    className={`absolute bottom-5 left-3 sm:left-8 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                      activeFxSet.includes('Harmony AI')
                        ? 'border-[#A855F7]/60 bg-[#1B1334]/90 text-slate-100 shadow-[0_0_16px_rgba(168,85,247,0.22)]'
                        : 'border-white/[0.1] bg-[#0A1124]/85 text-slate-400'
                    }`}
                  >
                    <Headphones className="h-3.5 w-3.5 text-[#C084FC]" />
                    <span>Harmony AI</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                    onClick={() => toggleFxBadge('Quantum Reverb')}
                    className={`absolute bottom-1 left-[44%] -translate-x-1/2 sm:left-[47%] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                      activeFxSet.includes('Quantum Reverb')
                        ? 'border-[#22D3EE]/50 bg-[#0F1F3A]/90 text-slate-100 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                        : 'border-white/[0.1] bg-[#0A1124]/85 text-slate-400'
                    }`}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>Quantum Reverb</span>
                  </motion.button>
                </div>

                {/* Right Vertical Social Stack + Golden REMIX / DUET Pill (matches Image 2) */}
                <div className="mt-3 sm:mt-0 sm:absolute sm:right-0 sm:top-2 sm:bottom-1 flex sm:flex-col items-center sm:items-end justify-between gap-3">
                  <div className="flex sm:flex-col items-center gap-3.5 sm:pr-2">
                    <motion.button
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={() => onToggleLike(activePost.id)}
                      aria-label="Like track"
                      className="flex flex-col items-center gap-0.5 text-slate-200 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`h-5 w-5 ${
                          activePost.liked ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatCompactLower(activePost.likes)}
                      </span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={() => setCommentsOpen((o) => !o)}
                      aria-label="Toon tijdgebonden reacties"
                      className="flex flex-col items-center gap-0.5 text-slate-200 hover:text-[#22D3EE] transition-colors cursor-pointer"
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatCompactLower(displayCommentCount)}
                      </span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={handleSharePost}
                      aria-label="Deel track"
                      className="flex flex-col items-center gap-0.5 text-slate-200 hover:text-[#A855F7] transition-colors cursor-pointer"
                    >
                      <Share2 className="h-5 w-5" />
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatCompactLower(activePost.shares)}
                      </span>
                    </motion.button>
                  </div>

                  {/* Luminous Golden REMIX / DUET • Zing direct in Pill */}
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                    onClick={() => setRemixModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#F5B731]/85 bg-gradient-to-r from-[#3D2B10]/95 via-[#593C10]/90 to-[#36250D]/95 px-3.5 py-2 shadow-[0_0_28px_rgba(245,183,49,0.42)] hover:brightness-115 transition-all cursor-pointer"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F5B731]/70 bg-[#F5B731]/20 text-[#FDE68A]">
                      <Mic className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-left leading-tight">
                      <span className="block text-[11px] font-extrabold tracking-wide text-white">
                        REMIX / DUET
                      </span>
                      <span className="block text-[10px] font-medium text-[#FDE68A]/90">
                        Zing direct in
                      </span>
                    </span>
                  </motion.button>
                </div>
              </div>

              {/* Waveform Scrubber with Golden Playhead Cursor matching Image 2 */}
              <div className="flex items-center gap-3 pt-1">
                <motion.button
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pauzeer track' : 'Speel track af'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 ml-0.5 fill-current" />
                  )}
                </motion.button>

                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Waveform tijdlijn"
                  aria-valuemin={0}
                  aria-valuemax={activePost.durationSec}
                  aria-valuenow={currentSec}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                    setCurrentSec(Math.round(ratio * activePost.durationSec));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight')
                      setCurrentSec((s) => Math.min(activePost.durationSec, s + 5));
                    if (e.key === 'ArrowLeft') setCurrentSec((s) => Math.max(0, s - 5));
                  }}
                  className="relative flex flex-1 items-center gap-[2px] h-9 cursor-pointer"
                >
                  {Array.from({ length: waveformBars }).map((_, idx) => {
                    const barPos = idx / waveformBars;
                    const passed = barPos <= progressRatio;
                    const h = 16 + Math.abs(Math.sin(idx * 0.48) * Math.cos(idx * 0.19)) * 78;
                    return (
                      <span
                        key={idx}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-full ${
                          passed
                            ? 'bg-gradient-to-t from-[#22D3EE] via-[#60A5FA] to-[#A855F7]'
                            : 'bg-slate-500/40'
                        }`}
                      />
                    );
                  })}
                  {/* Glowing Golden Playhead Line */}
                  <span
                    style={{ left: `${Math.min(99, Math.max(1, progressRatio * 100))}%` }}
                    className="pointer-events-none absolute top-0 bottom-0 w-[2px] -translate-x-1/2 rounded-full bg-[#FDE68A] shadow-[0_0_12px_#F5B731]"
                  />
                </div>

                <div className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                  <span className="text-white font-semibold">{formatTimecode(currentSec)}</span>
                  <span className="text-slate-500"> / {formatTimecode(activePost.durationSec)}</span>
                </div>
              </div>

              {/* Footer Row: Track Title + Open in DAW → */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <h2 className="text-base sm:text-lg font-bold text-white">{activePost.title}</h2>
                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { scale: 1.03 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  onClick={handleOpenDaw}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.16] bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                >
                  <span>Open in DAW →</span>
                </motion.button>
              </div>

              {/* Expandable Timestamped Comments Drawer */}
              <AnimatePresence>
                {commentsOpen && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-t border-white/[0.08] pt-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">
                        Tijdgebonden reacties ({activePost.comments.length})
                      </span>
                      <span className="font-mono text-[11px] text-[#F5B731] tabular-nums">
                        Tijdstempel: {formatTimecode(currentSec)}
                      </span>
                    </div>
                    <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder={`Plaats feedback op ${formatTimecode(currentSec)}...`}
                        aria-label="Plaats tijdgebonden reactie"
                        className="flex-1 rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#22D3EE] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE]/18 border border-[#22D3EE]/45 px-3 py-1.5 text-xs font-semibold text-[#22D3EE] cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Plaats</span>
                      </button>
                    </form>
                    <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                      {activePost.comments.map((cm) => (
                        <div
                          key={cm.id}
                          className="flex items-start justify-between gap-2 rounded-lg bg-[#070B16]/85 border border-white/[0.06] px-2.5 py-1.5 text-xs"
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() => setCurrentSec(cm.timeSec)}
                              className="font-mono text-[11px] font-bold text-[#F5B731] hover:underline mr-2 cursor-pointer"
                            >
                              {formatTimecode(cm.timeSec)}
                            </button>
                            <span className="font-semibold text-white">{cm.author}</span>
                            <p className="mt-0.5 text-slate-300">{cm.text}</p>
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0">{cm.createdAt}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlowCard>

            {/* RIGHT COLUMN: Feed Activity & Stems (exact match to Image 2) */}
            <GlowCard
              as="aside"
              reducedMotion={reducedMotion}
              delay={0.12}
              className="xl:col-span-3 rounded-2xl p-4 space-y-3"
            >
              <h2 className="text-sm font-bold text-white">Feed Activity &amp; Stems</h2>

              {/* Next in Feed */}
              {nextPost && (
                <button
                  type="button"
                  onClick={() => handleSwitchBeat(nextPost)}
                  className="w-full rounded-xl glass-subcard p-3 text-left hover:border-[#22D3EE]/45 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                    <span className="font-semibold text-slate-200">Next in Feed</span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${nextPost.creatorGradient} text-xs font-bold text-white ring-1 ring-white/20`}
                    >
                      {nextPost.creatorInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {nextPost.creatorName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {nextPost.creatorHandle}
                      </div>
                    </div>
                  </div>
                </button>
              )}

              {/* Remixes & Duets with Overlapping Avatars + Glowing Mini Waveform (exact match to Image 2) */}
              <div className="rounded-xl glass-subcard p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span>Remixes &amp; Duets</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="flex -space-x-2 shrink-0">
                    {posts.slice(0, 3).map((p) => (
                      <span
                        key={p.id}
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${p.creatorGradient} text-[10px] font-bold text-white ring-2 ring-[#0B1224]`}
                      >
                        {p.creatorInitials}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-1 items-center gap-[2px] h-7">
                    {[26, 48, 72, 42, 88, 64, 94, 52, 78, 40, 62, 34, 56, 30, 44].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-full ${
                          i < 8
                            ? 'bg-gradient-to-t from-[#22D3EE]/50 to-[#60A5FA]'
                            : 'bg-gradient-to-t from-[#A855F7]/50 to-[#E879F9]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Stems in this track */}
              <div className="rounded-xl glass-subcard p-3 space-y-2">
                <div className="text-xs font-semibold text-white">Stems in deze track</div>
                {activePost.stems.slice(0, 2).map((stem) => (
                  <div
                    key={stem.name}
                    className="flex items-center justify-between gap-2 text-xs border-t border-white/[0.06] pt-2 first:border-t-0 first:pt-0"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-200 truncate">{stem.name}</div>
                      <div className="text-[10px] text-slate-400">{stem.license}</div>
                    </div>
                    {stem.downloadable ? (
                      <button
                        type="button"
                        onClick={() =>
                          onToast(`Stem "${stem.name}" toegevoegd aan je Studio Vault.`)
                        }
                        aria-label={`Download stem ${stem.name}`}
                        className="rounded-lg border border-white/[0.1] p-1.5 text-[#22D3EE] hover:bg-[#22D3EE]/15 cursor-pointer shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500 shrink-0">Vergrendeld</span>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onOpenChatWithCreator(activePost.creatorName)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#A855F7]/45 bg-[#A855F7]/15 py-2 text-xs font-semibold text-[#E9D5FF] hover:bg-[#A855F7]/25 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Studio Chat met {activePost.creatorName.split(' ')[0]}</span>
              </button>
            </GlowCard>
          </div>

          {/* Bottom Centered 3-Step Workflow Pill Bar matching Image 2 */}
          <div className="xl:px-[25.5%]">
            <GlowCard
              reducedMotion={reducedMotion}
              delay={0.14}
              className="rounded-2xl px-5 py-2.5 flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-xs"
            >
              <button
                type="button"
                onClick={() => {
                  const next = posts[(activeIndex + 1) % posts.length];
                  if (next) handleSwitchBeat(next);
                  onToast('Stap 1: beat gewisseld in de Quantum Player.');
                }}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-100 hover:text-[#22D3EE] transition-colors cursor-pointer"
              >
                <Music2 className="h-3.5 w-3.5 text-[#C084FC]" />
                <span>1. Kies Beat</span>
              </button>
              <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              <button
                type="button"
                onClick={() => setRemixModalOpen(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-100 hover:text-[#22D3EE] transition-colors cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5 text-[#22D3EE]" />
                <span>2. Zing in / AI FX</span>
              </button>
              <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              <button
                type="button"
                onClick={() => setDropModalOpen(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-100 hover:text-[#F5B731] transition-colors cursor-pointer"
              >
                <Radio className="h-3.5 w-3.5 text-[#F5B731]" />
                <span>3. Drop in Feed</span>
              </button>
            </GlowCard>
          </div>
        </motion.div>
      )}

      {/* Quick Vocal Remix / Duet Modal */}
      {remixModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => {
            demoAudioEngine.stop();
            setRemixRecording(false);
            setRemixModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Remix en Duet direct inzingen"
            className="w-full max-w-lg rounded-2xl glass-panel border border-[#F5B731]/45 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#F5B731]">
                  REMIX / DUET • {activePost.beatName} ({activePost.bpm} BPM, {activePost.musicalKey})
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-white">Zing direct in over de beat</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  demoAudioEngine.stop();
                  setRemixRecording(false);
                  setRemixModalOpen(false);
                }}
                aria-label="Sluit remix modal"
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishRemix} className="mt-4 space-y-4">
              <div className="rounded-xl glass-subcard p-4 flex flex-col items-center gap-3">
                <div className="font-mono text-2xl font-bold text-[#F5B731] tabular-nums">
                  {formatTimecode(remixSeconds)}
                </div>
                <button
                  type="button"
                  onClick={handleStartStopRemixRec}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    remixRecording
                      ? 'bg-rose-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.5)]'
                      : 'bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-white'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                  <span>{remixRecording ? 'Stop vocal opname' : 'Start live vocal overdub'}</span>
                </button>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {FX_OPTIONS.map((fx) => {
                    const on = remixFx.includes(fx);
                    return (
                      <button
                        key={fx}
                        type="button"
                        onClick={() =>
                          setRemixFx((prev) =>
                            prev.includes(fx) ? prev.filter((x) => x !== fx) : [...prev, fx]
                          )
                        }
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                          on
                            ? 'border border-[#22D3EE]/60 bg-[#22D3EE]/15 text-[#22D3EE]'
                            : 'border border-white/[0.08] text-slate-400'
                        }`}
                      >
                        {fx}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="remix-title"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Titel van je Remix / Duet
                </label>
                <input
                  id="remix-title"
                  type="text"
                  value={remixTitle}
                  onChange={(e) => setRemixTitle(e.target.value)}
                  placeholder={`${activePost.beatName} (Verse 2 Remix)`}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F5B731] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-xs text-[#34D399]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Automatische credit: Original by {activePost.originalBy} • Split{' '}
                  {activePost.splitRatio}
                </span>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    demoAudioEngine.stop();
                    setRemixRecording(false);
                    setRemixModalOpen(false);
                  }}
                  className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#EAB308] px-5 py-2 text-xs font-bold text-[#060913] hover:brightness-110 cursor-pointer"
                >
                  Drop in Quantum Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Post / Drop Modal */}
      {dropModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setDropModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Nieuwe Post of Drop plaatsen"
            className="w-full max-w-lg rounded-2xl glass-panel border border-[#22D3EE]/40 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#22D3EE]" />
                <span>Nieuwe Post / Drop</span>
              </h3>
              <button
                type="button"
                onClick={() => setDropModalOpen(false)}
                aria-label="Sluit drop modal"
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishDrop} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="drop-title"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Track of Collab Titel
                </label>
                <input
                  id="drop-title"
                  type="text"
                  required
                  value={dropTitle}
                  onChange={(e) => setDropTitle(e.target.value)}
                  placeholder="Bijv. Neon Horizon (Open Hook)"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="drop-beat"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Beat naam
                  </label>
                  <input
                    id="drop-beat"
                    type="text"
                    value={dropBeatName}
                    onChange={(e) => setDropBeatName(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drop-bpm"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    BPM
                  </label>
                  <input
                    id="drop-bpm"
                    type="number"
                    value={dropBpm}
                    onChange={(e) => setDropBpm(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drop-key"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Key
                  </label>
                  <select
                    id="drop-key"
                    value={dropKey}
                    onChange={(e) => setDropKey(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  >
                    {['Am', 'Dm', 'Em', 'Cm', 'Fm'].map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="drop-cat"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Categorie
                </label>
                <select
                  id="drop-cat"
                  value={dropCategory}
                  onChange={(e) => setDropCategory(e.target.value as FeedPost['category'])}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {STUDIO_FILTERS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="drop-caption"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Toelichting voor de community
                </label>
                <textarea
                  id="drop-caption"
                  rows={2}
                  value={dropCaption}
                  onChange={(e) => setDropCaption(e.target.value)}
                  placeholder="Beschrijf welke vocal of mix feedback je zoekt..."
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDropModalOpen(false)}
                  className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#A855F7] px-5 py-2 text-xs font-bold text-[#060913] cursor-pointer"
                >
                  Plaats in Quantum Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
