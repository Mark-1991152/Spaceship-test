import { prisma } from './db';

export interface ForecastResult {
  category: string;
  historical: { period: string; quantity: number }[];
  forecast: { period: string; quantity: number; isForecast: true }[];
  inventoryRecommendation: number;
  methodology: string;
  weeksAhead: number;
}

function exponentialSmoothing(values: number[], alpha = 0.3): number[] {
  if (values.length === 0) return [];
  const smoothed = [values[0]];
  for (let i = 1; i < values.length; i++) {
    smoothed.push(alpha * values[i] + (1 - alpha) * smoothed[i - 1]);
  }
  return smoothed;
}

function forecastNext(smoothed: number[], n: number, alpha = 0.3): number[] {
  const last = smoothed[smoothed.length - 1];
  const secondLast = smoothed[smoothed.length - 2] ?? last;
  const trend = last - secondLast;
  const results: number[] = [];
  let prev = last;
  for (let i = 0; i < n; i++) {
    const next = Math.max(0, Math.round(prev + trend * alpha));
    results.push(next);
    prev = next;
  }
  return results;
}

function addWeeks(dateStr: string, weeks: number): string {
  const d = new Date(dateStr + '-01');
  d.setDate(d.getDate() + weeks * 7);
  return d.toISOString().slice(0, 7);
}

export async function runForecast(
  category: string,
  weeksAhead = 8
): Promise<ForecastResult> {
  const orders = await prisma.order.findMany({
    where: { productCategory: category.toUpperCase() },
    select: { orderDate: true, quantity: true },
    orderBy: { orderDate: 'asc' },
  });

  if (orders.length === 0) {
    throw new Error(`No data found for category: ${category}`);
  }

  const monthMap = new Map<string, number>();
  for (const o of orders) {
    const key = o.orderDate.toISOString().slice(0, 7);
    monthMap.set(key, (monthMap.get(key) ?? 0) + o.quantity);
  }

  const historical = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, quantity]) => ({ period, quantity }));

  const values = historical.map((h) => h.quantity);
  const smoothed = exponentialSmoothing(values, 0.3);
  const futureValues = forecastNext(smoothed, weeksAhead, 0.3);

  const lastPeriod = historical[historical.length - 1].period;
  const forecast: ForecastResult['forecast'] = futureValues.map((quantity, i) => ({
    period: addWeeks(lastPeriod, (i + 1) * 4),
    quantity,
    isForecast: true as const,
  }));

  const totalForecast = futureValues.reduce((a, b) => a + b, 0);
  const inventoryRecommendation = Math.ceil(totalForecast * 1.2);

  return {
    category: category.toUpperCase(),
    historical,
    forecast,
    inventoryRecommendation,
    weeksAhead,
    methodology: `Exponential smoothing (α=0.3) applied to monthly ${category} order quantities. ` +
      `Trend extracted from last two smoothed values. Safety stock = 20% buffer on top of forecast total. ` +
      `Historical data: ${historical.length} months.`,
  };
}
