import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();

  if (readingList.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="mb-2 text-2xl font-semibold text-parchment">
          Your reading list is empty
        </h1>
        <p className="mb-6 text-sage-MUTED">
          Save books from the catalog to keep track of what you want to read.
        </p>
        <Link
          to="/"
          className="inline-block rounded-md bg-gold-400 px-4 py-2 font-medium text-riddler-950 transition hover:bg-gold-300"
        >
          Browse the catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-parchment">
          My Reading List ({readingList.length})
        </h1>
        <button
          onClick={clearList}
          className="text-sm text-red-300 hover:text-red-200 hover:underline"
        >
          Clear list
        </button>
      </div>

      <ul className="space-y-3">
        {readingList.map((book) => (
          <li
            key={book.id}
            className="flex items-center justify-between gap-4 rounded-lg border border-gold-700/40 bg-riddler-800 p-4"
          >
            <div>
              <Link
                to={`/books/${book.id}`}
                className="font-medium text-parchment hover:text-emerald-600"
              >
                {book.title}
              </Link>
              <p className="text-sm text-sage-MUTED">by {book.author}</p>
            </div>
            <button
              onClick={() => removeBook(book.id)}
              className="text-sm text-red-300 hover:text-red-200 hover:underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}