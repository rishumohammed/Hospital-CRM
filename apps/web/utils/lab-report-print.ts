export interface LabReportRow {
  parameter?: string;
  value?: string | number;
  unit?: string;
  referenceRange?: string;
  flag?: string;
}

export interface ParsedLabReport {
  format: string;
  isMultiTest?: boolean;
  tests?: Array<{ testName: string; category?: string }>;
  rows: LabReportRow[];
  impression?: string;
}

export function parseLabReportJson(raw: string | null | undefined): ParsedLabReport | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
      return parsed;
    }
  } catch {
    // Plain text
  }
  return null;
}

function escapeHtml(val: any): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface PrintLabReportOptions {
  testName: string;
  category?: string;
  clinicalNotes?: string | null;
  doctorReview?: string | null;
  reportDate?: string | Date | null;
  caseId?: number | string | null;
  patientName?: string | null;
  patientCode?: string | null;
  patientAge?: string | number | null;
  patientPhone?: string | null;
  doctorName?: string | null;
  hospitalName?: string | null;
  hospitalLegalName?: string | null;
  hospitalAddress?: string | null;
  hospitalPhone?: string | null;
  hospitalEmail?: string | null;
  hospitalGstin?: string | null;
  hospitalState?: string | null;
  hospitalStateCode?: string | null;
}

