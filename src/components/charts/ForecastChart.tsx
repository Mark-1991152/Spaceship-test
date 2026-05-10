'use client';

import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { ForecastResult } from '@/types';

interface Props {
  result: ForecastResult;
}

export default function ForecastChart({ result }: Props) {
  const { historical, forecast, category } = result;

  const allData = [
    ...historical.map((h) => ({ period: h.period, historical: h.quantity, forecast: null })),
    ...forecast.map((f) => ({ period: f.period, historical: null, forecast: f.quantity })),
  ];

  const splitPeriod = forecast[0]?.period;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={allData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
        <XAxis
          dataKey="period"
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
        <Legend />
        {splitPeriod && (
          <ReferenceLine
            x={splitPeriod}
            stroke="#6366f1"
            strokeDasharray="4 4"
            label={{ value: 'Forecast', fill: '#6366f1', fontSize: 11 }}
          />
        )}
        <Bar dataKey="historical" fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={40} name="Historical" />
        <Line
          type="monotone"
          dataKey="forecast"
          stroke="#f59e0b"
          strokeWidth={2.5}
          dot={{ r: 4, fill: '#f59e0b' }}
          name="Forecast"
          connectNulls={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
