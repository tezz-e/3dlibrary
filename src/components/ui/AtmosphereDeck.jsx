import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LiquidSlider from './LiquidSlider.jsx';
import { CloseIcon, CubeIcon, MoonIcon, SnowflakeIcon, SunIcon } from '../Icons.jsx';

const CYCLES = [
  { id: 'dawn', label: 'Dawn', hour: 6.5, temp: '-4°C' },
  { id: 'day', label: 'Day', hour: 12.5, temp: '-1°C' },
  { id: 'dusk', label: 'Dusk', hour: 18.0, temp: '-3°C' },
  { id: 'night', label: 'Night', hour: 22.5, temp: '-7°C' },
];

function formatHour(h) {
  const hrs = Math.floor(((h % 24) + 24) % 24);
  const mins = Math.round((h - Math.floor(h)) * 60) % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export default function AtmosphereDeck({
  mood,
  dayHour,
  onDayHourChange,
  onMoodChange,
  snowLevel,
  onToggleSnow,
  windEnabled,
  onToggleWind,
  showPins,
  onTogglePins,
  freeExplore,
  onToggleExplore,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const activeCycle = CYCLES.find((c) => c.id === mood) || CYCLES[2];

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="hw-deck-anchor">
      <AnimatePresence>
        {open && (
          <motion.aside
            className="hw-deck grid-surface-light"
            aria-label="Room controls"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          >
            <div className="hw-lcd">
              <span className="hw-led-dot green" />
              <span className="hw-lcd-text">
                {formatHour(dayHour)} · {activeCycle.temp} · {activeCycle.label}
              </span>
            </div>

            <LiquidSlider
              value={dayHour}
              min={0}
              max={24}
              step={0.25}
              onChange={onDayHourChange}
              formatValue={(v) => formatHour(v)}
              ariaLabel="Time of day"
              compact
              fillGradient="linear-gradient(90deg, #1E2E58 0%, #F5A378 28%, #8DC8F5 54%, #E87D55 78%, #1E2E58 100%)"
            />

            <div className="hw-detent-bar" role="group" aria-label="Time presets">
              {CYCLES.map((cycle) => {
                const isActive = mood === cycle.id;
                return (
                  <button
                    key={cycle.id}
                    type="button"
                    className={`hw-detent-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onMoodChange(cycle.id, cycle.hour)}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="hw-cycle-thumb"
                        className="hw-detent-thumb"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      />
                    )}
                    <span className="hw-detent-label">{cycle.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hw-switches four">
              <button
                type="button"
                className={`hw-switch ${snowLevel === 'storm' ? 'on' : ''}`}
                onClick={onToggleSnow}
                title="Heavy snow"
              >
                <span className={`hw-led-dot ${snowLevel === 'storm' ? 'cyan' : ''}`} />
                <SnowflakeIcon size={11} />
                <span>Snow</span>
              </button>

              <button
                type="button"
                className={`hw-switch ${windEnabled ? 'on' : ''}`}
                onClick={onToggleWind}
                title="Wind"
              >
                <span className={`hw-led-dot ${windEnabled ? 'amber' : ''}`} />
                <span>Wind</span>
              </button>

              <button
                type="button"
                className={`hw-switch ${showPins ? 'on' : ''}`}
                onClick={onTogglePins}
                title="Room labels"
              >
                <span className={`hw-led-dot ${showPins ? 'green' : ''}`} />
                <span>Labels</span>
              </button>

              <button
                type="button"
                className={`hw-switch ${freeExplore ? 'on' : ''}`}
                onClick={onToggleExplore}
                title="Full room view"
              >
                <span className={`hw-led-dot ${freeExplore ? 'amber' : ''}`} />
                <CubeIcon size={11} />
                <span>Room</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        className={`weather-fab ${open ? 'open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? 'Close weather and lighting controls' : 'Open weather and lighting controls'}
        aria-expanded={open}
        title="Weather and lighting"
      >
        {open ? (
          <CloseIcon size={18} />
        ) : mood === 'night' || mood === 'dusk' ? (
          <MoonIcon size={18} />
        ) : (
          <SunIcon size={18} />
        )}
      </motion.button>
    </div>
  );
}
