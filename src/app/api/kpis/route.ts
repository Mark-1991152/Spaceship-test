import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/analytics';

export async function GET() {
  try {
    const result = await runQuery('kpi_summary');
    return NextResponse.json(result);
  } catch (error) {
    console.error('KPI error:', error);
    return NextResponse.json({ error: 'Failed to fetch KPIs' }, { status: 500 });
  }
}
