'use client';

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  accent?: 'default' | 'green' | 'red' | 'yellow';
}

const accentMap = {
  default: 'text-indigo-400',
  green: 'text-emerald-400',
  red: 'text-red-400',
  yellow: 'text-amber-400',
};

export default function KpiCard({ label, value, sub, accent = 'default' }: Props) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:bg-white/8 transition-colors">
      <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">{label}</p>
      <p className={`text-3xl font-bold tabular-nums ${accentMap[accent]}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}
