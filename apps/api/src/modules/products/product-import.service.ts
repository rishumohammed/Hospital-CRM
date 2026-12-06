import { prisma } from '../../database/client';
import { UserContext } from '../rbac/scope';
import { recordAuditLog } from '../audit/audit.service';
import {
  PHONE_NUMBER_PATTERN,
  ProductStatuses,
  StockStatuses,
} from '@hospital-crm/shared';
import { syncProductStockFromBatches } from './product.service';

export interface RawImportRow {
  sku?: string;
  name?: string;
  Supplier?: string;
  supplier?: string;
  supplier_name?: string;
  supplierName?: string;
  'Medicine Company'?: string;
  medicine_company?: string;
  medicineCompany?: string;
  price?: number | string;
  usage_description?: string;
  usageDescription?: string;
  category_id?: number | string;
  categoryId?: number | string;
  category_name?: string;
  short_description?: string;
  shortDescription?: string;
  pack_size?: string;
  packSize?: string;
  unit?: string;
  hsn_code?: string;
  hsnCode?: string;
  gst_rate?: number | string;
  gstRate?: number | string;
  tax_inclusive?: boolean | string;
  taxInclusive?: boolean | string;
  stock_quantity?: number | string;
  stockQuantity?: number | string;
  low_stock_threshold?: number | string;
  lowStockThreshold?: number | string;
  'Manufacture Date'?: string | number;
  manufacture_date?: string | number;
  manufactureDate?: string | number;
  'Expiry Date'?: string | number;
  expiry_date?: string | number;
  expiryDate?: string | number;
  'Batch No'?: string;
  batch_no?: string;
  batchNo?: string;
  how_to_use?: string;
  howToUse?: string;
  ingredients?: string;
  precautions?: string;
  prescription_required?: boolean | string;
  prescriptionRequired?: boolean | string;
  image_url?: string;
  imageUrl?: string;
  internal_note?: string;
  internalNote?: string;
}

