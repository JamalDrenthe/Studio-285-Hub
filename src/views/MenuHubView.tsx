import { motion } from 'framer-motion';
import {
  CreditCard,
  Disc3,
  ExternalLink,
  Layers,
  MessageSquare,
  Shield,
  Sliders,
  Sparkles,
  User,
} from 'lucide-react';
import type { AccountSubTab, NavView } from '../types/studio285';

interface MenuHubViewProps {
  onNavigate: (view: NavView, subTab?: AccountSubTab) => void;
  onLaunchDaw: (workspace: 'vocal' | 'production' | 'visual', title: string) => void;
}

export function MenuHubView({ onNavigate, onLaunchDaw }: MenuHubViewProps) {
  const dawModules = [
    {
      workspace: 'vocal' as const,
      launchTitle: 'Vocal Studio (Midnight Drive)',
      title: 'Vocal Studio',
      desc: '5 sporen opname, Auto Mix, 7 JD Legacy presets en Live FX routing.',
      icon: ExternalLink,
      accent: 'text-[#22D3EE]',
      borderHover: 'hover:border-[#22D3EE]/55',
    },
    {
      workspace: 'production' as const,
      launchTitle: 'Productie & Channel Rack',
      title: 'Productie & Channel Rack',
      desc: '6 JD Instruments, Piano Roll, Pad Matrix en Playlist met directe vocal doorstroom.',
      icon: Layers,
      accent: 'text-[#A855F7]',
      borderHover: 'hover:border-[#A855F7]/55',
    },
    {
      workspace: 'visual' as const,
      launchTitle: 'Visual Studio Suite',
      title: 'Visual Studio Suite',
      desc: 'Cymatic Engine en Audio Node Matrix met 43 DSP nodes voor live visualisaties.',
      icon: Sparkles,
      accent: 'text-[#F5B731]',
      borderHover: 'hover:border-[#F5B731]/55',
    },
  ];

  const hubTiles = [
    {
      title: 'Beats, Presets & Rechtenkluis',
      desc: 'Beheer splits, remix licenties, C2PA badges en downloadbare stems.',
      icon: Disc3,
      action: () => onNavigate('vault'),
    },
    {
      title: 'Studio Chat & Collab Inbox',
      desc: '1 op 1 berichten met afspeelbare audio kaarten en preset links.',
      icon: MessageSquare,
      action: () => onNavigate('account', 'chat'),
    },
    {
      title: 'Publiek Profiel & Showcase',
      desc: 'Bewerk je artiestenbio, rol badges en collab beschikbaarheid.',
      icon: User,
      action: () => onNavigate('account', 'profile'),
    },
    {
      title: 'Lidmaatschap, Opslag & Facturen',
      desc: 'JD Legacy Pro overzicht, lokale cache en factuurhistorie.',
      icon: CreditCard,
      action: () => onNavigate('account', 'billing'),
    },
    {
      title: 'Audio Engine & Hardware',
      desc: 'Sample rate, buffer grootte en interactieve latentiekalibrator.',
      icon: Sliders,
      action: () => onNavigate('account', 'audio'),
    },
    {
      title: 'Team, API & Beveiliging',
      desc: 'Mede eigenaars, webhooks, SSO sessies en Knowledge OS export.',
      icon: Shield,
      action: () => onNavigate('account', 'security'),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Studio 285 Launcher &amp; Hub
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Directe toegang tot de Web DAW, Rechtenkluis, Studio Chat en je Accountcentrum
        </p>
      </div>

      {/* DAW Direct Launchers */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#22D3EE]">studio.jamaldrenthe.com • DAW Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dawModules.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <motion.button
                key={mod.workspace}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: idx * 0.05 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onLaunchDaw(mod.workspace, mod.launchTitle)}
                className={`glass-panel rounded-2xl p-4 text-left ${mod.borderHover} transition-colors cursor-pointer`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-white">{mod.title}</span>
                  <Icon className={`h-4 w-4 ${mod.accent}`} />
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{mod.desc}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Member Hub & Accountcentrum Tiles */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#F5B731]">Member Hub &amp; Accountcentrum</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {hubTiles.map((tile, idx) => {
            const Icon = tile.icon;
            return (
              <motion.button
                key={tile.title}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.08 + idx * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={tile.action}
                className="glass-panel rounded-2xl p-4 text-left hover:border-white/25 transition-colors cursor-pointer"
              >
                <Icon className="h-5 w-5 text-[#22D3EE]" />
                <div className="mt-3 text-sm font-bold text-white">{tile.title}</div>
                <p className="mt-1 text-xs text-slate-400">{tile.desc}</p>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
