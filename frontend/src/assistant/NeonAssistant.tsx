import React, { useState, useRef, useEffect } from "react";
import "./NeonAssistant.css";
import { ASSISTANT_GUIDE_PROMPT } from "./assistantPrompt";

type Msg = { sender: "ai" | "user"; text: string };

const NeonAssistant: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { sender: "ai", text: "Hi! I’m your Study Buddy 😊 Ask me anything!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const orbRef = useRef<HTMLDivElement | null>(null);

  // --------------------------------------------
  // ⭐ MOVE ASSISTANT TOWARD NAV ELEMENT
  // --------------------------------------------
  const moveAssistantTo = (elementId: string) => {
    const target = document.getElementById(elementId);
    const orb = orbRef.current;
    if (!target || !orb) return;

    const rect = target.getBoundingClientRect();

    orb.style.transition = "all 0.6s ease";
    orb.style.position = "fixed";
    orb.style.left = rect.left + rect.width / 2 + "px";
    orb.style.top = rect.top + rect.height / 2 + "px";

    // glow effect
    orb.classList.add("assistant-highlight");
    setTimeout(() => orb.classList.remove("assistant-highlight"), 1200);
  };

  // --------------------------------------------
  // ⭐ DETECT KEYWORDS AND MOVE ASSISTANT
  // --------------------------------------------
  const handleNavigationHints = (msg: string) => {
    msg = msg.toLowerCase();

    if (msg.includes("settings")) moveAssistantTo("nav-settings");
    if (msg.includes("dashboard")) moveAssistantTo("nav-dashboard");

    if (msg.includes("timer") || msg.includes("study timer"))
      moveAssistantTo("nav-timer");

    if (msg.includes("study plan"))
      moveAssistantTo("nav-studyplan");

    if (msg.includes("chat") || msg.includes("ai chat"))
      moveAssistantTo("nav-chat");

    if (msg.includes("progress"))
      moveAssistantTo("nav-progress");
  };

  // --------------------------------------------
  // ⭐ AUTO SCROLL CHAT
  // --------------------------------------------
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, open]);

  // --------------------------------------------
  // ⭐ SEND MESSAGE
  // --------------------------------------------
 const sendMessage = async () => {
  const trimmed = input.trim();
  if (!trimmed) return;

  setMessages(prev => [...prev, { sender: "user", text: trimmed }]);
  setInput("");
  setLoading(true);

  try {
    // 1️⃣ Get user email from localStorage
    const email = localStorage.getItem("userEmail");

    // 2️⃣ Fetch assistant hints from backend
    const hintsRes = await fetch(`http://localhost:5000/assistant-hints?email=${email}`);
    const assistantHints = await hintsRes.json();

    // 3️⃣ Send everything to backend/chat
    const res = await fetch("http://localhost:5000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: trimmed,
        system: ASSISTANT_GUIDE_PROMPT,
        userProfile: assistantHints.profile,
        navigation: assistantHints.navigation,
        uiControls: assistantHints.uiControls,
        quickTips: assistantHints.quickTips
      }),
    });

    const data = await res.json();

    setMessages(prev => [...prev, { sender: "ai", text: data.reply }]);
  } catch (err) {
    setMessages(prev => [...prev, { sender: "ai", text: "⚠️ Server not responding." }]);
  }

  setLoading(false);
};


  // --------------------------------------------
  // ⭐ ENTER KEY SUPPORT
  // --------------------------------------------
  const onKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating Orb */}
      <div
        ref={orbRef}
        className="assistant-orb"
        onClick={() => setOpen((s) => !s)}
        title="AI Study Buddy"
      >
        <div className="orb-glow"></div>
        <div className="orb-core"></div>
      </div>

      {/* Chat Window */}
      {open && (
        <div className="assistant-chat">
          <div className="chat-header">
            AI Study Assistant ✨
            <button className="close-btn" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>

          <div className="chat-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={m.sender === "ai" ? "message ai" : "message user"}>
                <p className={m.sender === "ai" ? "assistant-msg" : "user-msg"}>
                  {m.text}
                </p>
              </div>
            ))}

            {loading && (
              <div className="message ai">
                <p className="assistant-msg">Typing…</p>
              </div>
            )}
          </div>

          <div className="chat-input">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ask me anything..."
            />
            <button onClick={sendMessage} disabled={loading}>
              {loading ? "..." : "Send"}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default NeonAssistant;
