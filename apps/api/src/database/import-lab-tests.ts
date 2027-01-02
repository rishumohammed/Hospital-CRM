import 'dotenv/config';
import { prisma } from './client';

interface LabTestSeedItem {
  name: string;
  price: number;
  category: 'blood_test' | 'scan' | 'x_ray' | 'urine' | 'other';
  parentName?: string;
  sortOrder?: number;
  sacCode?: string;
  gstRate?: number;
}

const LAB_TESTS: LabTestSeedItem[] = [
  { name: 'HBA1C', price: 500, category: 'blood_test' },
  { name: 'VITAMIN B 12', price: 1400, category: 'blood_test' },
  { name: 'CRP', price: 400, category: 'blood_test' },
  { name: 'SODIUM', price: 200, category: 'blood_test' },
  { name: 'POTASSIUM', price: 200, category: 'blood_test' },
  { name: 'IGE', price: 800, category: 'blood_test' },

  // RFT & sub-tests
  { name: 'RFT', price: 400, category: 'blood_test' },
  { name: 'UREA', price: 100, category: 'blood_test', parentName: 'RFT', sortOrder: 1 },
  { name: 'CREATININE', price: 100, category: 'blood_test', parentName: 'RFT', sortOrder: 2 },
  { name: 'URIC ACID', price: 50, category: 'blood_test', parentName: 'RFT', sortOrder: 3 },

  // LFT & sub-tests
  { name: 'LFT', price: 400, category: 'blood_test' },
  { name: 'TOTAL BILIRUBIN', price: 50, category: 'blood_test', parentName: 'LFT', sortOrder: 1 },
  { name: 'DIRECT BILIRUBIN', price: 0, category: 'blood_test', parentName: 'LFT', sortOrder: 2 },
  { name: 'INDIRECT BILIRUBIN', price: 0, category: 'blood_test', parentName: 'LFT', sortOrder: 3 },
  { name: 'SGOT', price: 100, category: 'blood_test', parentName: 'LFT', sortOrder: 4 },
  { name: 'SGPT', price: 100, category: 'blood_test', parentName: 'LFT', sortOrder: 5 },
  { name: 'ALKALINE PHOSPHATASE', price: 50, category: 'blood_test', parentName: 'LFT', sortOrder: 6 },
  { name: 'ALBUMIN', price: 50, category: 'blood_test', parentName: 'LFT', sortOrder: 7 },
  { name: 'TOTAL PROTEIN', price: 50, category: 'blood_test', parentName: 'LFT', sortOrder: 8 },
  { name: 'GLOBULIN', price: 0, category: 'blood_test', parentName: 'LFT', sortOrder: 9 },
  { name: 'A/G RATIO', price: 0, category: 'blood_test', parentName: 'LFT', sortOrder: 10 },

  // LIPID PROFILE & sub-tests
  { name: 'LIPID PROFILE', price: 400, category: 'blood_test' },
  { name: 'TOTAL CHOLESTEROL', price: 90, category: 'blood_test', parentName: 'LIPID PROFILE', sortOrder: 1 },
  { name: 'TRIGLYCERIDE', price: 100, category: 'blood_test', parentName: 'LIPID PROFILE', sortOrder: 2 },
  { name: 'HDL', price: 100, category: 'blood_test', parentName: 'LIPID PROFILE', sortOrder: 3 },
  { name: 'LDL', price: 50, category: 'blood_test', parentName: 'LIPID PROFILE', sortOrder: 4 },
  { name: 'VLDL', price: 50, category: 'blood_test', parentName: 'LIPID PROFILE', sortOrder: 5 },

  { name: 'RH GROUPING', price: 100, category: 'blood_test' },
  { name: 'COMPLETE BLOOD COUNT', price: 300, category: 'blood_test' },
  { name: 'URINE ROUTINE EXAMINATION', price: 150, category: 'urine' },
  { name: 'PSA', price: 600, category: 'blood_test' },
  { name: 'ASO', price: 800, category: 'blood_test' },
  { name: 'FSH', price: 500, category: 'blood_test' },
  { name: 'LEPTOSPIRA IGE IGM', price: 600, category: 'blood_test' },
  { name: 'COVID ANTIGEN', price: 600, category: 'blood_test' },
  { name: 'RA FACTOR', price: 450, category: 'blood_test' },
  { name: 'HCV', price: 500, category: 'blood_test' },
  { name: 'CALCIUM', price: 200, category: 'blood_test' },
  { name: 'FBS', price: 30, category: 'blood_test' },
  { name: 'PPBS', price: 30, category: 'blood_test' },
  { name: 'RBS', price: 30, category: 'blood_test' },
  { name: 'HIV', price: 250, category: 'blood_test' },
  { name: 'PROBNP', price: 2500, category: 'blood_test' },
  { name: 'TESTOSTERONE', price: 500, category: 'blood_test' },
  { name: 'TROP I', price: 900, category: 'blood_test' },
  { name: 'D-DIMER', price: 1200, category: 'blood_test' },
  { name: 'FREE T3', price: 300, category: 'blood_test' },
  { name: 'FREE T4', price: 300, category: 'blood_test' },
  { name: 'MALARIA', price: 900, category: 'blood_test' },
  { name: 'SYPHILIS', price: 150, category: 'blood_test' },
  { name: 'HBSAG', price: 200, category: 'blood_test' },
  { name: 'DENGUE', price: 200, category: 'blood_test' },
  { name: 'AFP', price: 500, category: 'blood_test' },
  { name: 'BETA HCG', price: 500, category: 'blood_test' },
  { name: 'BT', price: 80, category: 'blood_test' },
  { name: 'CT', price: 80, category: 'blood_test' },
  { name: 'UPT', price: 100, category: 'urine' },

  // CBC & sub-tests
  { name: 'CBC', price: 300, category: 'blood_test' },
  { name: 'HB', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 1 },
  { name: 'TC', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 2 },
  { name: 'DC', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 3 },
  { name: 'NEUTROPHIL', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 4 },
  { name: 'LYMPHOCYTE', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 5 },
  { name: 'EOSINOPHIL', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 6 },
  { name: 'PLATELETS', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 7 },
  { name: 'PCV', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 8 },
  { name: 'RBC', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 9 },
  { name: 'MCV', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 10 },
  { name: 'MCH', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 11 },
  { name: 'MCHC', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 12 },
  { name: 'ESR', price: 0, category: 'blood_test', parentName: 'CBC', sortOrder: 13 },

  // Urine Routine Examination sub-tests (row 40 in sheet)
  { name: 'URINE ALBUMIN', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 1 },
  { name: 'URINE SUGAR', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 2 },
  { name: 'PUS CELLS', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 3 },
  { name: 'EPITHELIAL CELLS', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 4 },
  { name: 'RBC CELLS', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 5 },
  { name: 'CAST', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 6 },
  { name: 'PUS CAST', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 7 },
  { name: 'EPITHELIAL CAST', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 8 },
  { name: 'BACTERIA', price: 0, category: 'urine', parentName: 'URINE ROUTINE EXAMINATION', sortOrder: 9 },
];

