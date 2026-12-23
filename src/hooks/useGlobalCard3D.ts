import { useEffect } from 'react';

/**
 * Global GPU-accelerated 3D perspective tilt + cursor glare spotlight for all
 * .glass-panel and .glass-subcard elements across the entire Studio 285 app.
 * Automatically skips popovers/fixed elements and respects reducedMotion.
 */
export function useGlobalCard3D(reducedMotion: boolean) {
  useEffect(() => {
    if (reducedMotion) return;

    let activeCard: HTMLElement | null = null;
    let rafId = 0;
    let latestEvent: PointerEvent | null = null;

    const resetCard = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
      el.style.setProperty('--tilt-z', '0px');
      el.style.setProperty('--glare-opacity', '0');
    };

    const applyTilt = () => {
      rafId = 0;
      const ev = latestEvent;
      if (!ev) return;

      const target = ev.target as HTMLElement | null;
      const card = target?.closest?.('.glass-panel, .glass-subcard') as HTMLElement | null;

      if (card !== activeCard) {
        resetCard(activeCard);
        activeCard = card;
      }

      if (!card) return;
      // Skip fixed/absolute popovers & modals or dedicated Framer Motion 3D GlowCards
      if (
        card.dataset.glow3d === 'framer' ||
        card.classList.contains('absolute') ||
        card.classList.contains('fixed')
      ) {
        return;
      }

      const rect = card.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return;

      const px = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));

      // Gentle 3D angle scaled to card size so large panels never feel distorted
      const isLarge = rect.width > 520 || rect.height > 420;
      const maxTilt = isLarge ? 2.4 : 4.8;
      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;

      card.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
      card.style.setProperty('--tilt-z', isLarge ? '4px' : '8px');
      card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-opacity', '1');
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      latestEvent = ev;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyTilt);
      }
    };

    const onPointerLeaveWindow = () => {
      resetCard(activeCard);
      activeCard = null;
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', onPointerLeaveWindow);
    document.addEventListener('mouseleave', onPointerLeaveWindow);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resetCard(activeCard);
      document.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', onPointerLeaveWindow);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
    };
  }, [reducedMotion]);
}
