import React from 'react';

function CoverMotif({ pattern, color }) {
  if (pattern === 'peaks') {
    return (
      <svg className="cover-motif" width="48" height="32" viewBox="0 0 48 32" fill="none">
        <path d="M2 30 16 10l10 14 7-9 13 15H2z" fill={color} />
        <circle cx="33" cy="7" r="4" fill={color} />
      </svg>
    );
  }
  if (pattern === 'flakes') {
    return (
      <svg className="cover-motif" width="40" height="40" viewBox="0 0 40 40" stroke={color} strokeWidth="2.2" strokeLinecap="round">
        <path d="M20 4v32M4 20h32M9 9l22 22M31 9 9 31" />
      </svg>
    );
  }
  if (pattern === 'arch') {
    return (
      <svg className="cover-motif" width="38" height="44" viewBox="0 0 38 44" fill="none">
        <path d="M4 42V20a15 15 0 0 1 30 0v22H4z" fill={color} />
      </svg>
    );
  }
  return (
    <svg className="cover-motif" width="40" height="40" viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth="2">
      <circle cx="20" cy="20" r="15" />
      <circle cx="20" cy="20" r="8" />
    </svg>
  );
}

export default function BookCoverArt({ book, size = 'md' }) {
  return (
    <div
      className={`cover-art ${size}`}
      style={{
        backgroundColor: book.spineColor,
        color: book.accentColor,
      }}
      aria-hidden="true"
    >
      <div className="cover-spine-crease" />
      <div className="cover-border" />
      <div className="cover-title">{book.title}</div>
      <CoverMotif pattern={book.coverPattern} color={book.accentColor} />
      <div className="cover-author">{book.author}</div>
    </div>
  );
}
