import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();

  if (readingList.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="mb-2 text-2xl font-semibold text-gray-900">
          Your reading list is empty
        </h1>
        <p className="mb-6 text-gray-600">
          Save books from the catalog to keep track of what you want to read.
        </p>
        <Link
          to="/"
          className="rounded-md bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
        >
          Browse the catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          My Reading List ({readingList.length})
        </h1>
        <button
          onClick={clearList}
          className="text-sm text-red-600 hover:underline"
        >
          Clear list
        </button>
      </div>

      <ul className="space-y-3">
        {readingList.map((book) => (
          <li
            key={book.id}
            className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4"
          >
            <div>
              <Link
                to={`/books/${book.id}`}
                className="font-medium text-gray-900 hover:text-emerald-600"
              >
                {book.title}
              </Link>
              <p className="text-sm text-gray-600">by {book.author}</p>
            </div>
            <button
              onClick={() => removeBook(book.id)}
              className="text-sm text-red-600 hover:underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}