export type NavView =
  | 'overview'
  | 'feed'
  | 'memo'
  | 'notes'
  | 'vault'
  | 'account'
  | 'menu';

export type AccountSubTab =
  | 'profile'
  | 'chat'
  | 'billing'
  | 'audio'
  | 'security';

export interface DawTrack {
  id: string;
  name: string;
  color: 'cyan' | 'violet' | 'amber' | 'emerald' | 'slate';
  muted: boolean;
  solo: boolean;
  level: number; // 0 to 100
  waveformType: 'vocal' | 'double' | 'adlibs' | 'harmony' | 'instrumental';
}

export interface DawSession {
  id: string;
  title: string;
  bpm: number;
  musicalKey: string;
  camelot: string;
  timeSignature: string;
  mode: 'Vocal Studio' | 'Productie' | 'Visual Studio Suite';
  status: 'LIVE • Gedistribueerd' | 'In Mix' | 'Concept';
  storage: 'Cloud Sync' | 'Lokaal';
  updatedAt: string;
  vocalChain: string;
  routing: string;
  tracks: DawTrack[];
}

export interface ActivityEvent {
  id: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  category: 'export' | 'take' | 'preset' | 'collab';
}

export interface AudioPoll {
  id: string;
  trackTitle: string;
  question: string;
  versionALabel: string;
  versionBLabel: string;
  votesA: number;
  votesB: number;
  userVote: 'A' | 'B' | null;
}

export interface CollabRadarItem {
  id: string;
  creatorName: string;
  handle: string;
  avatarInitials: string;
  avatarGradient: string;
  trackTitle: string;
  seekingRole: string;
  bpm: number;
  musicalKey: string;
  camelot: string;
  vibe: string;
  matched: boolean;
}

export interface TimestampComment {
  id: string;
  author: string;
  handle: string;
  timeSec: number;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  title: string;
  beatName: string;
  creatorName: string;
  creatorHandle: string;
  creatorInitials: string;
  creatorGradient: string;
  originalBy: string;
  bpm: number;
  musicalKey: string;
  durationSec: number;
  category: 'Voor jou' | 'Trending Beats' | 'Duetten' | 'Collab Oproepen' | 'AI FX Picks' | 'Volgend' | 'Vocal Stems' | 'Live Sessions';
  caption: string;
  tags: string[];
  fxChain: string[];
  likes: number;
  liked: boolean;
  shares: number;
  remixCountLabel: string;
  isLiveRemix: boolean;
  c2paMode: 'algorithmicallyEnhanced' | 'humanRecorded';
  allowRemix: boolean;
  splitRatio: string;
  stems: { name: string; downloadable: boolean; license: string }[];
  lineage: string[];
  comments: TimestampComment[];
}

export type VoiceNoteCategory = 'Hook idee' | 'Beat / drum' | 'Gesproken memo' | 'Acapella';

export interface VoiceNote {
  id: string;
  title: string;
  note: string;
  category: VoiceNoteCategory;
  durationSec: number;
  bpm: number;
  musicalKey: string;
  camelot: string;
  sampleRate: string;
  createdAt: string;
  cloudSynced: boolean;
  fxUsed: string[];
  linkedNoteId?: string;
  hasRealAudio?: boolean;
  peaks: number[];
}

export interface SignalStep {
  order: number;
  stage: string;
  plugin: string;
  detail: string;
}

export interface KnowledgeFolder {
  id: string;
  name: string;
  count: number;
}

export interface KnowledgeNote {
  id: string;
  folderId: string;
  folderName: string;
  title: string;
  breadcrumb: string;
  updatedAt: string;
  favorite: boolean;
  isVocalChain: boolean;
  summary: string;
  signalPath: SignalStep[];
  feedbackPoints: string[];
  bodyParagraphs: string[];
  tags: string[];
  backlinks: { id: string; label: string; targetView: NavView; targetId?: string }[];
}

export interface KnowledgeGraphNode {
  id: string;
  label: string;
  x: number; // percentage 0 to 100
  y: number; // percentage 0 to 100
  color: 'cyan' | 'violet' | 'amber';
  noteId?: string;
  tag?: string;
}

export interface VaultItem {
  id: string;
  title: string;
  type: 'Beat' | 'Vocal Stem' | 'Vocal Chain Preset';
  bpm?: number;
  musicalKey?: string;
  format: string;
  allowFeedDuet: boolean;
  splitRatio: string;
  c2paCertified: boolean;
  downloads: number;
  updatedAt: string;
}

export interface SplitSheetEntry {
  id: string;
  trackTitle: string;
  parties: { name: string; role: string; percentage: number; agreed: boolean; timestamp: string }[];
  status: 'Akkoord' | 'In afwachting';
  licenseType: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  senderName: string;
  text: string;
  time: string;
  attachment?: {
    type: 'audio' | 'preset';
    title: string;
    meta: string;
    bpm?: number;
    musicalKey?: string;
  };
}

export interface ChatThread {
  id: string;
  name: string;
  handle: string;
  role: string;
  initials: string;
  gradient: string;
  online: boolean;
  unread: number;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
  type: 'comment' | 'remix' | 'split' | 'listen';
  targetView: NavView;
}

export interface TeamCollaborator {
  id: string;
  name: string;
  handle: string;
  project: string;
  role: 'Eigenaar' | 'Bewerker' | 'Reviewer' | 'Alleen luisteren';
  lastActive: string;
}

export interface ApiKeyItem {
  id: string;
  label: string;
  prefix: string;
  scope: string;
  createdAt: string;
  active: boolean;
}

export interface UserProfile {
  displayName: string;
  handle: string;
  tier: string;
  tierSubtitle: string;
  bio: string;
  roles: string[];
  availableForCollabs: boolean;
  followers: number;
  following: number;
  pinnedTracks: string[];
  sampleRate: '44.1 kHz' | '48 kHz' | '96 kHz';
  bufferSize: 64 | 128 | 256;
  micMonitoring: boolean;
  latencyOffsetMs: number;
  defaultVocalPreset: string;
  autoLevelTakes: boolean;
  reducedMotion: boolean;
  screenReaderLive: boolean;
  defaultVoiceNotePrivate: boolean;
  defaultRemixPolicy: 'Alleen luisteren' | 'Open voor Remix met credit' | 'Alleen op uitnodiging';
  c2paVocalCleanup: boolean;
  c2paGenerativeDisclosure: boolean;
}

export interface StorageMetrics {
  localUsedMb: number;
  localQuotaMb: number;
  persistent: boolean;
  opfsSupported: boolean;
  cloudUsedGb: number;
  cloudQuotaGb: number;
}
