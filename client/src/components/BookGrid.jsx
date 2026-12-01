import { useState, useEffect } from 'react'
import axios from 'axios'
import BookCard from './BookCard.jsx'

const API_URL = import.meta.env.VITE_API_URL

function BookGrid({ search, genreId }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')

    const params = {}
    if (search) params.search = search
    if (genreId) params.genreId = genreId

    axios
      .get(`${API_URL}/books`, { params })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.books || res.data.data || []
        setBooks(data)
      })
      .catch(() => setError('Could not load books. Is the API running?'))
      .finally(() => setLoading(false))
  }, [search, genreId])

  if (loading) return <p className="text-sage-MUTED">Loading books...</p>
  if (error) return <p className="text-red-600">{error}</p>
  if (books.length === 0)
    return <p className="text-sage-MUTED">No books found. Try a different search.</p>

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  )
}

export default BookGrid