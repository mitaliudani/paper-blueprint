// Synthetic, offline browser regression suite. Run from the repository root:
// npm install --no-save --package-lock=false playwright@1.55.0
// npx playwright install chromium && node tests/audit-regression.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ offline: true, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(resolve('audit.html')).href);
  const field = id => page.locator('#' + id);
  const totals = async () => Promise.all(['old', 'new', 'delta'].map(id => field(id).textContent()));
  const run = () => field('run').click();
  const hidden = async () => assert.equal(await field('results').isVisible(), false);
  const reject = async (message) => {
    await run();
    await hidden();
    assert.match(await field('error').textContent(), message);
  };
  assert.match(await field('tests').textContent(), /checks passed/);
  await reject(/Choose the withdrawn-question rule/);
  await field('penalty').fill('0.25');
  for (const [rule, expected] of [['zero', ['1.50', '1.75', '0.25']], ['all', ['1.50', '2.75', '1.25']], ['attempted', ['1.50', '2.75', '1.25']]]) {
    await field('withdrawn').selectOption(rule);
    await run();
    assert.equal(await field('results').isVisible(), true);
    assert.deepEqual(await totals(), expected, rule);
    assert.equal(await page.locator('#rows tr').count(), 5);
    assert.match(await field('summary').textContent(), /5 questions.*2 changed.*1 withdrawn.*1 unanswered/);
  }
  const downloadPromise = page.waitForEvent('download');
  await field('export').click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'examlens-audit.csv');
  const csv = await readFile(await download.path(), 'utf8');
  const expectedCSV = [
    ['question','old_key','new_key','response','key_status','old_marks','new_marks','delta'],
    ['1','A','A','A','Unchanged','1.00','1.00','0.00'],
    ['2','B','C','C','Changed','-0.25','1.00','1.25'],
    ['3','D','X','D','Withdrawn','1.00','1.00','0.00'],
    ['4','A','B','-','Changed','0.00','0.00','0.00'],
    ['5','C','C','B','Unchanged','-0.25','-0.25','0.00'],
  ].map(row => row.map(value => '"' + value + '"').join(',')).join('\r\n');
  assert.equal(csv, expectedCSV, 'exact headers, row count, quoting, and CRLF');
  await field('data').fill(' 10 , x , a , - \r\n11,A,X,-\r\n\r\n12,a,b,b\r\n13,C,C,A');
  await hidden();
  await field('correct').fill('1.23');
  await field('penalty').fill('0.17');
  for (const [rule, expected] of [['all', ['0.89', '2.29', '1.40']], ['zero', ['-0.34', '1.06', '1.40']], ['attempted', ['-0.34', '1.06', '1.40']]]) {
    await field('withdrawn').selectOption(rule);
    await run();
    assert.deepEqual(await totals(), expected, rule + ' with blank and decimal marks');
  }
  // Leading-dot decimals are valid number inputs and must retain exact cents.
  await field('data').fill('1,A,A,B');
  await field('correct').fill('1');
  await field('penalty').fill('.25');
  assert.equal(await field('penalty').inputValue(), '.25');
  assert.equal(await field('penalty').evaluate(el=>el.checkValidity()), true);
  await run();
  assert.deepEqual(await totals(), ['-0.25','-0.25','0.00']);
  await field('penalty').fill('.123');
  await reject(/Marks must be from 0 to 100/);
  await field('penalty').fill('0.17');

  for (const [input, error] of [
    ['1,A,A,A\n1,B,B,B', /duplicate question number/],
    ['0,A,A,A', /question number/],
    ['1,A,Z,B', /Invalid option/],
    ['1,A,B,"A,B"', /four comma-separated fields/],
    ['\n  ', /Enter at least one question/],
    [Array.from({ length: 2001 }, (_, i) => (i + 1) + ',A,A,A').join('\n'), /Maximum 2,000 questions/],
  ]) {
    await field('data').fill(input);
    await hidden();
    await reject(error);
  }
  await field('data').fill('1,A,A,A');
  for (const value of ['101', '1.001', '-1', '']) {
    await field('correct').fill(value);
    await reject(/Marks must be from 0 to 100/);
  }
  await field('sample').click();
  await hidden();
  assert.equal(await field('withdrawn').inputValue(), '');
  assert.deepEqual(errors, []);
  console.log('PASS: offline audit scoring, validation, stale results and exact CSV export.');
} finally {
  await browser.close();
}
