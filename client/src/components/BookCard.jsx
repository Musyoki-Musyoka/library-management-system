import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";
import { useState } from "react";

export default function BookCard({ book }) {
  const { readingList, addBook, removeBook } = useReadingList();
  const saved = readingList.some((item) => item.id === book.id);
  const [imgFailed, setImgFailed] = useState(false);
    const cover = imgFailed
    ? null
    : book.coverImage || (book.isbn ? `/covers/${book.isbn}.jpg` : null);

  return (
    <article className="flex flex-col rounded-lg border border-gold-700/40 bg-riddler-800 p-4 shadow-sm">
      <Link to={`/books/${book.id}`} className="block">
         <div className="mb-4 flex h-40 items-center justify-center rounded-md border border-gold-700/30 bg-riddler-900 text-sm text-sage-muted/60">
            {cover ? (
            <img
              src={cover}
              alt={book.title}
              className="h-full w-full rounded-md object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            "No cover"
          )}
        </div>
        <h3 className="font-medium text-parchment">{book.title}</h3>
        <p className="text-sm text-sage-muted">by {book.author}</p>
        <p className="mt-1 text-xs text-sage-muted">{book.genre?.name}</p>
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-sm font-medium text-riddler-300">
          {book.availableCopies} available
        </span>
        <button
          onClick={() => (saved ? removeBook(book.id) : addBook(book))}
          className={
            saved
                ? "rounded-md border border-red-900/60 bg-red-950/30 px-2.5 py-1 text-xs text-red-300 transition hover:bg-red-950/50"
                : "rounded-md border border-gold-700/60 px-2.5 py-1 text-xs font-medium text-gold-300 transition hover:border-gold-400 hover:bg-riddler-700"
          }>
          {saved ? "Remove" : "Save"}
        </button>
      </div>
    </article>
  );
}