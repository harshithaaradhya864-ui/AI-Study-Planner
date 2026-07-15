import { Brain, MessageCircle, BookOpen, Settings, Book, BookCopy, Moon } from "lucide-react";

export default function Navbar() {
  return (
    <nav className="w-full bg-[#0b0b0c] border-b border-gray-800 px-8 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3 text-white text-xl font-bold">
        <Brain className="w-6 h-6 text-blue-400" />
        AI Study Buddy
      </div>

      <div className="flex items-center gap-8 text-gray-300 text-sm">
        <button className="hover:text-white flex items-center gap-2">
          <Book className="w-5 h-5" /> Dashboard
        </button>
        <button className="hover:text-white flex items-center gap-2">
          <MessageCircle className="w-5 h-5" /> Chat
        </button>
        <button className="hover:text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5" /> Interview
        </button>
        <button className="hover:text-white flex items-center gap-2">
          <BookCopy className="w-5 h-5" /> Study
        </button>
        <button className="hover:text-white flex items-center gap-2">
          <Book className="w-5 h-5" /> Flashcards
        </button>
        <button className="hover:text-white flex items-center gap-2">
          <Settings className="w-5 h-5" /> Settings
        </button>
      </div>

      <button className="text-gray-300 hover:text-white">
        <Moon className="w-6 h-6" />
      </button>
    </nav>
  );
}
