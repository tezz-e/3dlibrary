import React, { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export default function ExcerptModal({ book, onClose }) {
  useEffect(() => {
    if (!book) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Chapter 1 excerpt of ${book.title}`}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top">
          <div>
            <p className="detail-category" style={{ marginBottom: 4 }}>
              Chapter 1 Preview
            </p>
            <h2 className="modal-title">{book.title}</h2>
            <p className="modal-sub">
              {book.author} · {book.year}
            </p>
          </div>
          <button
            type="button"
            className="search-clear"
            style={{ position: 'static', width: 34, height: 34 }}
            onClick={onClose}
            aria-label="Close preview"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="excerpt-body">
          {(book.excerpt || []).map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done reading
          </button>
        </div>
      </div>
    </div>
  );
}
