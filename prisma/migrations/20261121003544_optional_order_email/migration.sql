-- DropIndex
DROP INDEX "Product_sku_trgm";

-- DropIndex
DROP INDEX "ProductTranslation_name_trgm";

-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "email" DROP NOT NULL;
