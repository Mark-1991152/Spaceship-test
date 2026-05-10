'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Database } from 'lucide-react';
import { QueryResult, ForecastResult } from '@/types';

interface Props {
  queryResult?: QueryResult | null;
  forecastResult?: ForecastResult | null;
  toolUsed?: string | null;
}

export default function ExplainPanel({ queryResult, forecastResult, toolUsed }: Props) {
  const [open, setOpen] = useState(false);

  if (!queryResult && !forecastResult) return null;

  const label = queryResult?.label ?? `${forecastResult?.category} Forecast`;
  const params = queryResult?.params ?? {};
  const data = queryResult?.data ?? [
    ...(forecastResult?.historical ?? []),
    ...(forecastResult?.forecast ?? []),
  ];

  return (
    <div className="mt-2 text-xs border border-white/10 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full px-3 py-2 bg-white/5 hover:bg-white/10 transition text-gray-400"
      >
        <Database size={12} />
        <span className="flex-1 text-left">
          {toolUsed === 'run_forecast' ? 'Forecast methodology' : 'Query explanation & data'}
        </span>
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {open && (
        <div className="p-3 space-y-3 bg-black/20">
          <div>
            <span className="text-gray-500">Query: </span>
            <span className="text-gray-300">{label}</span>
          </div>

          {Object.keys(params).length > 0 && (
            <div>
              <span className="text-gray-500">Filters applied: </span>
              <span className="text-gray-300">
                {Object.entries(params)
                  .map(([k, v]) => `${k}=${v}`)
                  .join(', ')}
              </span>
            </div>
          )}

          {forecastResult && (
            <div>
              <span className="text-gray-500">Methodology: </span>
              <span className="text-gray-300">{forecastResult.methodology}</span>
            </div>
          )}

          {data.length > 0 && (
            <div>
              <p className="text-gray-500 mb-1">Underlying data ({data.length} rows):</p>
              <div className="overflow-x-auto max-h-48 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      {Object.keys(data[0]).map((k) => (
                        <th key={k} className="text-left py-1 px-2 text-gray-500 border-b border-white/10">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.slice(0, 20).map((row, i) => (
                      <tr key={i} className="border-b border-white/5">
                        {Object.values(row).map((val, j) => (
                          <td key={j} className="py-1 px-2 text-gray-400">
                            {typeof val === 'number'
                              ? val.toLocaleString()
                              : val === null
                              ? '—'
                              : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.length > 20 && (
                  <p className="text-gray-500 mt-1 px-2">+ {data.length - 20} more rows</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
