import { NextRequest, NextResponse } from 'next/server';
import { runForecast } from '@/lib/forecasting';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category, weeksAhead } = body as {
      category: string;
      weeksAhead?: number;
    };

    if (!category) {
      return NextResponse.json({ error: 'category is required' }, { status: 400 });
    }

    const result = await runForecast(category, weeksAhead ?? 4);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Forecast error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Forecast failed' },
      { status: 500 }
    );
  }
}
