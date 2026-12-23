import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Award,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  HardDrive,
  KeyRound,
  LogOut,
  MessageSquare,
  Music,
  Pause,
  Play,
  Plus,
  Send,
  Shield,
  Sliders,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type {
  AccountSubTab,
  ApiKeyItem,
  ChatThread,
  KnowledgeNote,
  StorageMetrics,
  TeamCollaborator,
  UserProfile,
} from '../types/studio285';
import { SEED_INVOICES, SEED_LISTEN_ANALYTICS } from '../data/seedData';
import { demoAudioEngine } from '../services/demoAudioEngine';
import {
  clearLocalAudioCache,
  requestPersistentLocalStorage,
  triggerFileDownload,
} from '../services/localAudioStore';
import { calculateEffectiveRoundTripMs } from '../utils/studioLogic';

interface AccountCenterViewProps {
  activeSubTab: AccountSubTab;
  onChangeSubTab: (tab: AccountSubTab) => void;
  profile: UserProfile;
  storageMetrics: StorageMetrics;
  chatThreads: ChatThread[];
  activeThreadId: string;
  collaborators: TeamCollaborator[];
  apiKeys: ApiKeyItem[];
  notes: KnowledgeNote[];
  onSelectThread: (id: string) => void;
  onSendChatMessage: (
    threadId: string,
    text: string,
    attachType?: 'audio' | 'preset'
  ) => void;
  onUpdateProfile: (partial: Partial<UserProfile>) => void;
  onRefreshStorage: () => Promise<void>;
  onUpdateCollaboratorRole: (id: string, role: TeamCollaborator['role']) => void;
  onCreateApiKey: (label: string) => void;
  onToggleApiKey: (id: string) => void;
  onToast: (msg: string) => void;
}

const ROLE_CHOICES = ['Vocalist', 'Producer', 'Mix Engineer', 'Songwriter', 'Sound Designer'];

