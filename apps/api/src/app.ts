import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { config } from './config/index';
import { pinoRedactionPaths } from './logger/index';
import { healthRoutes } from './routes/health';
import { authRoutes } from './modules/auth/auth.routes';
import { userRoutes } from './modules/users/user.routes';
import { rbacRoutes } from './modules/rbac/rbac.routes';
import { branchRoutes } from './modules/branches/branch.routes';
import { auditRoutes } from './modules/audit/audit.routes';
import { leadRoutes } from './modules/leads/lead.routes';
import { picklistRoutes } from './modules/picklists/picklist.routes';
import { settingsRoutes } from './modules/settings/settings.routes';
import { taskRoutes } from './modules/tasks/task.routes';
import { interactionRoutes } from './modules/interactions/interaction.routes';
import { notificationRoutes } from './modules/notifications/notification.routes';
import { caseRoutes } from './modules/cases/case.routes';
import { labRoutes } from './modules/cases/lab.routes';
import { labStockRoutes } from './modules/cases/lab-stock.routes';
import { patientRoutes } from './modules/patients/patient.routes';
import { reportRoutes } from './modules/reports/report.routes';
import { escalationRoutes } from './modules/escalations/escalation.routes';
import { exportRoutes } from './modules/exports/export.routes';
import { testimonialRoutes } from './modules/testimonials/testimonial.routes';
import { treatmentRoutes } from './modules/treatment-followup/treatment.routes';
import { productCategoryRoutes } from './modules/products/product-category.routes';
import { productRoutes } from './modules/products/product.routes';
import { productRelationRoutes } from './modules/products/product-relation.routes';
import { productCampaignRoutes } from './modules/products/product-campaign.routes';
import { supplierRoutes } from './modules/products/supplier.routes';
import { purchaseRoutes } from './modules/products/purchase.routes';
import { doctorRoutes } from './modules/doctors/doctor.routes';
import { backupRoutes } from './modules/backup/backup.routes';
import { orderRoutes, shiprocketWebhookRoutes } from './modules/orders/order.routes';
import { productCustomerRoutes } from './modules/product-customers/product-customer.routes';
import { roomRoutes } from './modules/rooms/room.routes';
import { receptionRoutes } from './modules/reception/reception.routes';
import { financeRoutes } from './modules/finance/finance.routes';
import { therapyRoutes } from './modules/therapy/therapy.routes';
import { campRoutes } from './modules/camps/camp.routes';

export async function buildApp() {
  const isTest = process.env.NODE_ENV === 'test';

  const fastify = Fastify({
    logger: isTest
      ? false
      : {
          level: config.LOG_LEVEL,
          redact: {
            paths: pinoRedactionPaths,
            censor: '[REDACTED]',
          },
        },
    trustProxy: true,
  });

  // Security headers
  await fastify.register(helmet, {
    contentSecurityPolicy: false, // Allows swagger UI in development
  });

  // CORS allowlist supporting comma-separated origins, IP access, and local development
  const allowedOrigins = (config.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  await fastify.register(cors, {
    origin: (origin, cb) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        cb(null, true);
        return;
      }
      const lower = origin.toLowerCase();
      const isAllowed =
        allowedOrigins.length === 0 ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(lower) ||
        lower.startsWith('http://localhost:') ||
        lower.includes('samadselements.com') ||
        // Allow IP address origins (e.g. http://134.209.154.171)
        /^https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/.test(lower);

      if (isAllowed) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
  });

  // Signed cookie support for secure sessions
  await fastify.register(cookie, {
    secret: config.COOKIE_SECRET,
    hook: 'onRequest',
  });

  // Rate limiting to protect against brute force
  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Multipart support for backup file uploads (up to 200MB)
  await fastify.register(multipart, {
    limits: {
      fileSize: 200 * 1024 * 1024,
      files: 1,
    },
  });

  // OpenAPI / Swagger Documentation
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: 'Hospital CRM API',
        description: 'Telecalling Module API (Phase 1) - Support, Admission, and Aftercare Desks',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${config.PORT}`,
          description: 'Local development server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });

  // Consistent Error Handler: { error: { code, message, details? } }
  fastify.setErrorHandler((error: any, request, reply) => {
    fastify.log.error(
      {
        err: {
          message: error.message,
          stack: error.stack,
          statusCode: error.statusCode,
        },
        url: request.raw.url,
      },
      'Request error'
    );

    const statusCode = error.statusCode || 500;
    const code = error.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST');
    const message = statusCode >= 500 ? 'An unexpected internal error occurred' : error.message;

    return reply.status(statusCode).send({
      error: {
        code,
        message,
        details: error.validation || error.details || undefined,
      },
    });
  });

  // Register API v1 routes
  await fastify.register(healthRoutes, { prefix: '/api/v1' });
  await fastify.register(authRoutes, { prefix: '/api/v1' });
  await fastify.register(userRoutes, { prefix: '/api/v1' });
  await fastify.register(rbacRoutes, { prefix: '/api/v1' });
  await fastify.register(branchRoutes, { prefix: '/api/v1' });
  await fastify.register(auditRoutes, { prefix: '/api/v1' });
  await fastify.register(leadRoutes, { prefix: '/api/v1' });
  await fastify.register(picklistRoutes, { prefix: '/api/v1' });
  await fastify.register(settingsRoutes, { prefix: '/api/v1' });
  await fastify.register(taskRoutes, { prefix: '/api/v1/tasks' });
  await fastify.register(interactionRoutes, { prefix: '/api/v1/interactions' });
  await fastify.register(notificationRoutes, { prefix: '/api/v1/notifications' });
  await fastify.register(caseRoutes, { prefix: '/api/v1' });
  await fastify.register(labRoutes, { prefix: '/api/v1' });
  await fastify.register(labStockRoutes, { prefix: '/api/v1' });
  await fastify.register(patientRoutes, { prefix: '/api/v1' });
  await fastify.register(reportRoutes, { prefix: '/api/v1' });
  await fastify.register(escalationRoutes, { prefix: '/api/v1/escalations' });
  await fastify.register(exportRoutes, { prefix: '/api/v1' });
  await fastify.register(testimonialRoutes, { prefix: '/api/v1' });
  await fastify.register(treatmentRoutes, { prefix: '/api/v1' });
  await fastify.register(productCategoryRoutes, { prefix: '/api/v1' });
  await fastify.register(productRoutes, { prefix: '/api/v1' });
  await fastify.register(productRelationRoutes, { prefix: '/api/v1' });
  await fastify.register(productCampaignRoutes, { prefix: '/api/v1' });
  await fastify.register(supplierRoutes, { prefix: '/api/v1' });
  await fastify.register(purchaseRoutes, { prefix: '/api/v1' });
  await fastify.register(doctorRoutes, { prefix: '/api/v1' });
  await fastify.register(backupRoutes, { prefix: '/api/v1' });
  await fastify.register(orderRoutes, { prefix: '/api/v1' });
  await fastify.register(shiprocketWebhookRoutes, { prefix: '/api/v1' });
  await fastify.register(productCustomerRoutes, { prefix: '/api/v1' });
  await fastify.register(roomRoutes, { prefix: '/api/v1' });
  await fastify.register(receptionRoutes, { prefix: '/api/v1' });
  await fastify.register(financeRoutes, { prefix: '/api/v1' });
  await fastify.register(therapyRoutes, { prefix: '/api/v1' });
  await fastify.register(campRoutes, { prefix: '/api/v1' });

  return fastify;
}
