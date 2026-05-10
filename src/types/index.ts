
export interface KpiData {
  metric: string;
  value: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  queryResult?: QueryResult | null;
  forecastResult?: ForecastResult | null;
  toolUsed?: string | null;
  timestamp: Date;
}

export interface QueryResult {
  data: Record<string, unknown>[];
  queryType: string;
  params: Record<string, unknown>;
  label: string;
  chartType: 'bar' | 'line' | 'pie' | 'table';
  xKey?: string;
  yKey?: string | string[];
}

export interface ForecastResult {
  category: string;
  historical: { period: string; quantity: number }[];
  forecast: { period: string; quantity: number; isForecast: true }[];
  inventoryRecommendation: number;
  methodology: string;
  weeksAhead: number;
}
