import type {
  DawSession,
  FeedPost,
  KnowledgeNote,
  SplitSheetEntry,
  VaultItem,
  VoiceNote,
} from '../types/studio285';

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function adjustBpmMultiplier(bpm: number, mode: 'half' | 'double'): number {
  if (mode === 'half') {
    const next = Math.round(bpm / 2);
    return Math.max(50, next);
  }
  const next = Math.round(bpm * 2);
  return Math.min(220, next);
}

export function calculatePollPercentages(votesA: number, votesB: number): {
  percentA: number;
  percentB: number;
  total: number;
} {
  const safeA = Math.max(0, votesA);
  const safeB = Math.max(0, votesB);
  const total = safeA + safeB;
  if (total === 0) {
    return { percentA: 50, percentB: 50, total: 0 };
  }
  const percentA = Math.round((safeA / total) * 100);
  return {
    percentA,
    percentB: 100 - percentA,
    total,
  };
}

export function validateSplitPercentages(percentages: number[]): {
  valid: boolean;
  total: number;
  message: string;
} {
  if (percentages.length < 2) {
    return { valid: false, total: 0, message: 'Voeg minimaal twee rechthebbenden toe.' };
  }
  const hasInvalid = percentages.some((p) => !Number.isFinite(p) || p <= 0 || p > 100);
  if (hasInvalid) {
    return { valid: false, total: 0, message: 'Elk aandeel moet tussen 1 en 99 procent liggen.' };
  }
  const total = percentages.reduce((sum, val) => sum + val, 0);
  if (total !== 100) {
    return {
      valid: false,
      total,
      message: `Totaal is ${total}% maar moet exact 100% zijn.`,
    };
  }
  return { valid: true, total: 100, message: 'Split verhouding klopt exact.' };
}

export function calculateEffectiveRoundTripMs(
  bufferSize: 64 | 128 | 256,
  sampleRate: '44.1 kHz' | '48 kHz' | '96 kHz',
  offsetMs: number
): { dspRenderMs: number; roundTripMs: number } {
  const rateHz = sampleRate === '96 kHz' ? 96000 : sampleRate === '44.1 kHz' ? 44100 : 48000;
  const singleBufferMs = (bufferSize / rateHz) * 1000;
  const dspRenderMs = Number(Math.max(0.4, singleBufferMs * 0.6).toFixed(1));
  const hardwareOverheadMs = 7.4;
  const roundTripMs = Number(Math.max(2.1, singleBufferMs * 2 + hardwareOverheadMs + offsetMs).toFixed(1));
  return { dspRenderMs, roundTripMs };
}

export interface GlobalSearchResult {
  id: string;
  kind: 'Sessie' | 'Feed Track' | 'Notitie' | 'VoiceNote' | 'Vault' | 'Split';
  title: string;
  subtitle: string;
  targetView: 'overview' | 'feed' | 'memo' | 'notes' | 'vault';
  targetId: string;
}

export function runGlobalSearch(
  query: string,
  sources: {
    sessions: DawSession[];
    posts: FeedPost[];
    notes: KnowledgeNote[];
    voiceNotes: VoiceNote[];
    vaultItems: VaultItem[];
    splits: SplitSheetEntry[];
  }
): GlobalSearchResult[] {
  const q = query.trim().toLowerCase();
  const results: GlobalSearchResult[] = [];

  for (const s of sources.sessions) {
    const hay = `${s.title} ${s.bpm} ${s.musicalKey} ${s.vocalChain} ${s.mode}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `session-${s.id}`,
        kind: 'Sessie',
        title: s.title,
        subtitle: `${s.bpm} BPM • ${s.musicalKey} • ${s.mode}`,
        targetView: 'overview',
        targetId: s.id,
      });
    }
  }

  for (const p of sources.posts) {
    const hay = `${p.title} ${p.beatName} ${p.creatorName} ${p.creatorHandle} ${p.tags.join(' ')} ${p.fxChain.join(' ')}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `post-${p.id}`,
        kind: 'Feed Track',
        title: p.title,
        subtitle: `${p.creatorName} • ${p.beatName} (${p.bpm} BPM, ${p.musicalKey})`,
        targetView: 'feed',
        targetId: p.id,
      });
    }
  }

  for (const n of sources.notes) {
    const hay = `${n.title} ${n.folderName} ${n.summary} ${n.tags.join(' ')}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `note-${n.id}`,
        kind: 'Notitie',
        title: n.title,
        subtitle: `${n.folderName} • ${n.tags.slice(0, 3).join(' ')}`,
        targetView: 'notes',
        targetId: n.id,
      });
    }
  }

  for (const v of sources.voiceNotes) {
    const hay = `${v.title} ${v.note} ${v.category} ${v.bpm} ${v.musicalKey}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `memo-${v.id}`,
        kind: 'VoiceNote',
        title: v.title,
        subtitle: `${v.category} • ${formatTimecode(v.durationSec)} • ${v.bpm} BPM`,
        targetView: 'memo',
        targetId: v.id,
      });
    }
  }

  for (const item of sources.vaultItems) {
    const hay = `${item.title} ${item.type} ${item.format} ${item.splitRatio}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `vault-${item.id}`,
        kind: 'Vault',
        title: item.title,
        subtitle: `${item.type} • Split ${item.splitRatio} • ${item.format}`,
        targetView: 'vault',
        targetId: item.id,
      });
    }
  }

  for (const sp of sources.splits) {
    const hay = `${sp.trackTitle} ${sp.status} ${sp.parties.map((p) => p.name).join(' ')}`.toLowerCase();
    if (!q || hay.includes(q)) {
      results.push({
        id: `split-${sp.id}`,
        kind: 'Split',
        title: `Split Sheet: ${sp.trackTitle}`,
        subtitle: `${sp.status} • ${sp.parties.map((p) => `${p.name} ${p.percentage}%`).join(' / ')}`,
        targetView: 'vault',
        targetId: sp.id,
      });
    }
  }

  return results.slice(0, 14);
}
