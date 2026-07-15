import { Link, useLocation } from "react-router-dom";
import { auth } from "../../firebaseConfig";
import { signOut } from "firebase/auth";
import useSound from "../../hooks/useSound";

const Navbar = () => {
  const { playSound } = useSound();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      playSound("/sounds/click.mp3");
      await signOut(auth);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <nav className="bg-black/90 backdrop-blur-md fixed top-0 left-0 w-full z-50 px-6 py-4">
      <div className="flex items-center gap-8">

        {/* Logo */}
        <div className="flex items-center gap-2 text-xl font-semibold">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          AI Study Buddy
        </div>

        {/* Nav Links */}
        <div className="flex gap-6 flex-1">

          <Link
            id="nav-dashboard"
            to="/dashboard"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/dashboard" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            Dashboard
          </Link>

          <Link
            id="nav-studyplan"
            to="/study-plan"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/study-plan" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <path d="M4 4h16v4H4z" />
              <path d="M4 10h16v4H4z" />
              <path d="M4 16h16v4H4z" />
            </svg>
            Study Plan
          </Link>

          <Link
            id="nav-timer"
            to="/study"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/study" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            Study Timer
          </Link>

          <Link
            id="nav-chat"
            to="/chat"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/chat" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            AI Chat
          </Link>

          <Link
            id="nav-progress"
            to="/progress"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/progress" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <polyline points="4 14 10 10 16 14 22 10" />
              <path d="M2 20h20" />
            </svg>
            Progress
          </Link>

          <Link
            id="nav-settings"
            to="/settings"
            onClick={() => playSound("/sounds/click.mp3")}
            className={`flex items-center gap-2 hover:text-white transition ${
              location.pathname === "/settings" ? "text-white" : "text-gray-400"
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v6m0 6v6m5.2-13.2l-4.2 4.2m0 6l4.2 4.2M23 12h-6m-6 0H1m18.2 5.2l-4.2-4.2m0-6l4.2-4.2" />
            </svg>
            Settings
          </Link>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="text-red-500 hover:text-red-300 font-semibold transition"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
