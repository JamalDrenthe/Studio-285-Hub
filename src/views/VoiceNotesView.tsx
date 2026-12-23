import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  Folder,
  GitFork,
  Link2,
  Lock,
  Mic,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Share2,
  Sparkles,
  Square,
  Star,
  Tag,
} from 'lucide-react';
import type {
  KnowledgeFolder,
  KnowledgeGraphNode,
  KnowledgeNote,
  NavView,
  UserProfile,
  VoiceNote,
  VoiceNoteCategory,
} from '../types/studio285';
import { CircularQuantumVisualizer } from '../components/visuals/CircularQuantumVisualizer';
import { KnowledgeGraphCanvas } from '../components/visuals/KnowledgeGraphCanvas';
import { GlowCard } from '../components/visuals/GlowCard';
import { SEED_GRAPH_EDGES, SEED_GRAPH_NODES } from '../data/seedData';
import { demoAudioEngine } from '../services/demoAudioEngine';
import {
  generateSyntheticWavBlob,
  getLocalAudioBlob,
  saveLocalAudioBlob,
  triggerFileDownload,
} from '../services/localAudioStore';
import { adjustBpmMultiplier, formatTimecode } from '../utils/studioLogic';
import type { DawHandoffPayload } from '../services/dawBridge';

interface VoiceNotesViewProps {
  voiceNotes: VoiceNote[];
  folders: KnowledgeFolder[];
  notes: KnowledgeNote[];
  profile: UserProfile;
  onAddVoiceNote: (note: VoiceNote) => void;
  onUpdateVoiceNote: (note: VoiceNote) => void;
  onToggleCloudSync: (id: string) => void;
  onPublishToFeed: (vn: VoiceNote) => void;
  onLinkToKnowledgeNote: (vn: VoiceNote) => void;
  onAddFolder: (name: string) => void;
  onSelectNoteFromVoice: (noteId: string) => void;
  onOpenDawHandoff: (payload: DawHandoffPayload) => void;
  onNavigate: (view: NavView) => void;
  onSelectGraphNode: (node: KnowledgeGraphNode) => void;
  onToast: (msg: string) => void;
}

const CATEGORIES: VoiceNoteCategory[] = ['Hook idee', 'Beat / drum', 'Gesproken memo', 'Acapella'];
const MONITOR_FX = ['Neural Pitch v5', 'AutoTune 2075', 'Harmony AI'];
const VOICENOTE_TAGS = [
  '#voicenote',
  '#hook-idee',
  '#midnight-drive',
  '#neural-pitch',
  '#reverb',
  '#harmony-ai',
  '#126bpm',
];

const LEFT_BAR_BASE = [18, 28, 42, 32, 54, 72, 46, 86, 62, 92, 48, 76, 38, 64, 88, 52, 70, 44, 82, 56];
const RIGHT_BAR_BASE = [56, 82, 44, 70, 52, 88, 64, 38, 76, 48, 92, 62, 86, 46, 72, 54, 32, 42, 28, 18];

