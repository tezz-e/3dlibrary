import React, { useMemo, useState } from 'react';
import { getBookById } from '../data/books.js';
import BookCoverArt from './BookCoverArt.jsx';

const TABS = [
  { id: 'all', label: 'All saved' },
  { id: 'reading', label: 'Currently reading' },
  { id: 'want', label: 'Want to read' },
  { id: 'finished', label: 'Finished' },
];

export default function BookshelfView({
  savedBooks,
  onSelectBook,
  onUpdateStatus,
  onUpdateNote,
  onRemoveSaved,
  getBookAvailability,
  onBorrow,
}) {
  const [filter, setFilter] = useState('all');

  const finishedCount = useMemo(
    () => savedBooks.filter((s) => s.status === 'finished').length,
    [savedBooks]
  );
  const goalTarget = 6;
  const goalPct = Math.min(100, Math.round((finishedCount / goalTarget) * 100));

  const visible = useMemo(() => {
    return savedBooks
      .filter((entry) => filter === 'all' || entry.status === filter)
      .map((entry) => ({ entry, book: getBookById(entry.bookId) }))
      .filter((item) => Boolean(item.book));
  }, [savedBooks, filter]);

  return (
    <div className="panel-scroll">
      <h1 className="page-title">Bookshelf</h1>
      <p className="page-subtitle">
        Your saved list and reading notes.
      </p>

      <div className="goal-card">
        <div className="goal-header">
          <span className="goal-title">Winter goal</span>
          <span className="goal-stat">
            {finishedCount} of {goalTarget} read
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${goalPct}%` }} />
        </div>
      </div>

      <div className="chip-row" role="tablist" aria-label="Filter bookshelf">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`chip ${filter === tab.id ? 'active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0 }}>
            No books in this shelf yet. Save any title from Discover or click a spine on the 3D bookcase.
          </p>
        </div>
      ) : (
        <div className="shelf-list">
          {visible.map(({ entry, book }) => {
            const av = getBookAvailability(book);
            return (
              <div key={entry.bookId} className="shelf-row">
                <div
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectBook(book.id)}
                >
                  <BookCoverArt book={book} size="sm" />
                </div>
                <div className="shelf-row-body">
                  <h3
                    className="shelf-row-title"
                    onClick={() => onSelectBook(book.id)}
                  >
                    {book.title}
                  </h3>
                  <p className="shelf-row-author">{book.author}</p>

                  <div className="shelf-row-controls">
                    <select
                      className="status-select"
                      style={{ height: 34, fontSize: '0.8rem', padding: '0 8px' }}
                      aria-label={`Status for ${book.title}`}
                      value={entry.status}
                      onChange={(e) => onUpdateStatus(book.id, e.target.value)}
                    >
                      <option value="want">Want to read</option>
                      <option value="reading">Currently reading</option>
                      <option value="finished">Finished</option>
                    </select>

                    {!av.isBorrowedByUser && av.availableCopies > 0 && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onBorrow(book.id)}
                      >
                        Borrow
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => onRemoveSaved(book.id)}
                    >
                      Remove
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    className="note-input"
                    placeholder="Add a short reading note..."
                    value={entry.note || ''}
                    onChange={(e) => onUpdateNote(book.id, e.target.value)}
                    aria-label={`Note for ${book.title}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="hint-box">
        Click any book on the oak shelf in the room to open its details.
      </div>
    </div>
  );
}
