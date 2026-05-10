import { prisma } from './db';

export type QueryType =
  | 'kpi_summary'
  | 'delayed_by_week'
  | 'delayed_by_month'
  | 'carrier_delay_rate'
  | 'volume_over_time'
  | 'category_breakdown'
  | 'region_performance'
  | 'warehouse_performance'
  | 'delivery_time_distribution'
  | 'top_delayed_routes'
  | 'orders_by_status';

export interface QueryParams {
  months?: number;
  carrier?: string;
  region?: string;
  category?: string;
  status?: string;
}

export interface QueryResult {
  data: Record<string, unknown>[];
  queryType: QueryType;
  params: QueryParams;
  label: string;
  chartType: 'bar' | 'line' | 'pie' | 'table';
  xKey?: string;
  yKey?: string | string[];
}


export async function runQuery(
  queryType: QueryType,
  params: QueryParams = {}
): Promise<QueryResult> {
  const months = params.months ?? 12;
  const since = new Date();
  since.setMonth(since.getMonth() - months);

  switch (queryType) {
    case 'kpi_summary': {
      const [total, delivered, delayed, inTransit, exception, canceled] =
        await Promise.all([
          prisma.order.count(),
          prisma.order.count({ where: { status: 'delivered' } }),
          prisma.order.count({ where: { status: 'delayed' } }),
          prisma.order.count({ where: { status: 'in_transit' } }),
          prisma.order.count({ where: { status: 'exception' } }),
          prisma.order.count({ where: { status: 'canceled' } }),
        ]);

      const avgDeliveryResult = await prisma.order.aggregate({
        _avg: { deliveryDays: true },
        where: { deliveryDays: { not: null } },
      });

      const onTimeRate =
        total > 0 ? Math.round((delivered / total) * 100 * 10) / 10 : 0;
      const avgDeliveryDays =
        Math.round((avgDeliveryResult._avg.deliveryDays ?? 0) * 10) / 10;

      return {
        queryType,
        params,
        label: 'KPI Summary',
        chartType: 'table',
        data: [
          { metric: 'Total Orders', value: total },
          { metric: 'Delivered', value: delivered },
          { metric: 'Delayed', value: delayed },
          { metric: 'In Transit', value: inTransit },
          { metric: 'Exception', value: exception },
          { metric: 'Canceled', value: canceled },
          { metric: 'On-Time Rate (%)', value: onTimeRate },
          { metric: 'Avg Delivery Days', value: avgDeliveryDays },
        ],
      };
    }

    case 'delayed_by_week': {
      const orders = await prisma.order.findMany({
        where: {
          status: 'delayed',
          orderDate: { gte: since },
        },
        select: { orderDate: true },
        orderBy: { orderDate: 'asc' },
      });

      const weekMap = new Map<string, number>();
      for (const o of orders) {
        const d = new Date(o.orderDate);
        const monday = new Date(d);
        monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        const key = monday.toISOString().split('T')[0];
        weekMap.set(key, (weekMap.get(key) ?? 0) + 1);
      }

      const data = Array.from(weekMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([week, delayed]) => ({ week, delayed }));

      return {
        queryType,
        params,
        label: `Delayed Orders by Week (Last ${months} months)`,
        chartType: 'line',
        xKey: 'week',
        yKey: 'delayed',
        data,
      };
    }

    case 'delayed_by_month': {
      const orders = await prisma.order.findMany({
        where: {
          status: { in: ['delayed', 'delivered'] },
          orderDate: { gte: since },
        },
        select: { orderDate: true, status: true },
        orderBy: { orderDate: 'asc' },
      });

      const monthMap = new Map<string, { delayed: number; delivered: number }>();
      for (const o of orders) {
        const key = o.orderDate.toISOString().slice(0, 7);
        const entry = monthMap.get(key) ?? { delayed: 0, delivered: 0 };
        if (o.status === 'delayed') entry.delayed++;
        else entry.delivered++;
        monthMap.set(key, entry);
      }

      const data = Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, v]) => ({ month, ...v }));

      return {
        queryType,
        params,
        label: `Delivery Performance by Month (Last ${months} months)`,
        chartType: 'bar',
        xKey: 'month',
        yKey: ['delivered', 'delayed'],
        data,
      };
    }

    case 'carrier_delay_rate': {
      const carriers = await prisma.order.groupBy({
        by: ['carrier'],
        _count: { _all: true },
      });

      const delayedByCarrier = await prisma.order.groupBy({
        by: ['carrier'],
        where: { status: 'delayed' },
        _count: { _all: true },
      });

      const delayMap = new Map(
        delayedByCarrier.map((d) => [d.carrier, d._count._all])
      );

      const data = carriers
        .map((c) => ({
          carrier: c.carrier,
          total: c._count._all,
          delayed: delayMap.get(c.carrier) ?? 0,
          delayRate:
            Math.round(
              Number(delayMap.get(c.carrier) ?? 0) / Number(c._count._all) * 1000
            ) / 10,
        }))
        .sort((a, b) => b.delayRate - a.delayRate);

      return {
        queryType,
        params,
        label: 'Delay Rate by Carrier (%)',
        chartType: 'bar',
        xKey: 'carrier',
        yKey: 'delayRate',
        data,
      };
    }

    case 'volume_over_time': {
      const orders = await prisma.order.findMany({
        where: { orderDate: { gte: since } },
        select: { orderDate: true },
        orderBy: { orderDate: 'asc' },
      });

      const monthMap = new Map<string, number>();
      for (const o of orders) {
        const key = o.orderDate.toISOString().slice(0, 7);
        monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
      }

      const data = Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, orders]) => ({ month, orders }));

      return {
        queryType,
        params,
        label: `Order Volume Over Time (Last ${months} months)`,
        chartType: 'line',
        xKey: 'month',
        yKey: 'orders',
        data,
      };
    }

    case 'category_breakdown': {
      const cats = await prisma.order.groupBy({
        by: ['productCategory'],
        _count: { _all: true },
        _sum: { orderValueUsd: true, quantity: true },
      });

      const data = cats
        .map((c) => ({
          category: c.productCategory,
          orders: c._count._all,
          revenue: Math.round((c._sum.orderValueUsd ?? 0) * 100) / 100,
          quantity: c._sum.quantity ?? 0,
        }))
        .sort((a, b) => b.orders - a.orders);

      return {
        queryType,
        params,
        label: 'Orders by Product Category',
        chartType: 'bar',
        xKey: 'category',
        yKey: 'orders',
        data,
      };
    }

    case 'region_performance': {
      const regions = await prisma.order.groupBy({
        by: ['region'],
        _count: { _all: true },
        _avg: { deliveryDays: true },
      });

      const delayedByRegion = await prisma.order.groupBy({
        by: ['region'],
        where: { status: 'delayed' },
        _count: { _all: true },
      });

      const delayMap = new Map(
        delayedByRegion.map((d) => [d.region, d._count._all])
      );

      const data = regions.map((r) => ({
        region: r.region,
        total: r._count._all,
        delayed: delayMap.get(r.region) ?? 0,
        delayRate:
          Math.round(
            Number(delayMap.get(r.region) ?? 0) / Number(r._count._all) * 1000
          ) / 10,
        avgDeliveryDays:
          Math.round((r._avg.deliveryDays ?? 0) * 10) / 10,
      }));

      return {
        queryType,
        params,
        label: 'Performance by Region',
        chartType: 'bar',
        xKey: 'region',
        yKey: 'delayRate',
        data,
      };
    }

    case 'warehouse_performance': {
      const warehouses = await prisma.order.groupBy({
        by: ['warehouse'],
        _count: { _all: true },
        _avg: { deliveryDays: true },
      });

      const delayedByWarehouse = await prisma.order.groupBy({
        by: ['warehouse'],
        where: { status: 'delayed' },
        _count: { _all: true },
      });

      const delayMap = new Map(
        delayedByWarehouse.map((d) => [d.warehouse, d._count._all])
      );

      const data = warehouses.map((w) => ({
        warehouse: w.warehouse,
        total: w._count._all,
        delayed: delayMap.get(w.warehouse) ?? 0,
        delayRate:
          Math.round(
            Number(delayMap.get(w.warehouse) ?? 0) / Number(w._count._all) * 1000
          ) / 10,
        avgDeliveryDays:
          Math.round((w._avg.deliveryDays ?? 0) * 10) / 10,
      }));

      return {
        queryType,
        params,
        label: 'Performance by Warehouse',
        chartType: 'bar',
        xKey: 'warehouse',
        yKey: 'delayRate',
        data,
      };
    }

    case 'delivery_time_distribution': {
      const orders = await prisma.order.findMany({
        where: { deliveryDays: { not: null } },
        select: { deliveryDays: true },
      });

      const buckets: Record<string, number> = {
        '1 day': 0,
        '2 days': 0,
        '3 days': 0,
        '4 days': 0,
        '5 days': 0,
        '6-7 days': 0,
        '8+ days': 0,
      };

      for (const o of orders) {
        const d = o.deliveryDays!;
        if (d === 1) buckets['1 day']++;
        else if (d === 2) buckets['2 days']++;
        else if (d === 3) buckets['3 days']++;
        else if (d === 4) buckets['4 days']++;
        else if (d === 5) buckets['5 days']++;
        else if (d <= 7) buckets['6-7 days']++;
        else buckets['8+ days']++;
      }

      const data = Object.entries(buckets).map(([range, count]) => ({
        range,
        count,
      }));

      return {
        queryType,
        params,
        label: 'Delivery Time Distribution',
        chartType: 'bar',
        xKey: 'range',
        yKey: 'count',
        data,
      };
    }

    case 'top_delayed_routes': {
      const routes = await prisma.order.groupBy({
        by: ['originCity', 'destinationCity'],
        where: { status: 'delayed' },
        _count: { _all: true },
        orderBy: { _count: { orderId: 'desc' } },
        take: 10,
      });

      const data = routes.map((r) => ({
        route: `${r.originCity} → ${r.destinationCity}`,
        delayed: r._count._all,
      }));

      return {
        queryType,
        params,
        label: 'Top Delayed Routes',
        chartType: 'bar',
        xKey: 'route',
        yKey: 'delayed',
        data,
      };
    }

    case 'orders_by_status': {
      const statuses = await prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      });

      const data = statuses.map((s) => ({
        status: s.status,
        count: s._count._all,
      }));

      return {
        queryType,
        params,
        label: 'Orders by Status',
        chartType: 'pie',
        xKey: 'status',
        yKey: 'count',
        data,
      };
    }

    default:
      throw new Error(`Unknown query type: ${queryType}`);
  }
}