function parseFlexibleDate(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'number' && !isNaN(val) && val > 20000) {
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (!s) return null;

  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (year >= 1950 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }

  const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (year >= 1950 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }

  const parsed = new Date(s);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 1950) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'category'
  );
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    const values: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let c = 0; c < rawLine.length; c++) {
      const char = rawLine[c];
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim().replace(/^["']|["']$/g, ''));
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim().replace(/^["']|["']$/g, ''));

    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = values[idx] || '';
    });
    rows.push(rowObj);
  }

  return rows;
}

export async function previewProductImport(rawInput: string | RawImportRow[]) {
  const rawRows: RawImportRow[] = typeof rawInput === 'string' ? parseCsv(rawInput) : rawInput;

  const [categories, existingProducts] = await Promise.all([
    prisma.productCategory.findMany({ where: { archivedAt: null } }),
    prisma.product.findMany({
      where: { archivedAt: null },
      select: { id: true, sku: true, name: true, price: true, status: true },
    }),
  ]);
  const defaultCategory = categories.find((c) => c.slug === 'uncategorized') || categories[0];

  const categoryMapByName = new Map<string, number>();
  const categoryMapById = new Map<number, number>();
  categories.forEach((c) => {
    categoryMapByName.set(c.name.toLowerCase().trim(), c.id);
    categoryMapById.set(c.id, c.id);
  });

  const productBySku = new Map<string, (typeof existingProducts)[number]>();
  const productByName = new Map<string, (typeof existingProducts)[number]>();
  existingProducts.forEach((p) => {
    productBySku.set(p.sku.toUpperCase().trim(), p);
    productByName.set(p.name.toLowerCase().trim(), p);
  });

  const errors: Array<{ row: number; sku?: string; field: string; message: string }> = [];
  const previewRows: any[] = [];
  const seenProductsInFile = new Set<string>();

  let createCount = 0;
  let updateCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const rowNum = i + 1;
    const rawSku = String(r.sku ?? '').trim().toUpperCase();
    const name = String(r.name ?? '').trim();
    const rawPriceVal = r.price !== undefined && r.price !== null ? String(r.price).trim() : '';

    // Skip completely empty spacer rows in Excel templates
    if (!rawSku && !name && !rawPriceVal) {
      continue;
    }

    // 1. Optional SKU validation (if provided)
    if (rawSku) {
      if (rawSku.length < 3 || rawSku.length > 40) {
        errors.push({
          row: rowNum,
          sku: rawSku,
          field: 'sku',
          message: 'SKU must be between 3 and 40 characters when provided',
        });
        continue;
      }

      if (!/^[A-Za-z0-9_-]+$/.test(rawSku)) {
        errors.push({
          row: rowNum,
          sku: rawSku,
          field: 'sku',
          message: 'SKU can only contain letters, numbers, hyphens, and underscores',
        });
        continue;
      }
    }

    // 2. Name validation
    if (!name || name.length < 2 || name.length > 150) {
      errors.push({
        row: rowNum,
        sku: rawSku,
        field: 'name',
        message: 'Name is required and must be between 2 and 150 characters',
      });
      continue;
    }

    // 3. Price validation
    const rawPrice = rawPriceVal !== '' ? parseFloat(rawPriceVal) : NaN;
    if (isNaN(rawPrice) || rawPrice < 0) {
      errors.push({
        row: rowNum,
        sku: rawSku,
        field: 'price',
        message: 'Price must be a valid number equal to or greater than zero',
      });
      continue;
    }

    // 4. Optional Usage description validation
    const usageDesc = String(r.usage_description || r.usageDescription || '').trim();
    if (usageDesc && usageDesc.length > 1000) {
      errors.push({
        row: rowNum,
        sku: rawSku,
        field: 'usage_description',
        message: 'Usage description must be 1000 characters or fewer',
      });
      continue;
    }

    if (usageDesc && PHONE_NUMBER_PATTERN.test(usageDesc)) {
      errors.push({
        row: rowNum,
        sku: rawSku,
        field: 'usage_description',
        message: 'Usage description must not contain contact numbers or personal data',
      });
      continue;
    }

    // 5. Category resolution
    let categoryId: number | null = defaultCategory ? defaultCategory.id : null;
    let categoryName = defaultCategory?.name || 'Uncategorized';
    const rawCatId = r.category_id || r.categoryId;
    const rawCatName = String(r.category_name || '').trim();
    if (rawCatId && categoryMapById.has(parseInt(String(rawCatId), 10))) {
      categoryId = parseInt(String(rawCatId), 10);
      categoryName = categories.find((c) => c.id === categoryId)?.name || categoryName;
    } else if (rawCatName) {
      const match = categoryMapByName.get(rawCatName.toLowerCase());
      if (match) {
        categoryId = match;
        categoryName = categories.find((c) => c.id === match)?.name || rawCatName;
      } else {
        categoryId = null; // Will be auto-created on commit
        categoryName = rawCatName;
      }
    }

    // 6. Match existing product in DB (by SKU if provided, else by exact name)
    const existing =
      (rawSku ? productBySku.get(rawSku) : undefined) ||
      productByName.get(name.toLowerCase());

    const productKey = existing ? `id:${existing.id}` : rawSku ? `sku:${rawSku}` : `name:${name.toLowerCase()}`;
    const isUpdate = !!existing || seenProductsInFile.has(productKey);
    if (!seenProductsInFile.has(productKey)) {
      if (existing) updateCount++;
      else createCount++;
      seenProductsInFile.add(productKey);
    }

    const shortDesc =
      String(r.short_description || r.shortDescription || '').trim() ||
      (usageDesc ? usageDesc.substring(0, 160).trim() : null);

    const rxReq =
      r.prescription_required === true ||
      r.prescriptionRequired === true ||
      String(r.prescription_required).toLowerCase() === 'true' ||
      String(r.prescriptionRequired).toLowerCase() === 'true';

    const rawStockQty = r.stock_quantity ?? r.stockQuantity;
    const stockQuantity =
      rawStockQty !== undefined && String(rawStockQty).trim() !== '' && !isNaN(Number(rawStockQty))
        ? Math.max(0, Math.floor(Number(rawStockQty)))
        : 0;

    const rawLowThreshold = r.low_stock_threshold ?? r.lowStockThreshold;
    const parsedLow =
      rawLowThreshold !== undefined && String(rawLowThreshold).trim() !== '' && /^\d+(\.\d+)?$/.test(String(rawLowThreshold).trim())
        ? Math.max(0, Math.floor(Number(rawLowThreshold)))
        : 10;

    const rawGst = r.gst_rate ?? r.gstRate;
    const gstRate =
      rawGst !== undefined && String(rawGst).trim() !== '' && !isNaN(Number(rawGst))
        ? Math.max(0, Math.min(100, Number(rawGst)))
        : 0;

    const rawTaxIncl = r.tax_inclusive ?? r.taxInclusive;
    const taxInclusive =
      rawTaxIncl === undefined || String(rawTaxIncl).trim() === ''
        ? true
        : rawTaxIncl === true || String(rawTaxIncl).toLowerCase() === 'true';

    const supplierName = String(r.Supplier || r.supplier || r.supplier_name || r.supplierName || '').trim() || null;
    const medicineCompany = String(r['Medicine Company'] || r.medicine_company || r.medicineCompany || '').trim() || null;
    const batchNo = String(r['Batch No'] || r.batch_no || r.batchNo || '').trim() || null;
    const manufactureDate = parseFlexibleDate(r['Manufacture Date'] ?? r.manufacture_date ?? r.manufactureDate);
    const expiryDate = parseFlexibleDate(r['Expiry Date'] ?? r.expiry_date ?? r.expiryDate);

    const hsnCode = String(r.hsn_code || r.hsnCode || '').trim() || null;
    const unit = String(r.unit || '').trim() || 'pcs';

    previewRows.push({
      row: rowNum,
      action: isUpdate ? 'update' : 'create',
      sku: rawSku || null,
      name,
      supplierName,
      medicineCompany,
      batchNo,
      manufactureDate,
      expiryDate,
      price: rawPrice,
      usageDescription: usageDesc,
      categoryId,
      categoryName,
      shortDescription: shortDesc,
      packSize: String(r.pack_size || r.packSize || '').trim() || null,
      unit,
      hsnCode,
      gstRate,
      taxInclusive,
      stockQuantity,
      lowStockThreshold: parsedLow,
      howToUse: String(r.how_to_use || r.howToUse || '').trim() || null,
      ingredients: String(r.ingredients || '').trim() || null,
      precautions: String(r.precautions || '').trim() || null,
      prescriptionRequired: rxReq,
      imageUrl: String(r.image_url || r.imageUrl || '').trim() || null,
      internalNote: String(r.internal_note || r.internalNote || '').trim() || null,
      existingProduct: existing
        ? {
            id: existing.id,
            name: existing.name,
            currentPrice: existing.price,
            currentStatus: existing.status,
          }
        : null,
    });
  }

  return {
    totalRows: previewRows.length + errors.length,
    validCount: previewRows.length,
    errorCount: errors.length,
    createCount,
    updateCount,
    errors,
    previewRows,
  };
}

