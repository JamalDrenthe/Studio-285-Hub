import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  Folder,
  FolderPlus,
  GitFork,
  Link2,
  MoreHorizontal,
  Plus,
  Radio,
  Save,
  Share2,
  Sliders,
  Star,
  Tag,
} from 'lucide-react';
import type {
  KnowledgeFolder,
  KnowledgeGraphNode,
  KnowledgeNote,
  NavView,
} from '../types/studio285';
import { KnowledgeGraphCanvas } from '../components/visuals/KnowledgeGraphCanvas';
import { GlowCard } from '../components/visuals/GlowCard';
import { SEED_GRAPH_EDGES, SEED_GRAPH_NODES } from '../data/seedData';

interface KnowledgeOSViewProps {
  folders: KnowledgeFolder[];
  notes: KnowledgeNote[];
  activeNoteId: string;
  reducedMotion?: boolean;
  onSelectNote: (id: string) => void;
  onAddFolder: (name: string) => void;
  onAddNote: (note: KnowledgeNote) => void;
  onUpdateNote: (note: KnowledgeNote) => void;
  onToggleFavorite: (id: string) => void;
  onExportAsDawPreset: (note: KnowledgeNote) => void;
  onShareNoteToCommunity: (note: KnowledgeNote) => void;
  onNavigateBacklink: (view: NavView, targetId?: string) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_SIDEBAR_TAGS = [
  '#vocal-chain',
  '#midnight-drive',
  '#neural-pitch',
  '#reverb',
  '#harmony-ai',
  '#preset',
  '#daw-sync',
  '#126bpm',
];

export function KnowledgeOSView({
  folders,
  notes,
  activeNoteId,
  reducedMotion = false,
  onSelectNote,
  onAddFolder,
  onAddNote,
  onUpdateNote,
  onToggleFavorite,
  onExportAsDawPreset,
  onShareNoteToCommunity,
  onNavigateBacklink,
  onToast,
}: KnowledgeOSViewProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [activeGraphNodeId, setActiveGraphNodeId] = useState<string>('g-3');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0];

  const [draftTitle, setDraftTitle] = useState(activeNote.title);
  const [draftSummary, setDraftSummary] = useState(activeNote.summary);
  const [draftBody, setDraftBody] = useState(activeNote.bodyParagraphs.join('\n\n'));
  const [draftFeedback, setDraftFeedback] = useState(activeNote.feedbackPoints.join('\n'));

