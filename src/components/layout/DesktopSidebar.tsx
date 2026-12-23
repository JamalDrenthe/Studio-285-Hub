import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BookOpen,
  CreditCard,
  Disc3,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  Mic,
  Radio,
  Settings,
  Users,
} from 'lucide-react';
import type { AccountSubTab, NavView, UserProfile } from '../../types/studio285';
import { calculateEffectiveRoundTripMs } from '../../utils/studioLogic';

interface DesktopSidebarProps {
  activeView: NavView;
  activeAccountTab: AccountSubTab;
  unreadChats: number;
  profile: UserProfile;
  onNavigate: (view: NavView, subTab?: AccountSubTab) => void;
}

export function DesktopSidebar({
  activeView,
  activeAccountTab,
  unreadChats,
  profile,
  onNavigate,
}: DesktopSidebarProps) {
  const [lastSecurityItem, setLastSecurityItem] = useState<'API & Integraties' | 'Team'>('API & Integraties');
  const { dspRenderMs } = calculateEffectiveRoundTripMs(
    profile.bufferSize,
    profile.sampleRate,
    profile.latencyOffsetMs
  );

  const primaryItems: { id: NavView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overzicht', icon: LayoutDashboard },
    { id: 'feed', label: 'Quantum Feed', icon: Radio },
    { id: 'memo', label: 'VoiceNotes', icon: Mic },
    { id: 'notes', label: 'Knowledge OS', icon: BookOpen },
    { id: 'vault', label: 'Beats & Rechtenkluis', icon: Disc3 },
  ];

  const accountItems: { subTab: AccountSubTab; label: string; icon: typeof CreditCard; badge?: number }[] = [
    { subTab: 'chat', label: 'Studio Chat', icon: MessageSquare, badge: unreadChats },
    { subTab: 'billing', label: 'Lidmaatschap & Facturen', icon: CreditCard },
    { subTab: 'security', label: 'API & Integraties', icon: KeyRound },
    { subTab: 'security', label: 'Team', icon: Users },
    { subTab: 'audio', label: 'Instellingen', icon: Settings },
  ];

  return (
    <aside
      aria-label="Hoofdnavigatie"
      className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-white/[0.07] bg-[#080D1B]/72 backdrop-blur-xl px-3.5 py-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
    >
      <div className="space-y-6">
        <nav className="space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500">
            Studio Workspace
          </div>
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={profile.reducedMotion ? undefined : 'desktopPrimaryNavActive'}
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl border border-[#22D3EE]/40 bg-gradient-to-r from-[#22D3EE]/18 via-[#3B82F6]/10 to-transparent shadow-[0_0_18px_rgba(34,211,238,0.14),inset_0_1px_0_rgba(255,255,255,0.08)]"
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 shrink-0 ${isActive ? 'text-[#22D3EE]' : 'text-slate-400'}`} />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <nav className="space-y-1 border-t border-white/[0.06] pt-4">
          <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500">
            Accountcentrum
          </div>
          {accountItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === 'account' &&
              activeAccountTab === item.subTab &&
              (item.subTab !== 'security' || item.label === lastSecurityItem);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.label === 'Team' || item.label === 'API & Integraties') {
                    setLastSecurityItem(item.label);
                  }
                  onNavigate('account', item.subTab);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border border-[#F5B731]/40 bg-[#F5B731]/12 text-[#F5B731]'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#F5B731]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded-full bg-[#A855F7]/25 border border-[#A855F7]/40 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#D8B4FE]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Live Quantum Audio Engine Status */}
      <button
        type="button"
        onClick={() => onNavigate('account', 'audio')}
        className="mt-5 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0B1224]/90 p-3 text-left hover:border-[#22D3EE]/40 transition-colors cursor-pointer"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/30 text-[#22D3EE]">
          <Activity className="h-4 w-4" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="text-xs font-semibold text-white truncate">Quantum Audio Engine</div>
          <div className="font-mono text-[11px] text-[#34D399] tabular-nums truncate">
            v5.2 • Actief ({dspRenderMs}ms)
          </div>
        </div>
      </button>
    </aside>
  );
}
