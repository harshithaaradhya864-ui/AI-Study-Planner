interface ScoreData {
  test: string;
  score: number;
}

export default function ProgressStatusCard({ improvement }: { improvement: number }) {
  return (
    <div className="neon-card p-6 rounded-xl">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-cyan-300">📈 Subject Progress</h3>
      </div>

      <p className="text-3xl font-bold text-white">
        {improvement > 0 ? `+${improvement}%` : `${improvement}%`}
      </p>

      <p className="text-gray-400 text-sm">
        Compared to last test
      </p>
    </div>
  );
}
