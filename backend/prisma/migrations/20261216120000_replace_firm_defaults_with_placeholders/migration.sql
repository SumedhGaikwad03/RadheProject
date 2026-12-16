-- AlterTable
ALTER TABLE "FirmContact"
ALTER COLUMN "contactPersonName" SET DEFAULT 'Sample Representative',
ALTER COLUMN "phone" SET DEFAULT '+91 90000 00000',
ALTER COLUMN "email" SET DEFAULT 'contact@example.com',
ALTER COLUMN "address" SET DEFAULT E'123 Sample Street, Suite 100\nSample City, 000000',
ALTER COLUMN "whatsappUrl" SET DEFAULT 'https://wa.me/919000000000';

-- AlterTable
ALTER TABLE "FirmProfile"
ALTER COLUMN "founderName" SET DEFAULT 'Sample Founder',
ALTER COLUMN "founderTitle" SET DEFAULT 'Founder of Radhe',
ALTER COLUMN "founderExperience" SET DEFAULT 'Real Estate Advisory',
ALTER COLUMN "companyDescription" SET DEFAULT 'Radhe is a real-estate discovery and advisory platform showcasing residential developments.';