export function printProfessionalLabReport(opts: PrintLabReportOptions) {
  const logoUrl = `${window.location.origin}/logo.webp`;
  const hospitalLegalOrName = opts.hospitalLegalName || opts.hospitalName || "Samad's Elements Treatment And Research Center";
  const hospitalBranchSub =
    opts.hospitalLegalName && opts.hospitalName && opts.hospitalLegalName !== opts.hospitalName
      ? `Traditional Treatment Centre — ${opts.hospitalName}`
      : 'Traditional Treatment Centre';
  const hospitalAddress =
    opts.hospitalAddress || 'Thiruvallam Bridge, opposite fly over, subroad, Poonthura, Thiruvananthapuram, Kerala 695026';
  const hospitalPhone = opts.hospitalPhone || '+91 00000 00000';
  const hospitalEmail = opts.hospitalEmail || 'info@samadselements.com';
  const hospitalGstin = opts.hospitalGstin || 'Not Configured';
  const hospitalState = opts.hospitalState || 'Kerala';
  const hospitalStateCode = opts.hospitalStateCode || '32';
  const reportDateObj = opts.reportDate ? new Date(opts.reportDate) : new Date();
  const reportDateStr = Number.isNaN(reportDateObj.getTime())
    ? new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : reportDateObj.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

  const parsed = parseLabReportJson(opts.clinicalNotes);

  const uniqueCategories =
    parsed?.tests && parsed.tests.length > 0
      ? Array.from(
          new Set(
            parsed.tests
              .map((t) => String(t.category || '').trim())
              .filter(Boolean)
              .map((c) => c.replace('_', ' '))
          )
        )
      : [];
  const categoryDisplay =
    uniqueCategories.length > 0
      ? uniqueCategories.join(', ')
      : (opts.category || 'diagnostic').replace('_', ' ');

  let bodyHtml = '';
  if (parsed && parsed.rows.length > 0) {
    const rowsHtml = parsed.rows
      .map((r) => {
        const flag = String(r.flag || '').trim();
        const isNormal = flag.toLowerCase() === 'normal';
        const flagClass = !flag
          ? ''
          : isNormal
          ? 'color:#047857;font-weight:700;'
          : 'color:#be123c;font-weight:700;';
        return `
          <tr>
            <td style="font-weight:600;color:#0f172a;">${escapeHtml(r.parameter || 'Parameter')}</td>
            <td style="font-weight:700;color:#0f172a;">${escapeHtml(r.value ?? '—')}</td>
            <td>${escapeHtml(r.unit || '—')}</td>
            <td>${escapeHtml(r.referenceRange || '—')}</td>
            <td style="${flagClass}">${escapeHtml(flag || '—')}</td>
          </tr>`;
      })
      .join('');

    bodyHtml = `
      <table>
        <thead>
          <tr>
            <th>Test / Parameter</th>
            <th>Result</th>
            <th>Unit</th>
            <th>Reference Range</th>
            <th>Flag</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${
        parsed.impression
          ? `<div class="impression"><strong>Impression / Notes:</strong> ${escapeHtml(parsed.impression)}</div>`
          : ''
      }
    `;
  } else {
    bodyHtml = `
      <div class="plain-box">${escapeHtml(opts.clinicalNotes || 'No result details recorded.')}</div>
    `;
  }

  const reviewHtml = opts.doctorReview
    ? `<div class="impression" style="margin-top:10px;"><strong>Doctor Clinical Review:</strong> ${escapeHtml(opts.doctorReview)}</div>`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Lab Report - ${escapeHtml(opts.testName)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.4; }
    .sheet { border: 1px solid #94a3b8; background: #fff; }
    .top-strip { border-bottom: 1px solid #94a3b8; background: #f8fafc; padding: 6px 12px; display: flex; align-items: center; justify-content: space-between; }
    .top-strip .center { text-align: center; flex: 1; }
    .top-strip h2 { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; color: #0f172a; }
    .top-strip .sub { font-size: 9px; color: #64748b; }
    .header { border-bottom: 1px solid #94a3b8; padding: 12px 14px; display: flex; align-items: center; gap: 14px; background: #fff; }
    .header img { height: 48px; width: auto; max-width: 140px; object-fit: contain; flex-shrink: 0; }
    .brand-info { flex: 1; min-width: 0; }
    .brand-info h1 { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; color: #0f172a; }
    .brand-info .sub { font-size: 10px; font-weight: 600; color: #475569; margin-top: 1px; }
    .brand-info .addr { font-size: 10px; color: #334155; margin-top: 2px; }
    .brand-info .meta { font-size: 10px; color: #475569; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin-top: 2px; }
    .meta-grid { display: grid; grid-template-columns: 7fr 5fr; border-bottom: 1px solid #94a3b8; }
    .patient-col { padding: 10px 14px; border-right: 1px solid #94a3b8; }
    .patient-col .lbl-top { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 3px; }
    .patient-col .pname { font-size: 13px; font-weight: 800; color: #0f172a; }
    .patient-col .pdetail { font-size: 10px; color: #334155; margin-top: 2px; }
    .right-col { display: grid; grid-template-columns: 1fr 1fr; }
    .right-cell { padding: 6px 10px; border-bottom: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1; }
    .right-cell:nth-child(2n) { border-right: none; }
    .right-cell:nth-last-child(-n+2) { border-bottom: none; }
    .right-cell .k { font-size: 9px; text-transform: uppercase; color: #64748b; }
    .right-cell .v { font-size: 10px; font-weight: 700; color: #0f172a; margin-top: 1px; }
    .content { padding: 14px; }
    .test-heading { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px; }
    th { background: #f1f5f9; color: #334155; text-align: left; padding: 7px 9px; border: 1px solid #cbd5e1; font-size: 10px; text-transform: uppercase; letter-spacing: 0.3px; }
    td { padding: 7px 9px; border: 1px solid #cbd5e1; color: #334155; }
    .impression { font-size: 11px; color: #1e293b; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-top: 6px; }
    .plain-box { font-size: 11px; white-space: pre-wrap; font-family: monospace; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
    .signatures { display: flex; justify-content: space-between; margin-top: 48px; padding: 8px 14px 14px; font-size: 11px; font-weight: 600; color: #334155; }
    .sig-line { width: 190px; border-top: 1px solid #475569; text-align: center; padding-top: 5px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top-strip">
      <div style="width:120px;"></div>
      <div class="center">
        <h2>Diagnostic Laboratory Report</h2>
        <div class="sub">Clinical Pathology &amp; Diagnostic Services</div>
      </div>
      <div style="width:120px; text-align:right; font-size:9px; font-weight:700; color:#475569;">CONFIDENTIAL REPORT</div>
    </div>

    <div class="header">
      <img src="${logoUrl}" alt="Hospital Logo" onerror="this.style.display='none'" />
      <div class="brand-info">
        <h1>${escapeHtml(hospitalLegalOrName)}</h1>
        <div class="sub">${escapeHtml(hospitalBranchSub)}</div>
        <div class="addr">${escapeHtml(hospitalAddress)}</div>
        <div class="meta">Tel: ${escapeHtml(hospitalPhone)} &middot; Email: ${escapeHtml(hospitalEmail)}</div>
        <div class="meta"><strong>GSTIN/UIN:</strong> ${escapeHtml(hospitalGstin)} &middot; <span style="font-family:sans-serif;"><strong>State:</strong> ${escapeHtml(hospitalState)} (<strong>Code:</strong> ${escapeHtml(hospitalStateCode)})</span></div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="patient-col">
        <div class="lbl-top">Patient Details</div>
        <div class="pname">${escapeHtml(opts.patientName || '—')}</div>
        <div class="pdetail"><strong>UHID:</strong> ${escapeHtml(opts.patientCode || '—')} &middot; <strong>Age:</strong> ${escapeHtml(opts.patientAge ? `${opts.patientAge} yrs` : '—')}</div>
        <div class="pdetail"><strong>Mobile:</strong> ${escapeHtml(opts.patientPhone || '—')}</div>
      </div>
      <div class="right-col">
        <div class="right-cell">
          <div class="k">Case ID</div>
          <div class="v">${opts.caseId ? `#${escapeHtml(opts.caseId)}` : '—'}</div>
        </div>
        <div class="right-cell">
          <div class="k">Report Date</div>
          <div class="v">${escapeHtml(reportDateStr)}</div>
        </div>
        <div class="right-cell">
          <div class="k">Prescribed By</div>
          <div class="v">${escapeHtml(opts.doctorName || '—')}</div>
        </div>
        <div class="right-cell">
          <div class="k">Category</div>
          <div class="v" style="text-transform:uppercase;">${escapeHtml(categoryDisplay)}</div>
        </div>
      </div>
    </div>

    <div class="content">
      <div class="test-heading">${escapeHtml(opts.testName)}</div>
      ${bodyHtml}
      ${reviewHtml}
    </div>

    <div class="signatures">
      <div class="sig-line">Lab Technician</div>
      <div class="sig-line">Authorized Signatory / Doctor</div>
    </div>
  </div>

  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  <\/script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

