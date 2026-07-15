import type { ReactNode } from "react";


export default function StatusCard({
  title,
  value,
  subtitle,
  icon
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="card bg-[#0b0b0c] p-6 rounded-2xl shadow border border-neutral-800 w-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {icon}
      </div>
      <div className="text-3xl font-bold">{value}</div>
      {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
    </div>
  );
}

