export const GST_RATES = [0, 5, 12, 18, 28] as const;
export type GstRate = (typeof GST_RATES)[number];

export interface IndianStateOption {
  code: string;
  name: string;
}

export const INDIAN_STATES: IndianStateOption[] = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra & Nagar Haveli and Daman & Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman & Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
];

export function round2(val: number): number {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export function isValidGstin(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
}

export function normalizeStateName(state?: string | null): string {
  return (state || '').trim().toLowerCase().replace(/[^a-z]/g, '');
}

export function isInterStateSupply(
  branchState?: string | null,
  customerState?: string | null,
  customerGstin?: string | null,
  branchStateCode?: string | null
): boolean {
  if (customerGstin && isValidGstin(customerGstin) && branchStateCode) {
    return customerGstin.trim().slice(0, 2) !== branchStateCode.trim();
  }
  const b = normalizeStateName(branchState);
  const c = normalizeStateName(customerState);
  if (!b || !c) return false;
  return b !== c;
}

export interface LineGstInput {
  unitPrice: number;
  quantity: number;
  discount?: number;
  gstRate: number;
  taxInclusive: boolean;
  isInterState: boolean;
}

export interface LineGstResult {
  grossBase: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  lineTotal: number;
}

export function calculateLineGst(input: LineGstInput): LineGstResult {
  const qty = Math.max(1, Number(input.quantity) || 1);
  const unitPrice = Math.max(0, Number(input.unitPrice) || 0);
  const discount = Math.max(0, Number(input.discount) || 0);
  const rate = Math.max(0, Number(input.gstRate) || 0);

  const grossBase = round2(Math.max(0, unitPrice * qty - discount));

  if (rate === 0 || grossBase === 0) {
    return {
      grossBase,
      taxableAmount: grossBase,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      totalTax: 0,
      lineTotal: grossBase,
    };
  }

  let taxableAmount: number;
  let totalTax: number;
  let lineTotal: number;

  if (input.taxInclusive) {
    taxableAmount = round2(grossBase / (1 + rate / 100));
    totalTax = round2(grossBase - taxableAmount);
    lineTotal = grossBase;
  } else {
    taxableAmount = grossBase;
    totalTax = round2((taxableAmount * rate) / 100);
    lineTotal = round2(taxableAmount + totalTax);
  }

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (input.isInterState) {
    igstAmount = totalTax;
  } else {
    cgstAmount = round2(totalTax / 2);
    sgstAmount = round2(totalTax - cgstAmount);
  }

  return {
    grossBase,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    lineTotal,
  };
}

export interface DocumentGstSummary {
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  grandTotal: number;
}

export function summarizeDocumentGst(lines: LineGstResult[], shippingCharge = 0): DocumentGstSummary {
  const taxableAmount = round2(lines.reduce((s, l) => s + l.taxableAmount, 0));
  const cgstAmount = round2(lines.reduce((s, l) => s + l.cgstAmount, 0));
  const sgstAmount = round2(lines.reduce((s, l) => s + l.sgstAmount, 0));
  const igstAmount = round2(lines.reduce((s, l) => s + l.igstAmount, 0));
  const totalTax = round2(cgstAmount + sgstAmount + igstAmount);
  const grandTotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0) + Math.max(0, Number(shippingCharge) || 0));

  return {
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    grandTotal,
  };
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ' ' + ONES[o] : ''}`.trim();
}

function intToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const hundred = Math.floor(num / 100);
  const rest = num % 100;

  if (crore) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(twoDigitsToWords(rest));
  return parts.join(' ').trim();
}

export function amountInWords(amount: number): string {
  const clean = round2(Math.max(0, Number(amount) || 0));
  const rupees = Math.floor(clean);
  const paise = Math.round((clean - rupees) * 100);
  const rupeeWords = `Rupees ${intToIndianWords(rupees)}`;
  if (paise > 0) {
    return `${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeWords} Only`;
}

