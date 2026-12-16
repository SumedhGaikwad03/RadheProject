-- DropForeignKey
ALTER TABLE "RentalEnquiry" DROP CONSTRAINT IF EXISTS "RentalEnquiry_createdById_fkey";

-- DropTable
DROP TABLE IF EXISTS "RentalEnquiry";

-- DropTable
DROP TABLE IF EXISTS "RentalProperty";

-- DropEnum
DROP TYPE IF EXISTS "RentalEnquiryStatus";

-- DropEnum
DROP TYPE IF EXISTS "RentalPropertyStatus";
