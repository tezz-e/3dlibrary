import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Tactile Liquid Glass Slider:
 * - Translucent recessed glass channel with live gradient liquid fill
 * - Magnifying glass thumb lens that swells on hover/drag & floats a live value readout bubble
 */
export default function LiquidSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  formatValue = (v) => `${Math.round(v)}%`,
  ariaLabel = 'Slider',
  fillGradient = 'linear-gradient(90deg, #C95B2B 0%, #FF9642 60%, #FFD07A 100%)',
  compact = false,
}) {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const active = dragging || hovered;

  const updateFromClientX = (clientX) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChange(Math.max(min, Math.min(max, snapped)));
  };

  return (
    <div
      className={`liquid-slider ${compact ? 'compact' : ''} ${active ? 'active' : ''}`}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        if (!dragging) setDragging(false);
      }}
    >
      <div
        ref={trackRef}
        className="liquid-slider-track"
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(max, value + step));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(min, value - step));
          }
        }}
      >
        <div
          className="liquid-slider-fill"
          style={{
            width: `${pct}%`,
            background: fillGradient,
          }}
        >
          <span className="liquid-slider-sheen" aria-hidden="true" />
        </div>

        <motion.div
          className="liquid-slider-thumb"
          style={{ left: `${pct}%` }}
          animate={{
            scale: dragging ? 1.48 : hovered ? 1.26 : 1,
            y: dragging ? -2 : 0,
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        >
          <span className="liquid-thumb-glass" aria-hidden="true" />
          <motion.span
            className="liquid-thumb-bubble"
            animate={{
              opacity: dragging ? 1 : 0,
              y: dragging ? -26 : -14,
              scale: dragging ? 1 : 0.75,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          >
            {formatValue(value)}
          </motion.span>
        </motion.div>
      </div>
    </div>
  );
}
