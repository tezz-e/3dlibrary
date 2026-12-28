import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Quadratic-falloff magnetic cursor button with velocity-preserving spring return.
 */
export default function MagneticButton({
  children,
  className = '',
  onClick,
  disabled = false,
  type = 'button',
  radius = 85,
  strength = 0.28,
  title,
  style,
  ariaLabel,
}) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d < radius) {
      const pull = strength * (1 - (d * d) / (radius * radius));
      setOffset({ x: dx * pull, y: dy * pull });
    } else {
      setOffset({ x: 0, y: 0 });
    }
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={className}
      title={title}
      style={style}
      aria-label={ariaLabel}
    >
      {children}
    </motion.button>
  );
}
