import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type {
  AccountSubTab,
  ActivityEvent,
  ApiKeyItem,
  AudioPoll,
  ChatThread,
  CollabRadarItem,
  DawSession,
  FeedPost,
  KnowledgeFolder,
  KnowledgeGraphNode,
  KnowledgeNote,
  NavView,
  NotificationItem,
  SplitSheetEntry,
  StorageMetrics,
  TeamCollaborator,
  UserProfile,
  VaultItem,
  VoiceNote,
} from './types/studio285';
import {
  SEED_ACTIVITIES,
  SEED_API_KEYS,
  SEED_AUDIO_POLL,
  SEED_CHAT_THREADS,
  SEED_COLLAB_RADAR,
  SEED_COLLABORATORS,
  SEED_FEED_POSTS,
  SEED_FOLDERS,
  SEED_NOTES,
  SEED_NOTIFICATIONS,
  SEED_PROFILE,
  SEED_SESSIONS,
  SEED_SPLITS,
  SEED_VAULT_ITEMS,
  SEED_VOICENOTES,
} from './data/seedData';
import { getStorageMetrics } from './services/localAudioStore';
import type { DawHandoffPayload } from './services/dawBridge';
import type { GlobalSearchResult } from './utils/studioLogic';
import { TopHeader } from './components/layout/TopHeader';
import { DesktopSidebar } from './components/layout/DesktopSidebar';
import { FloatingBottomNav } from './components/layout/FloatingBottomNav';
import { CommandPalette } from './components/layout/CommandPalette';
import {
  DawHandoffModal,
  NewSessionModal,
  NotificationDrawer,
  ToastStack,
} from './components/layout/GlobalModals';
import { OverviewView } from './views/OverviewView';
import { QuantumFeedView } from './views/QuantumFeedView';
import { VoiceNotesView } from './views/VoiceNotesView';
import { KnowledgeOSView } from './views/KnowledgeOSView';
import { VaultView } from './views/VaultView';
import { AccountCenterView } from './views/AccountCenterView';
import { MenuHubView } from './views/MenuHubView';
import { useGlobalCard3D } from './hooks/useGlobalCard3D';

