interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'purple' | 'orange';
  onClick?: () => void;
}

const QuickActionCard = ({ title, description, icon, color, onClick }: QuickActionCardProps) => {
  const colorStyles = {
    blue: "text-[#00e5ff] bg-[#00e5ff]/15 border border-[#00e5ff]/50",
    green: "text-[#00ffaa] bg-[#00ffaa]/15 border border-[#00ffaa]/40",
    purple: "text-[#9d7bff] bg-[#9d7bff]/15 border border-[#9d7bff]/40",
    orange: "text-[#ff9d45] bg-[#ff9d45]/15 border border-[#ff9d45]/40",
  };

  return (
    <div
      onClick={onClick}
      className="
        neon-card rounded-xl p-6 cursor-pointer 
        transition-all hover:-translate-y-1 neon-border-hover
      "
    >
      <div className="flex gap-4 items-start">
        
        {/* ICON */}
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-md neon-text ${colorStyles[color]}`}
        >
          {icon}
        </div>

        {/* TEXT */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">{title}</h3>
          <p className="text-gray-400 text-sm">{description}</p>
        </div>

      </div>
    </div>
  );
};

export default QuickActionCard;
