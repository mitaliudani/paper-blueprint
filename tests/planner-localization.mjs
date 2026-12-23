import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

// All inputs are fictional; the planner is opened as a local file with networking disabled.
const browser=await chromium.launch({headless:true});
try {
  const context=await browser.newContext({viewport:{width:360,height:800},acceptDownloads:true,offline:true});
  const page=await context.newPage();
  const pageErrors=[], networkRequests=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  context.on('request',request=>{if(/^https?:/.test(request.url()))networkRequests.push(request.url());});
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const language=page.locator('#language');
  const values=()=>page.locator('#rows tr').evaluateAll(rows=>rows.map(row=>[...row.querySelectorAll('input,select')].map(field=>field.value)));
  const totals=()=>Promise.all(['#marks','#count','#remaining'].map(selector=>page.locator(selector).innerText()));
  const coverage=()=>page.locator('#topics .barline span:last-child, #levels .barline span:last-child').allTextContents();
  const csv=async()=>{
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#csv').click()]);
    assert.equal(download.suggestedFilename(),'paper-blueprint.csv');
    return readFile(await download.path());
  };

  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.deepEqual(await totals(),['50','11','0']);
  const originalRows=await values(), originalCoverage=await coverage(), englishCsv=await csv();
  const exported=englishCsv.toString('utf8');
  assert.ok(exported.startsWith('\uFEFF"Topic","Questions","Marks each","Cognitive level","Subtotal"'));
  assert.ok(exported.includes('"TOTAL","11","","","50"'));
  assert.ok(exported.includes('"Foundations","5","2","Recall","10"'));

  await language.selectOption('hi');
  assert.equal(await page.locator('html').getAttribute('lang'),'hi');
  assert.match(await page.title(),/प्रश्नपत्र नियोजक/);
  assert.equal(await page.locator('#add').innerText(),'प्रश्न समूह जोड़ें');
  assert.equal(await page.locator('#rows select').first().locator('option[value="Recall"]').innerText(),'स्मरण');
  assert.equal(await page.locator('#rows select').first().inputValue(),'Recall');
  assert.equal(await page.locator('#rows input').first().getAttribute('aria-label'),'प्रश्न समूह 1: विषय');
  assert.equal(await page.locator('#levels .barline span').first().innerText(),'स्मरण');
  assert.match(await page.locator('#status').innerText(),/लक्षित अंक पूरे/);
  assert.deepEqual(await totals(),['50','11','0']);
  assert.deepEqual(await values(),originalRows);
  assert.deepEqual(await coverage(),originalCoverage);
  assert.deepEqual(await csv(),englishCsv,'CSV must be byte-identical across languages');

  // At small widths only the question table scrolls horizontally, not the whole document.
  for(const width of [320,360,768]){
    await page.setViewportSize({width,height:800});
    const layout=await page.evaluate(()=>({viewport:innerWidth,body:document.documentElement.scrollWidth,table:document.querySelector('.scroll').scrollWidth,container:document.querySelector('.scroll').clientWidth}));
    assert.ok(layout.body<=layout.viewport+1,JSON.stringify(layout));
    if(width<=360)assert.ok(layout.table>layout.container,'Narrow table must remain independently scrollable');
  }

  // User-entered topics and canonical level keys must never be translated in data or export.
  await page.locator('#rows input[data-field="Topic"]').first().fill('Recall');
  assert.equal(await page.locator('#topics .barline span').first().innerText(),'Recall');
  await page.locator('#target').fill('60');
  assert.deepEqual(await totals(),['50','11','10']);
  assert.match(await page.locator('#status').innerText(),/10 अंक कम/);
  await language.selectOption('en');
  assert.equal(await page.locator('#status').innerText(),'Paper is short by 10 marks.');
  assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Recall');
  assert.equal(await page.locator('#rows select').first().inputValue(),'Recall');
  await page.locator('#target').fill('0');
  assert.ok(await page.locator('#csv').isDisabled());
  await language.selectOption('hi');
  assert.match(await page.locator('#status').innerText(),/पूर्णांक लक्ष्य/);
  assert.ok(await page.locator('#csv').isDisabled());
  await page.locator('#target').fill('50');
  await page.locator('#add').click();
  const added=page.locator('#rows tr').last();
  assert.match(await added.locator('input').first().getAttribute('aria-label'),/प्रश्न समूह/);
  assert.equal(await added.locator('[data-remove]').innerText(),'हटाएँ');
  await added.locator('input[data-field="Topic"]').fill('काल्पनिक विषय');
  assert.deepEqual(await totals(),['51','12','-1']);
  assert.match(await page.locator('#status').innerText(),/1 अंक अधिक/);
  await added.locator('[data-remove]').click();
  assert.deepEqual(await totals(),['50','11','0']);
  let prompt='';
  page.once('dialog',async dialog=>{prompt=dialog.message();await dialog.dismiss();});
  await page.locator('#sample').click();
  assert.match(prompt,/उदाहरण से बदलना/);
  assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Recall');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#sample').click();
  assert.deepEqual(await values(),originalRows);
  assert.deepEqual(await totals(),['50','11','0']);
  assert.deepEqual(await csv(),englishCsv);
  await language.selectOption('en');
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.equal(await page.locator('#add').innerText(),'Add question group');
  assert.deepEqual(await coverage(),originalCoverage);
  // Valid large plan imports must recalculate once rather than once per row.
  await page.evaluate(()=>{window.refreshCalls=0;const originalRefresh=refresh;window.refresh=function(){window.refreshCalls++;return originalRefresh();};});
  const largeGroups=Array.from({length:120},(_,i)=>({topic:'Topic '+i,count:2,mark:3,level:'Recall'}));
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#plan-file').setInputFiles({name:'large.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,target:720,groups:largeGroups}))});
  await page.getByText('Saved plan loaded.',{exact:true}).waitFor();
  assert.equal(await page.locator('#rows tr').count(),120);
  assert.deepEqual(await totals(),['720','240','0']);
  assert.equal(await page.evaluate(()=>window.refreshCalls),1,'Bulk import should refresh once');
  assert.deepEqual(pageErrors,[],'No uncaught browser errors');
  assert.deepEqual(networkRequests,[],'No external runtime requests');
  await context.close();
  console.log('PASS: offline file, English/Hindi, 50 marks / 11 questions, coverage, byte-identical CSV, mobile layout, validation, add/remove, and sample confirmation.');
} finally {await browser.close();}
