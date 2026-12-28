import React, { useMemo } from 'react';
import { BOOKS, SHELF_BAYS } from '../data/books.js';
import BookCoverArt from './BookCoverArt.jsx';
import { BookmarkIcon, CloseIcon, SearchIcon } from './Icons.jsx';
import SpotlightCard from './ui/SpotlightCard.jsx';
import BorderBeam from './ui/BorderBeam.jsx';
import ShelfLegend from './ui/ShelfLegend.jsx';

const SHORT_CAT = {
  Fiction: 'Fiction',
  'Cozy Winter': 'Winter',
  'Essays & Philosophy': 'Essays',
  'Science & Nature': 'Nature',
  'Design & Craft': 'Design',
  Poetry: 'Poetry',
};

export default function HomeView({
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  onSelectBook,
  getBookAvailability,
  getSavedEntry,
  onToggleSave,
}) {
  const featuredBook = useMemo(
    () => BOOKS.find((b) => b.featured) || BOOKS[0],
    []
  );

  const popularBooks = useMemo(
    () => BOOKS.filter((b) => b.popular && b.id !== featuredBook.id).slice(0, 4),
    [featuredBook.id]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BOOKS.filter((book) => {
      const catOk = activeCategory === 'All' || book.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q) ||
        book.shelfLocation.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory]);

  const isDefaultBrowse = !searchQuery.trim() && activeCategory === 'All';

  const getStatusDisplay = (book) => {
    const av = getBookAvailability(book);
    if (av.isBorrowedByUser) {
      return { text: 'Borrowed', cls: 'status-borrowed' };
    }
    if (av.availableCopies > 0) {
      return {
        text: `${av.availableCopies} available`,
        cls: 'status-available',
      };
    }
    return { text: 'Waitlist', cls: 'status-warning' };
  };

  return (
    <div className="panel-scroll">
      <h1 className="page-title">Library</h1>
      <p className="page-subtitle">
        Search books or click any spine in the room.
      </p>

      <div className="search-box">
        <span className="search-icon">
          <SearchIcon size={17} />
        </span>
        <input
          type="text"
          className="search-input"
          placeholder="Search books or authors"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search library"
        />
        {searchQuery && (
          <button
            type="button"
            className="search-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>

      {isDefaultBrowse && (
        <>
          <SpotlightCard
            className="featured-card compact beam-host"
            onClick={() => onSelectBook(featuredBook.id)}
            role="button"
            tabIndex={0}
            spotlightColor="rgba(255, 166, 94, 0.16)"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectBook(featuredBook.id);
            }}
          >
            <BorderBeam duration={9} />
            <BookCoverArt book={featuredBook} size="sm" />
            <div style={{ position: 'relative', zIndex: 2, minWidth: 0 }}>
              <p className="featured-label">Featured</p>
              <h2 className="featured-title">{featuredBook.title}</h2>
              <p className="featured-author">{featuredBook.author}</p>
              <div className="featured-footer">
                <span className={`book-card-status ${getStatusDisplay(featuredBook).cls}`}>
                  <span className="status-dot" />
                  {getStatusDisplay(featuredBook).text}
                </span>
                <span className="btn btn-primary btn-sm">Open</span>
              </div>
            </div>
          </SpotlightCard>

          <div className="section-heading" style={{ marginBottom: 8 }}>
            <span>Popular this week</span>
          </div>
          <div className="popular-strip" role="list" aria-label="Popular books this week">
            {popularBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                role="listitem"
                className="popular-item"
                onClick={() => onSelectBook(book.id)}
              >
                <BookCoverArt book={book} size="sm" />
                <span className="popular-title">{book.title}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Single horizontal row of category chips */}
      <div className="chip-row single-line" role="tablist" aria-label="Categories">
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'All'}
          className={`chip ${activeCategory === 'All' ? 'active' : ''}`}
          onClick={() => onCategoryChange('All')}
        >
          All
        </button>
        {SHELF_BAYS.map((bay) => {
          const active = activeCategory === bay.id;
          return (
            <button
              key={bay.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`chip bay-chip ${active ? 'active' : ''}`}
              style={{ '--bay-color': bay.color }}
              onClick={() => onCategoryChange(active ? 'All' : bay.id)}
            >
              <i className="chip-dot" />
              {SHORT_CAT[bay.id] || bay.id}
            </button>
          );
        })}
      </div>

      <div className="section-heading section-heading-legend">
        <span>
          {searchQuery.trim()
            ? 'Results'
            : activeCategory === 'All'
            ? 'All books'
            : activeCategory}{' '}
          <small className="section-meta">({filteredBooks.length})</small>
        </span>
        <ShelfLegend compact />
      </div>

      {filteredBooks.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 12px' }}>No matches for “{searchQuery}”.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('All');
            }}
          >
            Show all
          </button>
        </div>
      ) : (
        <div className="book-grid">
          {filteredBooks.map((book) => {
            const saved = Boolean(getSavedEntry(book.id));
            const status = getStatusDisplay(book);
            return (
              <SpotlightCard
                key={book.id}
                className="book-card"
                onClick={() => onSelectBook(book.id)}
                spotlightColor="rgba(255, 210, 155, 0.14)"
              >
                <div className="book-card-cover-wrap">
                  <BookCoverArt book={book} size="md" />
                  <button
                    type="button"
                    className={`bookmark-fab ${saved ? 'saved' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(book.id);
                    }}
                    aria-label={saved ? `Remove ${book.title} from Bookshelf` : `Add ${book.title} to Bookshelf`}
                    title={saved ? 'In Bookshelf' : 'Add to Bookshelf'}
                  >
                    <BookmarkIcon size={14} filled={saved} />
                  </button>
                </div>
                <h3 className="book-card-title">{book.title}</h3>
                <p className="book-card-author">{book.author}</p>
                <div className={`book-card-status ${status.cls}`}>
                  <span className="status-dot" />
                  {status.text}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
