import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOOKS, getBookById } from './data/books.js';
import { useLibraryState } from './hooks/useLibraryState.js';
import Experience from './Experience/Experience.js';
import DynamicIslandNav from './components/ui/DynamicIslandNav.jsx';
import AtmosphereDeck from './components/ui/AtmosphereDeck.jsx';
import ClickSpark from './components/ui/ClickSpark.jsx';
import ShelfLegend from './components/ui/ShelfLegend.jsx';
import HomeView from './components/HomeView.jsx';
import BookDetailView from './components/BookDetailView.jsx';
import BookshelfView from './components/BookshelfView.jsx';
import BorrowedView from './components/BorrowedView.jsx';
import ExcerptModal from './components/ExcerptModal.jsx';
import { CheckIcon, CubeIcon } from './components/Icons.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const experienceRef = useRef(null);
  const toastTimerRef = useRef(null);
  const zoneRefs = useRef({});

  const [activeView, setActiveView] = useState('home'); // 'home' | 'detail' | 'shelf' | 'borrowed'
  const [previousView, setPreviousView] = useState('home');
  const [selectedBookId, setSelectedBookId] = useState(BOOKS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [mood, setMood] = useState('dusk'); // 'dawn' | 'day' | 'dusk' | 'night'
  const [dayHour, setDayHour] = useState(18.0);
  const [snowLevel, setSnowLevel] = useState('gentle');
  const [windEnabled, setWindEnabled] = useState(true);
  const [showPins, setShowPins] = useState(true);
  const [freeExplore, setFreeExplore] = useState(false);
  const [excerptBook, setExcerptBook] = useState(null);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const library = useLibraryState(showToast);

  const openBookDetail = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      if (!book) return;
      setPreviousView((prev) => (activeView !== 'detail' ? activeView : prev));
      setSelectedBookId(book.id);
      setActiveView('detail');
      setFreeExplore(false);
    },
    [activeView]
  );

  const handleSelectCategoryFrom3D = useCallback((category) => {
    setActiveCategory((prev) => (prev === category ? 'All' : category));
    setActiveView('home');
    setFreeExplore(false);
    showToast(`Showing ${category}`, 'info');
  }, [showToast]);

  // Initialize Three.js Experience once.
  useEffect(() => {
    if (!canvasRef.current) return undefined;

    const exp = new Experience(canvasRef.current, {
      onHover: (info) => setHoverInfo(info),
      onSelectBook: (bookId) => openBookDetail(bookId),
      onSelectCategory: (cat) => handleSelectCategoryFrom3D(cat),
      onOpenBorrowed: () => {
        setActiveView('borrowed');
        setFreeExplore(false);
      },
      onOpenShelf: () => {
        setActiveView('shelf');
        setFreeExplore(false);
      },
      onCoffeeClick: () => showToast('Fresh pour-over steam swirled up', 'info'),
      onLampToggle: (isOn) =>
        showToast(isOn ? 'Brass reading lamp switched on' : 'Brass reading lamp dimmed', 'info'),
      onZonesFrame: (zones) => {
        zones.forEach((z) => {
          const el = zoneRefs.current[z.id];
          if (!el) return;
          el.style.transform = `translate3d(${z.x.toFixed(1)}px, ${z.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          el.style.opacity = z.visible ? '1' : '0';
        });
      },
    });
    experienceRef.current = exp;

    return () => {
      exp.destroy();
      experienceRef.current = null;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const exp = experienceRef.current;
    if (!exp) return;
    if (freeExplore) {
      exp.setFreeExplore(true);
    } else {
      exp.setFreeExplore(false);
      exp.setView(activeView === 'detail' ? 'book' : activeView);
    }
  }, [activeView, freeExplore]);

  useEffect(() => {
    const exp = experienceRef.current;
    const book = getBookById(selectedBookId);
    if (exp && book) exp.selectBook(book);
  }, [selectedBookId]);

  // Sync live book statuses (available/borrowed/waitlist/saved ribbon) straight into the 3D room!
  const statusMap = useMemo(() => {
    const map = {};
    BOOKS.forEach((book) => {
      const av = library.getBookAvailability(book);
      const saved = library.getSavedEntry(book.id);
      map[book.id] = {
        isBorrowed: av.isBorrowedByUser,
        availableCopies: av.availableCopies,
        savedStatus: saved ? saved.status : null,
      };
    });
    return map;
  }, [library.borrowedBooks, library.savedBooks, library.waitlist, library]);

  useEffect(() => {
    const exp = experienceRef.current;
    if (!exp) return;
    const borrowedIds = library.borrowedBooks.map((b) => b.bookId);
    exp.syncBookStatuses(statusMap, borrowedIds);
  }, [statusMap, library.borrowedBooks]);

  // Pop matching 3D books out whenever the user searches or selects a category bay!
  useEffect(() => {
    const exp = experienceRef.current;
    if (!exp) return;
    const q = searchQuery.trim().toLowerCase();
    if (!q && activeCategory === 'All') {
      exp.setHighlightedBooks(null, 'All');
      return;
    }
    const matches = new Set(
      BOOKS.filter((book) => {
        const catOk = activeCategory === 'All' || book.category === activeCategory;
        if (!catOk) return false;
        if (!q) return true;
        return (
          book.title.toLowerCase().includes(q) ||
          book.author.toLowerCase().includes(q) ||
          book.category.toLowerCase().includes(q) ||
          book.shelfLocation.toLowerCase().includes(q)
        );
      }).map((b) => b.id)
    );
    exp.setHighlightedBooks(matches, activeCategory);
  }, [searchQuery, activeCategory]);

  const handleMoodChange = useCallback((nextMood, nextHour) => {
    setMood(nextMood);
    setDayHour(nextHour);
    if (experienceRef.current) experienceRef.current.setMood(nextMood);
  }, []);

  const handleDayHourChange = useCallback((nextHour) => {
    setDayHour(nextHour);
    if (nextHour >= 5 && nextHour < 9.5) setMood('dawn');
    else if (nextHour >= 9.5 && nextHour < 16) setMood('day');
    else if (nextHour >= 16 && nextHour < 20) setMood('dusk');
    else setMood('night');
    if (experienceRef.current) experienceRef.current.setDayHour(nextHour);
  }, []);

  useEffect(() => {
    if (experienceRef.current) experienceRef.current.setSnowLevel(snowLevel);
  }, [snowLevel]);

  useEffect(() => {
    if (experienceRef.current) experienceRef.current.setWindEnabled(windEnabled);
  }, [windEnabled]);

  const selectedBook = getBookById(selectedBookId) || BOOKS[0];
  const pinsVisible = showPins && (freeExplore || activeView === 'home' || activeView === 'shelf');

  return (
    <ClickSpark>
      <canvas
        ref={canvasRef}
        className="webgl-canvas"
        aria-label="Interactive 3D low-poly snowy alpine library world"
      />
      <div className={`scene-scrim ${freeExplore ? 'explore-mode' : ''}`} />

      {/* Consistent 3D zone pins matching top nav exactly */}
      {pinsVisible && (
        <div className="zone-pin-layer" aria-label="Room shortcuts">
          <button
            ref={(el) => { zoneRefs.current.shelf = el; }}
            type="button"
            className="zone-pin"
            onClick={() => { setActiveView('home'); setFreeExplore(false); }}
          >
            <i className="hw-led-dot green" />
            <span>Library</span>
          </button>
          <button
            ref={(el) => { zoneRefs.current.borrowed = el; }}
            type="button"
            className="zone-pin"
            onClick={() => { setActiveView('borrowed'); setFreeExplore(false); }}
          >
            <i className="hw-led-dot amber" />
            <span>Borrowed</span>
            <small>{library.borrowedBooks.length}</small>
          </button>
          <button
            ref={(el) => { zoneRefs.current.saved = el; }}
            type="button"
            className="zone-pin"
            onClick={() => { setActiveView('shelf'); setFreeExplore(false); }}
          >
            <i className="hw-led-dot cyan" />
            <span>Bookshelf</span>
            <small>{library.savedBooks.length}</small>
          </button>
        </div>
      )}

      <DynamicIslandNav
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        savedCount={library.savedBooks.length}
        borrowedCount={library.borrowedBooks.length}
        freeExplore={freeExplore}
        onToggleExplore={() => setFreeExplore((e) => !e)}
      />

      <motion.main
        className="app-panel grid-surface-light"
        animate={{
          x: freeExplore ? -520 : 0,
          opacity: freeExplore ? 0 : 1,
        }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        style={{ pointerEvents: freeExplore ? 'none' : 'auto' }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView === 'detail' ? `detail-${selectedBookId}` : activeView}
            className="panel-motion-wrap"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            {activeView === 'home' && (
              <HomeView
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                onSelectBook={openBookDetail}
                getBookAvailability={library.getBookAvailability}
                getSavedEntry={library.getSavedEntry}
                onToggleSave={library.toggleSaveBook}
              />
            )}

            {activeView === 'detail' && (
              <BookDetailView
                book={selectedBook}
                onBack={() => setActiveView(previousView || 'home')}
                onSelectBook={openBookDetail}
                getBookAvailability={library.getBookAvailability}
                getSavedEntry={library.getSavedEntry}
                onBorrow={library.borrowBook}
                onReturn={library.returnBook}
                onJoinWaitlist={library.joinWaitlist}
                onLeaveWaitlist={library.leaveWaitlist}
                onToggleSave={library.toggleSaveBook}
                onUpdateStatus={library.updateReadingStatus}
                onOpenExcerpt={(book) => setExcerptBook(book)}
              />
            )}

            {activeView === 'shelf' && (
              <BookshelfView
                savedBooks={library.savedBooks}
                onSelectBook={openBookDetail}
                onUpdateStatus={library.updateReadingStatus}
                onUpdateNote={library.updateBookNote}
                onRemoveSaved={library.toggleSaveBook}
                getBookAvailability={library.getBookAvailability}
                onBorrow={library.borrowBook}
              />
            )}

            {activeView === 'borrowed' && (
              <BorrowedView
                borrowedBooks={library.borrowedBooks}
                waitlist={library.waitlist}
                onSelectBook={openBookDetail}
                onRenew={library.renewBook}
                onReturn={library.returnBook}
                onLeaveWaitlist={library.leaveWaitlist}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </motion.main>

      <AtmosphereDeck
        mood={mood}
        dayHour={dayHour}
        onDayHourChange={handleDayHourChange}
        onMoodChange={handleMoodChange}
        snowLevel={snowLevel}
        onToggleSnow={() => setSnowLevel((s) => (s === 'gentle' ? 'storm' : 'gentle'))}
        windEnabled={windEnabled}
        onToggleWind={() => setWindEnabled((w) => !w)}
        showPins={showPins}
        onTogglePins={() => setShowPins((p) => !p)}
        freeExplore={freeExplore}
        onToggleExplore={() => setFreeExplore((e) => !e)}
      />

      {freeExplore && (
        <motion.div
          className="explore-restore-bar grid-surface-light"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        >
          <ShelfLegend compact />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setFreeExplore(false)}
          >
            <CubeIcon size={14} />
            Show Library
          </button>
        </motion.div>
      )}

      {hoverInfo && (
        <div
          className="hover-tooltip"
          style={{ left: hoverInfo.x, top: hoverInfo.y }}
        >
          <div className="hover-tooltip-title">
            {hoverInfo.type === 'book' ? hoverInfo.title : hoverInfo.label}
          </div>
          <div className="hover-tooltip-sub">
            {hoverInfo.type === 'book'
              ? `${hoverInfo.author} · ${hoverInfo.statusLabel || 'Click to inspect'}`
              : hoverInfo.hint}
          </div>
        </div>
      )}

      <ExcerptModal book={excerptBook} onClose={() => setExcerptBook(null)} />

      <AnimatePresence>
        {toast && (
          <motion.div
            className={`toast ${toast.tone}`}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 340, damping: 26 }}
          >
            {toast.tone === 'success' && <CheckIcon size={15} />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </ClickSpark>
  );
}
