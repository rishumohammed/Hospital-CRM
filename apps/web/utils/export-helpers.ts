/**
 * Utility functions for exporting tabular datasets to CSV and triggering clean print views.
 */

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const sanitize = (val: any): string => {
    if (val === null || val === undefined) return '';
    const str = String(val).trim();
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(sanitize).join(',');
  const rowLines = rows.map((r) => r.map(sanitize).join(','));
  const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printCurrentReport() {
  window.print();
}

/**
 * Standard date range preset helper (IST boundaries)
 */
export function getDateRangePresets() {
  const now = new Date();

  const toYMD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Today
  const todayStr = toYMD(now);

  // Yesterday
  const yest = new Date(now);
  yest.setDate(yest.getDate() - 1);
  const yestStr = toYMD(yest);

  // Last 7 Days
  const d7 = new Date(now);
  d7.setDate(d7.getDate() - 6);
  const d7Str = toYMD(d7);

  // This Month
  const thisMonthStart = toYMD(new Date(now.getFullYear(), now.getMonth(), 1));

  // Last Month
  const lastMonthStart = toYMD(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const lastMonthEnd = toYMD(new Date(now.getFullYear(), now.getMonth(), 0));

  // Indian Financial Year (April 1 - March 31)
  const fyStartYear = getCurrentFyStartYear(now);
  const thisFy = getFinancialYearRange(fyStartYear);
  const lastFy = getFinancialYearRange(fyStartYear - 1);

  // Current FY Quarter (Q1: Apr-Jun, Q2: Jul-Sep, Q3: Oct-Dec, Q4: Jan-Mar)
  const m = now.getMonth();
  const qStartMonth = m >= 3 ? Math.floor((m - 3) / 3) * 3 + 3 : 0;
  const qStartYear = now.getFullYear();
  const qStart = toYMD(new Date(qStartYear, qStartMonth, 1));
  const qEnd = toYMD(new Date(qStartYear, qStartMonth + 3, 0));

  return {
    today: { start: todayStr, end: todayStr, label: 'Today' },
    yesterday: { start: yestStr, end: yestStr, label: 'Yesterday' },
    '7d': { start: d7Str, end: todayStr, label: 'Last 7 Days' },
    this_month: { start: thisMonthStart, end: todayStr, label: 'This Month' },
    last_month: { start: lastMonthStart, end: lastMonthEnd, label: 'Last Month' },
    this_fy_quarter: { start: qStart, end: qEnd, label: 'This Quarter' },
    this_fy: { start: thisFy.start, end: thisFy.end, label: thisFy.label },
    last_fy: { start: lastFy.start, end: lastFy.end, label: lastFy.label },
  };
}

export function getCurrentFyStartYear(date: Date = new Date(), startMonth = 4): number {
  const m = date.getMonth() + 1; // 1 = Jan .. 12 = Dec
  return m >= startMonth ? date.getFullYear() : date.getFullYear() - 1;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getFinancialYearRange(startYear: number, startMonth = 4) {
  const sm = Math.min(12, Math.max(1, Number(startMonth) || 4));
  const endMonth = sm === 1 ? 12 : sm - 1;
  const endYear = sm === 1 ? startYear : startYear + 1;
  const lastDay = new Date(endYear, endMonth, 0).getDate();
  const startMonthStr = String(sm).padStart(2, '0');
  const endMonthStr = String(endMonth).padStart(2, '0');
  const shortNext = String(endYear).slice(-2);
  const label =
    sm === 1
      ? `FY ${startYear} (Jan–Dec)`
      : `FY ${startYear}-${shortNext} (${MONTH_SHORT[sm - 1]}–${MONTH_SHORT[endMonth - 1]})`;
  return {
    startYear,
    label,
    start: `${startYear}-${startMonthStr}-01`,
    end: `${endYear}-${endMonthStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function getFinancialYearOptions(count = 5, refDate: Date = new Date(), startMonth = 4) {
  const currentStart = getCurrentFyStartYear(refDate, startMonth);
  const options = [];
  for (let i = 0; i < count; i++) {
    options.push(getFinancialYearRange(currentStart - i, startMonth));
  }
  return options;
}

