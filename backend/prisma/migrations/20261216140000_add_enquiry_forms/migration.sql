-- CreateTable
CREATE TABLE "EnquiryForm" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnquiryForm_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN "formId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "EnquiryForm_projectId_key" ON "EnquiryForm"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "EnquiryForm_slug_key" ON "EnquiryForm"("slug");

-- CreateIndex
CREATE INDEX "EnquiryForm_isActive_idx" ON "EnquiryForm"("isActive");

-- CreateIndex
CREATE INDEX "Lead_formId_idx" ON "Lead"("formId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_formId_fkey" FOREIGN KEY ("formId") REFERENCES "EnquiryForm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnquiryForm" ADD CONSTRAINT "EnquiryForm_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
