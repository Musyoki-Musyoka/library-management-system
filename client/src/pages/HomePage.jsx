import { useState, useEffect } from 'react'
import axios from 'axios'
import SearchBar from '../components/SearchBar.jsx'
import BookGrid from '../components/BookGrid.jsx'

const API_URL = import.meta.env.VITE_API_URL

function HomePage() {
  const [search, setSearch] = useState('')
  const [genreId, setGenreId] = useState('')
  const [genres, setGenres] = useState([])

  useEffect(() => {
    axios
      .get(`${API_URL}/genres`)
      .then((res) => setGenres(Array.isArray(res.data) ? res.data : res.data.genres || res.data.data || []))
      .catch(() => {})
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <SearchBar onSearch={setSearch} />
        </div>
        <select
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          className="rounded-lg border border-gold-700/40 bg-riddler-800 px-4 py-2.5 text-parchment transition focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20 focus:outline-none"
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <BookGrid search={search} genreId={genreId} />
    </div>
  )
}

export default HomePage