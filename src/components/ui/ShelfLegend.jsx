import React from 'react';

export default function ShelfLegend({ compact = false }) {
  return (
    <div className={`status-legend ${compact ? 'compact' : ''}`} aria-label="Book status key">
      <span className="legend-item">
        <i className="legend-dot emerald" />
        Available
      </span>
      <span className="legend-item">
        <i className="legend-ribbon" />
        Bookshelf
      </span>
      <span className="legend-item">
        <i className="legend-dashed" />
        Borrowed
      </span>
      <span className="legend-item">
        <i className="legend-dot amber" />
        Waitlist
      </span>
    </div>
  );
}
