import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * React Bits SpotlightCard + TiltedCard pattern:
 * - Wide 440px soft ambient radial spotlight at low opacity (ibelick rule)
 * - Subtle inertial 3D tilt responding to pointer position
 */
export default function SpotlightCard({
  children,
  className = '',
  onClick,
  tilt = true,
  spotlightColor = 'rgba(255, 196, 130, 0.16)',
  role,
  tabIndex,
  onKeyDown,
}) {
  const ref = useRef(null);
  const [mouse, setMouse] = useState({ x: 50, y: 50, active: false });
  const [rotate, setRotate] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMouse({ x, y, active: true });

    if (tilt) {
      const rx = ((y / rect.height) - 0.5) * -6.5;
      const ry = ((x / rect.width) - 0.5) * 6.5;
      setRotate({ x: rx, y: ry });
    }
  };

  const handleLeave = () => {
    setMouse((m) => ({ ...m, active: false }));
    setRotate({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={ref}
      className={`spotlight-card ${className}`}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      animate={{
        rotateX: rotate.x,
        rotateY: rotate.y,
        scale: mouse.active ? 1.012 : 1,
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{
        transformPerspective: 800,
      }}
    >
      <div
        className="spotlight-overlay"
        aria-hidden="true"
        style={{
          opacity: mouse.active ? 1 : 0,
          background: `radial-gradient(440px circle at ${mouse.x}px ${mouse.y}px, ${spotlightColor}, transparent 42%)`,
        }}
      />
      {children}
    </motion.div>
  );
}
