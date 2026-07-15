interface StatusCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  progress?: number;
}

const StatusCard = ({ title, value, subtitle, icon, progress }: StatusCardProps) => {
  return (
    <div className="
      neon-card 
      rounded-2xl p-6 
      transition-all hover:-translate-y-1 neon-border-hover
      text-white
    ">
      {/* Title + Icon */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-semibold text-[#00e5ff]">
          {title}
        </h3>
        <span className="text-3xl neon-text">{icon}</span>
      </div>

      {/* Main Value */}
      <div className="text-4xl font-bold text-white mb-2">
        {value}
      </div>

      {/* Subtitle */}
      <div className="text-gray-400 text-sm">
        {subtitle}
      </div>

      {/* Progress Bar (optional) */}
      {progress !== undefined && (
        <div className="mt-4 w-full bg-[#0d1a26] rounded-full h-2 overflow-hidden">
          <div
            className="h-2 rounded-full"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #00e5ff, #0066ff)",
              boxShadow: "0 0 12px rgba(0, 238, 255, 0.6)"
            }}
          />
        </div>
      )}
    </div>
  );
};

export default StatusCard;
