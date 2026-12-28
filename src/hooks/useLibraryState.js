import { useCallback, useEffect, useState } from 'react';
import { getBookById } from '../data/books.js';

const STORAGE_KEY = 'btb_library_state_v1';

const daysFromNow = (days) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

const createInitialState = () => ({
  borrowedBooks: [
    {
      bookId: 'in-praise-of-shadows',
      borrowedAt: daysFromNow(-12),
      dueDate: daysFromNow(2),
      renewalsLeft: 1,
    },
    {
      bookId: 'the-left-hand-of-darkness',
      borrowedAt: daysFromNow(-5),
      dueDate: daysFromNow(9),
      renewalsLeft: 2,
    },
    {
      bookId: 'cozy-bookshop-almanac',
      borrowedAt: daysFromNow(0),
      dueDate: daysFromNow(14),
      renewalsLeft: 2,
    },
  ],
  savedBooks: [
    {
      bookId: 'snow-country',
      status: 'reading',
      note: 'The opening train-window reflection is unforgettable.',
      addedAt: daysFromNow(-6),
    },
    {
      bookId: 'piranesi',
      status: 'want',
      note: 'Recommended for a slow snowy Sunday.',
      addedAt: daysFromNow(-4),
    },
    {
      bookId: 'braiding-sweetgrass',
      status: 'reading',
      note: 'Chapter on maple sugar felt made for December.',
      addedAt: daysFromNow(-15),
    },
    {
      bookId: 'the-art-of-looking-sideways',
      status: 'finished',
      note: 'Revisited the notes on shadow and negative space.',
      addedAt: daysFromNow(-28),
    },
    {
      bookId: 'wintering',
      status: 'finished',
      note: 'Calm, grounding read with coffee.',
      addedAt: daysFromNow(-20),
    },
  ],
  waitlist: [
    {
      bookId: 'the-snow-child',
      position: 2,
      estimatedDate: 'Jan 4, 2027',
      joinedAt: daysFromNow(-3),
    },
  ],
});

const INITIAL_BORROWED_IDS = new Set([
  'in-praise-of-shadows',
  'the-left-hand-of-darkness',
  'cozy-bookshop-almanac',
]);

const loadState = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.borrowedBooks) &&
      Array.isArray(parsed.savedBooks) &&
      Array.isArray(parsed.waitlist)
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors and fall back to seed state.
  }
  return createInitialState();
};

