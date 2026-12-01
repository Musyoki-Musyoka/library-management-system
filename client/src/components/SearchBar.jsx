import { useState, useEffect } from 'react'

function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => onSearch(query), 400)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <input
      type="text"
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search by title or author..."
      className="w-full rounded-lg border border-gold-700/40 bg-riddler-800 px-4 py-2.5 text-parchment placeholder:text-sage-muted/50 transition focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20 focus:outline-none"
    />
  )
}

export default SearchBar