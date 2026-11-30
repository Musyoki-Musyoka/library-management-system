import { Link } from 'react-router-dom'

function BookCard({ book }) {
  const available = book.availableCopies > 0

  return (
    <Link
      to={`/books/${book.id}`}
      className="bg-white rounded-lg shadow hover:shadow-md transition p-4 flex flex-col gap-2"
    >
      {book.coverImage ? (
        <img src={book.coverImage} alt={book.title} className="w-full h-48 object-cover rounded" />
      ) : (
        <div className="w-full h-48 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-sm">
          No cover
        </div>
      )}
      <h3 className="font-semibold text-gray-800">{book.title}</h3>
      <p className="text-sm text-gray-600">by {book.author}</p>
      <p className="text-xs text-gray-500">{book.genre?.name}</p>
      <span className={available ? 'text-green-600 text-sm' : 'text-red-600 text-sm'}>
        {available ? `${book.availableCopies} available` : 'Checked out'}
      </span>
    </Link>
  )
}

export default BookCard