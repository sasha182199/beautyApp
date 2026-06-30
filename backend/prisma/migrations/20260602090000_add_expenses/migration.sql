-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('MATERIALS', 'RENT', 'ADVERTISING', 'EDUCATION', 'EQUIPMENT', 'TAXES', 'OTHER');

-- CreateTable
CREATE TABLE "Expense" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "category" "ExpenseCategory" NOT NULL DEFAULT 'OTHER',
  "expenseDate" TIMESTAMP(3) NOT NULL,
  "notes" TEXT,
  "salonId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Expense_salonId_idx" ON "Expense"("salonId");

-- CreateIndex
CREATE INDEX "Expense_salonId_expenseDate_idx" ON "Expense"("salonId", "expenseDate");

-- CreateIndex
CREATE INDEX "Expense_salonId_category_idx" ON "Expense"("salonId", "category");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;
