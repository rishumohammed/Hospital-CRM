import { describe, it, expect } from 'vitest';
import { calculateLineGst, summarizeDocumentGst, isValidGstin, isInterStateSupply, amountInWords } from './gst';

describe('GST Calculation Engine', () => {
  it('calculates intra-state GST-inclusive 12% split into CGST + SGST', () => {
    const res = calculateLineGst({
      unitPrice: 112,
      quantity: 1,
      gstRate: 12,
      taxInclusive: true,
      isInterState: false,
    });
    expect(res.taxableAmount).toBe(100);
    expect(res.totalTax).toBe(12);
    expect(res.cgstAmount).toBe(6);
    expect(res.sgstAmount).toBe(6);
    expect(res.igstAmount).toBe(0);
    expect(res.lineTotal).toBe(112);
  });

  it('calculates inter-state GST-exclusive 18% as IGST', () => {
    const res = calculateLineGst({
      unitPrice: 500,
      quantity: 2,
      discount: 100,
      gstRate: 18,
      taxInclusive: false,
      isInterState: true,
    });
    expect(res.taxableAmount).toBe(900);
    expect(res.totalTax).toBe(162);
    expect(res.igstAmount).toBe(162);
    expect(res.cgstAmount).toBe(0);
    expect(res.sgstAmount).toBe(0);
    expect(res.lineTotal).toBe(1062);
  });

  it('handles 0% GST exempt items cleanly', () => {
    const res = calculateLineGst({
      unitPrice: 250,
      quantity: 2,
      gstRate: 0,
      taxInclusive: true,
      isInterState: false,
    });
    expect(res.taxableAmount).toBe(500);
    expect(res.totalTax).toBe(0);
    expect(res.lineTotal).toBe(500);
  });

  it('validates Indian GSTIN format and detects inter-state supply', () => {
    expect(isValidGstin('32AABCU9603R1ZM')).toBe(true);
    expect(isValidGstin('INVALID123')).toBe(false);
    expect(isInterStateSupply('Kerala', 'Karnataka')).toBe(true);
    expect(isInterStateSupply('Kerala', 'Kerala')).toBe(false);
    expect(isInterStateSupply('Kerala', null, '29AABCU9603R1ZM', '32')).toBe(true);
  });

  it('summarizes multiple lines with shipping charge', () => {
    const l1 = calculateLineGst({ unitPrice: 105, quantity: 1, gstRate: 5, taxInclusive: true, isInterState: false });
    const l2 = calculateLineGst({ unitPrice: 100, quantity: 1, gstRate: 18, taxInclusive: false, isInterState: false });
    const sum = summarizeDocumentGst([l1, l2], 50);
    expect(sum.taxableAmount).toBe(200);
    expect(sum.totalTax).toBe(23);
    expect(sum.grandTotal).toBe(273);
  });

  it('converts INR amounts to Indian numbering words', () => {
    expect(amountInWords(6150)).toBe('Rupees Six Thousand One Hundred Fifty Only');
    expect(amountInWords(125430.5)).toBe('Rupees One Lakh Twenty Five Thousand Four Hundred Thirty and Fifty Paise Only');
  });
});

