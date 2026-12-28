import React from 'react';
import { getBookById } from '../data/books.js';
import BookCoverArt from './BookCoverArt.jsx';

function formatDueDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getDaysRemaining(isoString) {
  const due = new Date(isoString);
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  due.setHours(12, 0, 0, 0);
  return Math.round((due - now) / (1000 * 60 * 60 * 24));
}

export default function BorrowedView({
  borrowedBooks,
  waitlist,
  onSelectBook,
  onRenew,
  onReturn,
  onLeaveWaitlist,
}) {
  return (
    <div className="panel-scroll">
      <h1 className="page-title">Borrowed</h1>
      <p className="page-subtitle">
        Due dates, renewals, and holds.
      </p>

      <div className="member-banner">
        <div>
          <p className="member-name">Elena Vance</p>
          <p className="member-card-num">Card 4821</p>
        </div>
        <div className="member-stats">
          <div>
            <div className="member-stat-val">{borrowedBooks.length}</div>
            <div className="member-stat-label">Borrowed</div>
          </div>
          <div>
            <div className="member-stat-val">{waitlist.length}</div>
            <div className="member-stat-label">Holds</div>
          </div>
        </div>
      </div>

      <h2 className="section-heading">
        <span>On loan</span>
        <span className="section-meta">{borrowedBooks.length}</span>
      </h2>

      {borrowedBooks.length === 0 ? (
        <div className="empty-state" style={{ marginBottom: 20 }}>
          <p style={{ margin: 0 }}>
            Your reading desk stack is clear. Borrow a book from Discover to see its due date here.
          </p>
        </div>
      ) : (
        <div className="shelf-list" style={{ marginBottom: 24 }}>
          {borrowedBooks.map((loan) => {
            const book = getBookById(loan.bookId);
            if (!book) return null;
            const days = getDaysRemaining(loan.dueDate);
            const pillClass =
              days < 0 ? 'due-late' : days <= 3 ? 'due-soon' : 'due-ok';
            const pillText =
              days < 0
                ? `Overdue by ${Math.abs(days)}d`
                : days === 0
                ? 'Due today'
                : days === 1
                ? 'Due tomorrow'
                : `Due in ${days} days · ${formatDueDate(loan.dueDate)}`;

            return (
              <div key={loan.bookId} className="shelf-row">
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

                  <div className={`due-pill ${pillClass}`}>{pillText}</div>

                  <div className="shelf-row-controls" style={{ marginBottom: 0 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={loan.renewalsLeft <= 0}
                      style={{ opacity: loan.renewalsLeft <= 0 ? 0.45 : 1 }}
                      onClick={() => onRenew(book.id)}
                    >
                      {loan.renewalsLeft > 0
                        ? `Renew +7 days (${loan.renewalsLeft} left)`
                        : 'Max renewals used'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onReturn(book.id)}
                    >
                      Return
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="section-heading">
        <span>Waitlist</span>
        <span className="section-meta">{waitlist.length}</span>
      </h2>

      {waitlist.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0 }}>No holds right now.</p>
        </div>
      ) : (
        <div className="shelf-list">
          {waitlist.map((hold) => {
            const book = getBookById(hold.bookId);
            if (!book) return null;
            return (
              <div key={hold.bookId} className="shelf-row">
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
                  <div className="due-pill due-soon">
                    Queue position #{hold.position} · Est. {hold.estimatedDate}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ paddingLeft: 0 }}
                      onClick={() => onLeaveWaitlist(book.id)}
                    >
                      Cancel hold
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
