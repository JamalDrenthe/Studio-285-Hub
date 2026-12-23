import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { DawSession, NavView, NotificationItem } from '../../types/studio285';
import { buildDawDeepLink, buildS285BundleJson, type DawHandoffPayload } from '../../services/dawBridge';
import { triggerFileDownload } from '../../services/localAudioStore';

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onSelectNotification,
}: NotificationDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            role="dialog"
            aria-modal="true"
            aria-label="Meldingen"
            className="flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#090F1E]/96 backdrop-blur-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="text-base font-bold text-white">Studio Meldingen</h2>
                <p className="text-xs text-slate-400">Feedback, remixes, split akkoorden en luistermeldingen</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Sluit meldingen"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onSelectNotification(n);
                    onClose();
                  }}
                  className={`w-full rounded-xl p-3.5 text-left transition-colors cursor-pointer ${
                    n.read
                      ? 'glass-subcard opacity-75 hover:opacity-100'
                      : 'border border-[#A855F7]/35 bg-[#A855F7]/10 hover:bg-[#A855F7]/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{n.title}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">{n.timeAgo}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{n.body}</p>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onMarkAllRead}
              className="mt-4 w-full rounded-xl border border-white/[0.1] bg-white/[0.04] py-2.5 text-xs font-semibold text-slate-200 hover:border-[#22D3EE]/50 hover:text-white transition-colors cursor-pointer"
            >
              Alles als gelezen markeren
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface DawHandoffModalProps {
  payload: DawHandoffPayload | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function DawHandoffModal({ payload, onClose, onToast }: DawHandoffModalProps) {
  const [handshakeStep, setHandshakeStep] = useState<'ready' | 'transferred'>('ready');

  if (!payload) return null;
  const deepLink = buildDawDeepLink(payload);

  const handleTransfer = () => {
    setHandshakeStep('transferred');
    onToast(`DAW sessie "${payload.title}" klaargezet voor studio.jamaldrenthe.com.`);
  };

  const handleDownloadBundle = () => {
    const blob = buildS285BundleJson(payload);
    const safeName = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.s285.json';
    triggerFileDownload(blob, safeName);
    onToast(`Bundel ${safeName} gedownload voor directe DAW import.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Open in Studio 285 DAW"
        className="w-full max-w-lg rounded-2xl glass-panel border border-[#22D3EE]/35 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#22D3EE]">
              studio.jamaldrenthe.com • DAW Bridge
            </div>
            <h3 className="mt-0.5 text-lg font-bold text-white">{payload.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluit DAW modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl glass-subcard p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Doelwerkruimte</span>
            <span className="font-semibold text-white">
              {payload.workspace === 'vocal'
                ? 'Vocal Studio (Spoor 1 Lead Vocal)'
                : payload.workspace === 'production'
                ? 'Productie & Channel Rack'
                : 'Visual Studio Suite'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Tempo & Toonsoort</span>
            <span className="font-mono text-[#F5B731] tabular-nums">
              {payload.bpm} BPM • {payload.musicalKey}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Overdrachtspad</span>
            <span className="flex items-center gap-1.5 text-[#34D399]">
              {payload.storageMode === 'Lokaal' ? (
                <>
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>Transferable ArrayBuffer (Lokaal & Privé)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>SSO Cloud Deep Link</span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#060913] p-3 font-mono text-[11px] text-slate-400 break-all">
          {deepLink}
        </div>

        {handshakeStep === 'transferred' && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-2 text-xs text-[#34D399]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Handshake gereed: sessieparameters en vocal preset zijn gesynchroniseerd met de DAW.</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBundle}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .s285 Bundel</span>
          </button>
          <button
            type="button"
            onClick={handleTransfer}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#A855F7] px-4 py-2 text-xs font-bold text-white shadow-lg hover:brightness-110 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Start DAW Handshake →</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface NewSessionModalProps {
  open: boolean;
  onClose: () => void;
  onCreateSession: (session: DawSession) => void;
}

export function NewSessionModal({ open, onClose, onCreateSession }: NewSessionModalProps) {
  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState(124);
  const [musicalKey, setMusicalKey] = useState('Am');
  const [mode, setMode] = useState<DawSession['mode']>('Vocal Studio');
  const [preset, setPreset] = useState('JD Legacy Vocal Chain v4.2');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Vul een sessietitel in om te starten.');
      return;
    }
    const camelotMap: Record<string, string> = { Am: '8A', Dm: '7A', Em: '9A', Cm: '5A', Fm: '4A', Gm: '6A' };
    const newSession: DawSession = {
      id: `sess-${Date.now()}`,
      title: cleanTitle,
      bpm: Math.min(200, Math.max(60, Number(bpm) || 124)),
      musicalKey,
      camelot: camelotMap[musicalKey] ?? '8A',
      timeSignature: '4/4',
      mode,
      status: 'In Mix',
      storage: 'Cloud Sync',
      updatedAt: 'Zojuist gestart',
      vocalChain: `${preset} • Neural Pitch v5 • Quantum Reverb`,
      routing: 'Mic In → Vocal Bus → Master (Stereo WAV)',
      tracks: [
        { id: `t-${Date.now()}-1`, name: 'Lead Vocal', color: 'cyan', muted: false, solo: false, level: 86, waveformType: 'vocal' },
        { id: `t-${Date.now()}-2`, name: 'Double', color: 'cyan', muted: false, solo: false, level: 70, waveformType: 'double' },
        { id: `t-${Date.now()}-3`, name: 'Ad libs', color: 'slate', muted: false, solo: false, level: 62, waveformType: 'adlibs' },
        { id: `t-${Date.now()}-4`, name: 'Harmony', color: 'violet', muted: false, solo: false, level: 75, waveformType: 'harmony' },
        { id: `t-${Date.now()}-5`, name: 'Instrumental', color: 'slate', muted: false, solo: false, level: 84, waveformType: 'instrumental' },
      ],
    };
    onCreateSession(newSession);
    setTitle('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Start nieuwe Studio 285 sessie"
        className="w-full max-w-lg rounded-2xl glass-panel border border-[#22D3EE]/35 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Start nieuwe sessie</h3>
            <p className="text-xs text-slate-400">Direct gekoppeld aan je Vocal Studio en Cloud Sync</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluit nieuwe sessie modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-session-title" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Sessietitel
            </label>
            <input
              id="new-session-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="Bijv. Velvet Skyline (Vocal Mix)"
              className="w-full rounded-xl border border-white/[0.1] bg-[#080E1E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22D3EE] focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-session-bpm" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Tempo (BPM)
              </label>
              <input
                id="new-session-bpm"
                type="number"
                min={60}
                max={200}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full rounded-xl border border-white/[0.1] bg-[#080E1E] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-session-key" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Toonsoort (Key)
              </label>
              <select
                id="new-session-key"
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#080E1E] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              >
                {['Am', 'Dm', 'Em', 'Cm', 'Fm', 'Gm'].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-session-mode" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Werkruimte template
              </label>
              <select
                id="new-session-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as DawSession['mode'])}
                className="w-full rounded-xl border border-white/[0.1] bg-[#080E1E] px-3.5 py-2.5 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              >
                <option value="Vocal Studio">Vocal Studio (5 sporen)</option>
                <option value="Productie">Productie (Channel Rack)</option>
                <option value="Visual Studio Suite">Visual Studio Suite</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-session-preset" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Start Vocal Chain
              </label>
              <select
                id="new-session-preset"
                value={preset}
                onChange={(e) => setPreset(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#080E1E] px-3.5 py-2.5 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              >
                <option value="JD Legacy Vocal Chain v4.2">JD Legacy Vocal Chain v4.2</option>
                <option value="Silk R&B Warmth">Silk R&B Warmth</option>
                <option value="Hyper Vocal Gold">Hyper Vocal Gold</option>
                <option value="Clean Lead Studio">Clean Lead Studio</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Annuleren
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#A855F7] px-5 py-2 text-xs font-bold text-white shadow-lg hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Sessie aanmaken</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: { id: string; message: string }[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl glass-panel border border-[#22D3EE]/35 px-4 py-2.5 text-xs text-white"
          >
            <span className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-[#22D3EE] shrink-0" />
              <span>{t.message}</span>
            </span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Sluit melding"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function MobileNavQuickLink({ onNavigate }: { onNavigate: (v: NavView) => void }) {
  return (
    <button
      type="button"
      onClick={() => onNavigate('overview')}
      className="sr-only"
    >
      Terug naar Overzicht
    </button>
  );
}
