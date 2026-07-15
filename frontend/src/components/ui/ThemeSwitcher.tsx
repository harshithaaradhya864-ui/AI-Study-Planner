import { useEffect, useState } from "react";

const themes = ["neon", "light", "dark"] as const;

const ThemeSwitcher = () => {
  const [theme, setTheme] = useState<string>(() => {
    return localStorage.getItem("theme") || "neon";
  });

  const applyTheme = (t: string) => {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("theme", t);
    setTheme(t);
  };

  useEffect(() => {
    applyTheme(theme);
  }, []);

  return (
    <div className="neon-card p-4 rounded-xl flex gap-3 items-center border w-fit">
      <span className="text-cyan-300 font-semibold">Theme:</span>
      {themes.map((t) => (
        <button
          key={t}
          onClick={() => applyTheme(t)}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
            theme === t
              ? "bg-[var(--accent)] text-black"
              : "bg-black/40 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black"
          }`}
        >
          {t.charAt(0).toUpperCase() + t.slice(1)}
        </button>
      ))}
    </div>
  );
};

export default ThemeSwitcher;
