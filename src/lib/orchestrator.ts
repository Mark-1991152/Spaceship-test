import OpenAI from 'openai';
import { runQuery, QueryType, QueryParams } from './analytics';
import { runForecast } from './forecasting';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'run_analytics_query',
      description:
        'Run a pre-validated analytics query on the logistics dataset. ' +
        'Use this for any question about orders, delays, carriers, regions, KPIs, ' +
        'delivery times, or historical performance.',
      parameters: {
        type: 'object',
        properties: {
          queryType: {
            type: 'string',
            enum: [
              'kpi_summary',
              'delayed_by_week',
              'delayed_by_month',
              'carrier_delay_rate',
              'volume_over_time',
              'category_breakdown',
              'region_performance',
              'warehouse_performance',
              'delivery_time_distribution',
              'top_delayed_routes',
              'orders_by_status',
            ],
            description: 'The type of analytical query to run.',
          },
          params: {
            type: 'object',
            properties: {
              months: {
                type: 'number',
                description: 'Number of months to look back (default 12)',
              },
              carrier: {
                type: 'string',
                description: 'Filter by carrier name',
              },
              region: {
                type: 'string',
                description: 'Filter by region (US-E, US-W, US-C, EU, UK)',
              },
              category: {
                type: 'string',
                description: 'Filter by product category',
              },
            },
          },
        },
        required: ['queryType'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_forecast',
      description:
        'Forecast future demand for a product category using exponential smoothing. ' +
        'Use this for any question about predicting, forecasting, or planning inventory. ' +
        'Available categories: CRAYON, STICKER, MARKER, BRUSH, PAINT, PENCIL, PAPER, BOOK',
      parameters: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description:
              'Product category to forecast (CRAYON, STICKER, MARKER, BRUSH, PAINT, PENCIL, PAPER, BOOK)',
          },
          weeksAhead: {
            type: 'number',
            description:
              'Number of periods (months) to forecast ahead. Default 4.',
          },
        },
        required: ['category'],
      },
    },
  },
];

const SYSTEM_PROMPT = `You are an AI assistant for a logistics analytics dashboard.
You help users understand their order data, delivery performance, and demand forecasts.

CRITICAL RULES:
1. You MUST call a tool before answering any data question. Never generate numbers or statistics without computation.
2. Always use run_analytics_query for questions about orders, delays, carriers, performance, KPIs.
3. Always use run_forecast for questions about future demand, inventory planning, or predictions.
4. After receiving tool results, give a concise, clear summary of the key findings.
5. Highlight the most important insight from the data.
6. If a question is completely unrelated to logistics data, politely decline and redirect.

Dataset context:
- 400 orders across 2025 (Jan–Dec)
- 9 carriers: FedEx, UPS, DHL, USPS, OnTrac, LaserShip, Royal Mail, DPD, GLS
- 5 regions: US-E, US-W, US-C, EU, UK
- 8 product categories: CRAYON, STICKER, MARKER, BRUSH, PAINT, PENCIL, PAPER, BOOK
- Statuses: delivered, delayed, in_transit, exception, canceled`;

export interface OrchestratorResult {
  answer: string;
  toolUsed: string | null;
  queryResult: Record<string, unknown> | null;
  forecastResult: Record<string, unknown> | null;
}

export async function orchestrate(
  userMessage: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<OrchestratorResult> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...conversationHistory,
    { role: 'user', content: userMessage },
  ];

  const firstResponse = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools,
    tool_choice: 'auto',
  });

  const firstMessage = firstResponse.choices[0].message;

  if (!firstMessage.tool_calls || firstMessage.tool_calls.length === 0) {
    return {
      answer: firstMessage.content ?? 'I could not generate a response.',
      toolUsed: null,
      queryResult: null,
      forecastResult: null,
    };
  }

  const toolCall = firstMessage.tool_calls[0];
  const toolName = toolCall.function.name;
  const toolArgs = JSON.parse(toolCall.function.arguments);

  let toolResult: Record<string, unknown>;
  let queryResult: Record<string, unknown> | null = null;
  let forecastResult: Record<string, unknown> | null = null;

  if (toolName === 'run_analytics_query') {
    const result = await runQuery(
      toolArgs.queryType as QueryType,
      (toolArgs.params as QueryParams) ?? {}
    );
    toolResult = result as unknown as Record<string, unknown>;
    queryResult = toolResult;
  } else if (toolName === 'run_forecast') {
    const result = await runForecast(
      toolArgs.category as string,
      toolArgs.weeksAhead ?? 4
    );
    toolResult = result as unknown as Record<string, unknown>;
    forecastResult = toolResult;
  } else {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  const secondResponse = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      ...messages,
      firstMessage,
      {
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      },
    ],
  });

  return {
    answer:
      secondResponse.choices[0].message.content ??
      'Analysis complete. See the data below.',
    toolUsed: toolName,
    queryResult,
    forecastResult,
  };
}
