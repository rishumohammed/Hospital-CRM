import { FastifyPluginAsync } from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import {
  createProductSchema,
  updateProductSchema,
  approveProductSchema,
  updateProductStockSchema,
  bulkStockUpdateSchema,
  Permissions,
} from '@hospital-crm/shared';
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  approveProduct,
  updateProductStock,
  bulkStockUpdate,
  archiveProduct,
  restoreProduct,
  getProductPriceHistory,
  getProductStockHistory,
  listProductBatches,
  addProductBatch,
  updateProductBatch,
  listStorefrontProducts,
  getStorefrontProduct,
} from './product.service';
import { previewProductImport, commitProductImport } from './product-import.service';
import { authenticate, requirePermission } from '../auth/auth.middleware';

export const productRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    const isManagingDirector = (user: any) =>
      ['owner', 'admin', 'super_admin', 'managing_director'].includes((user?.roleCode || '').toLowerCase());

    // 1. Import Preview (must come before /:id) — Managing Director only
    authGroup.post(
      '/products/import/preview',
      { preHandler: [requirePermission(Permissions.PRODUCT_IMPORT, 'product')] },
      async (req, reply) => {
        if (!isManagingDirector(req.user)) {
          return reply.status(403).send({
            error: { code: 'FORBIDDEN', message: 'Bulk product import is restricted to Managing Director accounts.' },
          });
        }
        const body = req.body as any;
        const csvData = body.csv || body.rows || body;
        const result = await previewProductImport(csvData);
        return reply.send(result);
      }
    );

    // 2. Import Commit (must come before /:id) — Managing Director only
    authGroup.post(
      '/products/import/commit',
      { preHandler: [requirePermission(Permissions.PRODUCT_IMPORT, 'product')] },
      async (req, reply) => {
        if (!isManagingDirector(req.user)) {
          return reply.status(403).send({
            error: { code: 'FORBIDDEN', message: 'Bulk product import is restricted to Managing Director accounts.' },
          });
        }
        const body = req.body as any;
        const rows = body.rows || body.previewRows || body;
        const result = await commitProductImport(
          rows,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 3. List Products
    authGroup.get(
      '/products',
      { preHandler: [requirePermission([Permissions.PRODUCT_VIEW, Permissions.PHARMACY_VIEW, Permissions.CASE_EDIT], 'product')] },
      async (req, reply) => {
        const query = req.query as any;
        const params = {
          search: query.search,
          categoryId: query.categoryId ? parseInt(query.categoryId, 10) : undefined,
          stockStatus: query.stockStatus,
          status: query.status,
          prescriptionRequired: query.prescriptionRequired !== undefined ? query.prescriptionRequired === 'true' : undefined,
          sellOnline: query.sellOnline !== undefined && query.sellOnline !== '' ? query.sellOnline === 'true' : undefined,
          minPrice: query.minPrice ? parseFloat(query.minPrice) : undefined,
          maxPrice: query.maxPrice ? parseFloat(query.maxPrice) : undefined,
          campaignId: query.campaignId ? parseInt(query.campaignId, 10) : undefined,
          page: query.page ? parseInt(query.page, 10) : 1,
          pageSize: query.pageSize ? parseInt(query.pageSize, 10) : 20,
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        };

        const result = await listProducts(params, req.user!);
        return reply.send(result);
      }
    );

    // 4. Bulk Stock Update (must come before /:id)
    authGroup.post(
      '/products/bulk-stock',
      { preHandler: [requirePermission(Permissions.PRODUCT_STOCK_UPDATE, 'product')] },
      async (req, reply) => {
        const parseResult = bulkStockUpdateSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid bulk stock payload',
              details: parseResult.error.format(),
            },
          });
        }

        const productIds = parseResult.data.productIds ?? parseResult.data.product_ids!;
        const stockStatus = parseResult.data.stockStatus ?? parseResult.data.stock_status!;
        const note = parseResult.data.note;

        const result = await bulkStockUpdate(
          productIds,
          stockStatus,
          note,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 3. Create Product
    authGroup.post(
      '/products',
      { preHandler: [requirePermission(Permissions.PRODUCT_CREATE, 'product')] },
      async (req, reply) => {
        const parseResult = createProductSchema.safeParse(req.body);
        if (!parseResult.success) {
          const firstIssue = parseResult.error.errors[0];
          const errorMsg = firstIssue ? `${firstIssue.path.join('.') || 'field'}: ${firstIssue.message}` : 'Invalid product payload';
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: errorMsg,
              details: parseResult.error.format(),
            },
          });
        }

        const product = await createProduct(
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(product);
      }
    );

    // 4. Get Product Details by ID
    authGroup.get(
      '/products/:id',
      { preHandler: [requirePermission(Permissions.PRODUCT_VIEW, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const product = await getProductById(productId, req.user!);
        return reply.send(product);
      }
    );

    // 5. Update Product (supports both PATCH and PUT)
    const updateProductHandler = async (req: any, reply: any) => {
      const { id } = req.params as { id: string };
      const productId = parseInt(id, 10);
      if (isNaN(productId)) {
        return reply.status(400).send({
          error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
        });
      }

      const parseResult = updateProductSchema.safeParse(req.body);
      if (!parseResult.success) {
        const firstIssue = parseResult.error.errors[0];
        const errorMsg = firstIssue ? `${firstIssue.path.join('.') || 'field'}: ${firstIssue.message}` : 'Invalid product update payload';
        return reply.status(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: errorMsg,
            details: parseResult.error.format(),
          },
        });
      }

      const updated = await updateProduct(
        productId,
        parseResult.data,
        req.user!,
        req.ip,
        req.headers['user-agent']
      );
      return reply.send(updated);
    };

    authGroup.patch(
      '/products/:id',
      { preHandler: [requirePermission(Permissions.PRODUCT_EDIT, 'product')] },
      updateProductHandler
    );

    authGroup.put(
      '/products/:id',
      { preHandler: [requirePermission(Permissions.PRODUCT_EDIT, 'product')] },
      updateProductHandler
    );

    // 6. Approve Product
    authGroup.post(
      '/products/:id/approve',
      { preHandler: [requirePermission(Permissions.PRODUCT_APPROVE, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const parseResult = approveProductSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid approval payload',
              details: parseResult.error.format(),
            },
          });
        }

        const confirmation =
          parseResult.data.confirmation ??
          parseResult.data.confirmApprovedWording ??
          parseResult.data.confirm_approved_wording ??
          false;

        const approved = await approveProduct(
          productId,
          confirmation,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(approved);
      }
    );

    // 7. Stock update for single product
    authGroup.patch(
      '/products/:id/stock',
      { preHandler: [requirePermission(Permissions.PRODUCT_STOCK_UPDATE, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const parseResult = updateProductStockSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid stock update payload',
              details: parseResult.error.format(),
            },
          });
        }

        const stockStatus = parseResult.data.stockStatus ?? parseResult.data.stock_status;
        const updated = await updateProductStock(
          productId,
          stockStatus,
          parseResult.data.note,
          req.user!,
          req.ip,
          req.headers['user-agent'],
          parseResult.data.stockQuantity,
          parseResult.data.lowStockThreshold
        );
        return reply.send(updated);
      }
    );

    // 8. Archive Product
    authGroup.post(
      '/products/:id/archive',
      { preHandler: [requirePermission(Permissions.PRODUCT_ARCHIVE, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const { force } = (req.body as { force?: boolean }) || {};
        const archived = await archiveProduct(
          productId,
          force === true,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(archived);
      }
    );

    // 9. Restore Product
    authGroup.post(
      '/products/:id/restore',
      { preHandler: [requirePermission(Permissions.PRODUCT_ARCHIVE, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const restored = await restoreProduct(
          productId,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(restored);
      }
    );

    // 10. Price History
    authGroup.get(
      '/products/:id/price-history',
      { preHandler: [requirePermission(Permissions.PRODUCT_VIEW, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const history = await getProductPriceHistory(productId);
        return reply.send(history);
      }
    );

    // 11. Stock History
    authGroup.get(
      '/products/:id/stock-history',
      { preHandler: [requirePermission(Permissions.PRODUCT_VIEW, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const productId = parseInt(id, 10);
        if (isNaN(productId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Product ID must be an integer' },
          });
        }

        const history = await getProductStockHistory(productId);
        return reply.send(history);
      }
    );

    // 12. Upload Product Image (returns relative API URL for preview & saving)
    authGroup.post(
      '/products/upload-image',
      { preHandler: [requirePermission(Permissions.PRODUCT_VIEW, 'product')] },
      async (req, reply) => {
        const userPerms = req.user?.permissions || {};
        if (!userPerms[Permissions.PRODUCT_CREATE] && !userPerms[Permissions.PRODUCT_EDIT]) {
          return reply.status(403).send({
            error: { code: 'FORBIDDEN', message: 'Missing product.create or product.edit permission' },
          });
        }

        const data = await req.file();
        if (!data) {
          return reply.status(400).send({
            error: { code: 'NO_FILE', message: 'No image file provided' },
          });
        }

        const allowedMimeToExt: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/jpg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
          'image/gif': '.gif',
        };
        const ext = allowedMimeToExt[data.mimetype];
        if (!ext) {
          data.file.resume();
          return reply.status(400).send({
            error: { code: 'INVALID_FILE_TYPE', message: 'Only JPG, PNG, WEBP, and GIF images are allowed' },
          });
        }

        const uploadDir = path.resolve(process.cwd(), 'uploads', 'products');
        await fs.promises.mkdir(uploadDir, { recursive: true });

        const filename = `prod_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
        const destPath = path.join(uploadDir, filename);

        await pipeline(data.file, fs.createWriteStream(destPath));

        return reply.status(201).send({
          filename,
          url: `/api/v1/products/images/${filename}`,
        });
      }
    );

    // Batches (Supplier, Batch No, Mfg/Expiry Dates, Qty)
    authGroup.get(
      '/products/:id/batches',
      { preHandler: [requirePermission(Permissions.PRODUCT_VIEW, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const batches = await listProductBatches(parseInt(id, 10));
        return reply.send(batches);
      }
    );

    authGroup.post(
      '/products/:id/batches',
      { preHandler: [requirePermission(Permissions.PRODUCT_STOCK_UPDATE, 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const batch = await addProductBatch(parseInt(id, 10), req.body as any, req.user!);
        return reply.status(201).send(batch);
      }
    );

    authGroup.patch(
      '/products/:id/batches/:batchId',
      { preHandler: [requirePermission(Permissions.PRODUCT_STOCK_UPDATE, 'product')] },
      async (req, reply) => {
        const { id, batchId } = req.params as { id: string; batchId: string };
        const batch = await updateProductBatch(parseInt(id, 10), parseInt(batchId, 10), req.body as any, req.user!);
        return reply.send(batch);
      }
    );
  });

  // Public Product Image Serving (safe basename lookup)
  fastify.get('/products/images/:filename', async (req, reply) => {
    const { filename } = req.params as { filename: string };
    const safeName = path.basename(filename);
    if (!safeName || safeName !== filename) {
      return reply.status(400).send({ error: { code: 'INVALID_FILENAME', message: 'Invalid filename' } });
    }

    const filePath = path.resolve(process.cwd(), 'uploads', 'products', safeName);
    if (!fs.existsSync(filePath)) {
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Image not found' } });
    }

    const ext = path.extname(safeName).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    };
    reply.header('Content-Type', mimeMap[ext] || 'application/octet-stream');
    reply.header('Cache-Control', 'public, max-age=86400');
    return reply.send(fs.createReadStream(filePath));
  });

  // Public Storefront Endpoints (for website integration — strictly sellOnline: true)
  fastify.get('/storefront/products', async (req, reply) => {
    const query = req.query as { categorySlug?: string; search?: string };
    const products = await listStorefrontProducts({
      categorySlug: query.categorySlug,
      search: query.search,
    });
    return reply.send({ data: products });
  });

  fastify.get('/storefront/products/:slugOrId', async (req, reply) => {
    const { slugOrId } = req.params as { slugOrId: string };
    const product = await getStorefrontProduct(slugOrId);
    return reply.send(product);
  });
};
