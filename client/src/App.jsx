import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import BookDetail from './pages/BookDetail.jsx'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-6x1 mx-auto px-4 py-4">
          <h1 className="text-x1 font-bold text-gray-800">Library Catalog</h1>
        </div>
      </header>
      <main className="max-w-6x1 mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
        </Routes>
      </main>
    </div>

  )
}

export default App