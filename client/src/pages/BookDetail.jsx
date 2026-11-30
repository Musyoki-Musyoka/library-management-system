import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL

function BookDetail() {
  const { id } = useParams()
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    axios
      .get(`${API_URL}/books/${id}`)
      .then((res) => setBook(res.data))
      .catch(() => setError('Book not found.'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p className="text-gray-600">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div className="bg-white rounded-lg shadow p-6 flex flex-col sm:flex-row gap-6">
      {book.coverImage ? (
        <img src={book.coverImage} alt={book.title} className="w-48 h-64 object-cover rounded" />
      ) : (
        <div className="w-48 h-64 bg-gray-200 rounded flex items-center justify-center text-gray-500">
          No cover
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-gray-800">{book.title}</h2>
        <p className="text-gray-600">by {book.author}</p>
        <p className="text-sm text-gray-500">Genre: {book.genre?.name}</p>
        <p className="text-sm text-gray-500">ISBN: {book.isbn}</p>
        <p className="text-sm text-gray-500">Total copies: {book.totalCopies}</p>
        <p className="text-sm text-gray-500">Available: {book.availableCopies}</p>
        <Link to="/" className="text-blue-600 hover:underline mt-2">
          ← Back to catalog
        </Link>
      </div>
    </div>
  )
}

export default BookDetail