export function AccountCenterView({
  activeSubTab,
  onChangeSubTab,
  profile,
  storageMetrics,
  chatThreads,
  activeThreadId,
  collaborators,
  apiKeys,
  notes,
  onSelectThread,
  onSendChatMessage,
  onUpdateProfile,
  onRefreshStorage,
  onUpdateCollaboratorRole,
  onCreateApiKey,
  onToggleApiKey,
  onToast,
}: AccountCenterViewProps) {
  const [chatInput, setChatInput] = useState('');
  const [chatAttach, setChatAttach] = useState<'none' | 'audio' | 'preset'>('none');
  const [playingChatMsgId, setPlayingChatMsgId] = useState<string | null>(null);
  const [measuredCalibrationMs, setMeasuredCalibrationMs] = useState<number | null>(null);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [showPublicPreview, setShowPublicPreview] = useState(false);

  const activeThread = chatThreads.find((t) => t.id === activeThreadId) ?? chatThreads[0];
  const { dspRenderMs, roundTripMs } = calculateEffectiveRoundTripMs(
    profile.bufferSize,
    profile.sampleRate,
    profile.latencyOffsetMs
  );

  const subTabs: { id: AccountSubTab; label: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Profiel & Showcase', icon: User },
    { id: 'chat', label: 'Studio Chat & Meldingen', icon: MessageSquare },
    { id: 'billing', label: 'Lidmaatschap, Opslag & Facturen', icon: CreditCard },
    { id: 'audio', label: 'Audio Engine & Hardware', icon: Sliders },
    { id: 'security', label: 'Team, API & Beveiliging', icon: Shield },
  ];

  const handleToggleRole = (role: string) => {
    const exists = profile.roles.includes(role);
    const next = exists ? profile.roles.filter((r) => r !== role) : [...profile.roles, role];
    if (next.length === 0) return;
    onUpdateProfile({ roles: next });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean && chatAttach === 'none') return;
    onSendChatMessage(
      activeThread.id,
      clean || (chatAttach === 'audio' ? 'Luister naar deze studio preview.' : 'Hierbij de bijgewerkte vocal preset.'),
      chatAttach === 'none' ? undefined : chatAttach
    );
    setChatInput('');
    setChatAttach('none');
  };

  const handlePlayChatAudio = (msgId: string, bpm = 126, key = 'Am') => {
    if (playingChatMsgId === msgId) {
      demoAudioEngine.stop();
      setPlayingChatMsgId(null);
    } else {
      demoAudioEngine.start({ id: `chat-${msgId}`, bpm, musicalKey: key, masterVolume: 0.72 });
      setPlayingChatMsgId(msgId);
    }
  };

  const handleRunCalibration = () => {
    const measured = demoAudioEngine.playCalibrationClick();
    setMeasuredCalibrationMs(measured);
    onToast(`Click kalibratie uitgevoerd: gemeten hardware basislatentie ${measured} ms.`);
  };

  const handleRequestPersist = async () => {
    const granted = await requestPersistentLocalStorage();
    await onRefreshStorage();
    onToast(
      granted
        ? 'Persistente lokale browseropslag is geactiveerd.'
        : 'Browser bevestigde standaard opslagbescherming voor deze sessie.'
    );
  };

  const handleClearCache = async () => {
    await clearLocalAudioCache();
    await onRefreshStorage();
    onToast('Lokale audiocache opgeschoond. Cloud back ups blijven onaangeroerd.');
  };

  const handleExportAllNotes = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), notes }, null, 2)], {
      type: 'application/json',
    });
    triggerFileDownload(blob, 'studio285_knowledge_os_export.json');
    onToast('Volledige Knowledge OS export gedownload.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Accountcentrum & Studio Instellingen
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Centraal beheer voor je artiestenprofiel, 1 op 1 Studio Chat, opslag, audio hardware en teambeveiliging
        </p>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active ? 'text-[#FDE68A]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId={profile.reducedMotion ? undefined : 'accountSubTabActive'}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 rounded-xl border border-[#F5B731]/75 bg-[#F5B731]/14 shadow-[0_0_16px_rgba(245,183,49,0.22)]"
                />
              ) : (
                <span className="absolute inset-0 rounded-xl border border-white/[0.08] bg-[#0B1222]/85" />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <motion.div
        key={activeSubTab}
        initial={profile.reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
      >
      {/* TAB 1: Profiel & Showcase */}
      {activeSubTab === 'profile' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <section className="xl:col-span-7 glass-panel rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Publiek Artiestenprofiel</h2>
              <button
                type="button"
                onClick={() => setShowPublicPreview((p) => !p)}
                className="rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold text-[#22D3EE] cursor-pointer"
              >
                {showPublicPreview ? 'Verberg preview' : 'Publieke preview'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-400 mb-1">
                  Artiestennaam
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={profile.displayName}
                  onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-handle" className="block text-xs font-semibold text-slate-400 mb-1">
                  Handle
                </label>
                <input
                  id="prof-handle"
                  type="text"
                  value={profile.handle}
                  onChange={(e) => onUpdateProfile({ handle: e.target.value })}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 font-mono text-sm text-[#22D3EE] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-400 mb-1">
                Artiestenbio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={profile.bio}
                onChange={(e) => onUpdateProfile({ bio: e.target.value })}
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2.5 text-sm text-slate-200 focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">Rol badges</div>
              <div className="flex flex-wrap gap-2">
                {ROLE_CHOICES.map((role) => {
                  const active = profile.roles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleToggleRole(role)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border border-[#22D3EE]/60 bg-[#22D3EE]/16 text-[#22D3EE]'
                          : 'border border-white/[0.08] bg-[#070B16] text-slate-400 hover:text-white'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl glass-subcard p-3.5">
              <div>
                <div className="text-sm font-semibold text-white">Beschikbaar voor collabs</div>
                <div className="text-xs text-slate-400">
                  Toon jouw profiel actief in de Sound Radar voor andere leden
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.availableForCollabs}
                aria-label="Beschikbaar voor collabs"
                onClick={() => {
                  onUpdateProfile({ availableForCollabs: !profile.availableForCollabs });
                  onToast('Collab beschikbaarheid bijgewerkt.');
                }}
                className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  profile.availableForCollabs ? 'bg-[#10B981]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white transition-transform ${
                    profile.availableForCollabs ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Direct Profile Preview Card */}
          <aside className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-4 border border-[#F5B731]/25">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F5B731]">
                {showPublicPreview ? 'Live Publieke Weergave' : 'Profiel Showcase'}
              </span>
              <span className="rounded-full border border-[#F5B731]/40 bg-[#F5B731]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#F5B731]">
                {profile.tier}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5B731] via-[#3B82F6] to-[#A855F7] text-xl font-extrabold text-white ring-2 ring-[#F5B731]/50">
                JD
              </div>
              <div>
                <div className="text-lg font-extrabold text-white">{profile.displayName}</div>
                <div className="font-mono text-xs text-[#22D3EE]">{profile.handle}</div>
                <div className="mt-1 text-xs text-slate-400 tabular-nums">
                  <strong className="text-white">{profile.followers.toLocaleString('nl-NL')}</strong> volgers •{' '}
                  <strong className="text-white">{profile.following}</strong> volgend
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{profile.bio}</p>

            <div className="flex flex-wrap gap-1.5">
              {profile.roles.map((r) => (
                <span
                  key={r}
                  className="rounded-md bg-white/[0.06] border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-200"
                >
                  {r}
                </span>
              ))}
              {profile.availableForCollabs && (
                <span className="rounded-md bg-[#10B981]/15 border border-[#10B981]/40 px-2.5 py-1 text-[11px] font-semibold text-[#34D399]">
                  Open voor Collabs
                </span>
              )}
            </div>

            <div className="border-t border-white/[0.08] pt-3 space-y-2">
              <div className="text-xs font-semibold text-white">Vastgezette Showcase Tracks</div>
              {profile.pinnedTracks.map((track) => (
                <div
                  key={track}
                  className="flex items-center justify-between rounded-xl glass-subcard px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <Music className="h-3.5 w-3.5 text-[#22D3EE]" />
                    {track}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">Vastgezet</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Studio Chat & Meldingen */}
      {activeSubTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <aside className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-2">
            <h2 className="text-sm font-bold text-white mb-2">Gesprekken & Track Chats</h2>
            {chatThreads.map((th) => {
              const selected = th.id === activeThread.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onSelectThread(th.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border border-[#22D3EE]/50 bg-[#0D1A2F]/90'
                      : 'glass-subcard hover:border-white/[0.15]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${th.gradient} text-xs font-bold text-white`}
                    >
                      {th.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{th.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{th.role}</div>
                    </div>
                  </div>
                  {th.unread > 0 && (
                    <span className="rounded-full bg-[#A855F7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {th.unread}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Listen Analytics Table */}
            <div className="mt-4 border-t border-white/[0.08] pt-4 space-y-2">
              <div className="text-xs font-bold text-white">Luister analytics (Privé demo's)</div>
              {SEED_LISTEN_ANALYTICS.map((la) => (
                <div key={la.id} className="rounded-xl glass-subcard p-2.5 text-[11px]">
                  <div className="flex justify-between text-white font-semibold">
                    <span className="truncate">{la.track}</span>
                    <span className="font-mono text-[#34D399] tabular-nums">{la.completion}%</span>
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    {la.listener} • {la.listenedAt}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="lg:col-span-8 glass-panel rounded-2xl p-5 flex flex-col min-h-[480px]">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${activeThread.gradient} text-xs font-bold text-white`}
                >
                  {activeThread.initials}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{activeThread.name}</div>
                  <div className="text-xs text-slate-400">
                    {activeThread.handle} • {activeThread.online ? 'Nu online in Studio 285' : 'Offline'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] ${
                    msg.sender === 'me' ? 'ml-auto items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.sender === 'me'
                        ? 'border border-[#22D3EE]/40 bg-[#0D1E36] text-white'
                        : 'glass-subcard text-slate-200'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.attachment && (
                      <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#060913]/90 p-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {msg.attachment.type === 'audio' ? (
                            <button
                              type="button"
                              onClick={() =>
                                handlePlayChatAudio(
                                  msg.id,
                                  msg.attachment?.bpm,
                                  msg.attachment?.musicalKey
                                )
                              }
                              aria-label={`Speel ${msg.attachment.title}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22D3EE]/18 text-[#22D3EE] cursor-pointer"
                            >
                              {playingChatMsgId === msg.id ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5 ml-0.5" />
                              )}
                            </button>
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5B731]/16 text-[#F5B731]">
                              <Sliders className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {msg.attachment.title}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {msg.attachment.meta}
                            </div>
                          </div>
                        </div>
                        {msg.attachment.type === 'preset' && (
                          <button
                            type="button"
                            onClick={() =>
                              onToast(`Preset "${msg.attachment?.title}" geladen naar je DAW Vault.`)
                            }
                            className="rounded-lg border border-[#F5B731]/50 px-2 py-1 text-[10px] font-bold text-[#F5B731] cursor-pointer shrink-0"
                          >
                            Sync Preset
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 font-mono text-[10px] text-slate-500">{msg.time}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="border-t border-white/[0.08] pt-3 space-y-2">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-400">Bijlage meesturen:</span>
                <button
                  type="button"
                  onClick={() => setChatAttach((a) => (a === 'audio' ? 'none' : 'audio'))}
                  className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                    chatAttach === 'audio'
                      ? 'border border-[#22D3EE]/60 bg-[#22D3EE]/15 text-[#22D3EE]'
                      : 'border border-white/[0.08] text-slate-400'
                  }`}
                >
                  Audio Kaart (Midnight Drive)
                </button>
                <button
                  type="button"
                  onClick={() => setChatAttach((a) => (a === 'preset' ? 'none' : 'preset'))}
                  className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                    chatAttach === 'preset'
                      ? 'border border-[#F5B731]/60 bg-[#F5B731]/15 text-[#F5B731]'
                      : 'border border-white/[0.08] text-slate-400'
                  }`}
                >
                  Vocal Preset Link
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Bericht sturen aan ${activeThread.name}...`}
                  aria-label="Studio Chat bericht"
                  className="flex-1 rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22D3EE] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#3B82F6] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Verstuur</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: Lidmaatschap, Opslag & Facturen */}
      {activeSubTab === 'billing' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <section className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-4 border border-[#F5B731]/30">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#F5B731]">ACTIEF PAKKET</div>
                <h2 className="text-2xl font-extrabold text-white mt-0.5">JD Legacy Pro</h2>
              </div>
              <Award className="h-8 w-8 text-[#F5B731]" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Onbeperkte 32 bit float exports, 1 TB Cloud opslag, prioriteit DSP rendering en volledige toegang tot Quantum Feed & Knowledge OS.
            </p>
            <div className="rounded-xl glass-subcard p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Volgende verlenging</span>
                <span className="font-mono text-white">18 Jan 2027</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Refer & Earn uitnodigingslink</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText('https://studio285.jamaldrenthe.com/invite/jamal285').catch(() => {});
                    onToast('Refer & Earn link gekopieerd.');
                  }}
                  className="inline-flex items-center gap-1 font-mono text-[#22D3EE] hover:underline cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Kopieer link
                </button>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-4 space-y-2">
              <div className="text-xs font-bold text-white">Factuurhistorie</div>
              {SEED_INVOICES.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-xl glass-subcard px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{inv.plan}</div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {inv.id} • {inv.date}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-white tabular-nums">{inv.amount}</span>
                    <button
                      type="button"
                      onClick={() => onToast(`Factuur ${inv.id} gedownload als PDF overzicht.`)}
                      aria-label={`Download factuur ${inv.id}`}
                      className="rounded-lg border border-white/[0.1] p-1.5 text-slate-300 hover:text-[#22D3EE] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="xl:col-span-7 glass-panel rounded-2xl p-5 space-y-5">
            <h2 className="text-base font-bold text-white">Opslagverdeling (Cloud vs. Lokaal)</h2>

            {/* Cloud Storage */}
            <div className="rounded-xl glass-subcard p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Cloud opslag (Projecten, Presets & Stems)</span>
                <span className="font-mono text-[#22D3EE] tabular-nums">
                  {storageMetrics.cloudUsedGb} GB / {storageMetrics.cloudQuotaGb} GB
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#A855F7]"
                  style={{ width: `${Math.round((storageMetrics.cloudUsedGb / storageMetrics.cloudQuotaGb) * 100)}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 pt-1">
                <div>Project back ups: 268 GB</div>
                <div>Gedeelde Stems: 126 GB</div>
                <div>Vocal Presets: 18 GB</div>
              </div>
            </div>

            {/* Local Storage */}
            <div className="rounded-xl glass-subcard p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">
                  Lokale Browseropslag ({storageMetrics.opfsSupported ? 'OPFS + IndexedDB' : 'IndexedDB'})
                </span>
                <span className="font-mono text-[#F5B731] tabular-nums">
                  {storageMetrics.localUsedMb} MB / {storageMetrics.localQuotaMb} MB
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full bg-[#F5B731]"
                  style={{
                    width: `${Math.min(100, Math.max(4, Math.round((storageMetrics.localUsedMb / storageMetrics.localQuotaMb) * 100)))}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                  <HardDrive className="h-3.5 w-3.5 text-[#F5B731]" />
                  <span>
                    Persistente opslag:{' '}
                    <strong className={storageMetrics.persistent ? 'text-[#34D399]' : 'text-amber-300'}>
                      {storageMetrics.persistent ? 'Actief beschermd' : 'Standaard (Best effort)'}
                    </strong>
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRequestPersist}
                    className="rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/12 px-3 py-1.5 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/22 cursor-pointer"
                  >
                    Vraag Persistente Opslag aan
                  </button>
                  <button
                    type="button"
                    onClick={handleClearCache}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Cache opschonen</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Audio Engine & Hardware */}
      {activeSubTab === 'audio' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <section className="xl:col-span-7 glass-panel rounded-2xl p-5 space-y-5">
            <h2 className="text-base font-bold text-white">Quantum Audio Engine v5.2 Voorkeuren</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Standaard Sample Rate</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['44.1 kHz', '48 kHz', '96 kHz'] as const).map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        onUpdateProfile({ sampleRate: rate });
                        onToast(`Sample rate ingesteld op ${rate}.`);
                      }}
                      className={`rounded-xl py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        profile.sampleRate === rate
                          ? 'border border-[#22D3EE]/70 bg-[#22D3EE]/16 text-[#22D3EE]'
                          : 'border border-white/[0.08] bg-[#070B16] text-slate-300'
                      }`}
                    >
                      {rate}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Buffer Grootte</div>
                <div className="grid grid-cols-3 gap-2">
                  {([64, 128, 256] as const).map((buf) => (
                    <button
                      key={buf}
                      type="button"
                      onClick={() => {
                        onUpdateProfile({ bufferSize: buf });
                        onToast(`Buffer grootte gewijzigd naar ${buf} samples.`);
                      }}
                      className={`rounded-xl py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        profile.bufferSize === buf
                          ? 'border border-[#F5B731]/70 bg-[#F5B731]/16 text-[#F5B731]'
                          : 'border border-white/[0.08] bg-[#070B16] text-slate-300'
                      }`}
                    >
                      {buf} spls
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="def-preset" className="block text-xs font-semibold text-slate-400 mb-1.5">
                Standaard Vocal Preset bij nieuwe DAW sessie
              </label>
              <select
                id="def-preset"
                value={profile.defaultVocalPreset}
                onChange={(e) => onUpdateProfile({ defaultVocalPreset: e.target.value })}
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2.5 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              >
                <option value="JD Legacy Vocal Chain v4.2">JD Legacy Vocal Chain v4.2</option>
                <option value="Clean Lead">Clean Lead</option>
                <option value="Silk R&B">Silk R&B</option>
                <option value="Rap Focus">Rap Focus</option>
                <option value="Wide Doubles">Wide Doubles</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  key: 'micMonitoring' as const,
                  title: 'Microfoon Live Monitoring',
                  desc: 'Directe weergave via Vocal Bus tijdens VoiceNotes en DAW opnames',
                },
                {
                  key: 'autoLevelTakes' as const,
                  title: 'Auto Level op nieuwe vocal takes',
                  desc: 'Normaliseert dynamiek rond -14 LUFS bij opnamestop',
                },
                {
                  key: 'reducedMotion' as const,
                  title: 'Reduced Motion / Batterijbesparing',
                  desc: 'Verlaagt canvas animatiesnelheid voor langere accuduur op mobiel',
                },
              ].map((toggle) => (
                <div
                  key={toggle.key}
                  className="flex items-center justify-between rounded-xl glass-subcard p-3.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{toggle.title}</div>
                    <div className="text-[11px] text-slate-400">{toggle.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile[toggle.key]}
                    aria-label={toggle.title}
                    onClick={() => onUpdateProfile({ [toggle.key]: !profile[toggle.key] })}
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      profile[toggle.key] ? 'bg-[#22D3EE]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white transition-transform ${
                        profile[toggle.key] ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Interactive Latency Calibrator */}
          <section className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#22D3EE]" />
              <h2 className="text-base font-bold text-white">Interactieve Latentiekalibrator</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Meet de werkelijke round trip vertraging van jouw browser en audio interface zodat overdubs strak op de maat landen.
            </p>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="rounded-xl glass-subcard p-3.5">
                <div className="text-[11px] text-slate-400">DSP Render tijd</div>
                <div className="mt-1 text-xl font-bold text-[#22D3EE] tabular-nums">
                  {dspRenderMs} ms
                </div>
              </div>
              <div className="rounded-xl glass-subcard p-3.5">
                <div className="text-[11px] text-slate-400">I/O Round Trip</div>
                <div className="mt-1 text-xl font-bold text-[#F5B731] tabular-nums">
                  {roundTripMs} ms
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Handmatige compensatie offset</span>
                <span className="font-mono text-[#22D3EE] tabular-nums">
                  {profile.latencyOffsetMs >= 0 ? `+${profile.latencyOffsetMs}` : profile.latencyOffsetMs} ms
                </span>
              </div>
              <input
                type="range"
                aria-label="Handmatige latentie offset in milliseconden"
                min={-15}
                max={25}
                value={profile.latencyOffsetMs}
                onChange={(e) => onUpdateProfile({ latencyOffsetMs: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </div>

            <button
              type="button"
              onClick={handleRunCalibration}
              className="w-full rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#3B82F6] py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
            >
              Start Click Loopback Kalibratie
            </button>

            {measuredCalibrationMs !== null && (
              <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-2 text-xs text-[#34D399]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Laatste meting: {measuredCalibrationMs} ms driver en output basislatentie.</span>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: Team, API & Beveiliging */}
      {activeSubTab === 'security' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Team Collaborators */}
          <section className="xl:col-span-6 glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#A855F7]" />
              <h2 className="text-base font-bold text-white">Team & Mede eigenaars</h2>
            </div>

            <div className="space-y-2.5">
              {collaborators.map((col) => (
                <div
                  key={col.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl glass-subcard p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">
                      {col.name} <span className="font-normal text-slate-400">{col.handle}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {col.project} • {col.lastActive}
                    </div>
                  </div>
                  <select
                    aria-label={`Rol voor ${col.name}`}
                    value={col.role}
                    onChange={(e) =>
                      onUpdateCollaboratorRole(col.id, e.target.value as TeamCollaborator['role'])
                    }
                    className="rounded-lg border border-white/[0.1] bg-[#060913] px-2.5 py-1 text-xs text-[#22D3EE]"
                  >
                    <option value="Eigenaar">Eigenaar</option>
                    <option value="Bewerker">Bewerker</option>
                    <option value="Reviewer">Reviewer</option>
                    <option value="Alleen luisteren">Alleen luisteren</option>
                  </select>
                </div>
              ))}
            </div>

            {/* Cross Subdomain SSO & Data Export */}
            <div className="border-t border-white/[0.08] pt-4 space-y-3">
              <div className="text-xs font-bold text-white">Gekoppelde Subdomeinen & SSO</div>
              <div className="rounded-xl glass-subcard p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-300">studio285.jamaldrenthe.com (Member Hub)</span>
                  <span className="font-mono text-[#34D399]">Actief</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">studio.jamaldrenthe.com (Web DAW)</span>
                  <span className="font-mono text-[#34D399]">Gesynchroniseerd</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportAllNotes}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/10 px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exporteer Knowledge OS (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToast('Alle overige sessies en SSO tokens op beide subdomeinen zijn ingetrokken.')
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/12 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log overal uit</span>
                </button>
              </div>
            </div>
          </section>

          {/* API Keys & Webhooks */}
          <section className="xl:col-span-6 glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#F5B731]" />
              <h2 className="text-base font-bold text-white">API Sleutels & Webhooks</h2>
            </div>

            <div className="space-y-2.5">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl glass-subcard p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{k.label}</div>
                    <div className="font-mono text-[11px] text-[#22D3EE] mt-0.5">{k.prefix}</div>
                    <div className="text-[11px] text-slate-400">
                      Scopes: {k.scope} • {k.createdAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleApiKey(k.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      k.active
                        ? 'border border-[#10B981]/40 bg-[#10B981]/12 text-[#34D399]'
                        : 'border border-rose-500/40 bg-rose-500/12 text-rose-300'
                    }`}
                  >
                    {k.active ? 'Actief' : 'Ingetrokken'}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = newKeyLabel.trim();
                if (!clean) return;
                onCreateApiKey(clean);
                setNewKeyLabel('');
              }}
              className="flex items-center gap-2 pt-2"
            >
              <input
                type="text"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder="Naam nieuwe webhook of integratie..."
                aria-label="Naam nieuwe API sleutel"
                className="flex-1 rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-[#F5B731]/55 bg-[#F5B731]/14 px-3.5 py-2 text-xs font-bold text-[#F5B731] hover:bg-[#F5B731]/24 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Genereer sleutel</span>
              </button>
            </form>
          </section>
        </div>
      )}
      </motion.div>
    </div>
  );
}
