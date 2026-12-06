/**
 * Lightweight browser-native XLSX parser using DecompressionStream('deflate-raw') + DOMParser.
 * Reads the first worksheet and returns an array of header-keyed row objects.
 */

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  await writer.write(data as unknown as BufferSource);
  await writer.close();
  const res = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(res);
}

async function extractZipEntries(buffer: ArrayBuffer): Promise<Map<string, string>> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  // Find End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid XLSX file (ZIP header not found)');
  }

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);

  const files = new Map<string, string>();
  let ptr = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const compression = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (fileName !== 'xl/sharedStrings.xml' && fileName !== 'xl/worksheets/sheet1.xml') {
      continue;
    }

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    const contentBytes = compression === 8 ? await inflateRaw(rawSlice) : rawSlice;
    files.set(fileName, decoder.decode(contentBytes));
  }

  return files;
}

export async function parseXlsxFile(file: File): Promise<Record<string, any>[]> {
  const buffer = await file.arrayBuffer();
  const entries = await extractZipEntries(buffer);
  const sheetXml = entries.get('xl/worksheets/sheet1.xml');
  if (!sheetXml) {
    throw new Error('Could not find worksheet data in XLSX file');
  }

  const domParser = new DOMParser();

  // Parse shared strings if present
  const sharedStrings: string[] = [];
  const ssXml = entries.get('xl/sharedStrings.xml');
  if (ssXml) {
    const ssDoc = domParser.parseFromString(ssXml, 'application/xml');
    const sis = ssDoc.getElementsByTagName('si');
    for (let i = 0; i < sis.length; i++) {
      const tNodes = sis[i].getElementsByTagName('t');
      let text = '';
      for (let j = 0; j < tNodes.length; j++) {
        text += tNodes[j].textContent || '';
      }
      sharedStrings.push(text);
    }
  }

  const sheetDoc = domParser.parseFromString(sheetXml, 'application/xml');
  const rowEls = sheetDoc.getElementsByTagName('row');
  if (rowEls.length < 2) return [];

  const matrix: string[][] = [];

  for (let r = 0; r < rowEls.length; r++) {
    const rowEl = rowEls[r];
    const rowIdxAttr = rowEl.getAttribute('r');
    const rowNum = rowIdxAttr ? parseInt(rowIdxAttr, 10) - 1 : r;
    if (!matrix[rowNum]) matrix[rowNum] = [];

    const cells = rowEl.getElementsByTagName('c');
    for (let c = 0; c < cells.length; c++) {
      const cell = cells[c];
      const ref = cell.getAttribute('r') || '';
      const colMatch = ref.match(/^([A-Z]+)/i);
      const colIdx = colMatch ? colLettersToIndex(colMatch[1].toUpperCase()) : c;
      const type = cell.getAttribute('t') || '';

      let val = '';
      if (type === 'inlineStr') {
        const isNode = cell.getElementsByTagName('t')[0];
        val = isNode?.textContent || '';
      } else {
        const vNode = cell.getElementsByTagName('v')[0];
        const rawV = vNode?.textContent || '';
        if (type === 's' && rawV !== '') {
          val = sharedStrings[parseInt(rawV, 10)] ?? '';
        } else {
          val = rawV;
        }
      }
      matrix[rowNum][colIdx] = val.trim();
    }
  }

  const headerRow = matrix[0] || [];
  const headers = headerRow.map((h) => String(h || '').trim());
  const rows: Record<string, any>[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const rowArr = matrix[i];
    if (!rowArr) continue;
    const obj: Record<string, any> = {};
    let hasValue = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      const v = rowArr[idx] ?? '';
      if (v !== '') hasValue = true;
      obj[h] = v;
    });
    if (hasValue) rows.push(obj);
  }

  return rows;
}

