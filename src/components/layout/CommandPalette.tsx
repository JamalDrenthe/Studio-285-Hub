import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Disc3, LayoutDashboard, Mic, Radio, Search, ShieldCheck, X } from 'lucide-react';
import type {
  DawSession,
  FeedPost,
  KnowledgeNote,
  NavView,
  SplitSheetEntry,
  VaultItem,
  VoiceNote,
} from '../../types/studio285';
import { runGlobalSearch, type GlobalSearchResult } from '../../utils/studioLogic';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  sessions: DawSession[];
  posts: FeedPost[];
  notes: KnowledgeNote[];
  voiceNotes: VoiceNote[];
  vaultItems: VaultItem[];
  splits: SplitSheetEntry[];
  onSelectResult: (result: GlobalSearchResult) => void;
  onQuickNavigate: (view: NavView) => void;
}

const KIND_ICON = {
  Sessie: LayoutDashboard,
  'Feed Track': Radio,
  Notitie: BookOpen,
  VoiceNote: Mic,
  Vault: Disc3,
  Split: ShieldCheck,
};

export function CommandPalette({
  open,
  onClose,
  sessions,
  posts,
  notes,
  voiceNotes,
  vaultItems,
  splits,
  onSelectResult,
  onQuickNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(
    () =>
      runGlobalSearch(query, {
        sessions,
        posts,
        notes,
        voiceNotes,
        vaultItems,
        splits,
      }),
    [query, sessions, posts, notes, voiceNotes, vaultItems, splits]
  );

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(results.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        onSelectResult(results[selectedIndex]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, selectedIndex, onClose, onSelectResult]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm px-4 pt-20"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label="Globale zoekbalk Studio 285"
            className="w-full max-w-2xl overflow-hidden rounded-2xl glass-panel border border-[#22D3EE]/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#22D3EE] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Zoek over sessies, Quantum Feed, notities, presets en splits..."
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Sluit zoekbalk"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Geen resultaten voor "{query}". Probeer Midnight Drive, Cyber Soul of Neural Pitch.
                </div>
              ) : (
                <div className="space-y-1">
                  {results.map((res, idx) => {
                    const Icon = KIND_ICON[res.kind];
                    const isFocused = idx === selectedIndex;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => {
                          onSelectResult(res);
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[#22D3EE]/12 border border-[#22D3EE]/30'
                            : 'border border-transparent hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A1122] border border-white/[0.08] text-[#22D3EE]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">{res.title}</div>
                            <div className="text-xs text-slate-400 truncate">{res.subtitle}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-3">
                          <span className="font-mono text-[10px] text-slate-400">{res.kind}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#070B16]/90 px-4 py-2.5 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span>Snel naar:</span>
                {(['overview', 'feed', 'memo', 'notes', 'vault'] as NavView[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      onQuickNavigate(v);
                      onClose();
                    }}
                    className="rounded-md bg-white/[0.05] px-2 py-0.5 text-slate-300 hover:text-[#22D3EE] cursor-pointer"
                  >
                    {v === 'overview'
                      ? 'Overzicht'
                      : v === 'feed'
                      ? 'Feed'
                      : v === 'memo'
                      ? 'Memo'
                      : v === 'notes'
                      ? 'Notities'
                      : 'Vault'}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10px] text-slate-500">↑↓ Navigeer • Enter Open • Esc Sluit</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