  const startEditing = () => {
    setDraftTitle(activeNote.title);
    setDraftSummary(activeNote.summary);
    setDraftBody(activeNote.bodyParagraphs.join('\n\n'));
    setDraftFeedback(activeNote.feedbackPoints.join('\n'));
    setShareMenuOpen(false);
    setMoreMenuOpen(false);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    const updated: KnowledgeNote = {
      ...activeNote,
      title: draftTitle.trim() || activeNote.title,
      summary: draftSummary.trim(),
      bodyParagraphs: draftBody
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
      feedbackPoints: draftFeedback
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean),
      updatedAt: 'Zojuist bewerkt',
    };
    onUpdateNote(updated);
    setIsEditing(false);
    onToast(`Notitie "${updated.title}" opgeslagen in Knowledge OS.`);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onAddFolder(clean);
    setNewFolderName('');
    setAddingFolder(false);
    onToast(`Map "${clean}" aangemaakt.`);
  };

  const handleCreateNote = () => {
    const folder = folders.find((f) => f.id === selectedFolderId) ?? folders[1] ?? folders[0];
    const newNote: KnowledgeNote = {
      id: `note-${Date.now()}`,
      folderId: folder.id,
      folderName: folder.name,
      title: `Nieuwe ${folder.name} Notitie`,
      breadcrumb: `Mappen > ${folder.name} > Nieuw`,
      updatedAt: 'Zojuist aangemaakt',
      favorite: true,
      isVocalChain: folder.name === 'Vocal Chains',
      summary: 'Beschrijf hier de opzet, tempo en creatieve richting van deze sessie.',
      signalPath:
        folder.name === 'Vocal Chains'
          ? [
              { order: 1, stage: 'Input & Cleanup', plugin: 'JD Legacy Preamp', detail: 'High pass 85 Hz' },
              { order: 2, stage: 'Pitch & Tone', plugin: 'Neural Pitch v5', detail: '14 ms retune speed' },
              { order: 3, stage: 'Spatial', plugin: 'Quantum Reverb', detail: '24% wet Space tail' },
            ]
          : [],
      feedbackPoints: ['Eerste luistercheck uitvoeren op koptelefoon en studiomonitoren.'],
      bodyParagraphs: ['Werk hier je lyrics, arrangement ideeën of mix aantekeningen uit.'],
      tags: ['#vocal-chain', '#midnight-drive', `#${folder.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`],
      backlinks: [{ id: `bl-${Date.now()}`, label: 'Overzicht Studio Sessies', targetView: 'overview' }],
    };
    onAddNote(newNote);
    setIsEditing(false);
    setMobileDrawerOpen(false);
    onToast(`Nieuwe notitie aangemaakt in ${folder.name}.`);
  };

  const handleGraphSelect = (node: KnowledgeGraphNode) => {
    setActiveGraphNodeId(node.id);
    if (node.noteId) {
      const target = notes.find((n) => n.id === node.noteId);
      if (target) {
        setIsEditing(false);
        setActiveTagFilter(null);
        onSelectNote(target.id);
        onToast(`Knowledge Graph sprong naar "${target.title}".`);
        return;
      }
    }
    if (node.tag) {
      setActiveTagFilter(node.tag);
      onToast(`Gefilterd op tag ${node.tag}.`);
    }
  };

  const handleCopyShareLink = () => {
    navigator.clipboard?.writeText(`https://studio285.jamaldrenthe.com/notes/${activeNote.id}`).catch(() => {});
    setShareMenuOpen(false);
    onToast(`Deellink gekopieerd voor "${activeNote.title}".`);
  };

  const allTags = Array.from(new Set([...DEFAULT_SIDEBAR_TAGS, ...notes.flatMap((n) => n.tags)]));
  const filteredNotes = notes.filter((n) => {
    const matchFolder = !selectedFolderId || n.folderId === selectedFolderId;
    const matchTag = !activeTagFilter || n.tags.includes(activeTagFilter);
    return matchFolder && matchTag;
  });

  const breadcrumbParts = activeNote.breadcrumb.split('>').map((part) => part.trim());

  const renderBreadcrumb = () => (
    <div className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
      {breadcrumbParts.map((part, idx) => (
        <span key={`${part}-${idx}`} className="inline-flex items-center gap-1">
          {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-500" />}
          <span className={idx === breadcrumbParts.length - 1 ? 'text-slate-300' : ''}>{part}</span>
        </span>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mobile Collapsible "Mappen & Favorieten" Card (matches mobile reference mockup) */}
      <GlowCard
        as="section"
        reducedMotion={reducedMotion}
        delay={0.02}
        className="lg:hidden rounded-2xl p-4 space-y-3"
      >
        <button
          type="button"
          onClick={() => setMobileDrawerOpen((o) => !o)}
          className="flex w-full items-start justify-between gap-2 text-left cursor-pointer"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Folder className="h-4 w-4 text-slate-300" />
              <span>Mappen &amp; Favorieten</span>
            </div>
            {renderBreadcrumb()}
          </div>
          <motion.span
            animate={{ rotate: mobileDrawerOpen ? 180 : 0 }}
            transition={{ duration: 0.22 }}
            className="mt-0.5 rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </button>

        {/* Horizontal Quick Chips Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => {
              setSelectedFolderId(null);
              setActiveTagFilter(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#22D3EE]/55 bg-[#0E223A]/85 px-3 py-1.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(34,211,238,0.18)] cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5 text-[#22D3EE]" />
            <span className="max-w-[165px] truncate">{activeNote.title}</span>
            <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731]" />
          </motion.button>

          {folders.slice(0, 2).map((folder) => {
            const isSelected = selectedFolderId === folder.id;
            const dynamicCount = notes.filter((n) => n.folderId === folder.id).length;
            return (
              <motion.button
                key={folder.id}
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => {
                  setSelectedFolderId((prev) => (prev === folder.id ? null : folder.id));
                  setMobileDrawerOpen(true);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#22D3EE]/55 bg-[#22D3EE]/15 text-white'
                    : 'border-white/[0.1] bg-[#0B1224]/75 text-slate-300 hover:border-white/20'
                }`}
              >
                {folder.name === 'Vocal Chains' ? (
                  <Sliders className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <Folder className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{folder.name}</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {Math.max(folder.count, dynamicCount)}
                </span>
              </motion.button>
            );
          })}

          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => setMobileDrawerOpen((o) => !o)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B1224]/75 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#F5B731]/50 cursor-pointer"
          >
            <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#F5B731]" />
            <span>Favorieten</span>
          </motion.button>
        </div>

        {/* Smooth Expandable Folder & Favorites Drawer on Mobile */}
        <AnimatePresence initial={false}>
          {mobileDrawerOpen && (
            <motion.div
              key="mobile-drawer"
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-white/[0.08] pt-3 space-y-3"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {folders.map((folder) => {
                  const isSelected = selectedFolderId === folder.id;
                  const dynamicCount = notes.filter((n) => n.folderId === folder.id).length;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() =>
                        setSelectedFolderId((prev) => (prev === folder.id ? null : folder.id))
                      }
                      className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'border border-[#22D3EE]/45 bg-[#22D3EE]/12 text-white'
                          : 'border border-white/[0.06] bg-white/[0.02] text-slate-300'
                      }`}
                    >
                      <span className="truncate">{folder.name}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {Math.max(folder.count, dynamicCount)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                {filteredNotes.map((note) => {
                  const isSelected = note.id === activeNote.id;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        onSelectNote(note.id);
                        setMobileDrawerOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                        isSelected
                          ? 'border border-[#22D3EE]/50 bg-[#0E223A]/85 text-white'
                          : 'text-slate-300 hover:bg-white/[0.04]'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 shrink-0 ${
                          note.favorite ? 'fill-[#F5B731] text-[#F5B731]' : 'text-slate-500'
                        }`}
                      />
                      <span className="truncate">{note.title}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddingFolder((v) => !v)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Nieuwe map</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-3 py-2 text-xs font-semibold text-[#67E8F9] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Nieuwe notitie</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlowCard>

      {/* Active filter reset pill */}
      <AnimatePresence>
        {(selectedFolderId || activeTagFilter) && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center justify-between rounded-xl border border-[#22D3EE]/30 bg-[#0C1B30]/80 px-3.5 py-2 text-xs"
          >
            <span className="text-slate-300">
              Actief filter:{' '}
              <span className="font-mono text-[#67E8F9]">
                {selectedFolderId
                  ? folders.find((f) => f.id === selectedFolderId)?.name
                  : activeTagFilter}
              </span>{' '}
              ({filteredNotes.length} {filteredNotes.length === 1 ? 'notitie' : 'notities'})
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedFolderId(null);
                setActiveTagFilter(null);
              }}
              className="font-semibold text-[#22D3EE] hover:text-white cursor-pointer"
            >
              Toon alle notities
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3 Column Studio Workspace (Desktop exact match, stacked cleanly on Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* LEFT COLUMN (Desktop): MAPPEN & FAVORIETEN */}
        <GlowCard
          as="aside"
          reducedMotion={reducedMotion}
          delay={0.04}
          className="hidden lg:flex lg:col-span-3 rounded-2xl p-4 flex-col justify-between min-h-[650px]"
        >
          <div className="space-y-6">
            {/* MAPPEN */}
            <div>
              <div className="mb-3 px-2.5 flex items-center justify-between text-[11px] font-bold tracking-[0.14em] text-slate-400">
                <span>MAPPEN</span>
                <span className="font-mono text-[10px] text-slate-500">{folders.length}</span>
              </div>
              <div className="space-y-0.5">
                {folders.map((folder) => {
                  const isSelected = selectedFolderId === folder.id;
                  const dynamicCount = notes.filter((n) => n.folderId === folder.id).length;
                  return (
                    <motion.button
                      key={folder.id}
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 2 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                      onClick={() =>
                        setSelectedFolderId((prev) => (prev === folder.id ? null : folder.id))
                      }
                      className={`relative flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#122640]/85 text-white border border-[#22D3EE]/35'
                          : 'border border-transparent text-slate-300/90 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 transition-all ${
                            isSelected
                              ? 'bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]'
                              : 'bg-slate-400/75'
                          }`}
                        />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="font-mono text-xs text-slate-400 tabular-nums pl-2">
                        {Math.max(folder.count, dynamicCount)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* FAVORIETEN */}
            <div className="pt-1">
              <div className="mb-3 px-2.5 text-[11px] font-bold tracking-[0.14em] text-slate-400">
                {selectedFolderId || activeTagFilter ? 'GEFILTERDE NOTITIES' : 'FAVORIETEN'}
              </div>
              <div className="space-y-1">
                {filteredNotes.map((note) => {
                  const isSelected = note.id === activeNote.id;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        onSelectNote(note.id);
                      }}
                      className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                        isSelected ? 'text-white' : 'text-slate-300/90 hover:text-white hover:bg-white/[0.03]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId={reducedMotion ? undefined : 'activeFavoriteHighlight'}
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-xl border border-[#22D3EE]/40 bg-gradient-to-r from-[#132946]/92 via-[#111E38]/85 to-[#0D162C]/80 shadow-[0_0_20px_rgba(34,211,238,0.14)]"
                        />
                      )}
                      {isSelected && (
                        <motion.span
                          layoutId={reducedMotion ? undefined : 'activeFavoriteBar'}
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#22D3EE] shadow-[0_0_12px_#22D3EE]"
                        />
                      )}
                      <Star
                        className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                          note.favorite ? 'fill-[#F5B731] text-[#F5B731]' : 'text-slate-500'
                        }`}
                      />
                      <span className="relative z-10 truncate">{note.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Pinned: + Nieuwe map & + Nieuwe notitie */}
          <div className="mt-6 border-t border-white/[0.06] pt-4 space-y-1.5">
            {addingFolder ? (
              <form onSubmit={handleCreateFolder} className="flex items-center gap-1.5 px-1">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Naam nieuwe map..."
                  aria-label="Naam nieuwe map"
                  autoFocus
                  className="flex-1 rounded-lg border border-[#22D3EE]/40 bg-[#070B16] px-2.5 py-1.5 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Bevestig nieuwe map"
                  className="rounded-lg bg-[#22D3EE]/20 p-1.5 text-[#22D3EE] hover:bg-[#22D3EE]/30 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <motion.button
                type="button"
                whileHover={reducedMotion ? undefined : { x: 2 }}
                onClick={() => setAddingFolder(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-300/90 hover:bg-white/[0.04] hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4 text-slate-400" />
                <span>Nieuwe map</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { x: 2 }}
              onClick={handleCreateNote}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-300/90 hover:bg-[#22D3EE]/10 hover:text-[#67E8F9] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 text-slate-400" />
              <span>Nieuwe notitie</span>
            </motion.button>
          </div>
        </GlowCard>

        {/* CENTER COLUMN: MAIN NOTE HERO CARD */}
        <GlowCard
          as="section"
          hero
          reducedMotion={reducedMotion}
          delay={0.08}
          className="lg:col-span-6 rounded-2xl p-5 sm:p-7 flex flex-col justify-between min-h-[580px] lg:min-h-[650px]"
        >
          <div>
            {/* Top Bar: Breadcrumb + Bewerk / Deel / ... */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                {renderBreadcrumb()}
                <div className="sm:hidden text-[11px] text-slate-400 mt-1">
                  Laatst bewerkt: {activeNote.updatedAt}
                </div>
              </div>

              <div className="relative flex items-center gap-2">
                {isEditing ? (
                  <motion.button
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                    onClick={handleSaveEdit}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/55 bg-[#10B981]/18 px-3 py-1.5 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/28 transition-colors cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Opslaan</span>
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { y: -1 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                    onClick={startEditing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-[#22D3EE]/45 hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-slate-300" />
                    <span>Bewerk</span>
                  </motion.button>
                )}

                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { y: -1 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                  onClick={() => {
                    setShareMenuOpen((o) => !o);
                    setMoreMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-[#22D3EE]/45 hover:bg-white/[0.07] transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-slate-300" />
                  <span>Deel</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { y: -1 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                  aria-label="Meer opties"
                  onClick={() => {
                    setMoreMenuOpen((o) => !o);
                    setShareMenuOpen(false);
                  }}
                  className="inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-2 py-1.5 text-slate-200 hover:border-[#22D3EE]/45 hover:bg-white/[0.07] transition-colors cursor-pointer"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </motion.button>

                {/* Share Popover */}
                <AnimatePresence>
                  {shareMenuOpen && (
                    <motion.div
                      initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full mt-2 w-56 rounded-xl glass-panel p-1.5 z-40 shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShareMenuOpen(false);
                          onShareNoteToCommunity(activeNote);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Radio className="h-3.5 w-3.5 text-[#F5B731]" />
                        <span>Deel in Quantum Feed</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShareMenuOpen(false);
                          onExportAsDawPreset(activeNote);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Sliders className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>Sync naar DAW Preset</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5 text-slate-400" />
                        <span>Kopieer notitielink</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Overflow Popover */}
                <AnimatePresence>
                  {moreMenuOpen && (
                    <motion.div
                      initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full mt-2 w-52 rounded-xl glass-panel p-1.5 z-40 shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onToggleFavorite(activeNote.id);
                          setMoreMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            activeNote.favorite ? 'fill-[#F5B731] text-[#F5B731]' : 'text-slate-400'
                          }`}
                        />
                        <span>{activeNote.favorite ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setAddingFolder(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <FolderPlus className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>Nieuwe map aanmaken</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {isEditing ? (
              <motion.div
                key="editor-form"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 space-y-4"
              >
                <div>
                  <label htmlFor="note-edit-title" className="block text-xs font-semibold text-slate-400 mb-1">
                    Titel
                  </label>
                  <input
                    id="note-edit-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#070B16] px-3.5 py-2.5 text-base font-bold text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="note-edit-summary" className="block text-xs font-semibold text-slate-400 mb-1">
                    Samenvatting
                  </label>
                  <textarea
                    id="note-edit-summary"
                    rows={3}
                    value={draftSummary}
                    onChange={(e) => setDraftSummary(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#070B16] px-3.5 py-2.5 text-sm text-slate-200 focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="note-edit-feedback" className="block text-xs font-semibold text-slate-400 mb-1">
                    Notities &amp; Feedback (één punt per regel)
                  </label>
                  <textarea
                    id="note-edit-feedback"
                    rows={4}
                    value={draftFeedback}
                    onChange={(e) => setDraftFeedback(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#070B16] px-3.5 py-2.5 text-sm text-slate-200 focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="note-edit-body" className="block text-xs font-semibold text-slate-400 mb-1">
                    Aantekeningen
                  </label>
                  <textarea
                    id="note-edit-body"
                    rows={3}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.12] bg-[#070B16] px-3.5 py-2.5 text-sm text-slate-200 focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>
              </motion.div>
            ) : (
              <motion.article
                key={activeNote.id}
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4"
              >
                <h1 className="text-[26px] sm:text-[32px] font-extrabold text-white tracking-tight leading-tight">
                  {activeNote.title}
                </h1>

                {/* Color-graded Tag Pills + Desktop inline "Laatst bewerkt" */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {activeNote.tags.map((tag, idx) => {
                    const isViolet = idx >= 3;
                    const isFiltered = activeTagFilter === tag;
                    return (
                      <motion.button
                        key={tag}
                        type="button"
                        whileHover={reducedMotion ? undefined : { scale: 1.05, y: -1 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                        onClick={() => setActiveTagFilter((prev) => (prev === tag ? null : tag))}
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition-all cursor-pointer ${
                          isFiltered
                            ? 'border-[#F5B731]/75 bg-[#F5B731]/16 text-[#F5B731]'
                            : isViolet
                            ? 'border-[#A855F7]/45 bg-[#1B1538]/75 text-[#D8B4FE] hover:border-[#A855F7]/80'
                            : 'border-[#22D3EE]/38 bg-[#0C2135]/75 text-[#A5F3FC] hover:border-[#22D3EE]/75'
                        }`}
                      >
                        {tag}
                      </motion.button>
                    );
                  })}
                  <span className="hidden sm:inline-block ml-1 text-[11px] text-slate-400 whitespace-nowrap">
                    Laatst bewerkt: {activeNote.updatedAt}
                  </span>
                </div>

                {/* Hairline Gradient Divider */}
                <div className="my-5 h-px bg-gradient-to-r from-[#22D3EE]/25 via-white/[0.1] to-transparent" />

                {/* Clean Editorial Content matching reference layout */}
                <div className="space-y-6">
                  <div className="space-y-3.5">
                    <h2 className="text-lg sm:text-[21px] font-bold tracking-tight text-white">
                      {activeNote.signalPath.length > 0 ? 'Overzicht & Signaalpad' : 'Overzicht'}
                    </h2>
                    <p className="text-[14.5px] sm:text-[15.5px] text-slate-200/90 leading-relaxed">
                      {activeNote.summary}
                    </p>

                    {activeNote.signalPath.length > 0 && (
                      <ol className="space-y-1.5 pt-1 text-[14.5px] sm:text-[15px] text-slate-100/92">
                        {activeNote.signalPath.map((step, idx) => (
                          <motion.li
                            key={step.order}
                            initial={reducedMotion ? false : { opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, delay: 0.04 * idx }}
                            className="group rounded-xl border border-transparent px-2.5 py-1.5 -mx-2.5 transition-all hover:border-[#22D3EE]/25 hover:bg-white/[0.035]"
                          >
                            <span className="font-mono text-slate-400 group-hover:text-[#22D3EE] mr-1.5 transition-colors">
                              {step.order}.
                            </span>
                            <span className="font-medium text-white">{step.stage}:</span>{' '}
                            <span className="text-[#E2E8F0]">{step.plugin}</span>
                            {step.detail ? (
                              <span className="text-slate-300/85"> ({step.detail})</span>
                            ) : null}
                          </motion.li>
                        ))}
                      </ol>
                    )}
                  </div>

                  {activeNote.feedbackPoints.length > 0 && (
                    <div className="space-y-3 pt-1">
                      <h2 className="text-lg sm:text-[21px] font-bold tracking-tight text-white">
                        Notities &amp; Feedback
                      </h2>
                      <ul className="space-y-2 text-[14.5px] sm:text-[15px] text-slate-200/90">
                        {activeNote.feedbackPoints.map((pt, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeNote.bodyParagraphs.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      {activeNote.bodyParagraphs.map((para, idx) => (
                        <p key={idx} className="text-sm text-slate-300/85 leading-relaxed">
                          {para}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </motion.article>
            )}
          </div>

          {/* Subtle Bottom Vocal Chain Action Strip */}
          {activeNote.isVocalChain && !isEditing && (
            <div className="mt-6 pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[11px] font-mono text-slate-400">
                DAW Sync gereed • 24 bit / 96 kHz
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => onExportAsDawPreset(activeNote)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22D3EE]/20 via-[#3B82F6]/20 to-[#A855F7]/20 border border-[#22D3EE]/40 px-3.5 py-1.5 text-xs font-semibold text-[#A5F3FC] hover:border-[#22D3EE]/75 hover:text-white transition-all cursor-pointer"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span>Exporteer als DAW Preset</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => onShareNoteToCommunity(activeNote)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5B731]/45 bg-[#F5B731]/12 px-3.5 py-1.5 text-xs font-semibold text-[#F5B731] hover:bg-[#F5B731]/22 transition-colors cursor-pointer"
                >
                  <Radio className="h-3.5 w-3.5" />
                  <span>Deel met Community</span>
                </motion.button>
              </div>
            </div>
          )}
        </GlowCard>

        {/* RIGHT COLUMN (Desktop 3 stacked cards | Mobile exact 2-column Bento: Graph left, Backlinks+Tags right) */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:flex lg:flex-col gap-3.5 lg:gap-3.5 items-stretch">
          {/* Knowledge Graph Card */}
          <GlowCard
            as="section"
            reducedMotion={reducedMotion}
            delay={0.12}
            className="col-span-1 rounded-2xl p-3.5 sm:p-4 flex flex-col gap-2.5 h-full lg:h-auto"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <GitFork className="h-4 w-4 text-slate-300" />
              <span>Knowledge Graph</span>
            </div>
            <div className="flex-1 min-h-[225px] lg:min-h-[210px] lg:h-[215px]">
              <KnowledgeGraphCanvas
                nodes={SEED_GRAPH_NODES}
                edges={SEED_GRAPH_EDGES}
                activeNodeId={activeGraphNodeId}
                onSelectNode={handleGraphSelect}
                tall
                reducedMotion={reducedMotion}
              />
            </div>
          </GlowCard>

          {/* Backlinks + Tags Stack */}
          <div className="col-span-1 flex flex-col gap-3.5 lg:gap-3.5 h-full lg:h-auto">
            <GlowCard
              as="section"
              reducedMotion={reducedMotion}
              delay={0.16}
              className="rounded-2xl p-3.5 sm:p-4 space-y-2 flex-1 lg:flex-none"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Link2 className="h-4 w-4 text-slate-300" />
                <span>Backlinks</span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {activeNote.backlinks.map((bl) => (
                  <li key={bl.id}>
                    <motion.button
                      type="button"
                      whileHover={reducedMotion ? undefined : { x: 3 }}
                      onClick={() => onNavigateBacklink(bl.targetView, bl.targetId)}
                      className="flex items-start gap-2 text-left text-slate-200/90 hover:text-[#22D3EE] transition-colors cursor-pointer leading-snug"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                      <span>{bl.label}</span>
                    </motion.button>
                  </li>
                ))}
              </ul>
            </GlowCard>

            <GlowCard
              as="section"
              reducedMotion={reducedMotion}
              delay={0.2}
              className="rounded-2xl p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Tag className="h-4 w-4 text-slate-300" />
                <span>Tags</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allTags.slice(0, 8).map((tag) => {
                  const active = activeTagFilter === tag;
                  return (
                    <motion.button
                      key={tag}
                      type="button"
                      whileHover={reducedMotion ? undefined : { scale: 1.05 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                      onClick={() => setActiveTagFilter((prev) => (prev === tag ? null : tag))}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? 'border border-[#F5B731]/75 bg-[#F5B731]/16 text-[#F5B731]'
                          : 'border border-white/[0.11] bg-[#0B1325]/85 text-slate-300 hover:border-[#22D3EE]/50 hover:text-white'
                      }`}
                    >
                      {tag}
                    </motion.button>
                  );
                })}
              </div>
            </GlowCard>
          </div>
        </div>
      </div>
    </div>
  );
}
