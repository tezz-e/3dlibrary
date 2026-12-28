import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { BrandMark, CubeIcon } from '../Icons.jsx';

const TABS = [
  { id: 'home', label: 'Library' },
  { id: 'shelf', label: 'Bookshelf' },
  { id: 'borrowed', label: 'Borrowed' },
];

function MagnifyTab({ mouseX, isActive, label, badge, onClick }) {
  const ref = useRef(null);
  const distance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || val === Infinity) return 220;
    return val - (rect.left + rect.width * 0.5);
  });
  const scaleRaw = useTransform(distance, [-120, 0, 120], [1, 1.15, 1]);
  const scale = useSpring(scaleRaw, { stiffness: 360, damping: 24, mass: 0.35 });

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`liquid-tab-btn ${isActive ? 'active' : ''}`}
      style={{ scale }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
    >
      {isActive && (
        <motion.span
          layoutId="island-active-pill"
          className="liquid-tab-bg"
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        />
      )}
      <span className="liquid-tab-label">
        {label}
        {badge !== null && <span className="island-badge">{badge}</span>}
      </span>
    </motion.button>
  );
}

export default function DynamicIslandNav({
  activeView,
  onNavigate,
  savedCount,
  borrowedCount,
  freeExplore,
  onToggleExplore,
}) {
  const mouseX = useMotionValue(Infinity);
  const [sheenX, setSheenX] = useState(50);
  const activeTabId = activeView === 'detail' ? 'home' : activeView;

  const getBadge = (id) => {
    if (id === 'shelf') return savedCount;
    if (id === 'borrowed') return borrowedCount;
    return null;
  };

  return (
    <header className="island-shell">
      <motion.div
        className={`dynamic-island liquid-glass-dark ${freeExplore ? 'compact' : ''}`}
        layout
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        onMouseMove={(e) => {
          mouseX.set(e.clientX);
          const rect = e.currentTarget.getBoundingClientRect();
          setSheenX(((e.clientX - rect.left) / rect.width) * 100);
        }}
        onMouseLeave={() => mouseX.set(Infinity)}
        style={{
          backgroundImage: `radial-gradient(280px circle at ${sheenX}% 50%, rgba(255, 224, 185, 0.14), transparent 55%)`,
        }}
      >
        <button
          type="button"
          className="island-brand"
          onClick={() => {
            if (freeExplore) onToggleExplore();
            onNavigate('home');
          }}
          aria-label="Beyond the Bookshelf home"
        >
          <BrandMark />
          <span className="island-brand-text">Beyond the Bookshelf</span>
        </button>

        <nav className="liquid-tabs" aria-label="Library navigation">
          {TABS.map((tab) => (
            <MagnifyTab
              key={tab.id}
              mouseX={mouseX}
              isActive={!freeExplore && activeTabId === tab.id}
              label={tab.label}
              badge={getBadge(tab.id)}
              onClick={() => {
                if (freeExplore) onToggleExplore();
                onNavigate(tab.id);
              }}
            />
          ))}
        </nav>

        <motion.button
          type="button"
          className={`island-explore-btn ${freeExplore ? 'active' : ''}`}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={onToggleExplore}
        >
          <CubeIcon size={14} />
          <span>{freeExplore ? 'Show Library' : 'View room'}</span>
        </motion.button>
      </motion.div>
    </header>
  );
}
