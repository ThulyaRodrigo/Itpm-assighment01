const { test, expect } = require('@playwright/test');
const path = require('path');
const XLSX = require('xlsx');

// ================= CONFIG =================
const CONFIG = {
  url: 'https://www.swifttranslator.com/',
  excelPath: path.join(__dirname, 'test-data', 'singlish_to_sinhala_testcases.xlsx'),
  timeouts: {
    pageLoad: 2000,
    afterClear: 800,
    translation: 2500,
    betweenTests: 700
  },
  selectors: {
    inputField: 'Input Your Singlish Text Here.',
    outputContainer: 'div.w-full.h-80.p-3.rounded-lg.ring-1.ring-slate-300.whitespace-pre-wrap'
  }
};

console.log('📂 Excel Loaded From:', CONFIG.excelPath);

// ================= SMART EXCEL LOADER =================
function normalizeKey(key) {
  return key
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/_/g, '')
    .replace(/-/g, '');
}

function smartMap(row) {
  const mapped = {};
  for (const key in row) {
    const nk = normalizeKey(key);

    if (nk.includes('testcaseid') || nk === 'tcid') mapped.tcId = row[key];
    else if (nk.includes('testcasename') || nk.includes('name')) mapped.name = row[key];
    else if (nk === 'input') mapped.input = row[key];
    else if (nk.includes('expected')) mapped.expected = row[key];
    else if (nk.includes('actual')) mapped.actual = row[key];
    else if (nk.includes('type')) mapped.type = row[key];
  }
  return mapped;
}

function isBlank(v) {
  return v === null || v === undefined || String(v).trim() === '';
}

function isEmptyTestCase(tc) {
  return (
    isBlank(tc.tcId) &&
    isBlank(tc.name) &&
    isBlank(tc.input) &&
    isBlank(tc.expected)
  );
}

function loadTestData(filePath) {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; // assignment1
    const sheet = workbook.Sheets[sheetName];

    const raw = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    const mappedRows = raw
      .map(r => smartMap(r))
      .filter(tc => !isEmptyTestCase(tc));

    return {
      positive: mappedRows,   // treat all as positive tests
      negative: [],
      ui: null
    };
  } catch (error) {
    throw new Error(
      `❌ Excel Load Failed\n` +
      `Path: ${filePath}\n\n` +
      `Reason: ${error.message}`
    );
  }
}

const TEST_DATA = loadTestData(CONFIG.excelPath);

// ================= UTILS =================
function normalizeText(text) {
  if (!text) return '';
  return text
    .replace(/\s+/g, ' ')
    .replace(/\u200B/g, '')
    .trim()
    .toLowerCase();
}

// ================= PAGE OBJECT =================
class TranslatorPage {
  constructor(page) {
    this.page = page;
  }

  async navigateToSite() {
    await this.page.goto(CONFIG.url, { waitUntil: 'domcontentloaded' });
    await this.page.waitForTimeout(CONFIG.timeouts.pageLoad);
  }

  async getInputField() {
    return this.page.getByRole('textbox', { name: CONFIG.selectors.inputField });
  }

  async getOutputField() {
    return this.page
      .locator(CONFIG.selectors.outputContainer)
      .filter({ hasNot: this.page.locator('textarea') })
      .first();
  }

  async clearAndWait() {
    const input = await this.getInputField();
    await input.fill('');
    await this.page.waitForTimeout(CONFIG.timeouts.afterClear);
  }

  async typeInput(text) {
    const input = await this.getInputField();
    await input.fill(text);
  }

  async waitForOutput() {
    const output = await this.getOutputField();
    await expect(output).not.toHaveText('', { timeout: 10000 });
    await this.page.waitForTimeout(CONFIG.timeouts.translation);
  }

  async getOutputText() {
    const output = await this.getOutputField();
    const text = await output.textContent();
    return text ? text.trim() : '';
  }

  async performTranslation(inputText) {
    await this.clearAndWait();
    await this.typeInput(inputText);
    await this.waitForOutput();
    return await this.getOutputText();
  }
}

// ================= TEST SUITE =================
test.describe('SwiftTranslator - Excel Driven Automation', () => {
  let translator;

  test.beforeEach(async ({ page }) => {
    translator = new TranslatorPage(page);
    await translator.navigateToSite();
  });

  // -------- POSITIVE TESTS --------
  test.describe('Translation Tests', () => {
    for (const tc of TEST_DATA.positive) {
      test(`${tc.tcId || 'TC'} - ${tc.name || 'Translation Case'}`, async () => {
        const actual = await translator.performTranslation(tc.input);

        test.info().attach('actual_output', {
          body: Buffer.from(String(actual || ''), 'utf8'),
          contentType: 'text/plain'
        });

        // AI-safe validation (not strict equality)
        expect(String(actual || '').trim()).toBe(String(tc.expected || '').trim());

        await translator.page.waitForTimeout(CONFIG.timeouts.betweenTests);
      });
    }
  });
});
