import { useSoundContext } from "../components/provider/SoundProvider";

export const playClickSound = () => {
  const { enabled } = useSoundContext();
  if (!enabled) return; // 🔥 stops sound when disabled

  const audio = new Audio("/sounds/click.mp3");
  audio.volume = 0.4;
  audio.play().catch(() => {});
};
