import { Link, useNavigate } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { readingList } = useReadingList();
    const { token, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <nav className="border-b border-gold-700/40 bg-riddler-900">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
                 <Link to="/" className="group flex items-center gap-2.5">
                     <span className="h-6 w-1.5 rounded-full bg-gold-400" />
                     <span className="font-serif text-xl font-semibold tracking-tight text-parchment">
                         Library Catalog
                     </span>
                  </Link>

                     <div className="flex items-center gap-5 text-sm">
                        <Link
        to="/reading-list"
        className="group flex items-center gap-2 text-sage-muted transition hover:text-gold-300"
      >
        Reading List
        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-gold-400 px-1.5 py-0.5 text-xs font-bold text-riddler-950">
          {readingList.length}
        </span>
      </Link>

      <Link
        to="/booking"
        className="text-sage-muted transition hover:text-gold-300"
      >
        Book a Space
      </Link>

      {token ? (
        <button
          onClick={handleLogout}
          className="rounded-md border border-gold-700/60 px-3 py-1.5 text-sage transition hover:border-gold-400 hover:text-gold-300"
        >
          Log out
        </button>
      ) : (
        <Link
          to="/login"
          className="rounded-md bg-gold-400 px-3.5 py-1.5 font-medium text-riddler-950 transition hover:bg-gold-300"
        >
          Log in
        </Link>
      )}
    </div>
  </div>
</nav>
    );
}