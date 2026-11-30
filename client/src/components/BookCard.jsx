import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";

export default function BookCard({ book }) {
  const { readingList, addBook, removeBook } = useReadingList();
  const saved = readingList.some((item) => item.id === book.id);

  return (
    <article className="flex flex-col rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <Link to={`/books/${book.id}`} className="block">
        <div className="mb-4 flex h-40 items-center justify-center rounded-md bg-gray-200 text-sm text-gray-500">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="h-full w-full rounded-md object-cover"
            />
          ) : (
            "No cover"
          )}
        </div>
        <h3 className="font-medium text-gray-900">{book.title}</h3>
        <p className="text-sm text-gray-600">by {book.author}</p>
        <p className="mt-1 text-xs text-gray-500">{book.genre?.name}</p>
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-sm text-emerald-600">
          {book.availableCopies} available
        </span>
        <button
          onClick={() => (saved ? removeBook(book.id) : addBook(book))}
          className={
            saved
              ? "rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              : "rounded-md border border-emerald-200 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50"
          }
        >
          {saved ? "Remove" : "Save"}
        </button>
      </div>
    </article>
  );
}