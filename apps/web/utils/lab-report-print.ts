export interface LabReportRow {
  parameter?: string;
  value?: string | number;
  unit?: string;
  referenceRange?: string;
  flag?: string;
}

export interface ParsedLabReport {
  format: string;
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
  hospitalAddress?: string | null;
  hospitalPhone?: string | null;
}

export function printProfessionalLabReport(opts: PrintLabReportOptions) {
  const logoUrl = `${window.location.origin}/logo.webp`;
  const hospitalName = opts.hospitalName || "Samad's Elements Treatment And Research Center";
  const hospitalAddress =
    opts.hospitalAddress || 'Thiruvallam Bridge, opposite fly over, subroad, Poonthura, Thiruvananthapuram, Kerala 695026';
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
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; background: #fff; padding: 12px; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 16px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img { height: 52px; width: auto; object-fit: contain; }
    .brand h1 { font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; color: #0f172a; }
    .brand p { font-size: 11px; color: #475569; margin-top: 2px; max-width: 420px; line-height: 1.35; }
    .doc-title { text-align: right; flex-shrink: 0; }
    .doc-title h2 { font-size: 15px; font-weight: 800; color: #0f766e; text-transform: uppercase; letter-spacing: 0.6px; }
    .doc-title p { font-size: 11px; color: #475569; margin-top: 3px; }
    .patient-box { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; font-size: 12px; margin-bottom: 20px; background: #f8fafc; }
    .patient-box span.lbl { font-weight: 700; color: #334155; }
    .test-heading { font-size: 14px; font-weight: 800; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 12px; }
    th { background: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; border: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.3px; }
    td { padding: 8px 10px; border: 1px solid #cbd5e1; color: #334155; }
    .impression { font-size: 12px; color: #1e293b; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 9px 12px; margin-top: 6px; }
    .plain-box { font-size: 12px; white-space: pre-wrap; font-family: monospace; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #f8fafc; }
    .signatures { display: flex; justify-content: space-between; margin-top: 56px; padding-top: 8px; font-size: 12px; font-weight: 600; color: #334155; }
    .sig-line { width: 200px; border-top: 1px solid #475569; text-align: center; padding-top: 6px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${logoUrl}" alt="Hospital Logo" onerror="this.style.display='none'" />
      <div>
        <h1>${escapeHtml(hospitalName)}</h1>
        <p>${escapeHtml(hospitalAddress)}${opts.hospitalPhone ? ` • Ph: ${escapeHtml(opts.hospitalPhone)}` : ''}</p>
      </div>
    </div>
    <div class="doc-title">
      <h2>Diagnostic Lab Report</h2>
      <p>Report Date: ${escapeHtml(reportDateStr)}</p>
    </div>
  </div>

  <div class="patient-box">
    <div><span class="lbl">Patient Name:</span> ${escapeHtml(opts.patientName || '—')}</div>
    <div><span class="lbl">UHID:</span> ${escapeHtml(opts.patientCode || '—')}</div>
    <div><span class="lbl">Age:</span> ${escapeHtml(opts.patientAge ? `${opts.patientAge} yrs` : '—')}</div>
    <div><span class="lbl">Case ID:</span> ${opts.caseId ? `#${escapeHtml(opts.caseId)}` : '—'}</div>
    <div><span class="lbl">Mobile:</span> ${escapeHtml(opts.patientPhone || '—')}</div>
    <div><span class="lbl">Prescribed By:</span> ${escapeHtml(opts.doctorName || '—')}</div>
  </div>

  <div class="test-heading">${escapeHtml(opts.testName)}</div>
  ${bodyHtml}
  ${reviewHtml}

  <div class="signatures">
    <div class="sig-line">Lab Technician</div>
    <div class="sig-line">Authorized Signatory / Doctor</div>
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

