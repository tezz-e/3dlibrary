import React from 'react';
import { BrandMark, CubeIcon, MoonIcon, SnowflakeIcon, SunIcon } from './Icons.jsx';

export default function TopNav({
  activeView,
  onNavigate,
  savedCount,
  borrowedCount,
  mood,
  onMoodChange,
  snowLevel,
  onToggleSnow,
  freeExplore,
  onToggleExplore,
}) {
  return (
    <header className="top-nav">
      <button
        type="button"
        className="brand"
        onClick={() => {
          if (freeExplore) onToggleExplore();
          onNavigate('home');
        }}
        aria-label="Beyond the Bookshelf home"
      >
        <BrandMark />
        <span className="brand-title">Beyond the Bookshelf</span>
      </button>

      <nav className="nav-tabs" aria-label="Library navigation">
        <button
          type="button"
          className={`nav-tab ${!freeExplore && (activeView === 'home' || activeView === 'detail') ? 'active' : ''}`}
          onClick={() => {
            if (freeExplore) onToggleExplore();
            onNavigate('home');
          }}
        >
          Discover
        </button>
        <button
          type="button"
          className={`nav-tab ${!freeExplore && activeView === 'shelf' ? 'active' : ''}`}
          onClick={() => {
            if (freeExplore) onToggleExplore();
            onNavigate('shelf');
          }}
        >
          My Bookshelf
          <span className="nav-count">{savedCount}</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${!freeExplore && activeView === 'borrowed' ? 'active' : ''}`}
          onClick={() => {
            if (freeExplore) onToggleExplore();
            onNavigate('borrowed');
          }}
        >
          Borrowed
          <span className="nav-count">{borrowedCount}</span>
        </button>
      </nav>

      <div className="nav-controls">
        <div className="control-group" role="group" aria-label="Room lighting mood">
          <button
            type="button"
            className={`icon-chip ${mood === 'dusk' ? 'active' : ''}`}
            onClick={() => onMoodChange('dusk')}
            title="Cozy Dusk"
          >
            Dusk
          </button>
          <button
            type="button"
            className={`icon-chip ${mood === 'night' ? 'active' : ''}`}
            onClick={() => onMoodChange('night')}
            title="Midnight Snow"
          >
            <MoonIcon size={13} />
          </button>
          <button
            type="button"
            className={`icon-chip ${mood === 'morning' ? 'active' : ''}`}
            onClick={() => onMoodChange('morning')}
            title="Frosty Morning"
          >
            <SunIcon size={13} />
          </button>
        </div>

        <button
          type="button"
          className={`icon-chip ${snowLevel === 'storm' ? 'active' : ''}`}
          onClick={onToggleSnow}
          title={snowLevel === 'storm' ? 'Switch to gentle snowfall' : 'Switch to winter flurry'}
          style={{
            background: snowLevel === 'storm' ? 'rgba(45,102,85,0.14)' : 'rgba(31,24,20,0.06)',
            color: snowLevel === 'storm' ? '#2D6655' : '#5F5147',
          }}
        >
          <SnowflakeIcon size={13} />
          {snowLevel === 'storm' ? 'Flurry' : 'Snow'}
        </button>

        <button
          type="button"
          className="explore-btn"
          onClick={onToggleExplore}
        >
          <CubeIcon size={15} />
          <span>{freeExplore ? 'Show Library' : 'Explore 3D'}</span>
        </button>
      </div>
    </header>
  );
}
