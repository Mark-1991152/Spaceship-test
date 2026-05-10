'use client';

import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';
import { QueryResult } from '@/types';

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#8b5cf6', '#14b8a6'];
const ACCENT = '#6366f1';
const DANGER = '#ef4444';

interface Props {
  result: QueryResult;
  compact?: boolean;
}

export default function DynamicChart({ result, compact = false }: Props) {
  const height = compact ? 200 : 300;
  const { data, chartType, xKey, yKey, label } = result;

  if (!data || data.length === 0) {
    return <p className="text-sm text-gray-400 py-4">No data available.</p>;
  }

  if (chartType === 'table') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10">
              {Object.keys(data[0]).map((k) => (
                <th key={k} className="text-left py-2 px-3 text-gray-400 font-medium capitalize">
                  {k.replace(/_/g, ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                {Object.values(row).map((val, j) => (
                  <td key={j} className="py-2 px-3 text-gray-200">
                    {typeof val === 'number' ? val.toLocaleString() : String(val)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (chartType === 'pie') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey={Array.isArray(yKey) ? yKey[0] : yKey ?? 'value'}
            nameKey={xKey ?? 'name'}
            cx="50%"
            cy="50%"
            outerRadius={compact ? 70 : 100}
            label={({ name, percent }) =>
              `${name} ${(percent * 100).toFixed(0)}%`
            }
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: '#1e1e2e', border: '1px solid #ffffff20', borderRadius: 8 }}
            labelStyle={{ color: '#e2e8f0' }}
            itemStyle={{ color: '#a5b4fc' }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'line') {
    const keys = Array.isArray(yKey) ? yKey : [yKey ?? 'value'];
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
          <XAxis
            dataKey={xKey ?? 'x'}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickLine={false}
          />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: '#1e1e2e', border: '1px solid #ffffff20', borderRadius: 8 }}
            labelStyle={{ color: '#e2e8f0' }}
            itemStyle={{ color: '#a5b4fc' }}
          />
          {keys.length > 1 && <Legend />}
          {keys.map((k, i) => (
            <Line
              key={k}
              type="monotone"
              dataKey={k}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={{ r: 3, fill: COLORS[i % COLORS.length] }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  const keys = Array.isArray(yKey) ? yKey : [yKey ?? 'value'];
  const isDelayRate = label.toLowerCase().includes('delay');

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 30 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
        <XAxis
          dataKey={xKey ?? 'x'}
          tick={{ fill: '#94a3b8', fontSize: 10 }}
          tickLine={false}
          angle={-30}
          textAnchor="end"
          interval={0}
        />
        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: '#1e1e2e', border: '1px solid #ffffff20', borderRadius: 8 }}
          labelStyle={{ color: '#e2e8f0' }}
          itemStyle={{ color: '#a5b4fc' }}
        />
        {keys.length > 1 && <Legend />}
        {keys.map((k, i) => (
          <Bar
            key={k}
            dataKey={k}
            fill={isDelayRate && i === 0 ? DANGER : COLORS[i % COLORS.length]}
            radius={[4, 4, 0, 0]}
            maxBarSize={60}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
