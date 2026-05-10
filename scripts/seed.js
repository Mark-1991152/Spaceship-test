const { PrismaClient } = require('@prisma/client');
const { parse } = require('csv-parse/sync');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database from CSV...');

  const csvPath = path.join(__dirname, '..', 'data', 'mock_logistics_data.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');

  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    cast: true,
  });

  await prisma.order.deleteMany();
  console.log(`Cleared existing orders.`);

  const orders = records.map((r) => {
    const orderDate = new Date(r.order_date);
    const deliveryDate = r.delivery_date ? new Date(r.delivery_date) : null;
    const deliveryDays =
      deliveryDate
        ? Math.round((deliveryDate - orderDate) / (1000 * 60 * 60 * 24))
        : null;

    return {
      clientId: r.client_id,
      orderId: r.order_id,
      orderDate,
      deliveryDate,
      carrier: r.carrier,
      originCity: r.origin_city,
      destinationCity: r.destination_city,
      status: r.status,
      sku: r.sku,
      productCategory: r.product_category,
      quantity: parseInt(r.quantity),
      unitPriceUsd: parseFloat(r.unit_price_usd),
      orderValueUsd: parseFloat(r.order_value_usd),
      isPromo: r.is_promo === 1 || r.is_promo === '1' || r.is_promo === true,
      promoDiscountPct: parseInt(r.promo_discount_pct) || 0,
      region: r.region,
      warehouse: r.warehouse,
      deliveryDays,
    };
  });

  await prisma.order.createMany({ data: orders });
  console.log(`✅ Seeded ${orders.length} orders successfully.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
