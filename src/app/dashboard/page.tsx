'use client';

import { useEffect, useState } from 'react';
import KpiCard from '@/components/dashboard/KpiCard';
import DynamicChart from '@/components/charts/DynamicChart';
import { QueryResult } from '@/types';
import { RefreshCw, AlertCircle } from 'lucide-react';

interface KpiMap {
  totalOrders: number;
  delivered: number;
  delayed: number;
  inTransit: number;
  exception: number;
  onTimeRate: number;
  avgDeliveryDays: number;
}

const CHART_QUERIES = [
  { key: 'volume', queryType: 'volume_over_time', title: 'Order Volume Over Time' },
  { key: 'carrier', queryType: 'carrier_delay_rate', title: 'Delay Rate by Carrier (%)' },
  { key: 'monthly', queryType: 'delayed_by_month', title: 'Delivered vs Delayed by Month' },
  { key: 'category', queryType: 'category_breakdown', title: 'Orders by Product Category' },
  { key: 'region', queryType: 'region_performance', title: 'Delay Rate by Region (%)' },
  { key: 'delivery_dist', queryType: 'delivery_time_distribution', title: 'Delivery Time Distribution' },
];

async function postQuery(queryType: string): Promise<QueryResult> {
  const res = await fetch('/api/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ queryType }),
  });
  if (!res.ok) throw new Error(`Query failed: ${queryType}`);
  return res.json();
}

export default function DashboardPage() {
  const [kpis, setKpis] = useState<KpiMap | null>(null);
  const [charts, setCharts] = useState<Record<string, QueryResult>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  async function fetchAll() {
    setLoading(true);
    setError(null);
    try {
      const [kpiRes, ...chartResults] = await Promise.all([
        fetch('/api/kpis').then((r) => {
          if (!r.ok) throw new Error('Failed to fetch KPIs');
          return r.json();
        }),
        ...CHART_QUERIES.map((q) => postQuery(q.queryType)),
      ]);

      const kpiData = kpiRes.data as { metric: string; value: number }[];
      const find = (label: string) => kpiData.find((k: { metric: string; value: number }) => k.metric === label)?.value ?? 0;

      setKpis({
        totalOrders: find('Total Orders'),
        delivered: find('Delivered'),
        delayed: find('Delayed'),
        inTransit: find('In Transit'),
        exception: find('Exception'),
        onTimeRate: find('On-Time Rate (%)'),
        avgDeliveryDays: find('Avg Delivery Days'),
      });

      const newCharts: Record<string, QueryResult> = {};
      CHART_QUERIES.forEach((q, i) => {
        newCharts[q.key] = chartResults[i] as QueryResult;
      });
      setCharts(newCharts);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAll(); }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-5 h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-5 h-72" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="flex items-center gap-3 text-red-400">
          <AlertCircle size={20} />
          <span className="text-sm">{error}</span>
        </div>
        <button
          onClick={fetchAll}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 rounded-lg transition"
        >
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Logistics Overview</h1>
          <p className="text-xs text-gray-500 mt-0.5">Dataset: Jan–Dec 2025 · 400 orders</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-gray-500">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={fetchAll}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-200 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition"
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      <section>
        <h2 className="text-xs text-gray-400 uppercase tracking-widest mb-3">Key Metrics</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <KpiCard label="Total Orders" value={kpis?.totalOrders ?? 0} />
          <KpiCard label="Delivered" value={kpis?.delivered ?? 0} accent="green" />
          <KpiCard label="Delayed" value={kpis?.delayed ?? 0} accent="red" />
          <KpiCard label="In Transit" value={kpis?.inTransit ?? 0} accent="yellow" />
          <KpiCard label="Exception" value={kpis?.exception ?? 0} accent="red" />
          <KpiCard
            label="On-Time Rate"
            value={`${kpis?.onTimeRate ?? 0}%`}
            accent={(kpis?.onTimeRate ?? 0) >= 80 ? 'green' : (kpis?.onTimeRate ?? 0) >= 60 ? 'yellow' : 'red'}
          />
          <KpiCard label="Avg Delivery" value={`${kpis?.avgDeliveryDays ?? 0}d`} sub="per order" />
        </div>
      </section>

      <section>
        <h2 className="text-xs text-gray-400 uppercase tracking-widest mb-3">Performance</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {CHART_QUERIES.map((q) => (
            <div key={q.key} className="bg-white/5 border border-white/10 rounded-xl p-5">
              <h3 className="text-sm font-medium text-gray-300 mb-4">{q.title}</h3>
              {charts[q.key] ? (
                <DynamicChart result={charts[q.key]} />
              ) : (
                <div className="h-48 flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
