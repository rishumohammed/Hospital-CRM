import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { Permissions } from '@hospital-crm/shared';
import {
  getAdmissionReport,
  getAftercareReport,
  getSupportReport,
  getLostReasonsReport,
  getSourceQualityReport,
  getTreatmentFollowupReport,
  getAdherenceReport,
  getMissedReasonsReport,
  getTelecallerPerformance,
  getProductTelecallerPerformance,
  getTeamPerformance,
  getMonthlyStatusTrend,
  getDashboardTodayStats,
} from './report.service';
import {
  getExecutiveDayBookReport,
  getDoctorConsultationsReport,
  getTelecallerAuditReport,
  getTelecallerAuditDetails,
  getTherapyAdherenceReport,
  getProductSalesLedger,
  getMarketingRoiReport,
  getReportsLandingStats,
  getTherapistPerformanceReport,
  getGstSummaryReport,
  getDailyBookingsReport,
  getCampReport,
  getFinancialYearReport,
} from './business-reports.service';
import { authenticate, requirePermission } from '../auth/auth.middleware';

export const reportRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // Support Desk Report
    authGroup.get(
      '/reports/support',
      { preHandler: [requirePermission(Permissions.REPORT_VIEW, 'report')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          startDate?: string;
          endDate?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getSupportReport(
          {
            branchId,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Dashboard Today Operations Report (IST Live Counts)
    authGroup.get(
      '/reports/dashboard-today',
      {
        preHandler: [
          requirePermission(
            [
              Permissions.REPORT_VIEW,
              Permissions.INTERACTION_CREATE,
              Permissions.LEAD_VIEW,
              Permissions.PRODUCT_LEAD_VIEW,
              Permissions.TASK_VIEW,
            ],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getDashboardTodayStats(
          { branchId },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Admission Desk Report
    authGroup.get(
      '/reports/admission',
      { preHandler: [requirePermission(Permissions.REPORT_VIEW, 'report')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          startDate?: string;
          endDate?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getAdmissionReport(
          {
            branchId,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Aftercare Desk Report
    authGroup.get(
      '/reports/aftercare',
      { preHandler: [requirePermission(Permissions.REPORT_VIEW, 'report')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          startDate?: string;
          endDate?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getAftercareReport(
          {
            branchId,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Lost Reasons Report
    authGroup.get(
      '/reports/lost-reasons',
      { preHandler: [requirePermission(Permissions.REPORT_VIEW, 'report')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          startDate?: string;
          endDate?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getLostReasonsReport(
          {
            branchId,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Source Quality Report
    authGroup.get(
      '/reports/source-quality',
      { preHandler: [requirePermission(Permissions.REPORT_VIEW, 'report')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          startDate?: string;
          endDate?: string;
        };

        const branchId = query.branchId ? parseInt(query.branchId, 10) : undefined;
        const result = await getSourceQualityReport(
          {
            branchId,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Treatment Follow-up Manager Dashboard Report
    authGroup.get(
      '/reports/treatment-followup',
      { preHandler: [requirePermission(Permissions.FOLLOWUP_REPORT, 'case')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          doctorId?: string;
          therapyId?: string;
          from?: string;
          to?: string;
        };

        const result = await getTreatmentFollowupReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            doctorId: query.doctorId ? parseInt(query.doctorId, 10) : undefined,
            therapyId: query.therapyId ? parseInt(query.therapyId, 10) : undefined,
            from: query.from,
            to: query.to,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Adherence Report
    authGroup.get(
      '/reports/adherence',
      { preHandler: [requirePermission(Permissions.FOLLOWUP_REPORT, 'case')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          doctorId?: string;
          risk?: string;
          from?: string;
          to?: string;
        };

        const result = await getAdherenceReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            doctorId: query.doctorId ? parseInt(query.doctorId, 10) : undefined,
            risk: query.risk,
            from: query.from,
            to: query.to,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Missed Reasons Report
    authGroup.get(
      '/reports/missed-reasons',
      { preHandler: [requirePermission(Permissions.FOLLOWUP_REPORT, 'case')] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          therapyId?: string;
          from?: string;
          to?: string;
        };

        const result = await getMissedReasonsReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            therapyId: query.therapyId ? parseInt(query.therapyId, 10) : undefined,
            from: query.from,
            to: query.to,
          },
          req.user!
        );

        return reply.send(result);
      }
    );

    // Product Reports (Milestone P5)
    authGroup.get(
      '/reports/product-leads',
      { preHandler: [requirePermission(Permissions.PRODUCT_REPORT_VIEW, 'report' as any)] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          campaignId?: string;
          startDate?: string;
          endDate?: string;
        };
        const { getProductLeadsReport } = await import('./product-report.service');
        const result = await getProductLeadsReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            campaignId: query.campaignId ? parseInt(query.campaignId, 10) : undefined,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    authGroup.get(
      '/reports/cross-sell',
      { preHandler: [requirePermission(Permissions.PRODUCT_REPORT_VIEW, 'report' as any)] },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
        };
        const { getCrossSellReport } = await import('./product-report.service');
        const result = await getCrossSellReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    authGroup.get(
      '/reports/product-demand',
      { preHandler: [requirePermission(Permissions.PRODUCT_REPORT_VIEW, 'report' as any)] },
      async (req, reply) => {
        const { getProductDemandReport } = await import('./product-report.service');
        const result = await getProductDemandReport({}, req.user!);
        return reply.send(result);
      }
    );

    authGroup.get(
      '/reports/catalog-health',
      { preHandler: [requirePermission(Permissions.PRODUCT_REPORT_VIEW, 'report' as any)] },
      async (req, reply) => {
        const { getCatalogHealthReport } = await import('./product-report.service');
        const result = await getCatalogHealthReport();
        return reply.send(result);
      }
    );

    // 1. Hospital Telecaller Performance
    authGroup.get(
      '/reports/telecaller-performance',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          userId?: string;
          branchId?: string;
          date?: string;
          startDate?: string;
          endDate?: string;
        };
        const result = await getTelecallerPerformance(
          {
            userId: query.userId ? parseInt(query.userId, 10) : undefined,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            date: query.date,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 2. Product Telecaller Performance
    authGroup.get(
      '/reports/product-telecaller-performance',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW, Permissions.PRODUCT_LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          userId?: string;
          branchId?: string;
          date?: string;
        };
        const result = await getProductTelecallerPerformance(
          {
            userId: query.userId ? parseInt(query.userId, 10) : undefined,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            date: query.date,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 3. Team Performance (Leaderboard)
    authGroup.get(
      '/reports/team-performance',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          date?: string;
          startDate?: string;
          endDate?: string;
        };
        const result = await getTeamPerformance(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            date: query.date,
            startDate: query.startDate,
            endDate: query.endDate,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 4. 6-Month Status Trend
    authGroup.get(
      '/reports/monthly-status-trend',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          userId?: string;
          months?: string;
        };
        const result = await getMonthlyStatusTrend(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            userId: query.userId ? parseInt(query.userId, 10) : undefined,
            months: query.months ? parseInt(query.months, 10) : 6,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // ==========================================
    // BUSINESS REPORT CENTER SUITE
    // ==========================================

    // 0. Reports Center Landing KPIs
    authGroup.get(
      '/reports/business/landing-stats',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.PRODUCT_REPORT_VIEW, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          period?: 'today' | 'this_month';
          branchId?: string;
        };
        const result = await getReportsLandingStats(
          {
            period: query.period,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 1. Executive Day-Book & MIS
    authGroup.get(
      '/reports/business/executive-mis',
      {
        preHandler: [
          requirePermission([Permissions.FINANCE_REPORT_VIEW, Permissions.REPORT_VIEW, Permissions.PRODUCT_REPORT_VIEW], 'report'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
        };
        const result = await getExecutiveDayBookReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 2. Doctor Consultations Report
    authGroup.get(
      '/reports/business/doctor-consultations',
      {
        preHandler: [
          requirePermission(Permissions.REPORT_VIEW, 'report'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          status?: string;
        };
        const result = await getDoctorConsultationsReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            status: query.status,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 3. Telecaller Calling & Conversion Audit
    authGroup.get(
      '/reports/business/telecaller-audit',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          userId?: string;
        };
        const result = await getTelecallerAuditReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            userId: query.userId ? parseInt(query.userId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 3b. Telecaller Audit Paginated Details (Clinic Leads / Product Leads / Order Fulfillment)
    authGroup.get(
      '/reports/business/telecaller-audit/details',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          userId?: string;
          section?: 'clinic' | 'product' | 'fulfillment';
          logType?: 'all' | 'new_lead' | 'follow_up';
          status?: string;
          page?: string;
          pageSize?: string;
        };
        const result = await getTelecallerAuditDetails(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            userId: query.userId ? parseInt(query.userId, 10) : undefined,
            section: query.section,
            logType: query.logType,
            status: query.status,
            page: query.page ? parseInt(query.page, 10) : 1,
            pageSize: query.pageSize ? parseInt(query.pageSize, 10) : 15,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 4. IPD & Therapy Adherence Report
    authGroup.get(
      '/reports/business/therapy-adherence',
      {
        preHandler: [
          requirePermission([Permissions.FOLLOWUP_REPORT, Permissions.REPORT_VIEW], 'case'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          branchId?: string;
          doctorId?: string;
          risk?: string;
        };
        const result = await getTherapyAdherenceReport(
          {
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            doctorId: query.doctorId ? parseInt(query.doctorId, 10) : undefined,
            risk: query.risk,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 5. Product & Pharmacy Sales Ledger
    authGroup.get(
      '/reports/business/product-sales',
      {
        preHandler: [
          requirePermission([Permissions.PRODUCT_REPORT_VIEW, Permissions.ORDER_VIEW], 'report' as any),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          status?: string;
          telecallerId?: string;
          userId?: string;
        };
        const rawUserId = query.telecallerId || query.userId;
        const result = await getProductSalesLedger(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            status: query.status,
            userId: rawUserId ? parseInt(rawUserId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 6. Marketing ROI & Source Quality Report
    authGroup.get(
      '/reports/business/marketing-roi',
      {
        preHandler: [
          requirePermission([Permissions.REPORT_VIEW, Permissions.LEAD_VIEW], 'report'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
        };
        const result = await getMarketingRoiReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 14. Therapist Performance & Productivity Audit
    authGroup.get(
      '/reports/business/therapist-performance',
      {
        preHandler: [
          requirePermission([Permissions.REPORT_VIEW, Permissions.SCHEDULE_VIEW], 'report'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          category?: 'therapy' | 'physiotherapy';
        };
        const result = await getTherapistPerformanceReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            category: query.category === 'physiotherapy' || query.category === 'therapy' ? query.category : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 15. GST Tax Summary & GSTR-1 Report
    authGroup.get(
      '/reports/business/gst-summary',
      {
        preHandler: [
          requirePermission([Permissions.FINANCE_REPORT_VIEW, Permissions.REPORT_VIEW, Permissions.PRODUCT_REPORT_VIEW], 'report'),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
        };
        const result = await getGstSummaryReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 10. Daily Bookings & Telecaller Log Report
    authGroup.get(
      '/reports/business/daily-bookings',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.INTERACTION_CREATE, Permissions.LEAD_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          startDate?: string;
          endDate?: string;
          branchId?: string;
          telecallerId?: string;
          status?: string;
        };
        const result = await getDailyBookingsReport(
          {
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            telecallerId: query.telecallerId ? parseInt(query.telecallerId, 10) : undefined,
            status: query.status,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 11. Camp & Event Attendance Report
    authGroup.get(
      '/reports/business/camps',
      {
        preHandler: [
          requirePermission(
            [Permissions.REPORT_VIEW, Permissions.LEAD_VIEW, Permissions.TASK_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          campId?: string;
          branchId?: string;
          attendanceStatus?: string;
          search?: string;
        };
        const result = await getCampReport(
          {
            campId: query.campId ? parseInt(query.campId, 10) : undefined,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
            attendanceStatus: query.attendanceStatus,
            search: query.search,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 12. Financial Year (April - March) Report
    authGroup.get(
      '/reports/business/financial-year',
      {
        preHandler: [
          requirePermission(
            [Permissions.FINANCE_REPORT_VIEW, Permissions.REPORT_VIEW, Permissions.ACCOUNTS_VIEW, Permissions.INVOICE_VIEW],
            'report'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as {
          fyStartYear?: string;
          branchId?: string;
        };
        const result = await getFinancialYearReport(
          {
            fyStartYear: query.fyStartYear ? parseInt(query.fyStartYear, 10) : undefined,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(result);
      }
    );
  });
};

