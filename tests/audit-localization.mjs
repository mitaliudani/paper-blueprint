// Synthetic, offline bilingual regression for ExamLens. Run from the repository root:
// npm install --no-save --package-lock=false playwright@1.55.0
// npx playwright install chromium && node tests/audit-localization.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true});
try {
  const context=await browser.newContext({viewport:{width:360,height:800},acceptDownloads:true,offline:true});
  const page=await context.newPage();
  const pageErrors=[], networkRequests=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  context.on('request',request=>{if(/^https?:/.test(request.url()))networkRequests.push(request.url());});
  await page.goto(pathToFileURL(resolve('audit.html')).href);
  const field=id=>page.locator('#'+id);
  const text=id=>field(id).textContent();
  const language=value=>field('language').selectOption(value);
  const copy=()=>page.locator('[data-i18n]').allTextContents();
  const totals=()=>Promise.all(['old','new','delta'].map(text));
  const statuses=()=>page.locator('#rows td:nth-child(5)').allTextContents();
  const csv=async()=>{
    const [download]=await Promise.all([page.waitForEvent('download'),field('export').click()]);
    assert.equal(download.suggestedFilename(),'examlens-audit.csv');
    return readFile(await download.path());
  };

  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  const english=await copy();
  await field('penalty').fill('0.25');
  await field('withdrawn').selectOption('all');
  await field('run').click();
  const englishTotals=await totals(), englishCsv=await csv();
  assert.deepEqual(englishTotals,['1.50','2.75','1.25']);
  assert.equal(await text('summary'),'5 questions · 2 changed · 1 withdrawn · 1 unanswered');

  // Switching language keeps the entries, the results and the focused control.
  const data=await field('data').inputValue();
  await field('language').focus();
  await language('hi');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'language');
  assert.equal(await page.locator('html').getAttribute('lang'),'hi');
  assert.equal(await field('results').isVisible(),true);
  assert.equal(await field('data').inputValue(),data);
  assert.equal(await field('withdrawn').inputValue(),'all');
  assert.equal(await field('penalty').inputValue(),'0.25');
  assert.deepEqual(await totals(),englishTotals);
  assert.deepEqual(await statuses(),['नहीं बदली','बदली','रद्द','बदली','नहीं बदली']);
  assert.equal(await text('summary'),'5 प्रश्न · 2 की कुंजी बदली · 1 रद्द · 1 बिना उत्तर');
  assert.equal(await field('results-table').getAttribute('aria-label'),'प्रश्नवार परिणाम');
  assert.match(await text('tests'),/सफल रही/);
  assert.doesNotMatch(await text('tests'),/असफल/);
  assert.deepEqual(await csv(),englishCsv,'CSV must be byte-identical across languages');

  // Every translatable label must really have a Hindi version.
  const hindi=await copy();
  assert.equal(hindi.length,english.length);
  hindi.forEach((value,i)=>{
    assert.notEqual(value,english[i],'Missing Hindi translation: '+english[i]);
    assert.match(value,/[\u0900-\u097F]/,'Not in Hindi: '+english[i]);
  });

  // Only the results table may scroll sideways on narrow screens.
  for(const width of [320,360,768]){
    await page.setViewportSize({width,height:800});
    const layout=await page.evaluate(()=>({viewport:innerWidth,body:document.documentElement.scrollWidth}));
    assert.ok(layout.body<=layout.viewport,JSON.stringify(layout));
  }

  // Each validation message appears in the chosen language and follows a later switch.
  const message=async(hindiPattern,englishPattern)=>{
    await language('hi');
    await field('run').click();
    assert.equal(await field('results').isVisible(),false);
    const shown=await text('error');
    assert.match(shown,hindiPattern);
    assert.doesNotMatch(shown,/[{}]/);
    await language('en');
    assert.match(await text('error'),englishPattern);
  };
  for(const [input,hindiPattern,englishPattern] of [
    ['1,A,A,A\n2,B',/पंक्ति 2 सही नहीं है/,/^Invalid row 2: enter four comma-separated fields\.$/],
    ['1,A,A,A\n1,B,B,B',/पंक्ति 2 में प्रश्न संख्या/,/^Invalid or duplicate question number at row 2$/],
    ['1,A,Z,B',/पंक्ति 1 में विकल्प/,/^Invalid option at row 1$/],
    [' ',/कम से कम एक प्रश्न/,/^Enter at least one question\.$/],
    [Array.from({length:2001},(_,i)=>(i+1)+',A,A,A').join('\n'),/अधिकतम 2,000 प्रश्न/,/^Maximum 2,000 questions\.$/],
  ]){
    await field('data').fill(input);
    assert.equal(await text('error'),'');
    await message(hindiPattern,englishPattern);
  }
  await field('data').fill('1,A,A,A');
  await field('correct').fill('101');
  await message(/0 से 100 के बीच/,/^Marks must be from 0 to 100/);
  await field('sample').click();
  await message(/रद्द प्रश्नों के लिए नियम/,/^Choose the withdrawn-question rule\.$/);

  // A cleared message or result must not come back when the language changes.
  await field('withdrawn').selectOption('zero');
  await language('hi');
  assert.equal(await text('error'),'');
  assert.equal(await field('results').isVisible(),false);
  await language('en');
  assert.deepEqual(await copy(),english,'English copy must be restored exactly');
  assert.deepEqual(pageErrors,[],'No uncaught browser errors');
  assert.deepEqual(networkRequests,[],'No external runtime requests');
  await context.close();
  console.log('PASS: offline English/Hindi ExamLens labels, results, validation, mobile layout and byte-identical CSV.');
} finally {await browser.close();}
