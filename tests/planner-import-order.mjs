import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

// Deterministically complete file reads out of order; no network or personal data.
const browser=await chromium.launch({headless:true});
try {
  const context=await browser.newContext({offline:true});
  const page=await context.newPage();
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const totals=()=>Promise.all(['#marks','#count','#remaining'].map(selector=>page.locator(selector).textContent()));
  // A slow earlier file must not overwrite or show errors over a newer imported plan.
  await page.evaluate(()=>{
    const input=document.getElementById('plan-file'), original=input.onchange;
    window.planReadTasks=[];
    input.onchange=function(event){const task=original.call(this,event);window.planReadTasks.push(task);return task;};
    const realText=File.prototype.text;
    window.delayedPlanReads=new Map();
    File.prototype.text=function(){
      if(this.name.startsWith('delayed-'))return new Promise((resolve,reject)=>window.delayedPlanReads.set(this.name,{resolve,reject}));
      return realText.call(this);
    };
  });
  const plan=(topic,target)=>JSON.stringify({version:1,target,groups:[{topic,count:target,mark:1,level:'Recall'}]});
  const upload=(name,content)=>page.locator('#plan-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(content)});
  let confirmations=0;
  const acceptImport=async dialog=>{confirmations++;await dialog.accept();};
  page.on('dialog',acceptImport);
  try {
    await upload('delayed-old.json',plan('Older plan',10));
    await upload('new-plan.json',plan('Newer plan',30));
    await page.evaluate(()=>window.planReadTasks[1]);
    assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Newer plan');
    await page.evaluate(async content=>{
      window.delayedPlanReads.get('delayed-old.json').resolve(content);
      await window.planReadTasks[0];
    },plan('Older plan',10));
    assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Newer plan');
    assert.deepEqual(await totals(),['30','30','0']);
    assert.equal(confirmations,1,'Only the latest completed load should prompt');

    await upload('delayed-error.json','invalid');
    await upload('newest-plan.json',plan('Newest plan',40));
    await page.evaluate(()=>window.planReadTasks[3]);
    await page.evaluate(async()=>{
      window.delayedPlanReads.get('delayed-error.json').reject(new Error('Obsolete read failed'));
      await window.planReadTasks[2];
    });
    assert.equal(await page.locator('#plan-message').textContent(),'Saved plan loaded.');
    assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Newest plan');
    assert.deepEqual(await totals(),['40','40','0']);
    assert.equal(confirmations,2);

    await upload('delayed-valid.json',plan('Should stay obsolete',20));
    await upload('invalid-latest.json','not JSON');
    await page.evaluate(()=>window.planReadTasks[5]);
    await page.evaluate(async content=>{
      window.delayedPlanReads.get('delayed-valid.json').resolve(content);
      await window.planReadTasks[4];
    },plan('Should stay obsolete',20));
    assert.equal(await page.locator('#plan-message').textContent(),'Choose a valid Paper Blueprint JSON file.');
    assert.equal(await page.locator('#rows input[data-field="Topic"]').first().inputValue(),'Newest plan');
    assert.deepEqual(await totals(),['40','40','0']);
    assert.equal(confirmations,2);
  } finally {page.off('dialog',acceptImport);}
  assert.deepEqual(pageErrors,[],'No uncaught browser errors');
  await context.close();
  console.log('PASS: newest saved-plan file wins; obsolete successes and errors ignored.');
} finally {await browser.close();}
