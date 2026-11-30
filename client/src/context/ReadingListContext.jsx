import { createContext, useContext, useEffect, useReducer } from "react";

const STORAGE_KEY = "readingList";

const ReadingListContext = createContext();

function readingListReducer(state, action) {
  switch (action.type) {
    case "ADD_BOOK": {
      const alreadySaved = state.some((book) => book.id === action.payload.id);
      if (alreadySaved) return state;
      return [...state, action.payload];
    }
    case "REMOVE_BOOK":
      return state.filter((book) => book.id !== action.payload);
    case "CLEAR_LIST":
      return [];
    default:
      return state;
  }
}

function loadReadingList() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    [],
    loadReadingList,
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
  }, [readingList]);

  const addBook = (book) => dispatch({ type: "ADD_BOOK", payload: book });
  const removeBook = (bookId) =>
    dispatch({ type: "REMOVE_BOOK", payload: bookId });
  const clearList = () => dispatch({ type: "CLEAR_LIST" });

  return (
    <ReadingListContext.Provider
      value={{ readingList, addBook, removeBook, clearList }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error("useReadingList must be used inside a ReadingListProvider");
  }
  return context;
}