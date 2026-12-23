import { useId } from 'react';
import { motion } from 'framer-motion';
import type { KnowledgeGraphNode } from '../../types/studio285';

interface KnowledgeGraphCanvasProps {
  nodes: KnowledgeGraphNode[];
  edges: [string, string][];
  activeNodeId?: string;
  onSelectNode: (node: KnowledgeGraphNode) => void;
  compact?: boolean;
  tall?: boolean;
  reducedMotion?: boolean;
}

const NODE_COLORS = {
  cyan: {
    stroke: '#22D3EE',
    core: '#38BDF8',
    halo: 'rgba(34, 211, 238, 0.45)',
    fillBg: 'rgba(14, 116, 144, 0.36)',
  },
  violet: {
    stroke: '#A855F7',
    core: '#C084FC',
    halo: 'rgba(168, 85, 247, 0.48)',
    fillBg: 'rgba(88, 28, 135, 0.36)',
  },
  amber: {
    stroke: '#F5B731',
    core: '#FCD34D',
    halo: 'rgba(245, 183, 49, 0.46)',
    fillBg: 'rgba(146, 64, 14, 0.36)',
  },
};

function buildCurvedPath(a: KnowledgeGraphNode, b: KnowledgeGraphNode, idx: number): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = (idx % 2 === 0 ? 1 : -1) * Math.min(11, len * 0.18);
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${a.x} ${a.y} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${b.x} ${b.y}`;
}

export function KnowledgeGraphCanvas({
  nodes,
  edges,
  activeNodeId,
  onSelectNode,
  compact = false,
  tall = false,
  reducedMotion = false,
}: KnowledgeGraphCanvasProps) {
  const uid = useId().replace(/:/g, '');
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#091022]/85 via-[#070B17]/90 to-[#0B0E20]/88 border border-white/[0.06] ${
        tall ? 'h-full min-h-[250px]' : compact ? 'h-48' : 'h-60'
      }`}
    >
      {/* Subtle drifting nebula aura inside the graph canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 46% 48%, rgba(34,211,238,0.14) 0%, rgba(168,85,247,0.10) 42%, transparent 74%)',
        }}
      />

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          {edges.map(([fromId, toId], idx) => {
            const a = nodeMap.get(fromId);
            const b = nodeMap.get(toId);
            if (!a || !b) return null;
            return (
              <linearGradient
                key={`grad-${idx}`}
                id={`kg-grad-${uid}-${idx}`}
                x1={`${a.x}%`}
                y1={`${a.y}%`}
                x2={`${b.x}%`}
                y2={`${b.y}%`}
              >
                <stop offset="0%" stopColor={NODE_COLORS[a.color].stroke} stopOpacity="0.88" />
                <stop offset="100%" stopColor={NODE_COLORS[b.color].stroke} stopOpacity="0.88" />
              </linearGradient>
            );
          })}
        </defs>

        {edges.map(([fromId, toId], idx) => {
          const a = nodeMap.get(fromId);
          const b = nodeMap.get(toId);
          if (!a || !b) return null;
          const d = buildCurvedPath(a, b, idx);
          const highlighted = activeNodeId === fromId || activeNodeId === toId;
          const gradUrl = `url(#kg-grad-${uid}-${idx})`;

          return (
            <g key={`${fromId}-${toId}`}>
              {/* Soft outer luminous filament */}
              <path
                d={d}
                fill="none"
                stroke={gradUrl}
                strokeOpacity={highlighted ? 0.34 : 0.14}
                strokeWidth={highlighted ? 2.4 : 1.5}
                strokeLinecap="round"
              />
              {/* Sharp glowing core curve */}
              <motion.path
                d={d}
                fill="none"
                stroke={gradUrl}
                strokeOpacity={highlighted ? 0.92 : 0.48}
                strokeWidth={highlighted ? 0.95 : 0.55}
                strokeLinecap="round"
                initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, delay: idx * 0.045, ease: [0.16, 1, 0.3, 1] }}
              />
              {/* Animated traveling energy pulse along active curves */}
              {!reducedMotion && (highlighted || idx % 3 === 0) && (
                <circle r={highlighted ? 1.15 : 0.85} fill={NODE_COLORS[a.color].core} opacity="0.92">
                  <animateMotion
                    dur={`${3.4 + (idx % 4) * 0.85}s`}
                    repeatCount="indefinite"
                    begin={`${idx * 0.35}s`}
                    path={d}
                  />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {nodes.map((node, idx) => {
        const isActive = node.id === activeNodeId;
        const isHeroNode = node.id === 'g-3';
        const palette = NODE_COLORS[node.color];
        const parts =
          node.label === 'Midnight Drive Vocal Chain'
            ? ['Midnight Drive', 'Vocal Chain']
            : node.label === 'Midnight Drive Hook #3'
            ? ['Midnight Drive', 'Hook #3']
            : node.label === 'Quantum Reverb'
            ? ['Quantum', 'Reverb']
            : [node.label];

        return (
          <motion.button
            key={node.id}
            type="button"
            onClick={() => onSelectNode(node)}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            initial={reducedMotion ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={reducedMotion ? undefined : { scale: 1.12 }}
            whileTap={reducedMotion ? undefined : { scale: 0.95 }}
            transition={{
              duration: 0.38,
              delay: 0.12 + idx * 0.05,
              type: 'spring',
              stiffness: 320,
              damping: 22,
            }}
            aria-label={`Open gekoppeld item ${node.label}`}
            className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg px-1 py-0.5 cursor-pointer"
          >
            <span className="relative flex items-center justify-center">
              {/* Outer breathing pulse ring for active / center node */}
              {!reducedMotion && (isActive || isHeroNode) && (
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.65, 1], opacity: [0.55, 0, 0.55] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute rounded-full"
                  style={{
                    width: isHeroNode ? 22 : 18,
                    height: isHeroNode ? 22 : 18,
                    border: `1.5px solid ${palette.stroke}`,
                  }}
                />
              )}
              <span
                className={`flex items-center justify-center rounded-full border-2 transition-all ${
                  isHeroNode ? 'h-5 w-5' : 'h-4 w-4'
                }`}
                style={{
                  backgroundColor: isActive ? palette.fillBg : '#0B1224',
                  borderColor: palette.stroke,
                  boxShadow: `0 0 ${isActive || isHeroNode ? 18 : 11}px ${palette.halo}, inset 0 0 6px ${palette.halo}`,
                }}
              >
                <span
                  className={`rounded-full ${isHeroNode ? 'h-2 w-2' : 'h-1.5 w-1.5'}`}
                  style={{
                    backgroundColor: isActive || isHeroNode ? palette.core : palette.stroke,
                    opacity: isActive || isHeroNode ? 0.95 : 0.75,
                  }}
                />
              </span>
            </span>

            <span
              className={`text-center leading-[1.15] text-[10px] font-medium px-1.5 py-0.5 rounded-md transition-colors ${
                isActive
                  ? 'text-white bg-[#070C18]/80 drop-shadow-[0_0_8px_rgba(34,211,238,0.45)]'
                  : 'text-slate-200/90 bg-[#070C18]/55 group-hover:text-white group-hover:bg-[#070C18]/85'
              }`}
            >
              {parts.map((line, i) => (
                <span key={i} className="block whitespace-nowrap">
                  {line}
                </span>
              ))}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
