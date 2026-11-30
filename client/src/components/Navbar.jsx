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
        <nav className="border-b border-gray-200 bg-white">
            <div className="mx-auto flex max-w-6x1 flex-wrap items-center justify-between gap-3 px-4 py-4">
                <Link to="/" className="text-lg font-semibold text-gray-900">
                Library Catalog
                </Link>
                <div className="flex items-center gap-5 text-sm">
                    <Link to="/reading-list" className="text-gray-700 hover:text-emerald-600">
                    Reading List
                    <span className="ml-1.5 inline-flex min-w-6 items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">
                        {readingList.Length}
                    </span>
                    </Link>

                    <Link to="/booking" className="text-gray-700 hover:text-emerald-600">
                    Book a Space
                    </Link>

                    {token ? (
                        <button
                        onClick={handleLogout}
                        className="rounded-md border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50"
                        >
                            Log out
                        </button>
                    ) : (
                        <Link
                        to="login"
                        className="rounded-md bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700"
                        >
                            Log in
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}