export async function commitProductImport(
  rows: any[],
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  if (!rows || rows.length === 0) {
    const error: any = new Error('No valid rows to commit');
    error.statusCode = 400;
    throw error;
  }

  let createdCount = 0;
  let updatedCount = 0;
  let batchesCreatedCount = 0;

  await prisma.$transaction(
    async (tx) => {
      const [allCategories, allSuppliers, allProducts] = await Promise.all([
        tx.productCategory.findMany({ where: { archivedAt: null } }),
        tx.supplier.findMany({}),
        tx.product.findMany({
          where: { archivedAt: null },
          select: { id: true, sku: true, name: true, price: true, unit: true, hsnCode: true, gstRate: true, taxInclusive: true, lowStockThreshold: true, medicineCompany: true },
        }),
      ]);

      const categoryMap = new Map<string, number>();
      allCategories.forEach((c) => categoryMap.set(c.name.toLowerCase().trim(), c.id));
      let fallbackCatId = allCategories.find((c) => c.slug === 'uncategorized')?.id || allCategories[0]?.id;

      const supplierMap = new Map<string, number>();
      allSuppliers.forEach((s) => supplierMap.set(s.name.toLowerCase().trim(), s.id));

      const productBySku = new Map<string, (typeof allProducts)[number]>();
      const productByName = new Map<string, (typeof allProducts)[number]>();
      const usedSkus = new Set<string>();
      allProducts.forEach((p) => {
        productBySku.set(p.sku.toUpperCase().trim(), p);
        productByName.set(p.name.toLowerCase().trim(), p);
        usedSkus.add(p.sku.toUpperCase().trim());
      });

      let autoSkuCounter = allProducts.length + 1;
      const generateUniqueSku = () => {
        while (true) {
          const candidate = `MED-${String(autoSkuCounter).padStart(4, '0')}`;
          autoSkuCounter++;
          if (!usedSkus.has(candidate)) {
            usedSkus.add(candidate);
            return candidate;
          }
        }
      };

      const touchedProductIds = new Set<number>();

      for (const r of rows) {
        let resolvedCategoryId: number | undefined = r.categoryId ? Number(r.categoryId) : undefined;
        if (!resolvedCategoryId && r.categoryName) {
          const catKey = String(r.categoryName).toLowerCase().trim();
          resolvedCategoryId = categoryMap.get(catKey);
          if (!resolvedCategoryId) {
            const baseSlug = slugifyCategory(r.categoryName);
            const slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
            const newCat = await tx.productCategory.create({
              data: {
                name: String(r.categoryName).trim(),
                slug,
              },
            });
            resolvedCategoryId = newCat.id;
            categoryMap.set(catKey, newCat.id);
          }
        }
        if (!resolvedCategoryId) {
          if (!fallbackCatId) {
            const uncat = await tx.productCategory.create({
              data: { name: 'Uncategorized', slug: 'uncategorized' },
            });
            fallbackCatId = uncat.id;
          }
          resolvedCategoryId = fallbackCatId;
        }

        let resolvedSupplierId: number | null = null;
        if (r.supplierName && String(r.supplierName).trim()) {
          const supName = String(r.supplierName).trim();
          const supKey = supName.toLowerCase();
          resolvedSupplierId = supplierMap.get(supKey) ?? null;
          if (!resolvedSupplierId) {
            const newSup = await tx.supplier.create({
              data: { name: supName, active: true },
            });
            resolvedSupplierId = newSup.id;
            supplierMap.set(supKey, newSup.id);
          }
        }

        const rawSku = r.sku ? String(r.sku).trim().toUpperCase() : '';
        const prodName = String(r.name).trim();
        const existing =
          (rawSku ? productBySku.get(rawSku) : undefined) ||
          productByName.get(prodName.toLowerCase());

        let productId: number;
        if (existing) {
          productId = existing.id;
          const hasPriceChange = Number(existing.price) !== Number(r.price);

          await tx.product.update({
            where: { id: existing.id },
            data: {
              ...(rawSku && rawSku !== existing.sku && !usedSkus.has(rawSku) ? { sku: rawSku } : {}),
              name: prodName,
              medicineCompany: r.medicineCompany ?? existing.medicineCompany,
              price: r.price,
              usageDescription: r.usageDescription || '',
              categoryId: resolvedCategoryId,
              shortDescription: r.shortDescription,
              packSize: r.packSize,
              unit: r.unit || existing.unit || 'pcs',
              hsnCode: r.hsnCode ?? existing.hsnCode,
              gstRate: r.gstRate ?? existing.gstRate,
              taxInclusive: r.taxInclusive ?? existing.taxInclusive,
              lowStockThreshold: r.lowStockThreshold ?? existing.lowStockThreshold ?? 10,
              howToUse: r.howToUse,
              ingredients: r.ingredients,
              precautions: r.precautions,
              prescriptionRequired: r.prescriptionRequired,
              imageUrl: r.imageUrl,
              internalNote: r.internalNote,
            },
          });

          if (hasPriceChange) {
            await tx.productPriceHistory.create({
              data: {
                productId: existing.id,
                oldPrice: existing.price,
                newPrice: r.price,
                changedById: user.id,
                reason: 'Bulk import update',
              },
            });
          }
          if (!touchedProductIds.has(existing.id)) {
            updatedCount++;
          }
        } else {
          const skuToUse = rawSku || generateUniqueSku();
          const created = await tx.product.create({
            data: {
              sku: skuToUse,
              name: prodName,
              medicineCompany: r.medicineCompany || null,
              price: r.price,
              usageDescription: r.usageDescription || '',
              categoryId: resolvedCategoryId,
              shortDescription: r.shortDescription,
              packSize: r.packSize,
              unit: r.unit || 'pcs',
              hsnCode: r.hsnCode || null,
              gstRate: r.gstRate ?? 0,
              taxInclusive: r.taxInclusive ?? true,
              stockQuantity: Number(r.stockQuantity ?? 0),
              lowStockThreshold: r.lowStockThreshold ?? 10,
              howToUse: r.howToUse,
              ingredients: r.ingredients,
              precautions: r.precautions,
              prescriptionRequired: r.prescriptionRequired,
              imageUrl: r.imageUrl,
              internalNote: r.internalNote,
              status: ProductStatuses.DRAFT,
              stockStatus: Number(r.stockQuantity ?? 0) > 0 ? StockStatuses.IN_STOCK : StockStatuses.OUT_OF_STOCK,
              stockUpdatedAt: new Date(),
              stockUpdatedById: user.id,
              createdById: user.id,
            },
          });

          const cached = {
            id: created.id,
            sku: created.sku,
            name: created.name,
            price: created.price,
            unit: created.unit,
            hsnCode: created.hsnCode,
            gstRate: created.gstRate,
            taxInclusive: created.taxInclusive,
            lowStockThreshold: created.lowStockThreshold,
            medicineCompany: created.medicineCompany,
          };
          productBySku.set(created.sku.toUpperCase(), cached);
          productByName.set(created.name.toLowerCase(), cached);
          productId = created.id;
          createdCount++;
        }

        touchedProductIds.add(productId);

        const qty = Math.max(0, Math.floor(Number(r.stockQuantity ?? 0) || 0));
        const hasBatchInfo = Boolean(
          resolvedSupplierId || r.batchNo || r.manufactureDate || r.expiryDate || qty > 0
        );

        if (hasBatchInfo) {
          const mfgDate = r.manufactureDate ? new Date(r.manufactureDate) : null;
          const expDate = r.expiryDate ? new Date(r.expiryDate) : null;
          const batchNo = r.batchNo ? String(r.batchNo).trim() : null;

          const existingBatch = await tx.productBatch.findFirst({
            where: {
              productId,
              supplierId: resolvedSupplierId,
              batchNo,
              expiryDate: expDate && !isNaN(expDate.getTime()) ? expDate : null,
              archivedAt: null,
            },
          });

          if (existingBatch) {
            await tx.productBatch.update({
              where: { id: existingBatch.id },
              data: {
                price: r.price,
                stockQuantity: qty,
                manufactureDate: mfgDate && !isNaN(mfgDate.getTime()) ? mfgDate : existingBatch.manufactureDate,
              },
            });
          } else {
            await tx.productBatch.create({
              data: {
                productId,
                supplierId: resolvedSupplierId,
                batchNo,
                manufactureDate: mfgDate && !isNaN(mfgDate.getTime()) ? mfgDate : null,
                expiryDate: expDate && !isNaN(expDate.getTime()) ? expDate : null,
                price: r.price,
                stockQuantity: qty,
                notes: 'Bulk import batch',
                createdById: user.id,
              },
            });
            batchesCreatedCount++;
          }
        }
      }

      for (const productId of touchedProductIds) {
        await syncProductStockFromBatches(tx, productId, user.id, 'Bulk import stock sync');
      }
    },
    { timeout: 60000, maxWait: 10000 }
  );

  await recordAuditLog({
    userId: user.id,
    action: 'PRODUCT_IMPORT_COMMITTED',
    entity: 'product',
    entityId: 0,
    after: {
      totalCommitted: rows.length,
      createdCount,
      updatedCount,
      batchesCreatedCount,
    },
    ip,
    userAgent,
  });

  return {
    success: true,
    totalCommitted: rows.length,
    createdCount,
    updatedCount,
    batchesCreatedCount,
  };
}
