import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Disc3,
  ExternalLink,
  Music,
  Plus,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import type { SplitSheetEntry, VaultItem } from '../types/studio285';
import type { DawHandoffPayload } from '../services/dawBridge';
import { validateSplitPercentages } from '../utils/studioLogic';
import { GlowCard } from '../components/visuals/GlowCard';

interface VaultViewProps {
  vaultItems: VaultItem[];
  splits: SplitSheetEntry[];
  onToggleFeedDuet: (id: string) => void;
  onUpdateSplitRatio: (id: string, ratio: string) => void;
  onAddVaultItem: (item: VaultItem) => void;
  onAddSplitSheet: (entry: SplitSheetEntry) => void;
  onConfirmSplit: (splitId: string) => void;
  onOpenDawHandoff: (payload: DawHandoffPayload) => void;
  onToast: (msg: string) => void;
}

export function VaultView({
  vaultItems,
  splits,
  onToggleFeedDuet,
  onUpdateSplitRatio,
  onAddVaultItem,
  onAddSplitSheet,
  onConfirmSplit,
  onOpenDawHandoff,
  onToast,
}: VaultViewProps) {
  const [filter, setFilter] = useState<'Alles' | VaultItem['type']>('Alles');
  const [showAddVaultModal, setShowAddVaultModal] = useState(false);

  // Add Vault Item form
  const [itemTitle, setItemTitle] = useState('');
  const [itemType, setItemType] = useState<VaultItem['type']>('Beat');
  const [itemBpm, setItemBpm] = useState(124);
  const [itemKey, setItemKey] = useState('Am');
  const [itemSplit, setItemSplit] = useState('50 / 50');

  // New Split Sheet Builder form
  const [splitTrack, setSplitTrack] = useState('');
  const [partyOnePct, setPartyOnePct] = useState(50);
  const [partyTwoName, setPartyTwoName] = useState('');
  const [partyTwoRole, setPartyTwoRole] = useState('Lead Vocal & Tekst');
  const [partyTwoPct, setPartyTwoPct] = useState(50);
  const [splitError, setSplitError] = useState('');

  const filteredItems =
    filter === 'Alles' ? vaultItems : vaultItems.filter((i) => i.type === filter);

  const handleCreateVaultItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = itemTitle.trim();
    if (!clean) return;
    const newItem: VaultItem = {
      id: `v-${Date.now()}`,
      title: clean,
      type: itemType,
      bpm: itemType === 'Vocal Chain Preset' ? undefined : Number(itemBpm) || 124,
      musicalKey: itemType === 'Vocal Chain Preset' ? undefined : itemKey,
      format:
        itemType === 'Vocal Chain Preset'
          ? '.s285 Preset • 5 DSP Modules'
          : 'WAV 24 bit / 48 kHz',
      allowFeedDuet: true,
      splitRatio: itemSplit,
      c2paCertified: true,
      downloads: 0,
      updatedAt: 'Zojuist toegevoegd',
    };
    onAddVaultItem(newItem);
    setItemTitle('');
    setShowAddVaultModal(false);
    onToast(`"${clean}" opgeslagen in de Beats, Presets & Rechtenkluis.`);
  };

  const handleCreateSplit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrack = splitTrack.trim();
    const cleanPartner = partyTwoName.trim();
    if (!cleanTrack || !cleanPartner) {
      setSplitError('Vul zowel de tracktitel als de naam van de samenwerkingspartner in.');
      return;
    }
    const validation = validateSplitPercentages([Number(partyOnePct), Number(partyTwoPct)]);
    if (!validation.valid) {
      setSplitError(validation.message);
      return;
    }
    const nowLabel = new Date().toLocaleDateString('nl-NL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const entry: SplitSheetEntry = {
      id: `sp-${Date.now()}`,
      trackTitle: cleanTrack,
      status: 'In afwachting',
      licenseType: 'Feed Duet & Release Split',
      parties: [
        {
          name: 'Jamal Drenthe',
          role: 'Beat & Productie',
          percentage: Number(partyOnePct),
          agreed: true,
          timestamp: `${nowLabel} • Akkoord`,
        },
        {
          name: cleanPartner,
          role: partyTwoRole.trim() || 'Collaborator',
          percentage: Number(partyTwoPct),
          agreed: false,
          timestamp: 'Wacht op akkoord',
        },
      ],
    };
    onAddSplitSheet(entry);
    setSplitTrack('');
    setPartyTwoName('');
    setSplitError('');
    onToast(`Split voorstel voor "${cleanTrack}" (${partyOnePct}/${partyTwoPct}) opgeslagen.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Beats, Presets & Rechtenkluis
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Beheer je beats, vocal stems, FX chains, remix toestemmingen en split sheets op één plek
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddVaultModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#A855F7] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Voeg Beat of Preset toe</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(['Alles', 'Beat', 'Vocal Stem', 'Vocal Chain Preset'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'text-[#FDE68A]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="vaultFilterActive"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 rounded-full border border-[#F5B731]/75 bg-[#F5B731]/14 shadow-[0_0_14px_rgba(245,183,49,0.22)]"
                />
              ) : (
                <span className="absolute inset-0 rounded-full border border-white/[0.08] bg-[#0A1122]" />
              )}
              <span className="relative z-10">{tab}</span>
            </button>
          );
        })}
      </div>

      {/* Vault Items Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredItems.map((item, idx) => (
          <GlowCard
            key={item.id}
            delay={idx * 0.04}
            className="rounded-2xl p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B152A] border border-white/[0.08] text-[#22D3EE]">
                    {item.type === 'Beat' ? (
                      <Disc3 className="h-5 w-5" />
                    ) : item.type === 'Vocal Stem' ? (
                      <Music className="h-5 w-5 text-[#A855F7]" />
                    ) : (
                      <Sliders className="h-5 w-5 text-[#F5B731]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-white truncate">{item.title}</h2>
                    <div className="font-mono text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {item.type}
                      {item.bpm ? ` • ${item.bpm} BPM • ${item.musicalKey}` : ''}
                    </div>
                  </div>
                </div>
                {item.c2paCertified && (
                  <span
                    title="C2PA 2.4 herkomstmetadata actief"
                    className="inline-flex items-center gap-1 rounded-md border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] text-[#34D399] shrink-0"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    C2PA
                  </span>
                )}
              </div>

              <div className="mt-3 text-xs text-slate-400">
                {item.format} • {item.downloads} downloads • {item.updatedAt}
              </div>

              {/* Splits & Feed Duet Controls */}
              <div className="mt-3.5 rounded-xl glass-subcard p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Feed Duet toegestaan</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.allowFeedDuet}
                    aria-label={`Feed Duet toestaan voor ${item.title}`}
                    onClick={() => onToggleFeedDuet(item.id)}
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      item.allowFeedDuet ? 'bg-[#10B981]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white transition-transform ${
                        item.allowFeedDuet ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor={`split-${item.id}`} className="text-slate-400">
                    Split verhouding
                  </label>
                  <select
                    id={`split-${item.id}`}
                    value={item.splitRatio}
                    onChange={(e) => onUpdateSplitRatio(item.id, e.target.value)}
                    className="rounded-lg border border-white/[0.1] bg-[#060913] px-2 py-1 font-mono text-[11px] text-[#F5B731] focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="50 / 50">50 / 50</option>
                    <option value="60 / 40">60 / 40</option>
                    <option value="70 / 30">70 / 30</option>
                    <option value="Vrij gebruik (Credit)">Vrij gebruik (Credit)</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenDawHandoff({
                  title: item.title,
                  workspace: item.type === 'Beat' ? 'production' : 'vocal',
                  assetId: item.id,
                  presetId: item.title,
                  bpm: item.bpm ?? 126,
                  musicalKey: item.musicalKey ?? 'Am',
                  storageMode: 'Cloud Sync',
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20 transition-colors cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Laad in DAW →</span>
            </button>
          </GlowCard>
        ))}
      </section>

      {/* Split Sheets Log & New Split Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <GlowCard as="section" delay={0.08} className="xl:col-span-7 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Split Log & Release Voorbereiding</h2>
              <p className="text-xs text-slate-400">
                Onderlinge afsprakenregistratie met tijdstempels (geen officiële auteursrechtregistratie)
              </p>
            </div>
            <span className="font-mono text-xs text-[#22D3EE]">{splits.length} dossiers</span>
          </div>

          <div className="space-y-3">
            {splits.map((sp) => (
              <div key={sp.id} className="rounded-xl glass-subcard p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{sp.trackTitle}</div>
                    <div className="text-xs text-slate-400">{sp.licenseType}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        sp.status === 'Akkoord'
                          ? 'border border-[#10B981]/40 bg-[#10B981]/12 text-[#34D399]'
                          : 'border border-[#F5B731]/40 bg-[#F5B731]/12 text-[#F5B731]'
                      }`}
                    >
                      {sp.status === 'Akkoord' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {sp.status}
                    </span>
                    {sp.status === 'In afwachting' && (
                      <button
                        type="button"
                        onClick={() => onConfirmSplit(sp.id)}
                        className="rounded-lg border border-[#22D3EE]/50 bg-[#22D3EE]/12 px-2.5 py-1 text-[11px] font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/22 cursor-pointer"
                      >
                        Bevestig akkoord
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06] text-xs">
                  {sp.parties.map((party) => (
                    <div key={party.name} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div>
                        <span className="font-semibold text-white">{party.name}</span>
                        <span className="text-slate-400 ml-2">{party.role}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className="text-[#F5B731] font-bold">{party.percentage}%</span>
                        <span className="text-[11px] text-slate-400">{party.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </GlowCard>

        {/* Split Sheet Builder */}
        <GlowCard as="section" delay={0.12} className="xl:col-span-5 rounded-2xl p-5">
          <h2 className="text-base font-bold text-white">Nieuwe Split Sheet voorstellen</h2>
          <p className="mt-1 text-xs text-slate-400">
            Leg percentages vast voor gezamenlijke tracks of Quantum Feed duetten.
          </p>

          <form onSubmit={handleCreateSplit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="sp-track" className="block text-xs font-semibold text-slate-300 mb-1">
                Tracktitel
              </label>
              <input
                id="sp-track"
                type="text"
                value={splitTrack}
                onChange={(e) => {
                  setSplitTrack(e.target.value);
                  setSplitError('');
                }}
                placeholder="Bijv. Midnight Drive (Deluxe Duet)"
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="sp-partner" className="block text-xs font-semibold text-slate-300 mb-1">
                  Samenwerkingspartner
                </label>
                <input
                  id="sp-partner"
                  type="text"
                  value={partyTwoName}
                  onChange={(e) => {
                    setPartyTwoName(e.target.value);
                    setSplitError('');
                  }}
                  placeholder="Bijv. Kira Lane (@kiramusic)"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-role" className="block text-xs font-semibold text-slate-300 mb-1">
                  Rol
                </label>
                <input
                  id="sp-role"
                  type="text"
                  value={partyTwoRole}
                  onChange={(e) => setPartyTwoRole(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sp-p1" className="block text-xs font-semibold text-slate-300 mb-1">
                  Aandeel Jamal Drenthe (%)
                </label>
                <input
                  id="sp-p1"
                  type="number"
                  min={1}
                  max={99}
                  value={partyOnePct}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPartyOnePct(v);
                    setPartyTwoPct(Math.max(1, 100 - v));
                    setSplitError('');
                  }}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-p2" className="block text-xs font-semibold text-slate-300 mb-1">
                  Aandeel partner (%)
                </label>
                <input
                  id="sp-p2"
                  type="number"
                  min={1}
                  max={99}
                  value={partyTwoPct}
                  onChange={(e) => {
                    setPartyTwoPct(Number(e.target.value));
                    setSplitError('');
                  }}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            {splitError && <p className="text-xs text-rose-400">{splitError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl border border-[#F5B731]/60 bg-[#F5B731]/16 py-2.5 text-xs font-bold text-[#F5B731] hover:bg-[#F5B731]/25 transition-colors cursor-pointer"
            >
              Verstuur Split Sheet Voorstel
            </button>
          </form>
        </GlowCard>
      </div>

      {/* Add Vault Item Modal */}
      {showAddVaultModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowAddVaultModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Voeg item toe aan Rechtenkluis"
            className="w-full max-w-md rounded-2xl glass-panel border border-[#22D3EE]/35 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Nieuw Vault Item</h3>
              <button
                type="button"
                onClick={() => setShowAddVaultModal(false)}
                aria-label="Sluit vault modal"
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVaultItem} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="v-title" className="block text-xs font-semibold text-slate-300 mb-1">
                  Titel
                </label>
                <input
                  id="v-title"
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Bijv. Velvet Skyline Beat Pack"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3.5 py-2 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="v-type" className="block text-xs font-semibold text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    id="v-type"
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value as VaultItem['type'])}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="Beat">Beat</option>
                    <option value="Vocal Stem">Vocal Stem</option>
                    <option value="Vocal Chain Preset">Vocal Chain Preset</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="v-split" className="block text-xs font-semibold text-slate-300 mb-1">
                    Standaard Split
                  </label>
                  <select
                    id="v-split"
                    value={itemSplit}
                    onChange={(e) => setItemSplit(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="50 / 50">50 / 50</option>
                    <option value="60 / 40">60 / 40</option>
                    <option value="Vrij gebruik (Credit)">Vrij gebruik (Credit)</option>
                  </select>
                </div>
              </div>

              {itemType !== 'Vocal Chain Preset' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="v-bpm" className="block text-xs font-semibold text-slate-300 mb-1">
                      BPM
                    </label>
                    <input
                      id="v-bpm"
                      type="number"
                      value={itemBpm}
                      onChange={(e) => setItemBpm(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="v-key" className="block text-xs font-semibold text-slate-300 mb-1">
                      Key
                    </label>
                    <input
                      id="v-key"
                      type="text"
                      value={itemKey}
                      onChange={(e) => setItemKey(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#070B16] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddVaultModal(false)}
                  className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#A855F7] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Opslaan in Kluis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
