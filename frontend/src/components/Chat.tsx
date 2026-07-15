import { useState } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const Chat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    setIsLoading(true);

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      const res = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.content }),
      });

      const data = await res.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error(error);
      alert("❌ AI server not responding — make sure backend is running.");
    }

    setIsLoading(false);
  };

  return (
    <div
      className="h-screen text-[var(--text)] flex flex-col"
      style={{
        background: "var(--gradient)",
      }}
    >
      {/* HEADER */}
      <div className="px-8 pt-6 pb-3 border-b border-[var(--accent)]">
        <h1 className="text-3xl font-bold">AI Study Assistant</h1>
        <p className="text-sm opacity-70">
          Ask questions and get help from AI.
        </p>
      </div>

      {/* MAIN CHAT CONTAINER */}
      <div className="flex-1 max-w-5xl w-full mx-auto p-6">
        <div className="bg-[var(--bg-secondary)] border border-[var(--accent)] rounded-2xl shadow-xl p-6 h-full flex flex-col backdrop-blur-xl">

          {/* MESSAGE WINDOW */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 h-[60vh]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[65%] px-4 py-3 rounded-xl border ${
                    msg.role === "user"
                      ? "bg-[var(--accent)] text-black"
                      : "bg-[var(--bg)] text-[var(--text)] border-[var(--accent)]"
                  }`}
                  style={{
                    boxShadow: msg.role === "user" ? "var(--glow)" : "none",
                  }}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <p className="text-[var(--accent)] italic animate-pulse">
                ✨ Thinking…
              </p>
            )}
          </div>

          {/* INPUT BOX */}
          <div className="pt-4 border-t border-[var(--accent)]">
            <div className="flex gap-3">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 bg-[var(--bg)] border border-[var(--accent)] rounded-xl p-3 resize-none text-[var(--text)] focus:border-[var(--accent)] outline-none"
                rows={2}
                placeholder="Ask something…"
              />

              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="px-5 py-3 rounded-xl border border-[var(--accent)] hover:bg-[var(--accent)] hover:text-black transition font-semibold"
                style={{
                  boxShadow: "var(--glow)",
                }}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;

