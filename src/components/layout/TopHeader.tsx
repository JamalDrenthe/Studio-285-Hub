import { useState } from 'react';
import {
  Activity,
  Bell,
  ChevronDown,
  ExternalLink,
  Layers,
  Menu,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  User,
} from 'lucide-react';
import { JDLogo } from '../visuals/JDLogo';
import type { AccountSubTab, NavView, StorageMetrics, UserProfile } from '../../types/studio285';
import { calculateEffectiveRoundTripMs } from '../../utils/studioLogic';

interface TopHeaderProps {
  profile: UserProfile;
  storageMetrics: StorageMetrics;
  unreadNotifications: number;
  activeView: NavView;
  onNavigate: (view: NavView, subTab?: AccountSubTab) => void;
  onOpenCommandPalette: () => void;
  onOpenNotifications: () => void;
  onLaunchDaw: (workspace: 'vocal' | 'production' | 'visual', title: string) => void;
}

export function TopHeader({
  profile,
  storageMetrics,
  unreadNotifications,
  onNavigate,
  onOpenCommandPalette,
  onOpenNotifications,
  onLaunchDaw,
}: TopHeaderProps) {
  const [openPopover, setOpenPopover] = useState<'daw' | 'sync' | 'latency' | null>(null);
  const { dspRenderMs, roundTripMs } = calculateEffectiveRoundTripMs(
    profile.bufferSize,
    profile.sampleRate,
    profile.latencyOffsetMs
  );

  const togglePopover = (key: 'daw' | 'sync' | 'latency') => {
    setOpenPopover((prev) => (prev === key ? null : key));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070B16]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5">
        {/* Left: Mobile Menu + Brand + Dual Domain Switcher */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            aria-label="Open Studio 285 Menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0E1528]/80 text-slate-300 hover:border-[#22D3EE]/40 hover:text-white transition-colors lg:hidden shrink-0 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-2 text-left shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg"
          >
            <JDLogo size={32} />
            <div className="leading-tight">
              <div className="text-xs sm:text-sm font-extrabold tracking-wide text-white whitespace-nowrap">
                STUDIO 285
              </div>
              <div className="text-[9px] sm:text-[10px] font-medium tracking-widest text-slate-400 whitespace-nowrap">
                JD STUDIO 285
              </div>
            </div>
          </button>

          {/* Dual Domain Switcher (Desktop) */}
          <div className="relative hidden md:flex items-center gap-1.5 ml-2 pl-3 border-l border-white/[0.08]">
            <button
              type="button"
              onClick={() => togglePopover('daw')}
              aria-expanded={openPopover === 'daw'}
              className="flex items-center gap-2 rounded-xl border border-[#22D3EE]/40 bg-[#0D1A2F]/85 px-3 py-1.5 text-left transition-all hover:border-[#22D3EE]/80 jd-cyan-glow cursor-pointer shrink-0"
            >
              <JDLogo size={18} />
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-white whitespace-nowrap">
                  studio.jamaldrenthe.com
                </div>
                <div className="text-[10px] text-[#22D3EE] whitespace-nowrap">DAW</div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenPopover(null);
                onNavigate('overview');
              }}
              className="flex items-center gap-2 rounded-xl border border-[#F5B731]/40 bg-[#13192D]/90 px-3 py-1.5 text-left transition-colors hover:border-[#F5B731]/70 cursor-pointer shrink-0"
            >
              <JDLogo size={18} />
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-white whitespace-nowrap">
                  studio285.jamaldrenthe.com
                </div>
                <div className="text-[10px] text-[#F5B731] whitespace-nowrap">Member Hub</div>
              </div>
            </button>

            {openPopover === 'daw' && (
              <div className="absolute left-3 top-full mt-2 w-80 rounded-2xl glass-panel p-3 z-50">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-white">Schakel naar Web DAW</span>
                  <span className="font-mono text-[10px] text-[#22D3EE]">SSO Actief</span>
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onLaunchDaw('vocal', 'Vocal Studio (Midnight Drive)');
                    }}
                    className="flex w-full items-center justify-between rounded-xl glass-subcard px-3 py-2.5 text-left hover:border-[#22D3EE]/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">Vocal Studio</div>
                      <div className="text-[11px] text-slate-400">5 sporen • Live FX • Midnight Drive</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#22D3EE]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onLaunchDaw('production', 'Productie & Channel Rack');
                    }}
                    className="flex w-full items-center justify-between rounded-xl glass-subcard px-3 py-2.5 text-left hover:border-[#A855F7]/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">Productie & Channel Rack</div>
                      <div className="text-[11px] text-slate-400">6 JD Instruments • Piano Roll • Playlist</div>
                    </div>
                    <Layers className="h-3.5 w-3.5 text-[#A855F7]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onLaunchDaw('visual', 'Visual Studio Suite (Cymatic Engine)');
                    }}
                    className="flex w-full items-center justify-between rounded-xl glass-subcard px-3 py-2.5 text-left hover:border-[#F5B731]/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">Visual Studio Suite</div>
                      <div className="text-[11px] text-slate-400">Cymatic Engine • 43 DSP Nodes</div>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 text-[#F5B731]" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Global Cmd+K Search Bar */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open globale zoekbalk (Cmd+K)"
          className="hidden xl:flex flex-1 max-w-md items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B1222]/90 px-3.5 py-2 text-xs text-slate-400 hover:border-[#22D3EE]/40 hover:text-slate-200 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">Zoek sessies, notities, vocal presets, leden...</span>
          </span>
          <kbd className="font-mono text-[11px] text-slate-400 bg-white/[0.06] border border-white/[0.08] rounded-md px-1.5 py-0.5 shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Right: Sync, Latency, Notifications, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Zoeken"
            className="hidden md:flex xl:hidden h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B1222]/85 text-slate-300 hover:text-white cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Quantum Sync Indicator */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => togglePopover('sync')}
              className="flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1.5 text-xs font-medium text-[#34D399] hover:bg-[#10B981]/18 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="tabular-nums">Quantum Sync • 100%</span>
            </button>
            {openPopover === 'sync' && (
              <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl glass-panel p-3.5 z-50">
                <div className="text-xs font-semibold text-white mb-2">Synchronisatie Overzicht</div>
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Lokale VoiceNotes</span>
                    <span className="font-mono text-[#F5B731]">{storageMetrics.localUsedMb} MB lokaal</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Cloud Projecten & Presets</span>
                    <span className="font-mono text-[#10B981]">{storageMetrics.cloudUsedGb} GB / 1 TB</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Lokale motor</span>
                    <span className="font-mono text-slate-200">
                      {storageMetrics.opfsSupported ? 'OPFS + IndexedDB' : 'IndexedDB'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onNavigate('account', 'billing');
                  }}
                  className="mt-3 w-full rounded-lg border border-white/10 bg-white/[0.05] py-1.5 text-xs font-medium text-white hover:border-[#22D3EE]/50 cursor-pointer"
                >
                  Beheer Opslag & Cache
                </button>
              </div>
            )}
          </div>

          {/* Audio Latency Indicator */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('latency')}
              aria-label="Audio Engine Latency Details"
              className="flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0E162B]/90 px-2.5 py-1.5 font-mono text-xs text-slate-200 hover:border-[#22D3EE]/50 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5 text-[#22D3EE]" />
              <span>{dspRenderMs}ms</span>
            </button>
            {openPopover === 'latency' && (
              <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl glass-panel p-3.5 z-50">
                <div className="text-xs font-semibold text-white mb-2">Audio Telemetrie</div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">DSP Render tijd</span>
                    <span className="font-mono text-[#22D3EE] tabular-nums">{dspRenderMs} ms</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Gemeten I/O Round Trip</span>
                    <span className="font-mono text-[#F5B731] tabular-nums">{roundTripMs} ms</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Configuratie</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {profile.sampleRate} • {profile.bufferSize} spls
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onNavigate('account', 'audio');
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/10 py-1.5 text-xs font-medium text-[#22D3EE] hover:bg-[#22D3EE]/20 cursor-pointer"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Open Latentiekalibrator</span>
                </button>
              </div>
            )}
          </div>

          {/* Notification Bell */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notificaties (${unreadNotifications} ongelezen)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0E162B]/85 text-slate-300 hover:border-[#A855F7]/50 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A855F7] px-1 font-mono text-[10px] font-bold text-white">
                {unreadNotifications}
              </span>
            )}
          </button>

          {/* Profile Pill */}
          <button
            type="button"
            onClick={() => onNavigate('account', 'profile')}
            aria-label="Open Accountcentrum Jamal Drenthe"
            className="flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#0E162B]/90 py-1 pl-1.5 pr-3 hover:border-[#F5B731]/55 transition-colors cursor-pointer shrink-0"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#F5B731] via-[#3B82F6] to-[#A855F7] text-[11px] font-bold text-white ring-1 ring-[#F5B731]/50">
              JD
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-white whitespace-nowrap">
                {profile.displayName}
              </div>
              <div className="text-[10px] font-semibold text-[#F5B731] whitespace-nowrap">
                JD Legacy Pro
              </div>
            </div>
            <User className="h-3.5 w-3.5 text-slate-400 sm:hidden" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Dual Domain Switcher + Search Row */}
      <div className="flex md:hidden items-center gap-1.5 px-3 pb-2.5 pt-0.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onLaunchDaw('vocal', 'Vocal Studio (Midnight Drive)')}
          className="flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#0D1A2F]/90 px-2.5 py-1.5 text-left shrink-0 jd-cyan-glow cursor-pointer"
        >
          <JDLogo size={15} />
          <div className="leading-tight">
            <div className="text-[10px] font-semibold text-white whitespace-nowrap">
              studio.jamaldrenthe.com
            </div>
            <div className="text-[9px] text-[#22D3EE] whitespace-nowrap">DAW</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#10182C]/90 px-2.5 py-1.5 text-left shrink-0 cursor-pointer"
        >
          <JDLogo size={15} />
          <div className="leading-tight">
            <div className="text-[10px] font-semibold text-white whitespace-nowrap">
              studio285.jamaldrenthe.com
            </div>
            <div className="text-[9px] text-[#F5B731] whitespace-nowrap">Member Hub</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Zoek sessies, presets, tracks"
          className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0B1222]/90 px-2.5 py-2 text-[10px] text-slate-400 shrink-0 cursor-pointer"
        >
          <Search className="h-3 w-3 text-slate-400" />
          <span className="font-mono text-[10px] text-slate-300">⌘K</span>
        </button>
      </div>
    </header>
  );
}
