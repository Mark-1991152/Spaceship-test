import { NextRequest, NextResponse } from 'next/server';
import { runQuery, QueryType, QueryParams } from '@/lib/analytics';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { queryType, params } = body as {
      queryType: QueryType;
      params?: QueryParams;
    };

    if (!queryType) {
      return NextResponse.json({ error: 'queryType is required' }, { status: 400 });
    }

    const result = await runQuery(queryType, params ?? {});
    return NextResponse.json(result);
  } catch (error) {
    console.error('Query error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Query failed' },
      { status: 500 }
    );
  }
}
