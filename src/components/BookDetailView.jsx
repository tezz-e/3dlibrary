import React, { useMemo } from 'react';
import { BOOKS } from '../data/books.js';
import BookCoverArt from './BookCoverArt.jsx';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  BookOpenIcon,
  CheckIcon,
  CoffeeIcon,
} from './Icons.jsx';
import MagneticButton from './ui/MagneticButton.jsx';
import BorderBeam from './ui/BorderBeam.jsx';

export default function BookDetailView({
  book,
  onBack,
  onSelectBook,
  getBookAvailability,
  getSavedEntry,
  onBorrow,
  onReturn,
  onJoinWaitlist,
  onLeaveWaitlist,
  onToggleSave,
  onUpdateStatus,
  onOpenExcerpt,
}) {
  const availability = getBookAvailability(book);
  const savedEntry = getSavedEntry(book.id);

  const related = useMemo(() => {
    const sameCategory = BOOKS.filter(
      (b) => b.id !== book.id && b.category === book.category
    );
    const others = BOOKS.filter(
      (b) => b.id !== book.id && b.category !== book.category && b.popular
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [book]);

  if (!book) return null;

  return (
    <div className="panel-scroll">
      <button type="button" className="back-btn" onClick={onBack}>
        <ArrowLeftIcon size={15} />
        Back
      </button>

      <div className="detail-hero">
        <BookCoverArt book={book} size="lg" />
        <div className="detail-meta-col">
          <p className="detail-category">{book.category}</p>
          <h1 className="detail-title">{book.title}</h1>
          <p className="detail-author">{book.author}</p>
          <div className="detail-facts">
            <span>{book.year}</span>
            <span>{book.pages} pages</span>
            <span>{book.rating.toFixed(1)} / 5</span>
            <span className="mono-coord">{book.shelfLocation}</span>
          </div>
        </div>
      </div>

      <div className="availability-card beam-host">
        <BorderBeam duration={11} />
        <div>
          <p className="availability-main">
            {availability.isBorrowedByUser
              ? 'Currently on your desk'
              : availability.availableCopies > 0
              ? `${availability.availableCopies} of ${availability.totalCopies} copies available`
              : 'All copies checked out'}
          </p>
          <p className="availability-sub">
            {availability.isBorrowedByUser
              ? 'Check due date and renewals under Borrowed.'
              : availability.availableCopies > 0
              ? `Ready for pickup at ${book.shelfLocation} or instant e-reader loan.`
              : availability.onWaitlist
              ? `You are #${availability.waitlistPosition} on the waitlist · Est. ${availability.expectedReturn || 'Jan 8, 2027'}`
              : `Expected back ${availability.expectedReturn || 'Jan 8, 2027'} · ${availability.waitlistCount} waiting`}
          </p>
        </div>
        <span
          className={`book-card-status ${
            availability.isBorrowedByUser
              ? 'status-borrowed'
              : availability.availableCopies > 0
              ? 'status-available'
              : 'status-warning'
          }`}
        >
          <span className="status-dot" />
          {availability.isBorrowedByUser
            ? 'Borrowed'
            : availability.availableCopies > 0
            ? 'In stock'
            : 'Hold'}
        </span>
      </div>

      <div className="action-row">
        {availability.isBorrowedByUser ? (
          <MagneticButton
            className="btn btn-secondary"
            onClick={() => onReturn(book.id)}
          >
            <CheckIcon size={15} />
            Return book
          </MagneticButton>
        ) : availability.availableCopies > 0 ? (
          <MagneticButton
            className="btn btn-primary"
            onClick={() => onBorrow(book.id)}
          >
            Borrow for 14 days
          </MagneticButton>
        ) : availability.onWaitlist ? (
          <MagneticButton
            className="btn btn-secondary"
            onClick={() => onLeaveWaitlist(book.id)}
          >
            Leave waitlist (#{availability.waitlistPosition})
          </MagneticButton>
        ) : (
          <MagneticButton
            className="btn btn-primary"
            onClick={() => onJoinWaitlist(book.id)}
          >
            Join waitlist
          </MagneticButton>
        )}

        <MagneticButton
          className="btn btn-pine"
          onClick={() => onOpenExcerpt(book)}
        >
          <BookOpenIcon size={15} />
          Read Chapter 1
        </MagneticButton>

        {savedEntry ? (
          <select
            className="status-select"
            aria-label="Reading list status"
            value={savedEntry.status}
            onChange={(e) => onUpdateStatus(book.id, e.target.value)}
          >
            <option value="want">Want to read</option>
            <option value="reading">Currently reading</option>
            <option value="finished">Finished</option>
          </select>
        ) : (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onToggleSave(book.id, 'want')}
          >
            <BookmarkIcon size={15} />
            Save
          </button>
        )}
      </div>

      <div className="pairing-note">
        <span style={{ color: '#B85D32', marginTop: 2, flexShrink: 0 }}>
          <CoffeeIcon size={17} />
        </span>
        <span>{book.winterPairing}</span>
      </div>

      <h2 className="section-heading">Summary</h2>
      <p className="synopsis-text">{book.synopsis}</p>

      <h2 className="section-heading">More like this</h2>
      <div className="related-row">
        {related.map((item) => (
          <button
            key={item.id}
            type="button"
            className="related-card"
            onClick={() => onSelectBook(item.id)}
          >
            <BookCoverArt book={item} size="sm" />
            <span className="related-title">{item.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