export function useLibraryState(onNotify) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors.
    }
  }, [state]);

  const notify = useCallback(
    (message, tone = 'info') => {
      if (onNotify) onNotify(message, tone);
    },
    [onNotify]
  );

  const isBorrowed = useCallback(
    (bookId) => state.borrowedBooks.some((entry) => entry.bookId === bookId),
    [state.borrowedBooks]
  );

  const getSavedEntry = useCallback(
    (bookId) => state.savedBooks.find((entry) => entry.bookId === bookId) || null,
    [state.savedBooks]
  );

  const getWaitlistEntry = useCallback(
    (bookId) => state.waitlist.find((entry) => entry.bookId === bookId) || null,
    [state.waitlist]
  );

  const getBookAvailability = useCallback(
    (book) => {
      if (!book) {
        return {
          totalCopies: 0,
          availableCopies: 0,
          isBorrowedByUser: false,
          onWaitlist: false,
          waitlistCount: 0,
        };
      }
      const borrowedByUser = state.borrowedBooks.some((entry) => entry.bookId === book.id);
      const seededBorrow = INITIAL_BORROWED_IDS.has(book.id);
      // Adjust base availableCopies relative to the initial seeded borrow set.
      let delta = 0;
      if (borrowedByUser && !seededBorrow) delta = -1;
      if (!borrowedByUser && seededBorrow) delta = 1;
      const availableCopies = Math.max(
        0,
        Math.min(book.totalCopies, book.availableCopies + delta)
      );
      const userHold = state.waitlist.find((entry) => entry.bookId === book.id);
      return {
        totalCopies: book.totalCopies,
        availableCopies,
        isBorrowedByUser: borrowedByUser,
        onWaitlist: Boolean(userHold),
        waitlistPosition: userHold ? userHold.position : null,
        waitlistCount: book.waitlistCount + (userHold ? 0 : 0),
        expectedReturn: book.expectedReturn,
      };
    },
    [state.borrowedBooks, state.waitlist]
  );

  const borrowBook = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      if (!book) return;
      setState((prev) => {
        if (prev.borrowedBooks.some((b) => b.bookId === bookId)) return prev;
        return {
          ...prev,
          borrowedBooks: [
            {
              bookId,
              borrowedAt: daysFromNow(0),
              dueDate: daysFromNow(14),
              renewalsLeft: 2,
            },
            ...prev.borrowedBooks,
          ],
          waitlist: prev.waitlist.filter((w) => w.bookId !== bookId),
        };
      });
      notify(`Borrowed “${book.title}” — due in 14 days`, 'success');
    },
    [notify]
  );

  const returnBook = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      setState((prev) => ({
        ...prev,
        borrowedBooks: prev.borrowedBooks.filter((b) => b.bookId !== bookId),
      }));
      if (book) notify(`Returned “${book.title}” to ${book.shelfLocation}`, 'info');
    },
    [notify]
  );

  const renewBook = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      const entry = state.borrowedBooks.find((b) => b.bookId === bookId);
      if (!entry || entry.renewalsLeft <= 0) return;

      const nextDue = new Date(entry.dueDate);
      nextDue.setDate(nextDue.getDate() + 7);
      setState((prev) => ({
        ...prev,
        borrowedBooks: prev.borrowedBooks.map((item) =>
          item.bookId === bookId && item.renewalsLeft > 0
            ? {
                ...item,
                dueDate: nextDue.toISOString(),
                renewalsLeft: item.renewalsLeft - 1,
              }
            : item
        ),
      }));
      if (book) {
        notify(`Renewed “${book.title}” for 7 more days`, 'success');
      }
    },
    [notify, state.borrowedBooks]
  );

  const joinWaitlist = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      if (!book) return;
      setState((prev) => {
        if (prev.waitlist.some((w) => w.bookId === bookId)) return prev;
        return {
          ...prev,
          waitlist: [
            {
              bookId,
              position: (book.waitlistCount || 0) + 1,
              estimatedDate: book.expectedReturn || 'Jan 8, 2027',
              joinedAt: daysFromNow(0),
            },
            ...prev.waitlist,
          ],
        };
      });
      notify(`Added “${book.title}” to your holds`, 'info');
    },
    [notify]
  );

  const leaveWaitlist = useCallback(
    (bookId) => {
      const book = getBookById(bookId);
      setState((prev) => ({
        ...prev,
        waitlist: prev.waitlist.filter((w) => w.bookId !== bookId),
      }));
      if (book) notify(`Removed hold on “${book.title}”`, 'info');
    },
    [notify]
  );

  const toggleSaveBook = useCallback(
    (bookId, defaultStatus = 'want') => {
      const book = getBookById(bookId);
      if (!book) return;
      const exists = state.savedBooks.some((s) => s.bookId === bookId);
      setState((prev) => {
        const alreadySaved = prev.savedBooks.some((s) => s.bookId === bookId);
        if (alreadySaved) {
          return {
            ...prev,
            savedBooks: prev.savedBooks.filter((s) => s.bookId !== bookId),
          };
        }
        return {
          ...prev,
          savedBooks: [
            {
              bookId,
              status: defaultStatus,
              note: '',
              addedAt: daysFromNow(0),
            },
            ...prev.savedBooks,
          ],
        };
      });
      notify(
        !exists ? `Saved “${book.title}” to your bookshelf` : `Removed “${book.title}” from bookshelf`,
        !exists ? 'success' : 'info'
      );
    },
    [notify, state.savedBooks]
  );

  const updateReadingStatus = useCallback(
    (bookId, status) => {
      const book = getBookById(bookId);
      setState((prev) => {
        const exists = prev.savedBooks.some((s) => s.bookId === bookId);
        if (!exists) {
          return {
            ...prev,
            savedBooks: [
              {
                bookId,
                status,
                note: '',
                addedAt: daysFromNow(0),
              },
              ...prev.savedBooks,
            ],
          };
        }
        return {
          ...prev,
          savedBooks: prev.savedBooks.map((entry) =>
            entry.bookId === bookId ? { ...entry, status } : entry
          ),
        };
      });
      if (book) {
        const label =
          status === 'reading'
            ? 'Currently reading'
            : status === 'finished'
            ? 'Finished'
            : 'Want to read';
        notify(`Marked “${book.title}” as ${label}`, 'info');
      }
    },
    [notify]
  );

  const updateBookNote = useCallback((bookId, note) => {
    setState((prev) => ({
      ...prev,
      savedBooks: prev.savedBooks.map((entry) =>
        entry.bookId === bookId ? { ...entry, note } : entry
      ),
    }));
  }, []);

  return {
    borrowedBooks: state.borrowedBooks,
    savedBooks: state.savedBooks,
    waitlist: state.waitlist,
    isBorrowed,
    getSavedEntry,
    getWaitlistEntry,
    getBookAvailability,
    borrowBook,
    returnBook,
    renewBook,
    joinWaitlist,
    leaveWaitlist,
    toggleSaveBook,
    updateReadingStatus,
    updateBookNote,
  };
}
