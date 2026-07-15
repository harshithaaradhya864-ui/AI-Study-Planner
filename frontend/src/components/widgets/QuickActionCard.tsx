import type { ReactNode } from "react";


export default function QuickActionCard({
  title,
  subtitle,
  icon
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <div className="bg-[#0b0b0c] p-6 rounded-2xl shadow border border-neutral-800 w-full flex items-center gap-4">
      {icon}
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-gray-400">{subtitle}</p>
      </div>
    </div>
  );
}
