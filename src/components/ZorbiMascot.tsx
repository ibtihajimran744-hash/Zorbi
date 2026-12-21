import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MascotMood } from '../types/zorbi';

interface ZorbiMascotProps {
  size?: number;
  mood?: MascotMood;
  trackCursor?: boolean;
  float?: boolean;
  className?: string;
}

/**
 * Pure white, spherical Zorbi mascot with two expressive eyes and a friendly smile.
 * Intentionally minimal: no rings, no accessories, clean sculptural silhouette.
 */
export function ZorbiMascot({
  size = 56,
  mood = 'idle',
  trackCursor = true,
  float = true,
  className = '',
}: ZorbiMascotProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);

  // Subtle natural blinking interval
  useEffect(() => {
    let timeoutId: number;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 3400;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, []);

  // Gentle cursor tracking for eyes (capped smoothly inside face area)
  useEffect(() => {
    if (!trackCursor) return;
    const handleMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 4.2;
      const factor = Math.min(1, dist / 260) * maxOffset;
      setLook({
        x: (dx / dist) * factor,
        y: (dy / dist) * factor,
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [trackCursor]);

  const eyeOffset =
    mood === 'thinking'
      ? { x: 2.8, y: -3.4 }
      : mood === 'celebrating'
      ? { x: 0, y: -1.5 }
      : mood === 'listening'
      ? { x: look.x * 0.5, y: -1.2 }
      : look;

  const isHappySquint = mood === 'celebrating';
  const mouthPath =
    mood === 'celebrating'
      ? 'M 38 59 Q 50 72 62 59'
      : mood === 'happy' || mood === 'encouraging'
      ? 'M 39 59 Q 50 69 61 59'
      : mood === 'thinking'
      ? 'M 43 61 Q 50 59.5 57 61'
      : mood === 'talking'
      ? 'M 41 59.5 Q 50 68 59 59.5'
      : mood === 'listening'
      ? 'M 43 60 Q 50 64.5 57 60'
      : 'M 41 59.5 Q 50 66.5 59 59.5';

  const floatAnimate = float
    ? mood === 'talking'
      ? { y: [0, -3.5, 0, -2, 0], scale: [1, 1.025, 0.99, 1.015, 1] }
      : mood === 'celebrating'
      ? { y: [0, -8, 0, -4, 0], rotate: [0, -4, 4, 0] }
      : mood === 'thinking'
      ? { y: [0, -3, 0], rotate: [0, 2.5, 0] }
      : { y: [0, -3.5, 0] }
    : { y: 0 };

  const floatTransition = float
    ? mood === 'talking'
      ? { duration: 1.15, repeat: Infinity, ease: 'easeInOut' as const }
      : mood === 'celebrating'
      ? { duration: 0.95, repeat: Infinity, ease: 'easeInOut' as const }
      : mood === 'thinking'
      ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const }
      : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const }
    : { duration: 0.2 };

  return (
    <div
      ref={containerRef}
      className={`relative select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <motion.div
        key={float ? mood : 'static'}
        animate={floatAnimate}
        transition={floatTransition}
        className="h-full w-full"
      >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block overflow-visible"
        aria-label="Zorbi mascot"
      >
        <defs>
          {/* Soft, sculptural alabaster sphere shading */}
          <radialGradient id={`sphere-${uid}`} cx="36%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#F5F8FD" />
            <stop offset="100%" stopColor="#DFE9F8" />
          </radialGradient>
          <radialGradient id={`rim-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="86%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#93B4E8" stopOpacity="0.28" />
          </radialGradient>
          <filter id={`drop-${uid}`} x="-25%" y="-20%" width="150%" height="150%">
            <feDropShadow
              dx="0"
              dy="6"
              stdDeviation="6"
              floodColor="#2563EB"
              floodOpacity="0.14"
            />
          </filter>
        </defs>

        {/* Soft ambient shadow base */}
        <circle
          cx="50"
          cy="50"
          r="45"
          fill={`url(#sphere-${uid})`}
          filter={`url(#drop-${uid})`}
        />
        <circle
          cx="50"
          cy="50"
          r="45"
          fill={`url(#rim-${uid})`}
          stroke="rgba(148, 163, 184, 0.24)"
          strokeWidth="1.2"
        />

        {/* Expressive face group that subtly tracks cursor */}
        <motion.g
          animate={{ x: eyeOffset.x, y: eyeOffset.y }}
          transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.4 }}
        >
          {/* Subtle rosy-sky cheek tint only when happy/celebrating */}
          <motion.circle
            cx="28"
            cy="55"
            r="5.5"
            fill="#BFDBFE"
            animate={{ opacity: mood === 'celebrating' || mood === 'happy' ? 0.45 : 0.2 }}
            transition={{ duration: 0.25 }}
          />
          <motion.circle
            cx="72"
            cy="55"
            r="5.5"
            fill="#BFDBFE"
            animate={{ opacity: mood === 'celebrating' || mood === 'happy' ? 0.45 : 0.2 }}
            transition={{ duration: 0.25 }}
          />

          {/* Eyes */}
          {isHappySquint ? (
            <>
              <path
                d="M 32 45 Q 37.5 39 43 45"
                stroke="#0F172A"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 57 45 Q 62.5 39 68 45"
                stroke="#0F172A"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <motion.ellipse
                cx="37.5"
                cy="44"
                rx={mood === 'listening' ? 4.4 : 3.9}
                fill="#0F172A"
                animate={{
                  ry: isBlinking ? 0.7 : mood === 'listening' ? 5.6 : mood === 'thinking' ? 4.4 : 5.0,
                }}
                transition={{ duration: 0.1 }}
              />
              <motion.ellipse
                cx="62.5"
                cy="44"
                rx={mood === 'listening' ? 4.4 : 3.9}
                fill="#0F172A"
                animate={{
                  ry: isBlinking ? 0.7 : mood === 'listening' ? 5.6 : mood === 'thinking' ? 4.4 : 5.0,
                }}
                transition={{ duration: 0.1 }}
              />
              {/* Tiny quiet eye catchlight */}
              {!isBlinking && (
                <>
                  <circle cx="38.8" cy="42.1" r="1.25" fill="#FFFFFF" opacity="0.88" />
                  <circle cx="63.8" cy="42.1" r="1.25" fill="#FFFFFF" opacity="0.88" />
                </>
              )}
            </>
          )}

          {/* Friendly curved smile */}
          <motion.path
            d={mouthPath}
            stroke="#0F172A"
            strokeWidth="3.1"
            strokeLinecap="round"
            fill="none"
            animate={
              mood === 'talking'
                ? {
                    d: [
                      'M 41 59.5 Q 50 67.5 59 59.5',
                      'M 43 60.5 Q 50 63 57 60.5',
                      'M 41 59.5 Q 50 68.5 59 59.5',
                    ],
                  }
                : { d: mouthPath }
            }
            transition={
              mood === 'talking'
                ? { duration: 0.55, repeat: Infinity, ease: 'easeInOut' }
                : { type: 'spring', stiffness: 300, damping: 24 }
            }
          />
        </motion.g>
      </svg>
      </motion.div>
    </div>
  );
}
