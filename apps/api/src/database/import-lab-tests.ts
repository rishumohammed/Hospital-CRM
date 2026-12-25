import 'dotenv/config';
import { prisma } from './client';

interface LabTestSeedItem {
  name: string;
  price: number;
  category: 'blood_test' | 'scan' | 'x_ray' | 'urine' | 'other';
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
  { name: 'UREA', price: 100, category: 'blood_test' },
  { name: 'CREATININE', price: 100, category: 'blood_test' },
  { name: 'URIC ACID', price: 50, category: 'blood_test' },

  // LFT & sub-tests
  { name: 'LFT', price: 400, category: 'blood_test' },
  { name: 'TOTAL BILIRUBIN', price: 50, category: 'blood_test' },
  { name: 'DIRECT BILIRUBIN', price: 0, category: 'blood_test' },
  { name: 'INDIRECT BILIRUBIN', price: 0, category: 'blood_test' },
  { name: 'SGOT', price: 100, category: 'blood_test' },
  { name: 'SGPT', price: 100, category: 'blood_test' },
  { name: 'ALKALINE PHOSPHATASE', price: 50, category: 'blood_test' },
  { name: 'ALBUMIN', price: 50, category: 'blood_test' },
  { name: 'TOTAL PROTEIN', price: 50, category: 'blood_test' },
  { name: 'GLOBULIN', price: 0, category: 'blood_test' },
  { name: 'A/G RATIO', price: 0, category: 'blood_test' },

  // LIPID PROFILE & sub-tests
  { name: 'LIPID PROFILE', price: 400, category: 'blood_test' },
  { name: 'TOTAL CHOLESTEROL', price: 90, category: 'blood_test' },
  { name: 'TRIGLYCERIDE', price: 100, category: 'blood_test' },
  { name: 'HDL', price: 100, category: 'blood_test' },
  { name: 'LDL', price: 50, category: 'blood_test' },
  { name: 'VLDL', price: 50, category: 'blood_test' },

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
];

async function main() {
  const dryRun = process.argv.slice(2).includes('--dry-run');
  console.log(`==> Lab Tests Catalog Import (${LAB_TESTS.length} items) [${dryRun ? 'DRY RUN' : 'LIVE'}]`);

  let created = 0;
  let updated = 0;

  for (const item of LAB_TESTS) {
    const sacCode = item.sacCode ?? '999312';
    const gstRate = item.gstRate ?? 0;

    const existing = await prisma.labTest.findUnique({
      where: { name: item.name },
      select: { id: true, price: true },
    });

    if (dryRun) {
      if (existing) {
        console.log(`[UPDATE] ${item.name} -> ₹${item.price} (${item.category})`);
        updated++;
      } else {
        console.log(`[CREATE] ${item.name} -> ₹${item.price} (${item.category})`);
        created++;
      }
      continue;
    }

    await prisma.labTest.upsert({
      where: { name: item.name },
      create: {
        name: item.name,
        category: item.category,
        sacCode,
        gstRate,
        price: item.price,
        isActive: true,
      },
      update: {
        category: item.category,
        sacCode,
        gstRate,
        price: item.price,
        isActive: true,
      },
    });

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

