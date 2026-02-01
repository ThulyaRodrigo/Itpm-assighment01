const path = require('path');
const XLSX = require('xlsx');

function normalizeKey(key) {
  return String(key || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/_/g, '')
    .replace(/-/g, '');
}

function bufferToString(buf) {
  if (!buf) return '';
  if (Buffer.isBuffer(buf)) return buf.toString('utf8');
  if (typeof buf === 'string') return buf;
  try {
    return Buffer.from(buf).toString('utf8');
  } catch {
    return String(buf);
  }
}

function getDefaultResultsPath(excelPath) {
  const dir = path.dirname(excelPath);
  const ext = path.extname(excelPath);
  const base = path.basename(excelPath, ext);
  return path.join(dir, `${base}_results${ext || '.xlsx'}`);
}

function ensureColumn(sheet, headerRowIndex, colIndex, headerValue) {
  const cellAddress = XLSX.utils.encode_cell({ r: headerRowIndex, c: colIndex });
  if (!sheet[cellAddress] || !sheet[cellAddress].v) {
    sheet[cellAddress] = { t: 's', v: headerValue };
  }
}

function readCell(sheet, r, c) {
  const addr = XLSX.utils.encode_cell({ r, c });
  const cell = sheet[addr];
  return cell ? String(cell.v ?? '').trim() : '';
}

function writeCell(sheet, r, c, value) {
  const addr = XLSX.utils.encode_cell({ r, c });
  sheet[addr] = { t: 's', v: value };
}

class ExcelResultsReporter {
  constructor(options = {}) {
    this._resultsByTcId = new Map();
    this._excelPath = options.excelPath || process.env.EXCEL_PATH;
    this._resultsPath = options.resultsPath || process.env.EXCEL_RESULTS_PATH;
    this._sheetName = options.sheetName || process.env.EXCEL_SHEET_NAME;
  }

  onTestEnd(test, result) {
    const title = test.title || '';
    const tcId = title.split(' - ')[0].trim();
    if (!tcId) return;

    let actualOutput = '';
    const att = (result.attachments || []).find(a => a.name === 'actual_output');
    if (att) {
      actualOutput = bufferToString(att.body).trim();
    }

    const status = result.status === 'passed' ? 'Pass' : 'Fail';
    this._resultsByTcId.set(tcId, { actualOutput, status });
  }

  onEnd() {
    const excelPath = this._excelPath;
    if (!excelPath) {
      console.warn('ExcelResultsReporter: EXCEL_PATH not set; skipping Excel write.');
      return;
    }

    const resultsPath = this._resultsPath || excelPath;

    const workbook = XLSX.readFile(excelPath);
    const sheetName = this._sheetName || workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      console.warn(`ExcelResultsReporter: sheet not found: ${sheetName}; skipping Excel write.`);
      return;
    }

    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
    const headerRow = range.s.r;

    const headerMap = new Map();
    for (let c = range.s.c; c <= range.e.c; c++) {
      const header = readCell(sheet, headerRow, c);
      if (!header) continue;
      headerMap.set(normalizeKey(header), c);
    }

    let tcIdCol = null;
    for (const [k, c] of headerMap.entries()) {
      if (k === 'tcid' || k.includes('testcaseid') || k.includes('tcid')) {
        tcIdCol = c;
        break;
      }
    }

    if (tcIdCol === null) {
      console.warn('ExcelResultsReporter: could not find TC ID column; skipping Excel write.');
      return;
    }

    let actualCol = null;
    let statusCol = null;
    let expectedCol = null;
    for (const [k, c] of headerMap.entries()) {
      if (actualCol === null && k.includes('actual')) actualCol = c;
      if (expectedCol === null && k.includes('expected')) expectedCol = c;
      if (statusCol === null && k.includes('status')) statusCol = c;
    }

    let nextCol = range.e.c + 1;
    if (actualCol === null) {
      actualCol = nextCol++;
      ensureColumn(sheet, headerRow, actualCol, 'Actual output');
    }
    if (statusCol === null) {
      statusCol = nextCol++;
      ensureColumn(sheet, headerRow, statusCol, 'Status');
    }

    range.e.c = Math.max(range.e.c, statusCol, actualCol);

    for (let r = headerRow + 1; r <= range.e.r; r++) {
      const tcId = readCell(sheet, r, tcIdCol);
      if (!tcId) continue;
      const res = this._resultsByTcId.get(tcId);
      if (!res) continue;

      const expectedOutput = expectedCol !== null ? readCell(sheet, r, expectedCol) : '';
      const computedStatus = expectedCol !== null
        ? (String(res.actualOutput || '') === String(expectedOutput || '') ? 'Pass' : 'Fail')
        : (res.status || '');

      writeCell(sheet, r, actualCol, res.actualOutput || '');
      writeCell(sheet, r, statusCol, computedStatus);
    }

    sheet['!ref'] = XLSX.utils.encode_range(range);
    XLSX.writeFile(workbook, resultsPath);
    console.log(`\n📄 Excel results written: ${resultsPath}`);
  }
}

module.exports = ExcelResultsReporter;
