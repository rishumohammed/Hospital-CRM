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

  return {
    today: { start: todayStr, end: todayStr, label: 'Today' },
    yesterday: { start: yestStr, end: yestStr, label: 'Yesterday' },
    '7d': { start: d7Str, end: todayStr, label: 'Last 7 Days' },
    this_month: { start: thisMonthStart, end: todayStr, label: 'This Month' },
    last_month: { start: lastMonthStart, end: lastMonthEnd, label: 'Last Month' },
  };
}