export function VoiceNotesView({
  voiceNotes,
  folders,
  notes,
  profile,
  onAddVoiceNote,
  onUpdateVoiceNote,
  onToggleCloudSync,
  onPublishToFeed,
  onLinkToKnowledgeNote,
  onAddFolder,
  onSelectNoteFromVoice,
  onOpenDawHandoff,
  onNavigate,
  onSelectGraphNode,
  onToast,
}: VoiceNotesViewProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSimulatedRec, setIsSimulatedRec] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micGain, setMicGain] = useState(72);
  const [micMonitor, setMicMonitor] = useState(profile.micMonitoring);
  const [activeFx, setActiveFx] = useState<string[]>(['Neural Pitch v5', 'Harmony AI']);
  const [category, setCategory] = useState<VoiceNoteCategory>('Hook idee');
  const [titleInput, setTitleInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [detectedBpm, setDetectedBpm] = useState(126);
  const [detectedKey] = useState('Am');
  const [filterType, setFilterType] = useState<'Alle types' | VoiceNoteCategory>('Alle types');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editTitleDraft, setEditTitleDraft] = useState('');
  const [micError, setMicError] = useState('');
  const [liveSignalDb, setLiveSignalDb] = useState(-12);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedSidebarId, setSelectedSidebarId] = useState<string>(voiceNotes[0]?.id ?? 'vn-1');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const reducedMotion = profile.reducedMotion;

  const voiceGraphNodes = useMemo<KnowledgeGraphNode[]>(
    () =>
      SEED_GRAPH_NODES.map((node) =>
        node.id === 'g-3' ? { ...node, label: 'Midnight Drive Hook #3' } : node
      ),
    []
  );

  const sidebarFolders = useMemo(() => {
    const hasVoiceNotesFolder = folders.some((f) => f.name.toLowerCase() === 'voicenotes');
    if (hasVoiceNotesFolder) return folders;
    return [
      folders[0] ?? { id: 'f-projects', name: 'Projecten', count: 14 },
      folders[1] ?? { id: 'f-chains', name: 'Vocal Chains', count: 8 },
      { id: 'f-voicenotes', name: 'VoiceNotes', count: Math.max(12, voiceNotes.length) },
      ...folders.slice(2),
    ];
  }, [folders, voiceNotes.length]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setLiveSignalDb(-15 + Math.round(Math.random() * 9));
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      demoAudioEngine.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  const finalizeVoiceNote = async (realBlob?: Blob) => {
    const duration = Math.max(4, elapsedSec || 14);
    const id = `vn-${Date.now()}`;
    const wavBlob = realBlob && realBlob.size > 0 ? realBlob : generateSyntheticWavBlob(duration, detectedBpm);
    await saveLocalAudioBlob(id, wavBlob);

    const newNote: VoiceNote = {
      id,
      title: titleInput.trim() || `${category} #${voiceNotes.length + 1}`,
      note: noteInput.trim() || `${detectedBpm} BPM • ${detectedKey} • Lokale opname`,
      category,
      durationSec: duration,
      bpm: detectedBpm,
      musicalKey: detectedKey,
      camelot: '8A',
      sampleRate: '48 kHz • 24 bit',
      createdAt: 'Zojuist opgenomen',
      cloudSynced: !profile.defaultVoiceNotePrivate,
      fxUsed: [...activeFx],
      hasRealAudio: true,
      peaks: Array.from({ length: 20 }, (_, idx) =>
        Math.min(96, Math.max(18, Math.round(32 + Math.abs(Math.sin(idx * 0.72 + duration)) * 60)))
      ),
    };

    onAddVoiceNote(newNote);
    setSelectedSidebarId(newNote.id);
    setElapsedSec(0);
    setTitleInput('');
    setNoteInput('');
    setIsSimulatedRec(false);
    onToast(`VoiceNote "${newNote.title}" lokaal opgeslagen (48 kHz • 24 bit).`);
  };

  const handleStartRecording = async () => {
    setMicError('');
    if (isRecording) {
      setIsRecording(false);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        await finalizeVoiceNote();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Geen microfoon API beschikbaar');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      mediaRecorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        await finalizeVoiceNote(blob);
      };
      rec.start();
      setElapsedSec(0);
      setIsSimulatedRec(false);
      setIsRecording(true);
    } catch {
      setMicError('Geen microfoon gedetecteerd of toegang geweigerd. Gebruik Studio Demo opname om direct te testen.');
    }
  };

  const handleSimulatedRecording = async () => {
    setMicError('');
    if (isRecording) {
      setIsRecording(false);
      await finalizeVoiceNote();
      return;
    }
    setElapsedSec(0);
    setIsSimulatedRec(true);
    setIsRecording(true);
    onToast('Studio Demo opname gestart. Klik op Stop opname om als lokale WAV op te slaan.');
  };

  const handlePlayVoiceNote = async (vn: VoiceNote) => {
    if (playingId === vn.id) {
      demoAudioEngine.stop();
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      setPlayingId(null);
      return;
    }

    demoAudioEngine.stop();
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }

    if (vn.hasRealAudio) {
      const stored = await getLocalAudioBlob(vn.id);
      if (stored) {
        const url = URL.createObjectURL(stored);
        const audio = new Audio(url);
        audioElRef.current = audio;
        audio.onended = () => {
          setPlayingId(null);
          URL.revokeObjectURL(url);
        };
        setPlayingId(vn.id);
        audio.play().catch(() => {
          demoAudioEngine.start({
            id: `vn-${vn.id}`,
            bpm: vn.bpm,
            musicalKey: vn.musicalKey,
            variant: 'voice',
            masterVolume: 0.72,
          });
        });
        return;
      }
    }

    demoAudioEngine.start({
      id: `vn-${vn.id}`,
      bpm: vn.bpm,
      musicalKey: vn.musicalKey,
      variant: 'voice',
      masterVolume: 0.72,
    });
    setPlayingId(vn.id);
  };

  const handleDownloadWav = async (vn: VoiceNote) => {
    const existing = await getLocalAudioBlob(vn.id);
    const blob = existing ?? generateSyntheticWavBlob(vn.durationSec, vn.bpm);
    const filename = `${vn.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.wav`;
    triggerFileDownload(blob, filename);
    onToast(`WAV bestand ${filename} gedownload.`);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onAddFolder(clean);
    setNewFolderName('');
    setAddingFolder(false);
    onToast(`Map "${clean}" aangemaakt.`);
  };

  const visibleNotes =
    filterType === 'Alle types'
      ? voiceNotes
      : voiceNotes.filter((v) => v.category === filterType);

  const activeHookTitle =
    voiceNotes.find((v) => v.id === selectedSidebarId)?.title ??
    voiceNotes[0]?.title ??
    'Midnight Drive Hook #3';

  return (
    <div className="space-y-4">
      {/* 3 Column Studio Workspace matching Desktop & Mobile Reference Images */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* LEFT COLUMN (Desktop): Mappen & Favorieten 3D GlowCard */}
        <GlowCard
          as="aside"
          reducedMotion={reducedMotion}
          delay={0.03}
          className="hidden lg:flex lg:col-span-3 rounded-2xl p-4 flex-col justify-between min-h-[680px]"
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-white px-1">
                <span className="flex items-center gap-2">
                  <Folder className="h-4 w-4 text-slate-300" />
                  <span>Mappen &amp; Favorieten</span>
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-2.5 px-1 text-[11px] text-slate-400 leading-relaxed">
                Mappen &gt; VoiceNotes &gt; Hooks &gt; Midnight Drive
              </div>

              {/* Top Quick Chips matching Desktop Reference */}
              <div className="mt-3 space-y-2">
                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { scale: 1.015 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  onClick={() => {
                    if (voiceNotes[0]) handlePlayVoiceNote(voiceNotes[0]);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#22D3EE]/50 bg-[#0D2138]/88 px-3 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(34,211,238,0.16)] cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Mic className="h-3.5 w-3.5 text-[#22D3EE] shrink-0" />
                    <span className="truncate">{activeHookTitle}</span>
                  </span>
                  <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731] shrink-0" />
                </motion.button>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('notes')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#0A1224]/80 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-[#22D3EE]/40 hover:text-white transition-colors cursor-pointer"
                  >
                    <Folder className="h-3 w-3 text-slate-400 shrink-0" />
                    <span>Projecten</span>
                    <span className="font-mono text-[10px] text-slate-400 ml-0.5">14</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType('Alle types')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#0A1224]/80 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-[#22D3EE]/40 hover:text-white transition-colors cursor-pointer"
                  >
                    <Folder className="h-3 w-3 text-slate-400 shrink-0" />
                    <span>VoiceNotes</span>
                    <span className="font-mono text-[10px] text-slate-400 ml-0.5">
                      {Math.max(12, voiceNotes.length)}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#0A1224]/80 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#F5B731]/50 transition-colors cursor-pointer"
                >
                  <Star className="h-3 w-3 fill-[#F5B731] text-[#F5B731]" />
                  <span>Favorieten</span>
                </button>
              </div>
            </div>

            {/* MAPPEN */}
            <div className="border-t border-white/[0.06] pt-4">
              <div className="mb-2.5 px-2 text-[10px] font-bold tracking-[0.14em] text-slate-400">
                MAPPEN
              </div>
              <div className="space-y-0.5">
                {sidebarFolders.map((folder) => {
                  const isVoice = folder.name.toLowerCase() === 'voicenotes';
                  return (
                    <motion.button
                      key={folder.id}
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 2 }}
                      onClick={() => {
                        if (!isVoice) onNavigate('notes');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        isVoice
                          ? 'bg-[#122640]/70 text-white border border-[#22D3EE]/30'
                          : 'border border-transparent text-slate-300/90 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            isVoice ? 'bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]' : 'bg-slate-400/75'
                          }`}
                        />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {folder.count}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* FAVORIETEN */}
            <div className="pt-1">
              <div className="mb-2.5 px-2 text-[10px] font-bold tracking-[0.14em] text-slate-400">
                FAVORIETEN
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedSidebarId(voiceNotes[0]?.id ?? 'vn-1')}
                  className="relative flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-white cursor-pointer"
                >
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'vnDesktopFavActive'}
                    className="absolute inset-0 rounded-xl border border-[#22D3EE]/40 bg-gradient-to-r from-[#132946]/92 via-[#111E38]/85 to-[#0D162C]/80"
                  />
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#22D3EE] shadow-[0_0_12px_#22D3EE]" />
                  <Star className="relative z-10 h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731] shrink-0" />
                  <span className="relative z-10 truncate">{activeHookTitle}</span>
                </button>

                {notes
                  .filter((n) => n.favorite && n.id !== 'note-1')
                  .slice(0, 3)
                  .map((note) => (
                    <motion.button
                      key={note.id}
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 2 }}
                      onClick={() => onSelectNoteFromVoice(note.id)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-300/90 hover:bg-white/[0.04] hover:text-white transition-colors cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731] shrink-0" />
                      <span className="truncate">{note.title}</span>
                    </motion.button>
                  ))}
              </div>
            </div>
          </div>

          {/* Bottom Pinned Actions */}
          <div className="mt-5 border-t border-white/[0.06] pt-3.5 space-y-1">
            {addingFolder ? (
              <form onSubmit={handleCreateFolder} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Naam nieuwe map..."
                  aria-label="Naam nieuwe map"
                  autoFocus
                  className="flex-1 rounded-lg border border-[#22D3EE]/40 bg-[#070B16] px-2.5 py-1.5 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Bevestig nieuwe map"
                  className="rounded-lg bg-[#22D3EE]/20 p-1.5 text-[#22D3EE] cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingFolder(true)}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.04] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-slate-400" />
                <span>Nieuwe map</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (voiceNotes[0]) onLinkToKnowledgeNote(voiceNotes[0]);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#22D3EE]/10 hover:text-[#67E8F9] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-slate-400" />
              <span>Nieuwe notitie</span>
            </button>
          </div>
        </GlowCard>

        {/* CENTER COLUMN: Main VoiceNotes Studio Container */}
        <GlowCard
          as="section"
          hero
          reducedMotion={reducedMotion}
          delay={0.07}
          maxTilt={1.8}
          className="lg:col-span-6 rounded-2xl p-4 sm:p-5 space-y-3"
        >
          {/* Top Breadcrumb + Action Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 min-w-0 truncate">
              <span className="shrink-0">Mappen</span>
              <ChevronRight className="h-3 w-3 text-slate-500 shrink-0" />
              <span className="shrink-0">VoiceNotes</span>
              <ChevronRight className="h-3 w-3 text-slate-500 shrink-0" />
              <span className="shrink-0">Hooks</span>
              <ChevronRight className="h-3 w-3 text-slate-500 shrink-0" />
              <span className="text-slate-200 truncate">Midnight Drive</span>
              <span className="hidden xl:inline text-slate-500 ml-1 shrink-0">• Laatst bewerkt: nu</span>
            </div>

            <div className="relative flex items-center gap-1.5 shrink-0">
              <motion.button
                type="button"
                whileHover={reducedMotion ? undefined : { y: -1 }}
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => {
                  const titleEl = document.getElementById('vn-title');
                  titleEl?.focus();
                  onToast('Bewerk de titel of notitie voor je opname.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-100 hover:border-[#22D3EE]/45 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 text-slate-300" />
                <span className="hidden sm:inline">Bewerk</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={reducedMotion ? undefined : { y: -1 }}
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => {
                  if (voiceNotes[0]) onPublishToFeed(voiceNotes[0]);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-100 hover:border-[#22D3EE]/45 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5 text-slate-300" />
                <span className="hidden sm:inline">Deel</span>
              </motion.button>

              <motion.button
                type="button"
                aria-label="Meer VoiceNote opties"
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => setMoreMenuOpen((o) => !o)}
                className="hidden sm:inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-2 py-1 text-slate-200 hover:border-[#22D3EE]/45 cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </motion.button>

              <AnimatePresence>
                {moreMenuOpen && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    className="absolute right-0 top-full mt-2 w-52 rounded-xl glass-panel p-1.5 z-40 shadow-2xl"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        handleSimulatedRecording();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" />
                      <span>Simuleer Studio opname</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        if (voiceNotes[0]) onLinkToKnowledgeNote(voiceNotes[0]);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5 text-[#F5B731]" />
                      <span>Koppel laatste aan Notitie</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Title & Subtitle + Privacy First Pill */}
          <div>
            <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-tight">
              VoiceNotes • Snel Vastleggen
            </h1>
            <p className="mt-0.5 text-xs sm:text-[13px] text-slate-300/85">
              Leg een hook, beat of gesproken idee vast. Lokaal opgeslagen per account.
            </p>
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#F5B731]/40 bg-gradient-to-r from-[#241B0F]/85 via-[#171316]/80 to-[#14111B]/80 px-3 py-1.5 text-xs font-medium text-[#FDE68A]/90">
              <Lock className="h-3.5 w-3.5 text-[#F5B731] shrink-0" />
              <span>Lokaal &amp; Privé • Geen automatische cloud upload</span>
            </div>
          </div>

          {/* Mobile Only: Collapsible Mappen & Favorieten Bar (matches mobile reference mockup) */}
          <div className="lg:hidden rounded-xl glass-subcard p-3 space-y-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((o) => !o)}
              className="flex w-full items-center justify-between text-xs font-bold text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Folder className="h-3.5 w-3.5 text-slate-300" />
                <span>Mappen &amp; Favorieten</span>
              </span>
              <motion.span animate={{ rotate: mobileDrawerOpen ? 180 : 0 }}>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </motion.span>
            </button>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#22D3EE]/50 bg-[#0D2138]/90 px-2.5 py-1 text-[11px] font-medium text-white">
                <Mic className="h-3 w-3 text-[#22D3EE]" />
                <span>{activeHookTitle}</span>
                <Star className="h-3 w-3 fill-[#F5B731] text-[#F5B731]" />
              </span>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 cursor-pointer"
              >
                <Folder className="h-3 w-3 text-slate-400" />
                <span>Projecten 14</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterType('Alle types')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 cursor-pointer"
              >
                <Folder className="h-3 w-3 text-slate-400" />
                <span>VoiceNotes {Math.max(12, voiceNotes.length)}</span>
              </button>
            </div>
            <AnimatePresence initial={false}>
              {mobileDrawerOpen && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden border-t border-white/[0.07] pt-2.5 grid grid-cols-2 gap-1.5"
                >
                  {sidebarFolders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        if (f.name.toLowerCase() !== 'voicenotes') onNavigate('notes');
                      }}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-slate-300 cursor-pointer"
                    >
                      <span className="truncate">{f.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">{f.count}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* HERO RECORDING STUDIO DECK (exact visual composition from both reference images) */}
          <div className="relative pb-3">
            <div className="relative overflow-hidden rounded-2xl border border-[#22D3EE]/40 bg-gradient-to-br from-[#0A1A30]/92 via-[#0A1125]/92 to-[#17112E]/92 p-4 shadow-[0_0_34px_rgba(34,211,238,0.16),inset_0_1px_0_rgba(34,211,238,0.28)]">
              {/* Ambient internal cyan & violet glow spots */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 left-1/3 h-40 w-48 rounded-full bg-[#22D3EE]/16 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 right-1/4 h-40 w-48 rounded-full bg-[#A855F7]/18 blur-3xl"
              />

              {/* Top Status Bar: ● KLAAR  |  SIGNAAL: AAN • -12 dB */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold ${
                    isRecording
                      ? 'border border-rose-500/55 bg-rose-500/20 text-rose-200'
                      : 'border border-[#10B981]/45 bg-[#092425]/85 text-[#34D399]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isRecording ? 'bg-rose-500 animate-pulse' : 'bg-[#10B981]'
                    }`}
                  />
                  {isRecording ? (isSimulatedRec ? 'OPNEMEN • DEMO' : 'OPNEMEN') : 'KLAAR'}
                </span>

                <span className="rounded-full border border-[#10B981]/40 bg-[#0A1F28]/85 px-3 py-1 font-mono text-[11px] font-semibold text-[#34D399] tabular-nums">
                  SIGNAAL: AAN • {liveSignalDb} dB
                </span>
              </div>

              {/* Golden Monospace Timer positioned left like reference */}
              <div className="relative z-10 mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-3xl sm:text-[34px] font-bold tracking-tight text-[#F5B731] drop-shadow-[0_0_14px_rgba(245,183,49,0.28)]">
                  {formatTimecode(elapsedSec)}
                </span>
                <span className="text-sm text-slate-400">/ 05:00</span>
              </div>

              {/* Symmetrical Live Waveform + Central Multi-Ring Cymatic Visualizer + Record Mic Button */}
              <div className="relative z-10 -mt-3 sm:-mt-5 mb-1 flex items-center justify-center">
                {/* Left Symmetrical Cyan Waveform */}
                <div className="flex items-center justify-end gap-[3px] flex-1 h-20 pr-1 overflow-hidden">
                  {LEFT_BAR_BASE.map((base, idx) => {
                    const dynamicH = isRecording
                      ? 20 + ((idx * 17 + elapsedSec * 29) % 72)
                      : base;
                    return (
                      <motion.span
                        key={idx}
                        animate={
                          reducedMotion
                            ? undefined
                            : {
                                scaleY: isRecording
                                  ? [0.65, 1.15, 0.72]
                                  : [0.84, 1.08, 0.84],
                              }
                        }
                        transition={{
                          duration: isRecording ? 0.55 + (idx % 4) * 0.12 : 2.1 + (idx % 5) * 0.25,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: idx * 0.05,
                        }}
                        style={{ height: `${dynamicH}%` }}
                        className="w-[2.5px] sm:w-[3px] shrink-0 rounded-full bg-gradient-to-t from-[#22D3EE]/35 via-[#38BDF8]/80 to-[#67E8F9]"
                      />
                    );
                  })}
                </div>

                {/* Central Multi-Ring Visualizer + Mic Trigger */}
                <div className="relative flex items-center justify-center shrink-0">
                  <CircularQuantumVisualizer
                    active={isRecording}
                    mode="record"
                    recording={isRecording}
                    liveLevel={isRecording ? 0.9 : 0.45}
                    reducedMotion={reducedMotion}
                    size={172}
                  />
                  <div className="absolute flex flex-col items-center justify-center">
                    <motion.button
                      type="button"
                      onClick={handleStartRecording}
                      aria-label={isRecording ? 'Stop opname' : 'Start opname'}
                      whileHover={reducedMotion ? undefined : { scale: 1.07 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                      className={`flex h-14 w-14 items-center justify-center rounded-full border-2 transition-shadow cursor-pointer ${
                        isRecording
                          ? 'border-rose-300 bg-gradient-to-br from-rose-500 to-red-700 text-white shadow-[0_0_34px_rgba(244,63,94,0.72)]'
                          : 'border-[#F5B731]/85 bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#C2410C] text-white shadow-[0_0_28px_rgba(245,158,11,0.55)]'
                      }`}
                    >
                      {isRecording ? (
                        <Square className="h-5 w-5 fill-current" />
                      ) : (
                        <Mic className="h-5 w-5" />
                      )}
                    </motion.button>
                    <span className="mt-1 text-[11px] font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                      {isRecording ? 'Stop opname' : 'Start opname'}
                    </span>
                  </div>
                </div>

                {/* Right Symmetrical Violet/Magenta Waveform */}
                <div className="flex items-center justify-start gap-[3px] flex-1 h-20 pl-1 overflow-hidden">
                  {RIGHT_BAR_BASE.map((base, idx) => {
                    const dynamicH = isRecording
                      ? 20 + ((idx * 19 + elapsedSec * 23) % 72)
                      : base;
                    return (
                      <motion.span
                        key={idx}
                        animate={
                          reducedMotion
                            ? undefined
                            : {
                                scaleY: isRecording
                                  ? [0.7, 1.16, 0.68]
                                  : [0.85, 1.08, 0.85],
                              }
                        }
                        transition={{
                          duration: isRecording ? 0.52 + (idx % 4) * 0.14 : 2.2 + (idx % 5) * 0.22,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: idx * 0.055,
                        }}
                        style={{ height: `${dynamicH}%` }}
                        className="w-[2.5px] sm:w-[3px] shrink-0 rounded-full bg-gradient-to-t from-[#A855F7]/35 via-[#C084FC]/78 to-[#E879F9]"
                      />
                    );
                  })}
                </div>
              </div>

              {micError && (
                <div className="relative z-10 mb-2.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-[11px] text-amber-200">
                  {micError}
                </div>
              )}

              {/* Bottom Controls Row Inside Recording Deck */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#070D1D]/85 px-2.5 py-1.5">
                    <Mic className="h-3.5 w-3.5 text-slate-300" />
                    <input
                      type="range"
                      aria-label="Microfoon gain"
                      min={10}
                      max={100}
                      value={micGain}
                      onChange={(e) => setMicGain(Number(e.target.value))}
                      className="studio-slider w-20 sm:w-24"
                    />
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={micMonitor}
                    onClick={() => setMicMonitor((m) => !m)}
                    className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer"
                  >
                    <span>Mic Monitor</span>
                    <span
                      className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                        micMonitor ? 'bg-[#22D3EE]' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          micMonitor ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                <span className="rounded-lg border border-[#A855F7]/30 bg-[#14122B]/85 px-2.5 py-1 font-mono text-[11px] text-slate-200">
                  48kHz • 24 bit
                </span>
              </div>
            </div>

            {/* Bottom Edge Tucked Live FX Chips + Demo Audio Trigger (matches reference overlap strip) */}
            <div className="relative z-20 -mt-3 px-2 flex flex-wrap items-center justify-between gap-2">
              <motion.button
                type="button"
                whileHover={reducedMotion ? undefined : { scale: 1.03 }}
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={handleSimulatedRecording}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                  isRecording && isSimulatedRec
                    ? 'border-rose-400/70 bg-rose-950/90 text-rose-200'
                    : 'border-[#22D3EE]/35 bg-[#0A1529]/92 text-[#A5F3FC] hover:border-[#22D3EE]/70'
                }`}
              >
                <Sparkles className="h-3 w-3 text-[#22D3EE]" />
                <span>
                  {isRecording && isSimulatedRec ? 'Stop Demo opname' : 'Simuleer Studio opname'}
                </span>
              </motion.button>

              <div className="flex flex-wrap items-center gap-1.5">
                {MONITOR_FX.map((fx) => {
                  const active = activeFx.includes(fx);
                  return (
                    <motion.button
                      key={fx}
                      type="button"
                      whileHover={reducedMotion ? undefined : { y: -1 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() =>
                        setActiveFx((prev) =>
                          prev.includes(fx) ? prev.filter((item) => item !== fx) : [...prev, fx]
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-all cursor-pointer ${
                        active
                          ? 'border-[#22D3EE]/55 bg-[#11203B]/95 text-white shadow-[0_0_12px_rgba(34,211,238,0.22)]'
                          : 'border-white/[0.12] bg-[#0B1226]/95 text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {fx}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SNELLE METADATA & AUTO DETECT CARD (exact match to both reference images) */}
          <div className="rounded-2xl glass-subcard p-3.5 space-y-2.5">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'text-[#F5B731]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'vnCategoryPill'}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full border border-[#F5B731]/75 bg-[#F5B731]/12 shadow-[0_0_14px_rgba(245,183,49,0.2)]"
                      />
                    )}
                    {!active && (
                      <span className="absolute inset-0 rounded-full border border-white/[0.1] bg-[#0B1326]/70" />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>

            {/* Side-by-Side Inputs: Titel & Notitie */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="vn-title" className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Titel (optioneel)
                </label>
                <input
                  id="vn-title"
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Bijv. Midnight Drive Hook #3"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B1326]/85 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22D3EE]/70 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vn-note" className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Notitie (optioneel)
                </label>
                <input
                  id="vn-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Bijv. 126 BPM • Am • brug inzetten"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B1326]/85 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22D3EE]/70 focus:outline-none"
                />
              </div>
            </div>

            {/* Inline Auto-Detect Tags Strip with ÷2 / ×2 BPM Controls */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 mr-1">Auto detect tags:</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#0D172E] px-2.5 py-0.5 font-mono text-slate-200 tabular-nums">
                <span>{detectedBpm} BPM</span>
                <button
                  type="button"
                  aria-label="Halveer BPM"
                  onClick={() => setDetectedBpm((b) => adjustBpmMultiplier(b, 'half'))}
                  className="ml-0.5 text-[10px] text-slate-400 hover:text-[#22D3EE] cursor-pointer"
                >
                  ÷2
                </button>
                <button
                  type="button"
                  aria-label="Verdubbel BPM"
                  onClick={() => setDetectedBpm((b) => adjustBpmMultiplier(b, 'double'))}
                  className="text-[10px] text-slate-400 hover:text-[#22D3EE] cursor-pointer"
                >
                  ×2
                </button>
              </span>
              <span className="rounded-full border border-white/[0.12] bg-[#0D172E] px-2.5 py-0.5 text-slate-200">
                Key: {detectedKey}
              </span>
              <span className="rounded-full border border-white/[0.12] bg-[#0D172E] px-2.5 py-0.5 text-slate-300">
                Vocal Bus
              </span>
              <span className="rounded-full border border-white/[0.12] bg-[#0D172E] px-2.5 py-0.5 text-slate-300">
                #midnight-drive
              </span>
            </div>
          </div>

          {/* RECENTE LOKALE OPNAMES (2-Column Mini-Waveform Cards matching both reference images) */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-white">Recente lokale opnames</h2>
              <select
                aria-label="Filter lokale opnames op type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as 'Alle types' | VoiceNoteCategory)}
                className="rounded-xl border border-white/[0.12] bg-[#0A1326]/90 px-3 py-1 text-xs text-slate-200 focus:border-[#22D3EE] focus:outline-none cursor-pointer"
              >
                <option value="Alle types">Alle types</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleNotes.map((vn, idx) => {
                const isThisPlaying = playingId === vn.id;
                const isPrimaryHook = idx % 2 === 0;
                const isEditingThis = editingNoteId === vn.id;

                return (
                  <motion.div
                    key={vn.id}
                    layout={!reducedMotion}
                    initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.04 }}
                    className="rounded-2xl glass-subcard p-3 flex items-center gap-3"
                  >
                    {/* Left Mini Waveform Thumbnail with Overlaid Play Circle (exact match to mockup) */}
                    <button
                      type="button"
                      onClick={() => handlePlayVoiceNote(vn)}
                      aria-label={isThisPlaying ? `Pauzeer ${vn.title}` : `Speel ${vn.title} af`}
                      style={{ transformStyle: 'flat' }}
                      className="relative isolate flex h-16 w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-gradient-to-br from-[#0B162C] via-[#0A1021] to-[#1A1332] px-1.5 cursor-pointer group"
                    >
                      <div className="relative z-0 flex items-center gap-[2px] h-11 w-full">
                        {vn.peaks.slice(0, 18).map((p, barIdx) => (
                          <motion.span
                            key={barIdx}
                            animate={
                              isThisPlaying && !reducedMotion
                                ? { scaleY: [0.55, 1.15, 0.6] }
                                : undefined
                            }
                            transition={{
                              duration: 0.45 + (barIdx % 4) * 0.1,
                              repeat: Infinity,
                              delay: barIdx * 0.04,
                            }}
                            style={{ height: `${Math.max(20, p)}%` }}
                            className={`flex-1 rounded-full ${
                              barIdx < 9
                                ? 'bg-gradient-to-t from-[#22D3EE]/50 to-[#38BDF8]'
                                : 'bg-gradient-to-t from-[#A855F7]/50 to-[#E879F9]'
                            }`}
                          />
                        ))}
                      </div>
                      <span
                        className={`absolute left-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md shadow-lg transition-transform group-hover:scale-110 ${
                          isThisPlaying
                            ? 'border-[#22D3EE] bg-[#0B253A]/95 text-[#22D3EE] shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                            : 'border-white/30 bg-[#0B1224]/92 text-white'
                        }`}
                      >
                        {isThisPlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 ml-0.5 fill-current" />
                        )}
                      </span>
                    </button>

                    {/* Right Info & Action Buttons */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-1.5">
                        {isEditingThis ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              onUpdateVoiceNote({
                                ...vn,
                                title: editTitleDraft.trim() || vn.title,
                              });
                              setEditingNoteId(null);
                              onToast('VoiceNote titel bijgewerkt.');
                            }}
                            className="flex items-center gap-1 w-full"
                          >
                            <input
                              type="text"
                              value={editTitleDraft}
                              onChange={(e) => setEditTitleDraft(e.target.value)}
                              autoFocus
                              className="w-full rounded-md border border-[#22D3EE]/50 bg-[#070C18] px-2 py-0.5 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Sla titel op"
                              className="rounded-md bg-[#22D3EE]/20 p-1 text-[#22D3EE] cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <div className="text-xs sm:text-[13px] font-bold text-white truncate">
                            {vn.title}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleCloudSync(vn.id)}
                          title={vn.cloudSynced ? 'Cloud Sync actief' : 'Alleen Lokaal'}
                          aria-label={vn.cloudSynced ? 'Schakel Cloud Sync uit' : 'Schakel Cloud Sync in'}
                          className={`shrink-0 rounded-md p-1 transition-colors cursor-pointer ${
                            vn.cloudSynced
                              ? 'text-[#34D399] bg-[#10B981]/12'
                              : 'text-slate-500 hover:text-slate-200'
                          }`}
                        >
                          {vn.cloudSynced ? (
                            <Cloud className="h-3.5 w-3.5" />
                          ) : (
                            <CloudOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="font-mono text-[11px] text-slate-400 tabular-nums truncate">
                        {formatTimecode(vn.durationSec)} •{' '}
                        {vn.category === 'Gesproken memo'
                          ? vn.cloudSynced
                            ? 'Cloud Sync'
                            : 'Lokaal'
                          : `${vn.bpm} BPM • ${vn.musicalKey}`}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {isPrimaryHook ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenDawHandoff({
                                  title: vn.title,
                                  workspace: 'vocal',
                                  assetId: vn.id,
                                  presetId: vn.fxUsed.join(' + ') || 'JD Legacy Vocal Chain v4.2',
                                  bpm: vn.bpm,
                                  musicalKey: vn.musicalKey,
                                  storageMode: vn.cloudSynced ? 'Cloud Sync' : 'Lokaal',
                                })
                              }
                              className="rounded-lg border border-white/[0.15] bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white hover:border-[#22D3EE]/60 hover:text-[#67E8F9] transition-colors cursor-pointer"
                            >
                              Open in DAW →
                            </button>
                            <button
                              type="button"
                              onClick={() => onPublishToFeed(vn)}
                              className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#F5B731]/55 hover:text-[#F5B731] transition-colors cursor-pointer"
                            >
                              Naar Feed
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadWav(vn)}
                              aria-label={`Download ${vn.title} als WAV`}
                              className="rounded-lg border border-white/[0.1] bg-white/[0.03] p-1 text-slate-300 hover:border-[#22D3EE]/50 hover:text-white cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDownloadWav(vn)}
                              className="rounded-lg border border-white/[0.15] bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white hover:border-[#22D3EE]/60 transition-colors cursor-pointer"
                            >
                              Download WAV
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(vn.id);
                                setEditTitleDraft(vn.title);
                              }}
                              className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
                            >
                              Bewerk
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </GlowCard>

        {/* RIGHT COLUMN (Desktop 3 stacked cards | Mobile bottom Knowledge OS strip) */}
        <div className="lg:col-span-3 space-y-3 lg:space-y-3.5">
          <div className="lg:hidden text-sm font-bold text-white px-0.5">Knowledge OS</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-col gap-3.5 items-stretch">
            <GlowCard
              as="section"
              reducedMotion={reducedMotion}
              delay={0.11}
              className="rounded-2xl p-3.5 sm:p-4 flex flex-col gap-2.5"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <GitFork className="h-4 w-4 text-slate-300" />
                <span>Knowledge Graph</span>
              </div>
              <div className="h-[215px]">
                <KnowledgeGraphCanvas
                  nodes={voiceGraphNodes}
                  edges={SEED_GRAPH_EDGES}
                  activeNodeId="g-3"
                  onSelectNode={onSelectGraphNode}
                  tall
                  reducedMotion={reducedMotion}
                />
              </div>
            </GlowCard>

            <GlowCard
              as="section"
              reducedMotion={reducedMotion}
              delay={0.15}
              className="rounded-2xl p-3.5 sm:p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Link2 className="h-4 w-4 text-slate-300" />
                <span>Backlinks</span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {[
                  { label: 'Midnight Drive (Vocal Mix)', view: 'overview' as NavView },
                  { label: 'Vocal Studio / DAW Preview', view: 'overview' as NavView },
                  { label: 'Live FX Chain Presets', view: 'notes' as NavView },
                  { label: 'Recente Sessies 18 Jan 2027', view: 'feed' as NavView },
                ].map((item) => (
                  <li key={item.label}>
                    <motion.button
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 3 }}
                      onClick={() => onNavigate(item.view)}
                      className="flex items-start gap-2 text-left text-slate-200/90 hover:text-[#22D3EE] transition-colors cursor-pointer leading-snug"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                      <span>{item.label}</span>
                    </motion.button>
                  </li>
                ))}
              </ul>
            </GlowCard>

            <GlowCard
              as="section"
              reducedMotion={reducedMotion}
              delay={0.19}
              className="rounded-2xl p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Tag className="h-4 w-4 text-slate-300" />
                <span>Tags</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VOICENOTE_TAGS.map((tag) => (
                  <motion.button
                    key={tag}
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                    onClick={() => {
                      onNavigate('notes');
                      onToast(`Notities geopend op tag ${tag}.`);
                    }}
                    className="rounded-full border border-white/[0.11] bg-[#0B1325]/85 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-[#22D3EE]/50 hover:text-white transition-all cursor-pointer"
                  >
                    {tag}
                  </motion.button>
                ))}
              </div>
            </GlowCard>
          </div>
        </div>
      </div>
    </div>
  );
}
