import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
  hero?: boolean;
  delay?: number;
  reducedMotion?: boolean;
  maxTilt?: number;
  as?: 'div' | 'section' | 'aside';
}

export function GlowCard({
  children,
  className = '',
  hero = false,
  delay = 0,
  reducedMotion = false,
  maxTilt,
  as = 'div',
}: GlowCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 0,
    active: false,
  });

  const tiltLimit = maxTilt ?? (hero ? 2.4 : 4.2);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springConfig = { stiffness: 240, damping: 24, mass: 0.6 };
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [tiltLimit, -tiltLimit]), springConfig);
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-tiltLimit, tiltLimit]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    rawX.set(normX - 0.5);
    rawY.set(normY - 0.5);
    setSpot({ x: normX * 100, y: normY * 100, active: true });
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setSpot((prev) => ({ ...prev, active: false }));
  };

  const MotionTag =
    as === 'section' ? motion.section : as === 'aside' ? motion.aside : motion.div;

  return (
    <MotionTag
      ref={ref as never}
      data-glow3d="framer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        reducedMotion
          ? undefined
          : {
              transformPerspective: 1100,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.44,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`glass-panel ${hero ? 'glass-panel-hero' : ''} ${className}`}
    >
      {/* Top sweeping neon horizon line */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden rounded-t-[inherit] z-20"
        >
          <motion.div
            animate={{ x: ['-45%', '105%', '-45%'] }}
            transition={{
              duration: hero ? 6.2 : 8.2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: delay * 2,
            }}
            className="h-full w-[54%] rounded-full bg-gradient-to-r from-transparent via-[#22D3EE] to-transparent opacity-90 blur-[0.5px]"
          />
        </motion.div>
      )}

      {/* Pointer reactive 3D specular glare + atmospheric spotlight */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-0"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(34, 211, 238, 0.16), rgba(168, 85, 247, 0.09) 42%, transparent 72%)`,
          }}
        />
      )}

      {children}
    </MotionTag>
  );
}
