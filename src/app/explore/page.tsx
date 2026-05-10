'use client';

import { useState } from 'react';
import DynamicChart from '@/components/charts/DynamicChart';
import ForecastChart from '@/components/charts/ForecastChart';
import { QueryResult, ForecastResult } from '@/types';
import { Play, ChevronDown } from 'lucide-react';

type QueryType =
  | 'carrier_delay_rate'
  | 'region_performance'
  | 'warehouse_performance'
  | 'delivery_time_distribution'
  | 'top_delayed_routes'
  | 'orders_by_status'
  | 'category_breakdown'
  | 'volume_over_time'
  | 'delayed_by_week'
  | 'delayed_by_month';

const QUERY_OPTIONS: { value: QueryType; label: string }[] = [
  { value: 'carrier_delay_rate', label: 'Delay Rate by Carrier' },
  { value: 'region_performance', label: 'Performance by Region' },
  { value: 'warehouse_performance', label: 'Performance by Warehouse' },
  { value: 'delivery_time_distribution', label: 'Delivery Time Distribution' },
  { value: 'top_delayed_routes', label: 'Top Delayed Routes' },
  { value: 'orders_by_status', label: 'Orders by Status' },
  { value: 'category_breakdown', label: 'Orders by Product Category' },
  { value: 'volume_over_time', label: 'Order Volume Over Time' },
  { value: 'delayed_by_week', label: 'Delayed Orders by Week' },
  { value: 'delayed_by_month', label: 'Delivery Performance by Month' },
];

const FORECAST_CATEGORIES = ['CRAYON', 'STICKER', 'MARKER', 'BRUSH', 'PAINT', 'PENCIL', 'PAPER', 'BOOK'];

export default function ExplorePage() {
  const [mode, setMode] = useState<'analytics' | 'forecast'>('analytics');

  const [queryType, setQueryType] = useState<QueryType>('carrier_delay_rate');
  const [months, setMonths] = useState(12);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);

  const [forecastCategory, setForecastCategory] = useState('CRAYON');
  const [forecastMonths, setForecastMonths] = useState(4);
  const [forecastResult, setForecastResult] = useState<ForecastResult | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);

  async function runQuery() {
    setQueryLoading(true);
    setQueryError(null);
    setQueryResult(null);
    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryType, params: { months } }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setQueryResult(data);
    } catch (e) {
      setQueryError(e instanceof Error ? e.message : 'Query failed');
    } finally {
      setQueryLoading(false);
    }
  }

  async function runForecast() {
    setForecastLoading(true);
    setForecastError(null);
    setForecastResult(null);
    try {
      const res = await fetch('/api/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: forecastCategory, weeksAhead: forecastMonths }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setForecastResult(data);
    } catch (e) {
      setForecastError(e instanceof Error ? e.message : 'Forecast failed');
    } finally {
      setForecastLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-white">Query Explorer</h1>
        <p className="text-sm text-gray-400 mt-1">
          Run analytical queries and demand forecasts directly against your dataset.
        </p>
      </div>

      <div className="flex gap-2 bg-white/5 rounded-lg p-1 w-fit border border-white/10">
        {(['analytics', 'forecast'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
              mode === m
                ? 'bg-indigo-500 text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {m === 'analytics' ? 'Analytics' : 'Forecasting'}
          </button>
        ))}
      </div>

      {mode === 'analytics' ? (
        <div className="space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-48">
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wide">Query</label>
              <div className="relative">
                <select
                  value={queryType}
                  onChange={(e) => setQueryType(e.target.value as QueryType)}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 appearance-none focus:outline-none focus:border-indigo-500/50"
                >
                  {QUERY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </div>

            <div className="w-36">
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wide">
                Time window
              </label>
              <div className="relative">
                <select
                  value={months}
                  onChange={(e) => setMonths(Number(e.target.value))}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 appearance-none focus:outline-none focus:border-indigo-500/50"
                >
                  {[3, 6, 9, 12].map((m) => (
                    <option key={m} value={m}>Last {m} months</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </div>

            <button
              onClick={runQuery}
              disabled={queryLoading}
              className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
            >
              <Play size={14} />
              {queryLoading ? 'Running...' : 'Run Query'}
            </button>
          </div>

          {queryError && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-sm text-red-400">
              {queryError}
            </div>
          )}

          {queryResult && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-200">{queryResult.label}</h3>
                <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded">
                  {queryResult.data.length} rows
                </span>
              </div>
              <DynamicChart result={queryResult} />

              <details className="mt-4 group">
                <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400 select-none">
                  Show underlying data
                </summary>
                <div className="mt-3 overflow-x-auto max-h-64 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-white/10">
                        {Object.keys(queryResult.data[0] ?? {}).map((k) => (
                          <th key={k} className="text-left py-2 px-3 text-gray-400 font-medium">
                            {k}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {queryResult.data.map((row, i) => (
                        <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                          {Object.values(row).map((val, j) => (
                            <td key={j} className="py-2 px-3 text-gray-300">
                              {typeof val === 'number' ? val.toLocaleString() : String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-wrap gap-4 items-end">
            <div className="w-48">
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wide">
                Product category
              </label>
              <div className="relative">
                <select
                  value={forecastCategory}
                  onChange={(e) => setForecastCategory(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 appearance-none focus:outline-none focus:border-indigo-500/50"
                >
                  {FORECAST_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </div>

            <div className="w-40">
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wide">
                Periods ahead
              </label>
              <div className="relative">
                <select
                  value={forecastMonths}
                  onChange={(e) => setForecastMonths(Number(e.target.value))}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 appearance-none focus:outline-none focus:border-indigo-500/50"
                >
                  {[2, 3, 4, 6, 8].map((m) => (
                    <option key={m} value={m}>{m} months</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </div>

            <button
              onClick={runForecast}
              disabled={forecastLoading}
              className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
            >
              <Play size={14} />
              {forecastLoading ? 'Forecasting...' : 'Run Forecast'}
            </button>
          </div>

          {forecastError && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-sm text-red-400">
              {forecastError}
            </div>
          )}

          {forecastResult && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-gray-200">
                    {forecastResult.category} Demand Forecast
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {forecastResult.historical.length} months of historical data →{' '}
                    {forecastResult.weeksAhead} months projected
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    Inventory recommendation
                  </p>
                  <p className="text-2xl font-bold text-amber-400">
                    {forecastResult.inventoryRecommendation.toLocaleString()}
                    <span className="text-sm font-normal text-gray-400 ml-1">units</span>
                  </p>
                </div>
              </div>

              <ForecastChart result={forecastResult} />

              <div className="bg-black/20 rounded-lg p-3 text-xs text-gray-400 leading-relaxed">
                <span className="text-gray-300 font-medium">Methodology: </span>
                {forecastResult.methodology}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
