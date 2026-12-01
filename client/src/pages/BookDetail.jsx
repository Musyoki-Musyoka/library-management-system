import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { useReadingList } from "../context/ReadingListContext";

const API_URL = import.meta.env.VITE_API_URL;

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { readingList, addBook, removeBook } = useReadingList();

  useEffect(() => {
    let cancelled = false;

    const fetchBook = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await axios.get(`${API_URL}/books/${id}`);
        if (!cancelled) setBook(data);
      } catch (err) {
        if (!cancelled) setError("Could not load this book.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchBook();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sage-MUTED">Loading book...</div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="rounded-md bg-red-50 px-4 py-3 text-red-600">{error}</p>
        <Link to="/" className="mt-4 inline-block text-sm text-emerald-600 hover:underline">
          Back to catalog
        </Link>
      </div>
    );
  }

  const saved = readingList.some((item) => item.id === book.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link to="/" className="mb-6 inline-block text-sm text-emerald-600 hover:underline">
        Back to catalog
      </Link>

      <div className="rounded-lg border border-gold-700/40 bg-riddler-800 p-6">
        <h1 className="text-2xl font-semibold text-parchment">{book.title}</h1>
        <p className="mt-1 text-sage-MUTED">by {book.author}</p>
        <p className="mt-1 text-sm text-sage-MUTED">{book.genre?.name}</p>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-sage-MUTED">ISBN</dt>
            <dd className="text-parchment">{book.isbn}</dd>
          </div>
          <div>
            <dt className="text-sage-MUTED">Available copies</dt>
            <dd className="text-parchment">
              {book.availableCopies} of {book.totalCopies}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex gap-3">
          <button
            onClick={() => (saved ? removeBook(book.id) : addBook(book))}
            className={
              saved
                ? "rounded-md border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                : "rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700"
            }
          >
            {saved ? "Remove from reading list" : "Add to reading list"}
          </button>
        </div>
      </div>
    </div>
  );
}