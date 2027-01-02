import { prisma } from './client';

interface LabStockImportItem {
  name: string;
  category: string;
  unit: string;
  sku: string;
  minStockLevel: number;
  unitCost: number;
  openingQty: number;
}

const LAB_STOCK_ITEMS: LabStockImportItem[] = [
  { name: 'CALCIUM (50 vial)', category: 'reagent', unit: 'vial', sku: 'RGT-001', minStockLevel: 5, unitCost: 0, openingQty: 342 },
  { name: 'BILIRUBIN TOTAL (120 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-002', minStockLevel: 5, unitCost: 0, openingQty: 240 },
  { name: 'RH BLOOD GROUPING (30 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-003', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'VITAMIN D (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-004', minStockLevel: 5, unitCost: 0, openingQty: 116 },
  { name: 'TRIGLYCERIDE (50 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-005', minStockLevel: 5, unitCost: 0, openingQty: 103 },
  { name: 'CHOLESTEROL (500 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-006', minStockLevel: 5, unitCost: 0, openingQty: 720 },
  { name: 'GLUCOSE (500 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-007', minStockLevel: 5, unitCost: 0, openingQty: 900 },
  { name: 'PROTEIN$ALBUMIN (200 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-008', minStockLevel: 5, unitCost: 0, openingQty: 300 },
  { name: 'SGPT (100 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-009', minStockLevel: 5, unitCost: 0, openingQty: 250 },
  { name: 'SGOT (100 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-010', minStockLevel: 5, unitCost: 0, openingQty: 152 },
  { name: 'CREATININE (50 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-011', minStockLevel: 5, unitCost: 0, openingQty: 100 },
  { name: 'URIC ACID (50 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-012', minStockLevel: 5, unitCost: 0, openingQty: 60 },
  { name: 'RA FACTOR (50 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-013', minStockLevel: 5, unitCost: 0, openingQty: 79 },
  { name: 'FREE T4 (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-014', minStockLevel: 5, unitCost: 0, openingQty: 23 },
  { name: 'BETA HCG (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-015', minStockLevel: 5, unitCost: 0, openingQty: 23 },
  { name: 'LETOSPIRA (10 card)', category: 'reagent', unit: 'card', sku: 'RGT-016', minStockLevel: 5, unitCost: 0, openingQty: 9 },
  { name: 'COVID ANTIGEN', category: 'reagent', unit: 'card', sku: 'RGT-017', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'UREA (100 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-018', minStockLevel: 5, unitCost: 0, openingQty: 156 },
  { name: 'ASO (50 ml)', category: 'reagent', unit: 'ml', sku: 'RGT-019', minStockLevel: 5, unitCost: 0, openingQty: 38 },
  { name: 'ALKALINE PHOSPHATE', category: 'reagent', unit: 'ml', sku: 'RGT-020', minStockLevel: 5, unitCost: 0, openingQty: 39 },
  { name: 'HCV', category: 'reagent', unit: 'card', sku: 'RGT-021', minStockLevel: 5, unitCost: 0, openingQty: 3 },
  { name: 'OZOWASH', category: 'reagent', unit: 'ml', sku: 'RGT-022', minStockLevel: 5, unitCost: 0, openingQty: 80 },
  { name: 'HBSAG', category: 'reagent', unit: 'card', sku: 'RGT-023', minStockLevel: 5, unitCost: 0, openingQty: 2 },
  { name: 'SYPHILIS', category: 'reagent', unit: 'card', sku: 'RGT-024', minStockLevel: 5, unitCost: 0, openingQty: 4 },
  { name: 'SV SET', category: 'reagent', unit: 'pcs', sku: 'RGT-025', minStockLevel: 5, unitCost: 0, openingQty: 15 },
  { name: 'MALARIA CARD (10 card)', category: 'reagent', unit: 'card', sku: 'RGT-026', minStockLevel: 5, unitCost: 0, openingQty: 9 },
  { name: 'DENGUE IGG ,IGM (10 card)', category: 'reagent', unit: 'card', sku: 'RGT-027', minStockLevel: 5, unitCost: 0, openingQty: 8 },
  { name: 'ALPHA FETO PROTEIN (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-028', minStockLevel: 5, unitCost: 0, openingQty: 19 },
  { name: 'FREE T3 (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-029', minStockLevel: 5, unitCost: 0, openingQty: 23 },
  { name: 'D DIMER', category: 'reagent', unit: 'card', sku: 'RGT-030', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'HIV (30 card)', category: 'reagent', unit: 'card', sku: 'RGT-031', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'TROP I (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-032', minStockLevel: 5, unitCost: 0, openingQty: 22 },
  { name: 'FOLICLE STIMULATIN HORMONE', category: 'reagent', unit: 'card', sku: 'RGT-033', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'PROBNP', category: 'reagent', unit: 'card', sku: 'RGT-034', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: '2ML SYRINGE', category: 'reagent', unit: 'pcs', sku: 'RGT-035', minStockLevel: 5, unitCost: 0, openingQty: 210 },
  { name: '5ML SYRINGE', category: 'reagent', unit: 'pcs', sku: 'RGT-036', minStockLevel: 5, unitCost: 0, openingQty: 268 },
  { name: 'NEEDLE (7 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-037', minStockLevel: 5, unitCost: 0, openingQty: 1.2 },
  { name: 'NEEDLE (5 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-038', minStockLevel: 5, unitCost: 0, openingQty: 0.8 },
  { name: 'BANDAGE (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-039', minStockLevel: 5, unitCost: 0, openingQty: 345 },
  { name: 'CLOT ACTIVATOR (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-040', minStockLevel: 5, unitCost: 0, openingQty: 624 },
  { name: 'EDTA (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-041', minStockLevel: 5, unitCost: 0, openingQty: 465 },
  { name: 'SODIUM FLURIDE (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-042', minStockLevel: 5, unitCost: 0, openingQty: 379 },
  { name: 'SODIUM CITRATE 3.8% (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-043', minStockLevel: 5, unitCost: 0, openingQty: 336 },
  { name: '10ML SYRINGE', category: 'reagent', unit: 'pcs', sku: 'RGT-044', minStockLevel: 5, unitCost: 0, openingQty: 44 },
  { name: 'URINE CONTAINER (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-045', minStockLevel: 5, unitCost: 0, openingQty: 211 },
  { name: '100 MICRO TIP (1000 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-046', minStockLevel: 5, unitCost: 0, openingQty: 3100 },
  { name: 'VIAL (500 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-047', minStockLevel: 5, unitCost: 0, openingQty: 500 },
  { name: '10 MICRO TIP (1000 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-048', minStockLevel: 5, unitCost: 0, openingQty: 2100 },
  { name: '1ML  TIP 1000 MICRO (1000 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-049', minStockLevel: 5, unitCost: 0, openingQty: 2500 },
  { name: 'CRP (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-050', minStockLevel: 5, unitCost: 0, openingQty: 122 },
  { name: 'T4 (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-051', minStockLevel: 5, unitCost: 0, openingQty: 42 },
  { name: 'T3 (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-052', minStockLevel: 5, unitCost: 0, openingQty: 34 },
  { name: 'VITAMIN B12 (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-053', minStockLevel: 5, unitCost: 0, openingQty: 25 },
  { name: 'TSH (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-054', minStockLevel: 5, unitCost: 0, openingQty: 31 },
  { name: 'HBA1C (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-055', minStockLevel: 5, unitCost: 0, openingQty: 74 },
  { name: 'IGE (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-056', minStockLevel: 5, unitCost: 0, openingQty: 77 },
  { name: '3ML SYRINGE (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-057', minStockLevel: 5, unitCost: 0, openingQty: 2250 },
  { name: 'COVER SLIP (50 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-058', minStockLevel: 5, unitCost: 0, openingQty: 150 },
  { name: 'URINE STRIP (50 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-059', minStockLevel: 5, unitCost: 0, openingQty: 60 },
  { name: 'ESR DISPOSSIBLE PIPPET (100 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-060', minStockLevel: 5, unitCost: 0, openingQty: 307 },
  { name: 'TESTOSTERON (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-061', minStockLevel: 5, unitCost: 0, openingQty: 17 },
  { name: 'PROSTATE SPECIFIC ANTIGEN (25 card)', category: 'reagent', unit: 'card', sku: 'RGT-062', minStockLevel: 5, unitCost: 0, openingQty: 6 },
  { name: 'SLIDE (50 pcs)', category: 'reagent', unit: 'pcs', sku: 'RGT-063', minStockLevel: 5, unitCost: 0, openingQty: 200 },
  { name: 'MICROPOROUS', category: 'reagent', unit: 'pcs', sku: 'RGT-064', minStockLevel: 5, unitCost: 0, openingQty: 5 },
  { name: 'PRINTING PAPPERS (1 pcs)', category: 'reagent', unit: 'roll', sku: 'RGT-065', minStockLevel: 5, unitCost: 0, openingQty: 7 },
  { name: 'LYSE', category: 'reagent', unit: 'bottle', sku: 'RGT-066', minStockLevel: 5, unitCost: 0, openingQty: 1 },
  { name: 'DIALUENT', category: 'reagent', unit: 'box', sku: 'RGT-067', minStockLevel: 5, unitCost: 0, openingQty: 1 },
];

