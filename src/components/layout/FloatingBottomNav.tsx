import { motion } from 'framer-motion';
import { FileText, Home, LayoutGrid, Mic, Radio } from 'lucide-react';
import type { NavView } from '../../types/studio285';

interface FloatingBottomNavProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
}

export function FloatingBottomNav({ activeView, onNavigate }: FloatingBottomNavProps) {
  const tabs: { id: NavView; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'menu', label: 'Menu', icon: LayoutGrid },
    { id: 'memo', label: 'Memo', icon: Mic },
    { id: 'notes', label: 'Notities', icon: FileText },
    { id: 'feed', label: 'Feed', icon: Radio },
    { id: 'overview', label: 'Overzicht', icon: Home },
  ];

  return (
    <nav
      aria-label="Mobiele navigatie"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-white/[0.11] bg-[#0B1122]/92 p-1.5 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] lg:hidden"
    >
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeView === tab.id ||
            (tab.id === 'menu' && (activeView === 'vault' || activeView === 'account'));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#F5B731]' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobileBottomNavGlow"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl border border-[#F5B731]/65 bg-[#F5B731]/12 shadow-[0_0_18px_rgba(245,183,49,0.22)]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10 leading-none whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
