-- Rename enum values
ALTER TYPE "MediaContext" RENAME VALUE 'DEVELOPER' TO 'AREA';
ALTER TYPE "MediaCategory" RENAME VALUE 'DEVELOPER_BANNER' TO 'AREA_BANNER';
ALTER TYPE "MediaCategory" RENAME VALUE 'DEVELOPER_HERO' TO 'AREA_HERO';

-- Rename Developer table and constraints/indexes to Area
ALTER TABLE "Developer" RENAME TO "Area";
ALTER TABLE "Area" RENAME CONSTRAINT "Developer_pkey" TO "Area_pkey";
ALTER INDEX "Developer_slug_key" RENAME TO "Area_slug_key";

-- Rename Project.developerId -> Project.areaId
ALTER TABLE "Project" RENAME COLUMN "developerId" TO "areaId";
ALTER TABLE "Project" RENAME CONSTRAINT "Project_developerId_fkey" TO "Project_areaId_fkey";
ALTER INDEX "Project_developerId_idx" RENAME TO "Project_areaId_idx";
ALTER INDEX "Project_developerId_slug_key" RENAME TO "Project_areaId_slug_key";

-- Rename Media.developerId -> Media.areaId
ALTER TABLE "Media" RENAME COLUMN "developerId" TO "areaId";
ALTER TABLE "Media" RENAME CONSTRAINT "Media_developerId_fkey" TO "Media_areaId_fkey";
ALTER INDEX "Media_developerId_idx" RENAME TO "Media_areaId_idx";

-- Rename Lead.developerId -> Lead.areaId
ALTER TABLE "Lead" RENAME COLUMN "developerId" TO "areaId";
ALTER TABLE "Lead" RENAME CONSTRAINT "Lead_developerId_fkey" TO "Lead_areaId_fkey";
ALTER INDEX "Lead_developerId_idx" RENAME TO "Lead_areaId_idx";