async function main() {
  const branch =
    (await prisma.branch.findFirst({ where: { code: 'MAIN' } })) ||
    (await prisma.branch.findFirst({ orderBy: { id: 'asc' } }));

  if (!branch) {
    throw new Error('No branch found in database.');
  }

  console.log(`Importing ${LAB_STOCK_ITEMS.length} lab stock items into branch: ${branch.name} (ID: ${branch.id})`);

  let created = 0;
  let updated = 0;

  for (const item of LAB_STOCK_ITEMS) {
    const existing = await prisma.labStockItem.findUnique({
      where: { branchId_name: { branchId: branch.id, name: item.name } },
    });

    if (existing) {
      await prisma.labStockItem.update({
        where: { id: existing.id },
        data: {
          sku: item.sku,
          category: item.category,
          unit: item.unit,
          minStockLevel: item.minStockLevel,
          isActive: true,
        },
      });
      updated++;
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const stockItem = await tx.labStockItem.create({
        data: {
          branchId: branch.id,
          name: item.name,
          sku: item.sku,
          category: item.category,
          unit: item.unit,
          currentQty: item.openingQty,
          minStockLevel: item.minStockLevel,
          unitCost: item.unitCost,
          isActive: true,
        },
      });

      if (item.openingQty > 0) {
        const batch = await tx.labStockBatch.create({
          data: {
            stockItemId: stockItem.id,
            batchNumber: 'OPENING',
            qtyRemaining: item.openingQty,
            unitCost: item.unitCost,
          },
        });
        await tx.labStockTransaction.create({
          data: {
            stockItemId: stockItem.id,
            batchId: batch.id,
            branchId: branch.id,
            type: 'stock_in',
            quantity: item.openingQty,
            balanceAfter: item.openingQty,
            referenceType: 'manual',
            note: 'Opening stock import',
          },
        });
      }
    });

    created++;
  }

  console.log(`✓ Done. Created: ${created}, Updated existing metadata: ${updated}, Total processed: ${LAB_STOCK_ITEMS.length}`);
}

main()
  .catch((err) => {
    console.error('Lab stock import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
