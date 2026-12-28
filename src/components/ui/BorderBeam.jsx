import React from 'react';

/**
 * Magic UI Border Beam:
 * Rotating conic-gradient strictly masked to the 1.5px outer perimeter edge
 * so interior typography and artwork stay crisp and readable.
 */
export default function BorderBeam({ duration = 8, className = '' }) {
  return (
    <div
      className={`border-beam ${className}`}
      aria-hidden="true"
      style={{ '--beam-duration': `${duration}s` }}
    />
  );
}
