-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderDate" TIMESTAMP(3) NOT NULL,
    "deliveryDate" TIMESTAMP(3),
    "carrier" TEXT NOT NULL,
    "originCity" TEXT NOT NULL,
    "destinationCity" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "productCategory" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceUsd" DOUBLE PRECISION NOT NULL,
    "orderValueUsd" DOUBLE PRECISION NOT NULL,
    "isPromo" BOOLEAN NOT NULL DEFAULT false,
    "promoDiscountPct" INTEGER NOT NULL DEFAULT 0,
    "region" TEXT NOT NULL,
    "warehouse" TEXT NOT NULL,
    "deliveryDays" INTEGER,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_orderId_key" ON "orders"("orderId");

-- Useful indexes for common queries
CREATE INDEX "orders_carrier_idx" ON "orders"("carrier");
CREATE INDEX "orders_status_idx" ON "orders"("status");
CREATE INDEX "orders_region_idx" ON "orders"("region");
CREATE INDEX "orders_orderDate_idx" ON "orders"("orderDate");
CREATE INDEX "orders_productCategory_idx" ON "orders"("productCategory");