async function main() {
  const dryRun = process.argv.slice(2).includes('--dry-run');
  console.log(`==> Lab Tests Catalog Import (${LAB_TESTS.length} items) [${dryRun ? 'DRY RUN' : 'LIVE'}]`);

  let created = 0;
  let updated = 0;
  const parentIdMap = new Map<string, number>();

  for (const item of LAB_TESTS) {
    const sacCode = item.sacCode ?? '999312';
    const gstRate = item.gstRate ?? 0;
    const parentId = item.parentName ? (parentIdMap.get(item.parentName) ?? null) : null;
    const sortOrder = item.sortOrder ?? 0;

    const existing = await prisma.labTest.findUnique({
      where: { name: item.name },
      select: { id: true, price: true },
    });

    if (dryRun) {
      if (existing) {
        parentIdMap.set(item.name, existing.id);
        console.log(`[UPDATE] ${item.name} -> ₹${item.price} (${item.category})${item.parentName ? ` [under ${item.parentName}]` : ''}`);
        updated++;
      } else {
        console.log(`[CREATE] ${item.name} -> ₹${item.price} (${item.category})${item.parentName ? ` [under ${item.parentName}]` : ''}`);
        created++;
      }
      continue;
    }

    const saved = await prisma.labTest.upsert({
      where: { name: item.name },
      create: {
        name: item.name,
        category: item.category,
        parentId,
        sortOrder,
        sacCode,
        gstRate,
        price: item.price,
        isActive: true,
      },
      update: {
        category: item.category,
        ...(parentId !== null ? { parentId, sortOrder } : {}),
        sacCode,
        gstRate,
        price: item.price,
        isActive: true,
      },
    });
    parentIdMap.set(item.name, saved.id);

    if (parentId !== null) {
      await prisma.labTestPanelItem.upsert({
        where: { parentId_childId: { parentId, childId: saved.id } },
        update: { sortOrder },
        create: { parentId, childId: saved.id, sortOrder },
      });
    }

    if (existing) {
      updated++;
    } else {
      created++;
    }
  }

  console.log(`✓ Done. Created: ${created}, Updated: ${updated}, Total processed: ${LAB_TESTS.length}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