const STORAGE_KEY = 'studio285_hub_state_v1';

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('overview');
  const [activeAccountTab, setActiveAccountTab] = useState<AccountSubTab>('profile');

  const [profile, setProfile] = useState<UserProfile>(() => loadPersisted('profile', SEED_PROFILE));
  const [sessions, setSessions] = useState<DawSession[]>(() => loadPersisted('sessions', SEED_SESSIONS));
  const [activeSessionId, setActiveSessionId] = useState<string>(SEED_SESSIONS[0].id);
  const [activities, setActivities] = useState<ActivityEvent[]>(() =>
    loadPersisted('activities', SEED_ACTIVITIES)
  );
  const [audioPoll, setAudioPoll] = useState<AudioPoll>(() => loadPersisted('poll', SEED_AUDIO_POLL));
  const [collabRadar, setCollabRadar] = useState<CollabRadarItem[]>(() =>
    loadPersisted('radar', SEED_COLLAB_RADAR)
  );
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>(() => loadPersisted('feed', SEED_FEED_POSTS));
  const [activePostId, setActivePostId] = useState<string>(SEED_FEED_POSTS[0].id);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>(() =>
    loadPersisted('voicenotes', SEED_VOICENOTES)
  );
  const [folders, setFolders] = useState<KnowledgeFolder[]>(() =>
    loadPersisted('folders', SEED_FOLDERS)
  );
  const [notes, setNotes] = useState<KnowledgeNote[]>(() => loadPersisted('notes', SEED_NOTES));
  const [activeNoteId, setActiveNoteId] = useState<string>(SEED_NOTES[0].id);
  const [vaultItems, setVaultItems] = useState<VaultItem[]>(() =>
    loadPersisted('vault', SEED_VAULT_ITEMS)
  );
  const [splits, setSplits] = useState<SplitSheetEntry[]>(() => loadPersisted('splits', SEED_SPLITS));
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() =>
    loadPersisted('chats', SEED_CHAT_THREADS)
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(SEED_CHAT_THREADS[0].id);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadPersisted('notifications', SEED_NOTIFICATIONS)
  );
  const [collaborators, setCollaborators] = useState<TeamCollaborator[]>(() =>
    loadPersisted('collaborators', SEED_COLLABORATORS)
  );
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(() => loadPersisted('apikeys', SEED_API_KEYS));
  const [storageMetrics, setStorageMetrics] = useState<StorageMetrics>({
    localUsedMb: 148,
    localQuotaMb: 4096,
    persistent: false,
    opfsSupported: true,
    cloudUsedGb: 412,
    cloudQuotaGb: 1000,
  });

  // Global overlays & toasts
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [dawPayload, setDawPayload] = useState<DawHandoffPayload | null>(null);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const pushToast = useCallback((message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshStorage = useCallback(async () => {
    const m = await getStorageMetrics();
    setStorageMetrics(m);
  }, []);

  useEffect(() => {
    refreshStorage();
  }, [refreshStorage]);

  useGlobalCard3D(profile.reducedMotion);

  // Persist user mutations to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_profile`, JSON.stringify(profile));
      localStorage.setItem(`${STORAGE_KEY}_sessions`, JSON.stringify(sessions));
      localStorage.setItem(`${STORAGE_KEY}_activities`, JSON.stringify(activities));
      localStorage.setItem(`${STORAGE_KEY}_poll`, JSON.stringify(audioPoll));
      localStorage.setItem(`${STORAGE_KEY}_radar`, JSON.stringify(collabRadar));
      localStorage.setItem(`${STORAGE_KEY}_feed`, JSON.stringify(feedPosts));
      localStorage.setItem(`${STORAGE_KEY}_voicenotes`, JSON.stringify(voiceNotes));
      localStorage.setItem(`${STORAGE_KEY}_folders`, JSON.stringify(folders));
      localStorage.setItem(`${STORAGE_KEY}_notes`, JSON.stringify(notes));
      localStorage.setItem(`${STORAGE_KEY}_vault`, JSON.stringify(vaultItems));
      localStorage.setItem(`${STORAGE_KEY}_splits`, JSON.stringify(splits));
      localStorage.setItem(`${STORAGE_KEY}_chats`, JSON.stringify(chatThreads));
      localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY}_collaborators`, JSON.stringify(collaborators));
      localStorage.setItem(`${STORAGE_KEY}_apikeys`, JSON.stringify(apiKeys));
    } catch {
      // Ignore storage quota exceptions for metadata
    }
  }, [
    profile,
    sessions,
    activities,
    audioPoll,
    collabRadar,
    feedPosts,
    voiceNotes,
    folders,
    notes,
    vaultItems,
    splits,
    chatThreads,
    notifications,
    collaborators,
    apiKeys,
  ]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavigate = (view: NavView, subTab?: AccountSubTab) => {
    setActiveView(view);
    if (subTab) {
      setActiveAccountTab(subTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchDaw = (workspace: 'vocal' | 'production' | 'visual', title: string) => {
    const active = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
    setDawPayload({
      title,
      workspace,
      assetId: active.id,
      presetId: active.vocalChain,
      bpm: active.bpm,
      musicalKey: active.musicalKey,
      storageMode: active.storage,
    });
  };

  const handleSelectSearchResult = (res: GlobalSearchResult) => {
    setActiveView(res.targetView);
    if (res.targetView === 'overview') setActiveSessionId(res.targetId);
    if (res.targetView === 'feed') setActivePostId(res.targetId);
    if (res.targetView === 'notes') setActiveNoteId(res.targetId);
    pushToast(`Geopend: ${res.title}`);
  };

  const handleCreateSession = (newSess: DawSession) => {
    setSessions((prev) => [newSess, ...prev]);
    setActiveSessionId(newSess.id);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `Nieuwe sessie gestart: ${newSess.title}`,
        subtitle: `${newSess.bpm} BPM • ${newSess.musicalKey} • ${newSess.mode}`,
        timeAgo: 'Zojuist',
        category: 'take',
      },
      ...prev,
    ]);
    pushToast(`Sessie "${newSess.title}" gestart en klaar in Vocal Studio.`);
  };

  const handleToggleTrackMute = (sessionId: string, trackId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id !== sessionId
          ? s
          : {
              ...s,
              tracks: s.tracks.map((t) => (t.id === trackId ? { ...t, muted: !t.muted } : t)),
            }
      )
    );
  };

  const handleToggleTrackSolo = (sessionId: string, trackId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id !== sessionId
          ? s
          : {
              ...s,
              tracks: s.tracks.map((t) => (t.id === trackId ? { ...t, solo: !t.solo } : t)),
            }
      )
    );
  };

  const handleVotePoll = (choice: 'A' | 'B') => {
    setAudioPoll((prev) => {
      if (prev.userVote === choice) return prev;
      let votesA = prev.votesA;
      let votesB = prev.votesB;
      if (prev.userVote === 'A') votesA = Math.max(0, votesA - 1);
      if (prev.userVote === 'B') votesB = Math.max(0, votesB - 1);
      if (choice === 'A') votesA += 1;
      if (choice === 'B') votesB += 1;
      return { ...prev, votesA, votesB, userVote: choice };
    });
    pushToast(`Jouw stem op Versie ${choice} is direct verwerkt.`);
  };

  const handleToggleCollabMatch = (id: string) => {
    setCollabRadar((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextMatched = !item.matched;
        pushToast(
          nextMatched
            ? `Match met ${item.creatorName}! Projectchat ontgrendeld in Studio Chat.`
            : `Match met ${item.creatorName} ingetrokken.`
        );
        return { ...item, matched: nextMatched };
      })
    );
  };

  const handlePublishVoiceNoteToFeed = (vn: VoiceNote) => {
    const newPost: FeedPost = {
      id: `fp-${Date.now()}`,
      title: vn.title,
      beatName: vn.title,
      creatorName: profile.displayName,
      creatorHandle: profile.handle,
      creatorInitials: 'JD',
      creatorGradient: 'from-[#22D3EE] via-[#3B82F6] to-[#A855F7]',
      originalBy: profile.displayName,
      bpm: vn.bpm,
      musicalKey: vn.musicalKey,
      durationSec: vn.durationSec,
      category: 'Vocal Stems',
      caption: vn.note,
      tags: ['#VoiceNote', `#${vn.musicalKey}`, '#Studio285'],
      fxChain: vn.fxUsed.length > 0 ? vn.fxUsed : ['Neural Pitch v5'],
      likes: 1,
      liked: true,
      shares: 0,
      remixCountLabel: 'Nieuwe stem',
      isLiveRemix: false,
      c2paMode: 'humanRecorded',
      allowRemix: true,
      splitRatio: '50 / 50',
      stems: [{ name: `${vn.title}.wav`, downloadable: true, license: '50 / 50 Split' }],
      lineage: [`VoiceNote Drop: ${profile.displayName} (${vn.bpm} BPM, ${vn.musicalKey})`],
      comments: [],
    };
    setFeedPosts((prev) => [newPost, ...prev]);
    setActivePostId(newPost.id);
    setActiveView('feed');
    pushToast(`"${vn.title}" gepubliceerd in de Quantum Feed.`);
  };

  const handleLinkVoiceNoteToKnowledge = (vn: VoiceNote) => {
    const newNote: KnowledgeNote = {
      id: `note-${Date.now()}`,
      folderId: 'f-lyrics',
      folderName: 'Songwriting & Lyrics',
      title: `VoiceNote: ${vn.title}`,
      breadcrumb: `Mappen > Songwriting & Lyrics > ${vn.title}`,
      updatedAt: 'Zojuist gekoppeld',
      favorite: false,
      isVocalChain: false,
      summary: vn.note,
      signalPath: [],
      feedbackPoints: [`Tempo: ${vn.bpm} BPM • Toonsoort: ${vn.musicalKey} (${vn.camelot})`],
      bodyParagraphs: [
        `Gekoppelde lokale VoiceNote (${vn.sampleRate}). Gebruik deze aantekening om tekst en arrangement verder uit te werken.`,
      ],
      tags: ['#voicenote', '#midnight-drive', `#${vn.bpm}bpm`],
      backlinks: [{ id: `bl-${Date.now()}`, label: `VoiceNote: ${vn.title}`, targetView: 'memo' }],
    };
    setNotes((prev) => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
    setActiveView('notes');
    pushToast(`VoiceNote "${vn.title}" gekoppeld aan een nieuwe Knowledge OS notitie.`);
  };

  const handleExportNoteAsPreset = (note: KnowledgeNote) => {
    const newPreset: VaultItem = {
      id: `v-${Date.now()}`,
      title: `${note.title} (Preset)`,
      type: 'Vocal Chain Preset',
      format: `.s285 Preset • ${note.signalPath.length || 4} DSP Modules`,
      allowFeedDuet: true,
      splitRatio: 'Vrij gebruik (Credit)',
      c2paCertified: true,
      downloads: 0,
      updatedAt: 'Zojuist geëxporteerd',
    };
    setVaultItems((prev) => [newPreset, ...prev]);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `DAW Preset geëxporteerd: ${note.title}`,
        subtitle: 'Beschikbaar in Rechtenkluis en Vocal Studio',
        timeAgo: 'Zojuist',
        category: 'preset',
      },
      ...prev,
    ]);
    pushToast(`"${note.title}" opgeslagen als DAW Preset in de Rechtenkluis.`);
  };

  const handleShareNoteToCommunity = (note: KnowledgeNote) => {
    const newPost: FeedPost = {
      id: `fp-${Date.now()}`,
      title: `${note.title} (Community Preset)`,
      beatName: 'Midnight Drive',
      creatorName: profile.displayName,
      creatorHandle: profile.handle,
      creatorInitials: 'JD',
      creatorGradient: 'from-[#F5B731] via-[#3B82F6] to-[#A855F7]',
      originalBy: profile.displayName,
      bpm: 126,
      musicalKey: 'Am',
      durationSec: 92,
      category: 'AI FX Picks',
      caption: note.summary,
      tags: note.tags.slice(0, 3),
      fxChain: ['Neural Pitch v5', 'Quantum Reverb', 'Harmony AI'],
      likes: 1,
      liked: true,
      shares: 0,
      remixCountLabel: 'Preset gedeeld',
      isLiveRemix: false,
      c2paMode: 'algorithmicallyEnhanced',
      allowRemix: true,
      splitRatio: 'Vrij gebruik (Credit)',
      stems: [{ name: `${note.title}.s285`, downloadable: true, license: 'Vrij gebruik' }],
      lineage: [`Vocal Chain door ${profile.displayName}`],
      comments: [],
    };
    setFeedPosts((prev) => [newPost, ...prev]);
    setActivePostId(newPost.id);
    setActiveView('feed');
    pushToast(`Vocal Chain "${note.title}" gedeeld met de Quantum Feed community.`);
  };

  const handleOpenChatWithCreator = (creatorName: string) => {
    const found = chatThreads.find((t) =>
      t.name.toLowerCase().includes(creatorName.split(' ')[0].toLowerCase())
    );
    if (found) {
      setActiveThreadId(found.id);
    }
    setActiveAccountTab('chat');
    setActiveView('account');
    pushToast(`Studio Chat geopend met ${creatorName}.`);
  };

  const handleSendChatMessage = (
    threadId: string,
    text: string,
    attachType?: 'audio' | 'preset'
  ) => {
    const nowTime = new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    setChatThreads((prev) =>
      prev.map((th) => {
        if (th.id !== threadId) return th;
        return {
          ...th,
          unread: 0,
          messages: [
            ...th.messages,
            {
              id: `msg-${Date.now()}`,
              sender: 'me',
              senderName: profile.displayName,
              text,
              time: nowTime,
              attachment:
                attachType === 'audio'
                  ? {
                      type: 'audio',
                      title: 'Midnight Drive • Mix 4 Preview',
                      meta: '126 BPM • Am • 01:35',
                      bpm: 126,
                      musicalKey: 'Am',
                    }
                  : attachType === 'preset'
                  ? {
                      type: 'preset',
                      title: 'JD Legacy Vocal Chain v4.2',
                      meta: '6 DSP Modules • Sync klaar',
                    }
                  : undefined,
            },
          ],
        };
      })
    );
    pushToast('Bericht verzonden in Studio Chat.');
  };

  const handleSelectGraphNodeGlobal = (node: KnowledgeGraphNode) => {
    if (node.noteId) {
      setActiveNoteId(node.noteId);
    }
    setActiveView('notes');
    pushToast(`Knowledge OS geopend op ${node.label}.`);
  };

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadChats = chatThreads.reduce((sum, th) => sum + th.unread, 0);

  return (
    <div
      data-reduced-motion={profile.reducedMotion ? 'true' : 'false'}
      className="min-h-screen studio-nebula-bg text-[#F8FAFC] flex flex-col"
    >
      <TopHeader
        profile={profile}
        storageMetrics={storageMetrics}
        unreadNotifications={unreadNotifications}
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCommandPalette={() => setCmdOpen(true)}
        onOpenNotifications={() => setNotifOpen(true)}
        onLaunchDaw={handleLaunchDaw}
      />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        <DesktopSidebar
          activeView={activeView}
          activeAccountTab={activeAccountTab}
          unreadChats={unreadChats}
          profile={profile}
          onNavigate={handleNavigate}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10">
          <motion.div
            key={`${activeView}-${activeView === 'account' ? activeAccountTab : ''}`}
            initial={profile.reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
              {activeView === 'overview' && (
                <OverviewView
                  profile={profile}
                  sessions={sessions}
                  activeSessionId={activeSessionId}
                  activities={activities}
                  audioPoll={audioPoll}
                  collabRadar={collabRadar}
                  storageMetrics={storageMetrics}
                  exportedWavCount={42}
                  recordedVocalsCount={145 + voiceNotes.length}
                  onSelectSession={setActiveSessionId}
                  onToggleTrackMute={handleToggleTrackMute}
                  onToggleTrackSolo={handleToggleTrackSolo}
                  onOpenNewSession={() => setNewSessionOpen(true)}
                  onOpenDawHandoff={setDawPayload}
                  onVotePoll={handleVotePoll}
                  onToggleCollabMatch={handleToggleCollabMatch}
                  onNavigate={handleNavigate}
                  onToast={pushToast}
                />
              )}

              {activeView === 'feed' && (
                <QuantumFeedView
                  posts={feedPosts}
                  activePostId={activePostId}
                  profile={profile}
                  onSelectPost={setActivePostId}
                  onToggleLike={(id) =>
                    setFeedPosts((prev) =>
                      prev.map((p) =>
                        p.id === id
                          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
                          : p
                      )
                    )
                  }
                  onAddComment={(postId, timeSec, text) =>
                    setFeedPosts((prev) =>
                      prev.map((p) =>
                        p.id !== postId
                          ? p
                          : {
                              ...p,
                              comments: [
                                {
                                  id: `cm-${Date.now()}`,
                                  author: profile.displayName,
                                  handle: profile.handle,
                                  timeSec,
                                  text,
                                  createdAt: 'Zojuist',
                                },
                                ...p.comments,
                              ],
                            }
                      )
                    )
                  }
                  onAddFeedPost={(newPost) => {
                    setFeedPosts((prev) => [newPost, ...prev]);
                    setActivePostId(newPost.id);
                    pushToast(`"${newPost.title}" staat nu bovenaan in de Quantum Feed.`);
                  }}
                  onOpenDawHandoff={setDawPayload}
                  onOpenChatWithCreator={handleOpenChatWithCreator}
                  onToast={pushToast}
                />
              )}

              {activeView === 'memo' && (
                <VoiceNotesView
                  voiceNotes={voiceNotes}
                  folders={folders}
                  notes={notes}
                  profile={profile}
                  onAddVoiceNote={(vn) => {
                    setVoiceNotes((prev) => [vn, ...prev]);
                    refreshStorage();
                  }}
                  onUpdateVoiceNote={(updated) =>
                    setVoiceNotes((prev) => prev.map((v) => (v.id === updated.id ? updated : v)))
                  }
                  onToggleCloudSync={(id) => {
                    setVoiceNotes((prev) =>
                      prev.map((v) => (v.id === id ? { ...v, cloudSynced: !v.cloudSynced } : v))
                    );
                    pushToast('Synchronisatiestatus voor deze VoiceNote bijgewerkt.');
                  }}
                  onPublishToFeed={handlePublishVoiceNoteToFeed}
                  onLinkToKnowledgeNote={handleLinkVoiceNoteToKnowledge}
                  onAddFolder={(name) =>
                    setFolders((prev) => [...prev, { id: `f-${Date.now()}`, name, count: 0 }])
                  }
                  onSelectNoteFromVoice={(noteId) => {
                    setActiveNoteId(noteId);
                    setActiveView('notes');
                  }}
                  onOpenDawHandoff={setDawPayload}
                  onNavigate={handleNavigate}
                  onSelectGraphNode={handleSelectGraphNodeGlobal}
                  onToast={pushToast}
                />
              )}

              {activeView === 'notes' && (
                <KnowledgeOSView
                  folders={folders}
                  notes={notes}
                  activeNoteId={activeNoteId}
                  reducedMotion={profile.reducedMotion}
                  onSelectNote={setActiveNoteId}
                  onAddFolder={(name) =>
                    setFolders((prev) => [...prev, { id: `f-${Date.now()}`, name, count: 0 }])
                  }
                  onAddNote={(newNote) => {
                    setNotes((prev) => [newNote, ...prev]);
                    setActiveNoteId(newNote.id);
                  }}
                  onUpdateNote={(updated) =>
                    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
                  }
                  onToggleFavorite={(id) =>
                    setNotes((prev) =>
                      prev.map((n) => (n.id === id ? { ...n, favorite: !n.favorite } : n))
                    )
                  }
                  onExportAsDawPreset={handleExportNoteAsPreset}
                  onShareNoteToCommunity={handleShareNoteToCommunity}
                  onNavigateBacklink={(view, targetId) => {
                    setActiveView(view);
                    if (view === 'overview' && targetId) setActiveSessionId(targetId);
                    if (view === 'feed' && targetId) setActivePostId(targetId);
                  }}
                  onToast={pushToast}
                />
              )}

              {activeView === 'vault' && (
                <VaultView
                  vaultItems={vaultItems}
                  splits={splits}
                  onToggleFeedDuet={(id) => {
                    setVaultItems((prev) =>
                      prev.map((i) =>
                        i.id === id ? { ...i, allowFeedDuet: !i.allowFeedDuet } : i
                      )
                    );
                    pushToast('Feed duet toestemming bijgewerkt in de Rechtenkluis.');
                  }}
                  onUpdateSplitRatio={(id, ratio) => {
                    setVaultItems((prev) =>
                      prev.map((i) => (i.id === id ? { ...i, splitRatio: ratio } : i))
                    );
                    pushToast(`Split verhouding aangepast naar ${ratio}.`);
                  }}
                  onAddVaultItem={(item) => setVaultItems((prev) => [item, ...prev])}
                  onAddSplitSheet={(entry) => setSplits((prev) => [entry, ...prev])}
                  onConfirmSplit={(splitId) => {
                    const nowStr = new Date().toLocaleDateString('nl-NL', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    });
                    setSplits((prev) =>
                      prev.map((sp) =>
                        sp.id !== splitId
                          ? sp
                          : {
                              ...sp,
                              status: 'Akkoord',
                              parties: sp.parties.map((p) => ({
                                ...p,
                                agreed: true,
                                timestamp: p.agreed ? p.timestamp : `${nowStr} • Akkoord`,
                              })),
                            }
                      )
                    );
                    pushToast('Split Sheet akkoord vastgelegd met tijdstempel.');
                  }}
                  onOpenDawHandoff={setDawPayload}
                  onToast={pushToast}
                />
              )}

              {activeView === 'account' && (
                <AccountCenterView
                  activeSubTab={activeAccountTab}
                  onChangeSubTab={setActiveAccountTab}
                  profile={profile}
                  storageMetrics={storageMetrics}
                  chatThreads={chatThreads}
                  activeThreadId={activeThreadId}
                  collaborators={collaborators}
                  apiKeys={apiKeys}
                  notes={notes}
                  onSelectThread={(id) => {
                    setActiveThreadId(id);
                    setChatThreads((prev) =>
                      prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t))
                    );
                  }}
                  onSendChatMessage={handleSendChatMessage}
                  onUpdateProfile={(partial) => setProfile((prev) => ({ ...prev, ...partial }))}
                  onRefreshStorage={refreshStorage}
                  onUpdateCollaboratorRole={(id, role) => {
                    setCollaborators((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, role } : c))
                    );
                    pushToast(`Collaborator rol gewijzigd naar ${role}.`);
                  }}
                  onCreateApiKey={(label) => {
                    const rand = Math.random().toString(36).slice(2, 6);
                    setApiKeys((prev) => [
                      {
                        id: `key-${Date.now()}`,
                        label,
                        prefix: `s285_live_${rand}••••9f2a`,
                        scope: 'presets:sync, feed:read',
                        createdAt: 'Zojuist aangemaakt',
                        active: true,
                      },
                      ...prev,
                    ]);
                    pushToast(`API sleutel "${label}" aangemaakt.`);
                  }}
                  onToggleApiKey={(id) => {
                    setApiKeys((prev) =>
                      prev.map((k) => (k.id === id ? { ...k, active: !k.active } : k))
                    );
                    pushToast('Status van API sleutel bijgewerkt.');
                  }}
                  onToast={pushToast}
                />
              )}

              {activeView === 'menu' && (
                <MenuHubView onNavigate={handleNavigate} onLaunchDaw={handleLaunchDaw} />
              )}
          </motion.div>
        </main>
      </div>

      <FloatingBottomNav activeView={activeView} onNavigate={handleNavigate} />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        sessions={sessions}
        posts={feedPosts}
        notes={notes}
        voiceNotes={voiceNotes}
        vaultItems={vaultItems}
        splits={splits}
        onSelectResult={handleSelectSearchResult}
        onQuickNavigate={(v) => setActiveView(v)}
      />

      <NotificationDrawer
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={() => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          pushToast('Alle meldingen als gelezen gemarkeerd.');
        }}
        onSelectNotification={(n) => {
          setNotifications((prev) =>
            prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
          );
          handleNavigate(n.targetView);
        }}
      />

      <DawHandoffModal
        payload={dawPayload}
        onClose={() => setDawPayload(null)}
        onToast={pushToast}
      />

      <NewSessionModal
        open={newSessionOpen}
        onClose={() => setNewSessionOpen(false)}
        onCreateSession={handleCreateSession}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
