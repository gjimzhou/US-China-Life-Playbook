// Editorial search cases check useful destinations, not medical/legal correctness.
const assert=require('node:assert/strict');
const cases=require('./search-cases.json');
const {firefox}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const base=process.env.PLAYBOOK_TEST_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await firefox.launch({headless:true,env:{...process.env,MOZ_DISABLE_CONTENT_SANDBOX:'1',MOZ_DISABLE_GMP_SANDBOX:'1',MOZ_DISABLE_RDD_SANDBOX:'1'}});
 const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];
 await ctx.route('**/services.json',r=>r.fulfill({json:{analytics:{enabled:false},comments:{enabled:false},newsletter:{enabled:false}}}));
 p.on('pageerror',e=>errors.push(e.message));
 const open=async(hash='')=>{await p.goto(base+'/'+hash);await p.locator('article, .result, .empty, .event-suggestions').first().waitFor()};
 await open();const docs=await p.evaluate(()=>docs);
 // Check every configured destination even if another result masks a broken suggestion.
 const invalidTargets=await p.evaluate(()=>{
  const missing=[];
  for(const {path,section} of eventQueries){
   const d=docs.find(doc=>doc.path===path);
   if(!d||(section&&!d.sections.some(s=>s.id===section)))missing.push([path,section]);
  }
  for(const [key,start] of intents){
   const d=docs.find(doc=>key.length===2?doc.path.startsWith('book/'+key+'-'):doc.path==='checklists/'+key+'.md');
   if(!d||(start&&!d.sections.some(s=>s.id.startsWith(start))))missing.push([key,start]);
  }
  return missing;
 });
 assert.deepEqual(invalidTargets,[]);
 const entries=await p.locator('.scenario-links a').evaluateAll(as=>as.map(a=>({href:a.getAttribute('href'),id:a.dataset.readerContent,section:a.dataset.readerSection,label:a.textContent})));
 assert.equal(entries.length,12);
 assert.equal(new Set(entries.map(e=>e.id)).size,12);
 await p.fill('#home-query','父母来美国探亲');
 await p.press('#home-query','Enter');
 await p.waitForURL(/q=/);
 await p.locator('.event-suggestions a[href*="parents-us-visit"]').first().waitFor();
 // The direct entry reaches the same stable chapter/section in both readers.
 for(const e of entries){
  const d=docs.find(d=>d.contentId===e.id);assert(d,e.label);
  assert(!e.section||d.sections.some(s=>s.contentId===e.section),e.label);
  await open();await p.getByRole('link',{name:e.label,exact:true}).click();await p.waitForURL(/#doc=/);
  assert.equal(await p.evaluate(()=>current),d.path);
  if(e.section)assert.equal(new URL(p.url()).hash.includes(encodeURIComponent(d.sections.find(s=>s.contentId===e.section).id)),true);
 }
 for(const c of cases){
  await open('#'+new URLSearchParams({q:c.query}));
  const targets=await p.locator('.event-suggestions a, .result h2 a').evaluateAll(as=>as.slice(0,3).map(a=>Object.fromEntries(new URLSearchParams(a.hash.slice(1)))));
  assert(targets.some(t=>t.doc===c.path&&(!c.section||t.section===c.section)),c.query);
 }
 // Ambiguous insurance searches must retain both interpretations.
 await open('#q='+encodeURIComponent('保险拒赔'));
 assert.equal(await p.locator('.event-suggestions a').count(),2);
 // Suggestions remain explicitly independent of evidence/priority filters.
 await open('#'+new URLSearchParams({q:'收到通知不知道怎么办',priority:'P0',evidence:'A'}));
 assert(await p.getByText('建议先看这些办事步骤（不受高级筛选限制）').isVisible());
 assert.equal(await p.locator('.event-suggestions a').count(),1);
 await open('#q=zzzz-no-matching-topic');
 assert.equal(await p.locator('.event-suggestions').count(),0);
 await p.getByRole('link',{name:'按生活事件查找',exact:true}).click();await p.waitForURL(/doc=/);
 assert.equal(await p.evaluate(()=>current),'checklists/life-events-index.md');
 const partial=docs.find(d=>d.path==='book/02-预防医学.md');
 await open('#content='+partial.contentId);await p.locator('.review-scope summary').click();
 assert(await p.getByText('尚无该登记范围的完整核验日期。',{exact:false}).isVisible());
 assert(await p.getByText('最近仅部分核验，仍有缺口',{exact:false}).isVisible());
 assert(!await p.locator('.review-scope').innerText().then(t=>t.includes('登记范围已完成核验')));
 for(const width of [320,390,1440]){
  await p.setViewportSize({width,height:900});await open();
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`home overflow ${width}`);
  await p.locator('.scenario-links a').first().focus();await p.keyboard.press('Enter');await p.waitForURL(/#doc=/);assert.equal(await p.evaluate(()=>document.activeElement.id),'content');
 }
 // No-JS homepage links and static review details work independently of the app.
 const nc=await browser.newContext({javaScriptEnabled:false}),np=await nc.newPage();
 for(const e of entries){
  await np.goto(base);
  await np.getByRole('link',{name:e.label,exact:true}).click();
  // Navigation can commit before the static article is painted. isVisible() does not wait.
  await np.waitForURL(url=>url.pathname.endsWith('/read/'+e.id+'.html'));
  await np.locator('article').waitFor({state:'visible'});
  if(e.section)assert.equal(await np.locator('section[id="'+e.section+'"]').count(),1);
 }
 await np.goto(base+'/read/'+partial.contentId+'.html');await np.locator('.review-scope summary').click();
 assert((await np.locator('.review-scope').innerText()).includes('最近仅部分核验'));
 for(const d of docs.filter(d=>d.reviewSummary)){
  await open('#content='+d.contentId);
  await np.goto(base+'/read/'+d.contentId+'.html');await np.locator('.review-scope summary').click();
  await p.locator('.review-scope summary').click();
  assert.equal((await p.locator('.review-scope').innerText()).replace(/\s/g,''),(await np.locator('.review-scope').innerText()).replace(/\s/g,''));
 }
 // v2: natural-language routes plus easily confused terms and competing risks.
 const extra=[
  ['老公用定位软件监视我','separation-family-safety'],['妈妈半夜去了急诊','parents-emergency'],
  ['我刚被裁了医保怎么办','job-loss'],['医院的EOB和账单不同','04-'],
  ['银行说我的卡被锁了','bank-account-restriction'],['我要换手机但旧号还在','device-number-transition'],
  ['媽媽來美國探親能待幾天','parents-us-visit'],['航司延误后能不能退钱','travel-disruption'],
  ['移民局让我补交材料','immigration-notice-rfe'],['国内存款要不要报给IRS','38-'],
  ['I-94 能待多久','37-'],['狗狗去世了','pet-loss','death-administration'],
  ['保险公司通知补件','07-','immigration-notice-rfe'],['转学需要补资料','school-support','immigration-notice-rfe'],
  ['住酒店被多扣押金','subscriptions-large-purchases','rental-lifecycle'],['我爸突然昏迷已送医院','03-'],
  ['妈妈说家里没药了要续处方','medication-access-problem'],['爸爸在家被监控还被打','separation-family-safety'],
  ['收到学校的补件通知','school-support','immigration-notice-rfe'],['妈妈说眼前发黑失去意识','03-'],
  ['護照遺失怎麼辦','lost-wallet-documents']
 ];
 for(const [q,yes,no] of extra){
  await open('#'+new URLSearchParams({q}));
  const matches=await p.locator('.event-suggestions a').evaluateAll(as=>as.map(a=>new URLSearchParams(a.hash.slice(1)).get('doc')));
  assert(matches[0]?.includes('/'+yes),q);
  if(no)assert(!matches.some(x=>x.includes(no)),q);
 }
 await open();
 const cards=await p.locator('.route-card').evaluateAll(as=>as.map(a=>({href:a.href,section:a.dataset.readerSection})));
 assert.equal(cards.length,6);
 for(const card of cards){
  await np.goto(card.href);
  await np.locator('section[id="'+card.section+'"]').waitFor();
 }
 for(const width of [320,390,1440]){
  await p.setViewportSize({width,height:900});
  await open();await p.locator('.route-card').first().click();
  await p.locator('.route-action').first().waitFor();
  assert.equal(await p.locator('.route-action').count(),6);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'worksheet overflow '+width);
 }
 const tasks=p.locator('article [data-task-id]');
 assert.equal(await tasks.count(),18);
 await tasks.first().check();
 assert.equal(await p.locator('.route-action strong').first().innerText(),'本路线已勾选 1 / 3');
 await p.locator('.route-action a[href="#view=desk"]').first().click();
 await p.locator('.desk-row a').click();
 await p.waitForFunction(()=>document.activeElement===document.querySelectorAll('article [data-task-id]')[1]);
 assert(await tasks.first().isChecked());
 await p.locator('.route-action a[href*="offline"]').first().click();
 await p.waitForURL(/offline.html#care/);
 await p.locator('#bundle-info li').first().waitFor();
 assert.equal(await p.inputValue('#bundle-select'),'care');
 const legacy=await ctx.newPage();
 await legacy.addInitScript(()=>Object.defineProperty(AbortSignal,'timeout',{value:undefined}));
 await legacy.goto(base+'/#content');
 await legacy.locator('article').first().waitFor();
 await legacy.route('**/data.*.json',r=>r.abort());
 await legacy.goto(base+'/?test=recovery#q=test');
 await legacy.getByRole('button',{name:'重新加载本页'}).waitFor();
 assert.equal(await legacy.locator('#reading a[href="read/index.html"]').count(),1);
 await legacy.unroute('**/data.*.json');
 await legacy.getByRole('button',{name:'重新加载本页'}).click();
 await legacy.locator('.result,.empty').first().waitFor();
 assert.equal(await legacy.inputValue('#search'),'test');
 await open();
 // Read every page in both renderers, including those without review flags.
 const widths=[320,390,1440], layoutErrors=[];
 const totals={documents:0,sections:0,tasks:0,layouts:0};
 for(const width of widths){
  await Promise.all([p.setViewportSize({width,height:900}),np.setViewportSize({width,height:900})]);
  for(const d of docs){
   const [interactive,standalone]=await Promise.all([
    p.evaluate(id=>{
     history.replaceState(null,'','#content='+id);
     navigate();
     return {
      width:document.documentElement.scrollWidth,
      path:current,
      ids:Array.from(document.querySelectorAll('article>section'),s=>s.id),
      tasks:Array.from(document.querySelectorAll('article [data-task-id]'),t=>t.dataset.taskId),
      boxes:document.querySelectorAll('article input[type=checkbox]').length
     };
    },d.contentId),
    (async()=>{
     await np.goto(base+'/read/'+d.contentId+'.html',{waitUntil:'load'});
     return np.evaluate(()=>({
      width:document.documentElement.scrollWidth,
      ids:Array.from(document.querySelectorAll('article>section'),s=>s.id),
      boxes:document.querySelectorAll('article input[type=checkbox]:disabled').length
     }));
    })()
   ]);
   assert.equal(interactive.path,d.path);
   assert.deepEqual(interactive.ids,d.sections.map(s=>'section-'+s.id),d.path);
   assert.deepEqual(standalone.ids,d.sections.map(s=>s.contentId),d.path);
   assert.deepEqual(interactive.tasks,d.sections.flatMap(s=>s.taskIds),d.path);
   assert.equal(interactive.boxes,standalone.boxes,d.path);
   if(standalone.width>width||interactive.width>width)layoutErrors.push([d.path,width,interactive.width,standalone.width]);
   if(width===widths[0]){
    totals.documents++;
    totals.sections+=standalone.ids.length;
    totals.tasks+=interactive.tasks.length;
   }
   totals.layouts+=2;
  }
 }
 console.log('Full reader coverage',totals);
 assert.deepEqual(layoutErrors,[],'Whole-page overflow (path, viewport, interactive, static): '+JSON.stringify(layoutErrors));
 assert.deepEqual(errors,[]);await browser.close();
 console.log(`PASS: ${cases.length} search cases, ambiguous/filtered/empty results, twelve direct and no-JS entries, review scope parity, keyboard and responsive layouts`);
})().catch(e=>{console.error(e);process.exit(1)});
