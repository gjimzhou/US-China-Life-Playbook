'use strict';
const $=id=>document.getElementById(id), repo='https://github.com/gjimzhou/US-China-Life-Playbook/blob/main/';
let docs=[], current='HOME.md', lastSearch='';
const route=(path,section='')=>'#'+new URLSearchParams({doc:path,...(section?{section}: {})}).toString();
function plain(s){return s.replace(/\]\([^)]*\)/g,']').replace(/[#*`>\[\]]/g,'').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim()}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
// Store reading indexes only. Resolve saved anchors through the same explicit aliases as links.
const bookmarkKey='us-china-playbook.bookmarks.v1';
let bookmarks=[], bookmarkRaw=null, bookmarkStorageAvailable=true;
function bookmarkWarning(message){$('bookmark-notice').hidden=false;$('bookmark-notice').textContent=message}
function readBookmarks(){
 try{
  const raw=localStorage.getItem(bookmarkKey);bookmarkRaw=raw;const data=raw?JSON.parse(raw):{version:1,items:[]};
  if(data.version!==1||!Array.isArray(data.items)||data.items.some(b=>!b||['path','section','title','docTitle'].some(k=>typeof b[k]!=='string'||!b[k].trim())))throw Error('Invalid bookmarks');
  const seen=new Set();bookmarks=data.items.filter(b=>{const key=JSON.stringify([b.path,b.section]);if(seen.has(key))return false;seen.add(key);return true});
 }catch{bookmarkStorageAvailable=false;bookmarkWarning('无法读取本地收藏。浏览器可能限制了存储，或收藏数据已损坏；原有数据未覆盖，仍可正常阅读。')}
}
function resolveBookmark(b){
 const doc=b.contentId?docs.find(d=>d.contentId===b.contentId):docs.find(d=>d.path===b.path||d.previousPaths.includes(b.path));if(!doc)return null;
 const matches=doc.sections.filter(s=>b.sectionId?s.contentId===b.sectionId:(s.id===b.section||s.aliases.includes(b.section)));
 return matches.length===1?{doc,section:matches[0]}:null;
}
function sameBookmark(b,path,id){const resolved=resolveBookmark(b);return resolved?resolved.doc.path===path&&resolved.section.id===id:b.path===path&&b.section===id}
function saveBookmarks(next){
 if(!bookmarkStorageAvailable){bookmarkWarning('本地收藏暂不可用，未保存此次操作；正文阅读不受影响。');return false}
 try{if(localStorage.getItem(bookmarkKey)!==bookmarkRaw){readBookmarks();bookmarkWarning('收藏数据已变化，请检查列表后重试；此次操作未覆盖原数据。');return false}next=next.map(b=>{const r=resolveBookmark(b);return r?{...b,contentId:r.doc.contentId,sectionId:r.section.contentId}:b});const raw=JSON.stringify({version:1,items:next});localStorage.setItem(bookmarkKey,raw);bookmarkRaw=raw;bookmarks=next;return true}
 catch{bookmarkWarning('收藏未能保存，原列表保持不变。请检查浏览器存储设置或空间；正文仍可正常阅读。');return false}
}
function updateBookmarkButtons(){
 for(const button of document.querySelectorAll('button[data-bookmark-section]')){
  const saved=bookmarks.some(b=>sameBookmark(b,button.dataset.bookmarkPath,button.dataset.bookmarkSection));
  button.textContent=saved?'已收藏 · 取消':'收藏';button.setAttribute('aria-pressed',String(saved));
  button.setAttribute('aria-label',(saved?'取消收藏：':'收藏：')+button.dataset.bookmarkTitle);
 }
}
function bookmarkButton(doc,section){
 const button=el('button',undefined,'bookmark-button');button.type='button';
 button.dataset.bookmarkPath=doc.path;button.dataset.bookmarkSection=section.id;button.dataset.bookmarkTitle=section.title==='概览'?doc.title:section.title;
 button.onclick=()=>{
  const saved=bookmarks.some(b=>sameBookmark(b,doc.path,section.id));Reader.event(saved?'bookmark_remove_click':'bookmark_click',doc,section);
  const next=saved?bookmarks.filter(b=>!sameBookmark(b,doc.path,section.id)):[...bookmarks,{path:doc.path,section:section.id,contentId:doc.contentId,sectionId:section.contentId,title:button.dataset.bookmarkTitle,docTitle:doc.title,savedAt:new Date().toISOString()}];
  if(saveBookmarks(next)){updateBookmarkButtons();$('bookmark-message').textContent=saved?'已取消收藏':'已收藏，可从“我的收藏”回访'}
 };return button;
}
function renderBookmarks(out){
 $('status').textContent='我的收藏 · '+bookmarks.length+' 条';document.title='我的收藏 · 中美双栖人生指南';
 out.append(el('h1','我的收藏'),el('p','收藏仅保存在当前浏览器，不会上传或跨设备同步。清理浏览器数据后可能丢失；这里仅保存章节和小节索引。','hint'));
 if(!bookmarks.length)out.append(el('p','还没有收藏。在正文小节或搜索结果旁点击“收藏”，即可从这里回访。','empty'));
 for(const b of bookmarks){
  const row=el('section',undefined,'saved-item');const resolved=resolveBookmark(b);
  row.append(el('p',b.docTitle,'source'));const h=el('h2');
  if(resolved){const a=el('a',resolved.section.title==='概览'?resolved.doc.title:resolved.section.title);a.href=route(resolved.doc.path,resolved.section.id);h.append(a)}
  else{h.textContent=b.title;row.append(el('p','此收藏暂时无法定位：原章节或小节已删除或变更。请在目录中查找；不会自动跳到其他内容。','hint'))}
  row.append(h);ReadingTools.revision(b,row);
  if(!resolved)row.append(el('p',b.path+' #'+b.section,'saved-location'));
  const remove=el('button','取消收藏');remove.type='button';remove.setAttribute('aria-label','取消收藏：'+b.title);
  remove.onclick=()=>{const index=bookmarks.indexOf(b);if(saveBookmarks(bookmarks.filter(item=>item!==b))){render();const buttons=out.querySelectorAll('.saved-item button');(buttons[Math.min(index,buttons.length-1)]||$('content')).focus();$('bookmark-message').textContent='已取消收藏'}};
  row.append(remove);out.append(row);
 }
}
function getBookmarks(){return bookmarks}
readBookmarks();
window.addEventListener('storage',event=>{if(event.key===bookmarkKey||event.key===null){bookmarkStorageAvailable=true;readBookmarks();if(new URLSearchParams(location.hash.slice(1)).get('view')==='bookmarks')render();else updateBookmarkButtons()}});
function safeMarkdown(text,path){
 const template=document.createElement('template');template.innerHTML=marked.parse(text);
 const allowed=new Set('P H1 H2 H3 H4 H5 H6 UL OL LI BLOCKQUOTE TABLE THEAD TBODY TR TH TD EM STRONG DEL CODE PRE HR BR A INPUT'.split(' '));
 for(const node of [...template.content.querySelectorAll('*')]){
  if(!allowed.has(node.tagName)){node.replaceWith(document.createTextNode(node.textContent));continue}
  const start=node.getAttribute('start');const href=node.getAttribute('href');const checked=node.hasAttribute('checked');
  for(const attr of [...node.attributes])node.removeAttribute(attr.name);
  if(node.tagName==='OL'&&/^[0-9]+$/.test(start||''))node.setAttribute('start',start);
  if(node.tagName==='INPUT'){node.type='checkbox';node.disabled=true;node.checked=checked;node.setAttribute('aria-label',checked?'已完成':'待完成')}
  if(node.tagName==='A'&&href){
   try{const url=new URL(href,new URL(path,location.href.split('#')[0]));
    if(!['https:','http:','mailto:'].includes(url.protocol)){node.replaceWith(document.createTextNode(node.textContent));continue}
    if(!/^[a-z]+:|^\/\//i.test(href)&&!href.startsWith('#')){
     const base=new URL('.',location.href);const relative=decodeURIComponent(url.pathname.slice(base.pathname.length));
     if(relative.startsWith('downloads/')){node.href=relative+url.hash;node.setAttribute('download','')}
     else node.href=docs.some(d=>d.path===relative)?route(relative,decodeURIComponent(url.hash.slice(1))):repo+relative+url.hash;
    }else if(href.startsWith('#')){node.href=route(path,decodeURIComponent(href.slice(1)));}
    else{node.href=url.href;node.rel='noopener noreferrer';if(['http:','https:'].includes(url.protocol)){node.target='_blank';node.classList.add('external')}}
   }catch{node.removeAttribute('href')}
  }
 }
 const modes={'指南解读':'guidance','决策框架':'decision','管理建议':'practice','经验建议':'practice','专业咨询准备':'consultation','规则说明':'rule'};
 for(const note of template.content.querySelectorAll('blockquote')){const mode=note.querySelector('strong')?.textContent.trim().match(/^内容性质：(.+?)[。；]?$/)?.[1];if(mode){note.classList.add('content-nature','nature-'+(modes[mode]||'mixed'));note.setAttribute('role','note');note.setAttribute('aria-label','内容性质：'+mode)}}
 for(const input of template.content.querySelectorAll('input[type="checkbox"]'))input.closest('li')?.classList.add('task-item');
 const referenceLabel=/(入口|办理|核验|查询|工具|求助|报案|投诉|参考|继续看|官方|去办|查资格|查风险|查州|找专业|找本地|外部|第一站|一键|直接|培训|学习|规则说明)/;
 for(const p of template.content.querySelectorAll('p')){
  const first=p.firstElementChild;
  if(first?.tagName==='STRONG'&&referenceLabel.test(first.textContent.trim()))p.classList.add('reference-links');
  if(first?.tagName==='STRONG'&&/^本项目实务建议[：:]?$/.test(first.textContent.trim())){p.classList.add('practice-advice');p.setAttribute('role','note');p.setAttribute('aria-label','经验建议，可按情境调整')}
 }
 for(const table of template.content.querySelectorAll('table')){
  if((table.rows[0]?.cells.length||0)<4)continue;
  const wrapper=el('div',undefined,'wide-table-scroll');wrapper.tabIndex=0;wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','宽表格，可左右滚动查看');
  const hint=el('p','表格较宽，可左右滑动；使用键盘时先选中表格，再按左右方向键。','wide-table-hint');
  table.before(hint,wrapper);wrapper.append(table);
 }
 return template.content;
}
const topics=[['生存、健康与医疗',1,6],['保险、责任、住房与车辆',7,10],['政府办事、财务与数字安全',11,16],['宠物、父母与家庭',17,21],['工作、家庭与社会关系',22,27],['婚姻、旅行与紧急应对',28,34],['遗产、购房与跨境事务',35,40]];
function directory(){
 const container=$('directory');container.replaceChildren();
 const appendLinks=(group,items)=>{for(const doc of items){const a=el('a',doc.title);a.href=route(doc.path);a.dataset.path=doc.path;group.append(a)}};
 for(const kind of ['正文','清单','参考']){
  const group=el('details');group.open=true;group.append(el('summary',kind));
  if(kind==='正文')for(const [name,start,end] of topics){const topic=el('details');topic.className='topic';topic.append(el('summary',name));appendLinks(topic,docs.filter(d=>d.kind===kind&&Number(d.path.slice(5,7))>=start&&Number(d.path.slice(5,7))<=end));group.append(topic)}
  else if(kind==='清单'){
   const categories=[['日常准备与资料',['action-plans','accounts-credit-start','subscriptions-large-purchases','device-number-transition','community-participation','independent-living','practical-life-map','service-booking','first-30-days','annual-review','emergency-sheet','life-events-index']],['医疗与照护',['fertility-adoption-planning','compound-life-disruption','routine-medical-appointment','pregnancy-family-preparation','medical-access-blocked','bill-payment-difficulty','mental-health-care','pregnancy-birth-loss','hospital-discharge-major-diagnosis','medication-access-problem','parents-emergency','care-needs-change']],['住房、工作与身份',['first-car-purchase','workplace-collaboration','starting-new-job','move-checklist','home-purchase','rental-lifecycle','job-loss','workplace-rights','workplace-injury-leave','identity-change','immigration-notice-rfe','jury-court-summons']],['家庭与宠物',['pet-adoption-boarding','cohabitation-blended-family','school-activity-enrollment','engagement-wedding','celebrations-social-support','marriage-checklist','separation-family-safety','adult-child-transition','school-support','death-administration','pet-loss','lost-pet']],['旅行、跨境与突发事件',['bank-account-restriction','international-travel','parents-us-visit','two-country-living','travel-disruption','long-term-relocation','cross-border-problem','cyber-incident','lost-wallet-documents','vehicle-roadside-ticket-tow','crime-victim','disaster-utility-outage','retirement-transition']]];
   const assigned=new Set();for(const [name,slugs] of categories){const items=docs.filter(d=>d.kind===kind&&slugs.some(s=>d.path==='checklists/'+s+'.md'));items.forEach(d=>assigned.add(d.path));if(items.length){const topic=el('details');topic.className='topic';topic.append(el('summary',name));appendLinks(topic,items);group.append(topic)}}
   const remaining=docs.filter(d=>d.kind===kind&&!assigned.has(d.path));if(remaining.length){const topic=el('details');topic.append(el('summary','其他场景'));appendLinks(topic,remaining);group.append(topic)}
  }else appendLinks(group,docs.filter(d=>d.kind===kind));container.append(group);
 }
}
const eventQueries=[
 {"phrases": ["12315打不开", "12315小程序", "12315提交后没回执"], "path": "book/12-中国政府与办事入口.md", "section": "3-消费投诉与违法举报要分清", "label": "12315 的其他提交渠道和收件确认"},
 {"phrases": ["网购投诉找哪里", "网店没有地址怎么投诉", "投诉电商平台找哪个部门"], "path": "book/12-中国政府与办事入口.md", "section": "3-消费投诉与违法举报要分清", "label": "投诉店铺或平台，先查受理地"},
 {"phrases": ["艺术品被盗怎么办", "被盗艺术品数据库"], "path": "book/40-高价值物品收藏与Luxury-Assets.md", "section": "8-保存来源凭证和原配附件", "label": "在美国报案和查失窃记录"},
 {"phrases": ["捡到我的狗要我先转钱", "寻宠被骗", "寻宠要验证码"], "path": "checklists/lost-pet.md", "section": "防诈骗", "label": "核实寻宠来电和付款要求"},
 {"phrases": ["有提前回美许可就能出境吗"], "path": "book/37-移民身份与文件维护.md", "section": "12-不能按朋友经历推断离境后果", "label": "提前回美许可与离境风险"},
 {"phrases": ["新冠疫苗表怎么看", "两地接种记录对不上"], "path": "book/02-预防医学.md", "section": "3-疫苗计划需要连同注释一起看", "label": "接种表的版本、脚注与两地记录"},
 {"phrases": ["宫颈癌筛查多久一次"], "path": "book/02-预防医学.md", "section": "14-五项常见筛查的适用年龄与间隔美国预防服务工作组建议", "label": "筛查年龄、间隔与适用条件"},
 {"phrases": ["成人倒地只有喘气"], "path": "book/03-紧急情况与急救.md", "section": "1-突然倒下无反应没有正常呼吸", "label": "无反应、呼吸异常，立即呼救并开始心肺复苏"},
 {"phrases": ["伤口有异物怎么止血"], "path": "book/03-紧急情况与急救.md", "section": "4-危及生命的外出血", "label": "危及生命的外出血与伤口异物"},
 {"phrases": ["一个人遇到严重过敏"], "path": "book/03-紧急情况与急救.md", "section": "5-严重过敏反应", "label": "严重过敏时呼救和用药的顺序"},
 {"phrases": ["成人噎住怎么办", "噎住还能咳嗽"], "path": "book/03-紧急情况与急救.md", "section": "6-成人严重气道异物梗阻噎住", "label": "成人噎住时看咳嗽、说话和呼吸"},
 {"phrases": ["父母换护照要重新登记EVUS吗"], "path": "book/29-旅行长期停留与全球Mobility.md", "section": "2-按本人身份核对入境要求", "label": "父母访美前核对签证更新电子系统（EVUS）登记"},
 {"phrases": ["美国护照上海转机", "240小时过境免签", "转机要取行李"], "path": "book/29-旅行长期停留与全球Mobility.md", "section": "4-转机是否需要入境或签证", "label": "过境看下一站、口岸和边检"},
 {"phrases": ["改签后药能带吗", "转机能带处方药吗"], "path": "checklists/international-travel.md", "section": "医疗与药物", "label": "改线后逐段查携药许可和安检"},
 {"phrases": ["I-765寄到哪里", "工卡续期地址"], "path": "book/37-移民身份与文件维护.md", "section": "9-分开核对停留资格和工作许可", "label": "按资格类别查 I-765 寄件地址"},
 {"phrases": ["绿卡离美刚好一年", "回美证寄到哪里", "I-131旧地址"], "path": "book/37-移民身份与文件维护.md", "section": "13-永久居民长期离境前须核对的三项要求", "label": "返美旅行证件及回美证寄件地址"},
 {"phrases": ["I-751网页打不开", "婚姻绿卡解除条件"], "path": "book/37-移民身份与文件维护.md", "section": "15-有条件永久居民怎样申请解除条件", "label": "婚姻类解除条件申请的递交时间与寄件地址"},
 {"phrases": ["N-400换版", "入籍旧表还能用吗"], "path": "book/37-移民身份与文件维护.md", "section": "16-入籍资格不只取决于绿卡年数", "label": "入籍申请的版次、递交日和邮戳"},
 {"phrases": ["疫苗表日期不一致"], "path": "book/02-预防医学.md", "section": "3-疫苗计划需要连同注释一起看", "label": "疫苗表日期不一致"},
 {"phrases": ["查不到会计师执照"], "path": "book/27-律师CPA医生保险经纪怎么找.md", "section": "不同税务资质分别向谁核实", "label": "查不到会计师执照"},
 {"phrases": ["家人去世不知道保单在哪"], "path": "book/35-死亡后的实际操作与Estate-Administration.md", "section": "10-个人购买的寿险另行追踪", "label": "家人去世不知道保单在哪"},
 {"phrases": ["人在国内怎么查移民案件"], "path": "book/37-移民身份与文件维护.md", "section": "21-收到补件或面试通知立即安排处理", "label": "人在国内怎么查移民案件"},
 {"phrases": ["移民局在线请求报错"], "path": "book/37-移民身份与文件维护.md", "section": "21-收到补件或面试通知立即安排处理", "label": "移民局在线请求报错"},
 {"phrases": ["工卡寄到旧地址"], "path": "checklists/lost-wallet-documents.md", "section": "工作许可卡遗失或迟迟未收到", "label": "工卡寄到旧地址"},
 {"phrases": ["移民申请处理时间打不开"], "path": "book/37-移民身份与文件维护.md", "section": "21-收到补件或面试通知立即安排处理", "label": "移民申请处理时间打不开"},
 {"phrases": ["移民案件多久能催"], "path": "book/37-移民身份与文件维护.md", "section": "21-收到补件或面试通知立即安排处理", "label": "移民案件多久能催"},
 {"phrases": ["父母入境记录网页打不开"], "path": "book/37-移民身份与文件维护.md", "section": "3-入境后核对-i-94-记录和相关批准文件", "label": "父母入境记录网页打不开"},
 {"phrases": ["孩子从国内转学需要特殊教育"], "path": "book/21-孩子教育Childcare与家庭规划.md", "section": "入学后遇到困难如何向学校提出请求", "label": "孩子从国内转学需要特殊教育"},
 {"phrases": ["人在美国怎么委托家人投诉商家"], "path": "book/12-中国政府与办事入口.md", "section": "3-消费投诉与违法举报要分清", "label": "人在美国怎么委托家人投诉商家"},
 {"phrases": ["在国内怎么找美国法律援助"], "path": "book/27-律师CPA医生保险经纪怎么找.md", "section": "律师转介目录是起点", "label": "在国内怎么找美国法律援助"},
 {"phrases": ["志愿项目没收到申请"], "path": "book/25-如何建立美国本地社会基础设施.md", "section": "志愿服务先考虑服务对象", "label": "志愿项目没收到申请"},
 {"phrases": ["学校发的504链接打不开"], "path": "checklists/school-support.md", "section": "第504节支持与个别化教育计划有何区别", "label": "学校发的504链接打不开"},
 {"phrases": ["医院说欠费不给病历"], "path": "book/06-医疗记录药物与跨境Continuity.md", "section": "3-不要只依赖医院患者平台", "label": "医院说欠费不给病历"},
 {"phrases": ["举报联邦项目骗款"], "path": "book/11-美国政府到底找谁.md", "section": "14-问题未解决时区分三种求助方式", "label": "举报联邦项目骗款"},
 {"phrases": ["美国父母最近常漏餐"], "path": "book/20-父母养老与远程照护.md", "section": "2-为父母安排当地联系人", "label": "美国父母最近常漏餐"},
 {"phrases": ["下周照护人不能来"], "path": "book/20-父母养老与远程照护.md", "section": "2-为父母安排当地联系人", "label": "下周照护人不能来"},
 {"phrases": ["给美国父母找送餐服务"], "path": "book/20-父母养老与远程照护.md", "section": "2-为父母安排当地联系人", "label": "给美国父母找送餐服务"},
 {"phrases": ["在中国联系不上美国使馆"], "path": "book/29-旅行长期停留与全球Mobility.md", "section": "20-护照遗失按签发国流程补办", "label": "在中国联系不上美国使馆"},

 {"phrases": ["年底怎么查税款有没有交重"], "path": "checklists/annual-review.md", "section": "缴款与申报对账表", "label": "缴款与申报对账表"},
 {"phrases": ["回国时美国住处被撬了"], "path": "checklists/crime-victim.md", "section": "入室盗窃或住宅被闯入", "label": "入室盗窃或住宅被闯入"},
 {"phrases": ["主邮箱被人登录了"], "path": "checklists/cyber-incident.md", "section": "主要邮箱被入侵", "label": "主要邮箱被入侵"},
 {"phrases": ["收到煮沸饮水通知"], "path": "checklists/disaster-utility-outage.md", "section": "停水煮沸饮水通知或水质问题", "label": "停水、煮沸饮水通知或水质问题"},
 {"phrases": ["国内家人出事谁能到场"], "path": "checklists/emergency-sheet.md", "section": "中国现场支援", "label": "中国现场支援"},
 {"phrases": ["移民局来信要补材料"], "path": "checklists/immigration-notice-rfe.md", "section": "补件通知request-for-evidencerfe", "label": "补件通知（RFE / Request for Evidence）"},
 {"phrases": ["寄养的猫丢了怎么查芯片"], "path": "checklists/lost-pet.md", "section": "立即核对芯片登记信息", "label": "立即核对芯片登记信息"},
 {"phrases": ["结婚后先办哪些手续"], "path": "checklists/marriage-checklist.md", "section": "婚后按实际期限办理", "label": "婚后按实际期限办理"},
 {"phrases": ["第一次约心理咨询问什么"], "path": "checklists/mental-health-care.md", "section": "第一次联系时直接问这些", "label": "第一次联系时直接问这些"},
 {"phrases": ["宠物在家去世怎么办"], "path": "checklists/pet-loss.md", "section": "如果宠物刚刚在家里去世", "label": "如果宠物刚刚在家里去世"},
 {"phrases": ["刚验出怀孕怎么找产科"], "path": "checklists/pregnancy-birth-loss.md", "section": "验孕阳性后怎样预约第一次产检", "label": "验孕阳性后，怎样预约第一次产检"},
 {"phrases": ["分居前问律师什么"], "path": "checklists/separation-family-safety.md", "section": "尽早问家庭法律师的问题", "label": "尽早问家庭法律师的问题"},
 {"phrases": ["在国内总错过美国客服回电"], "path": "checklists/service-follow-up.md", "section": "怎样约定回电预约服务查账和询问退件原因", "label": "回电、预约、账单与退件的问法"},
 {"phrases": ["工伤后医生怎么写工作限制"], "path": "checklists/workplace-injury-leave.md", "section": "医生的工作限制要具体", "label": "医生的工作限制要具体"},
 {"phrases": ["离职邮箱失效怎么跟进投诉"], "path": "checklists/workplace-rights.md", "section": "没有回应或出现新问题", "label": "没有回应或出现新问题"},

 {"phrases": ["人在国内怎么退租", "回国后押金支票收不到"], "path": "checklists/rental-lifecycle.md", "section": "押金和最终账单", "label": "人已回国，押金支票寄到了美国旧址"},
 {"phrases": ["回国后美国号码收不到验证码", "旧号停了怎么登录银行"], "path": "checklists/device-number-transition.md", "section": "迁移失败时联系谁", "label": "在中国能收到普通短信，银行验证码却没来"},
 {"phrases": ["父母回国后检查结果还没出", "出院后病理报告没出来"], "path": "checklists/hospital-discharge-major-diagnosis.md", "section": "首次复诊前要确认什么", "label": "父母已回国，美国医院还有报告没出"},
 {"phrases": ["人在中国赶不上美国入职", "回美航班取消怎么入职"], "path": "checklists/starting-new-job.md", "section": "入职前分别找对负责人", "label": "回美航班取消，赶不上入职第一天"},
 {"phrases": ["海运家具比人先到", "回美国行李没人签收"], "path": "checklists/move-checklist.md", "section": "中美迁居或长期停留", "label": "海运家具先到，人还在另一边"},
 {"phrases": ["人在国内怎么参加宝宝派对", "跨国单身派对怎么分摊"], "path": "checklists/celebrations-social-support.md", "section": "主办一次活动的顺序", "label": "人在中国，受邀参加美国宝宝派对或单身派对"},
 {"phrases": ["我在国内谁接孩子放学", "回国期间伴侣接孩子"], "path": "checklists/cohabitation-blended-family.md", "section": "重组家庭先确认谁能为孩子办理什么", "label": "家长在国内，伴侣第一次去美国学校接孩子"},
 {"phrases": ["回国养老第一笔退休金没到", "退休金没到账找谁"], "path": "checklists/retirement-transition.md", "section": "收入与账户逐个确认", "label": "回国养老，第一笔退休金没到账"},
 {"phrases": ["改姓后银行不认新护照", "中英文姓名对不上怎么办"], "path": "checklists/identity-change.md", "section": "更新被退回时", "label": "改姓后，银行说新护照姓名对不上"},
 {"phrases": ["人在国内美国退货快过期", "回国后退货标签过期"], "path": "checklists/subscriptions-large-purchases.md", "section": "收货异常与退款分工", "label": "在国内发现美国退货期限快到了"},
 {"phrases": ["行李没到明天就回国", "转机行李晚到人已离境"], "path": "checklists/travel-disruption.md", "section": "行李没有到", "label": "行李没到，明天就离开这座城市"},
 {"phrases": ["人在国内怎么验房交割", "回国赶不上最终走查"], "path": "checklists/home-purchase.md", "section": "交割前最后一次现场检查", "label": "买家在中国，交割前的维修还没完成"},

 {"phrases": ["在中国和美国同事约会议"], "path": "checklists/workplace-collaboration.md", "section": "先确认在哪里工作再约跨时区协作"},
 {"phrases": ["两个经理都要我先做"], "path": "checklists/workplace-collaboration.md", "section": "任务说不清时先确认交付和优先级"},
 {"phrases": ["老板说我不够主动怎么办"], "path": "checklists/workplace-collaboration.md", "section": "求助和反馈要带着具体问题"},
 {"phrases": ["和同事意见不一致怎么处理"], "path": "checklists/workplace-collaboration.md", "section": "意见冲突先区分事实方案和决定权"},
 {"phrases": ["不想参加同事下班聚餐"], "path": "checklists/workplace-collaboration.md", "section": "同事邀请礼物和费用怎样回复"},
 {"phrases": ["回国请假工作怎么交接"], "path": "checklists/workplace-collaboration.md", "section": "请假或离境前和同事确认工作交接"},

 {"phrases": ["刚到美国没有银行账户"], "path": "checklists/accounts-credit-start.md", "section": "开户前先取得材料清单"},
 {"phrases": ["第一次建信用回国怎么维护"], "path": "checklists/accounts-credit-start.md", "section": "申请第一张信用卡"},
 {"phrases": ["回国前取消订阅退路由器"], "path": "checklists/subscriptions-large-purchases.md", "section": "退订后怎样核对最后一笔账单"},
 {"phrases": ["人在中国美国家具退货"], "path": "checklists/subscriptions-large-purchases.md", "section": "收货异常与退款分工"},
 {"phrases": ["第一次领养宠物接回家"], "path": "checklists/pet-adoption-boarding.md", "section": "首次接回家的办理顺序"},
 {"phrases": ["人在中国寄养满房接不回"], "path": "checklists/pet-adoption-boarding.md", "section": "返程延误与接回当天"},
 {"phrases": ["同居一方回国怎么分摊费用"], "path": "checklists/cohabitation-blended-family.md", "section": "合住前先商量各自的责任"},
 {"phrases": ["重组家庭孩子跨境接送"], "path": "checklists/cohabitation-blended-family.md", "section": "重组家庭先确认谁能为孩子办理什么"},
 {"phrases": ["两国辅助生殖怎么衔接"], "path": "checklists/fertility-adoption-planning.md", "section": "治疗前书面确认两地分工"},
 {"phrases": ["从中国收养孩子到美国"], "path": "checklists/fertility-adoption-planning.md", "section": "先确认能否办理跨境收养"},
 {"phrases": ["中国检查美国专科没收到"], "path": "checklists/routine-medical-appointment.md", "section": "转诊到美国专科时怎样交接两地的检查资料"},
 {"phrases": ["回国前归还租赁汽车"], "path": "checklists/first-car-purchase.md", "section": "长期离境前归还租赁车辆"},
 {"phrases": ["换手机旧号码银行验证"], "path": "checklists/device-number-transition.md", "section": "按这个顺序迁移与测试"},
 {"phrases": ["回国前学校志愿者交接"], "path": "checklists/community-participation.md", "section": "离境前交接志愿工作"},
 {"phrases": ["照护者退出下一班没人"], "path": "checklists/compound-life-disruption.md", "section": "照护者离开前怎样安排接班"},
 {"phrases": ["失业又要搬家回国"], "path": "checklists/compound-life-disruption.md", "section": "失业时又要搬家或离境分别联系哪四方"},

 {"phrases": ["新生儿回中国办什么证"], "path": "checklists/pregnancy-family-preparation.md", "section": "出院时确认母婴各自的照护安排"},
 {"phrases": ["改名护照原件寄走了"], "path": "checklists/identity-change.md", "section": "按原件使用时间安排更新顺序"},
 {"phrases": ["父母看不到大学学费账单"], "path": "checklists/adult-child-transition.md", "section": "分别确认学校医疗和财务权限"},
 {"phrases": ["在中国丢美国护照"], "path": "checklists/lost-wallet-documents.md", "section": "在境外丢美国护照"},
 {"phrases": ["带狗回中国再回美国"], "path": "book/17-宠物Operating-System.md", "section": "17-离美前核对宠物返美要求"},
 {"phrases": ["人在国外安排葬礼"], "path": "checklists/death-administration.md", "section": "先确认安全家属照护和遗体安置"},
 {"phrases": ["外国护照回国挂号失败"], "path": "book/05-中国医疗系统怎么用.md", "section": "6-出发前测试预约与身份登记"},
 {"phrases": ["出院上门服务没来"], "path": "checklists/hospital-discharge-major-diagnosis.md", "section": "出院前逐项确认"},
 {"phrases": ["人在中国收到美国传票"], "path": "checklists/jury-court-summons.md", "section": "第一步看谁签发要求你做什么"},
 {"phrases": ["中国体检报告美国看医生"], "path": "book/02-预防医学.md", "section": "7-正常与异常都需要解释"},
 {"phrases": ["人在中国安排美国装修"], "path": "book/09-住房物业与Contractor.md", "section": "8-许可要求向主管部门确认"},
 {"phrases": ["第一次给保姆发工资"], "path": "book/39-家庭雇员Nanny家政与Payroll.md", "section": "4-第一次发薪前要办哪些手续"},
 {phrases:["全家分批回国搬家"],path:"checklists/long-term-relocation.md",section:"原居住地与目的地分别要办什么"},
 {phrases:["迁回美国先取消哪些服务"],path:"checklists/long-term-relocation.md",section:"原居住地与目的地分别要办什么"},
 {phrases:["人在美国给父母找照护"],path:"checklists/care-needs-change.md",section:"根据照护需求选择服务"},
 {phrases:["照护阿姨突然不来了"],path:"checklists/care-needs-change.md",section:"先试用部分服务再决定是否增加"},
 {phrases:["美国汇款中国没到账", "中国汇款美国被退回", "跨境汇款到账少了", "汇款成功对方没收到"],path:'checklists/cross-border-problem.md',section:'汇款收款失败'},
 {phrases:["人在中国美国银行冻结", "银行要求回美国网点"],path:'checklists/bank-account-restriction.md',section:"针对不同限制分别处理"},
 {phrases:["美国账户冻结工资怎么办"],path:'checklists/bank-account-restriction.md',section:"安排日常收支"},
 {phrases:["美国银行关户支票寄到中国"],path:'checklists/bank-account-restriction.md',section:"针对不同限制分别处理"},

 {phrases:["回国航班取消转机怎么办", "分开买的机票赶不上"],path:'checklists/travel-disruption.md',section:"先解决今晚与下一段行程"},
 {phrases:["回国行李没到又要走"],path:'checklists/travel-disruption.md',section:"行李没有到"},
 {phrases:["航班取消退款没到账"],path:'checklists/travel-disruption.md',section:"对方没有兑现或迟迟不回复"},

 {phrases:["回国两个月美国房子没人管", "人在国外收到限期信件", "人在中国美国房子漏水"],path:'checklists/two-country-living.md',section:'出行前安排两地的住所维护和信件转交'},
 {phrases:['人在美国委托国内亲友','回不了国怎么委托'],path:'checklists/cross-border-problem.md',section:'本人不能到场'},
 {phrases:['美国结婚证中国使用','新泽西附加证明书'],path:'checklists/cross-border-problem.md',section:'对方说需要公证认证'},
 {phrases:['材料寄到但没受理'],path:'checklists/cross-border-problem.md',section:'跨境补件的完成标准'},
 {phrases:['回国收不到银行验证码','中国号码在美国收不到短信','人在国外换手机号','手机丢了怎么付款'],path:'checklists/two-country-living.md',section:'手机丢了也能联系和付款'},
 {phrases:['父母探亲保险怎么买','父母保险既往症'],path:'checklists/parents-us-visit.md',section:'对照保单逐项询问保障范围'},
 {phrases:['父母i94查不到','父母停留日期不对'],path:'checklists/parents-us-visit.md',section:'随身资料与抵达后的三件事'},
 {phrases:['父母回国后医疗理赔'],path:'checklists/parents-us-visit.md',section:'生病或行程改变时'},
 {phrases:['人在美国父母在中国住院','国内没人陪护'],path:'checklists/parents-emergency.md',section:'住院当天家属如何分工'},
 {phrases:['异地医保结算失败'],path:'checklists/parents-emergency.md',section:'跨省住院或门诊如何办理医保结算'},
 {phrases:['从中国回美国续药','从美国回中国带药','跨境病历怎么转','药不够等到预约'],path:'checklists/two-country-living.md',section:'两地就医怎样交接病历和药物'},
 {phrases:["第一次买车", "二手车检查", "提车登记"],path:'checklists/first-car-purchase.md'},
 {phrases:["孩子入学报名", "夏令营报名", "课外班报名"],path:'checklists/school-activity-enrollment.md'},
 {phrases:["第一次约医生", "常规就医", "就诊后结果"],path:'checklists/routine-medical-appointment.md'},

 {phrases:['新工作入职','第一次上班','入职手续','第一张工资单'],path:'checklists/starting-new-job.md'},
 {phrases:['第一次自己住','独立生活','第一次合租','水电网开户'],path:'checklists/independent-living.md'},
 {phrases:["第一次办事", "生活筹备"],path:'checklists/practical-life-map.md'},
 {phrases:["找摄影师", "订化妆师", "订鲜花蛋糕", "找服务"],path:'checklists/service-booking.md'},
 {phrases:["baby shower", "单身派对", "组织聚会", "送礼", "人情世故"],path:'checklists/celebrations-social-support.md'},
 {phrases:["办婚礼", "订婚", "结婚登记"],path:'checklists/engagement-wedding.md'},
 {phrases:["准备生孩子", "产后帮助", "准备托育"],path:'checklists/pregnancy-family-preparation.md'},

 {phrases:['刚到美国','初到美国'],path:'checklists/first-30-days.md',label:'刚到美国：按实际情况选择准备事项'},
 {phrases:['收到医疗账单'],path:'book/04-美国医疗系统怎么用.md',section:'5-理赔说明不是付款账单',label:'先区分理赔说明与付款账单'},
 {phrases:['看病太贵'],path:'book/04-美国医疗系统怎么用.md',section:'15-收到高额账单后核对明细与异议期限',label:'医疗费用：先核对账单与适用帮助'},
 {phrases:['爸妈来美国','父母来美国','父母赴美探亲','父母来美探亲'],path:'checklists/parents-us-visit.md',label:'父母赴美探亲：从准备到返程'},
 {phrases:['两地生活','中美往返','两边轮流住'],path:'checklists/two-country-living.md'},
 {phrases:['父母需要照护'],path:'checklists/care-needs-change.md'},
 {phrases:['丢了工作医保怎么办','失业或保险中断'],path:'checklists/job-loss.md',section:'医保衔接',label:'失去雇主医保后，比较参保选择与申请期限'},
 {phrases:['国内文件美国能用吗'],path:'checklists/cross-border-problem.md',label:'跨境文件：先确认接收机构与具体要求'},
 {phrases:['收到通知不知道怎么办','收到政府通知'],path:'checklists/life-events-index.md',section:'工作钱账户与正式通知',label:'先看收到什么通知，再查谁负责处理'},
 {phrases:['准备回国'],path:'checklists/international-travel.md'},

 {phrases:['父母住院','父母在中国突然住院','父亲住院','母亲住院','爸爸住院','妈妈住院'],path:'checklists/parents-emergency.md',section:'住院当天家属如何分工'},
 {phrases:['医疗保险拒赔','医保拒赔','健康保险拒赔'],path:'book/04-美国医疗系统怎么用.md',section:'6-拒赔后先弄清原因再走书面程序',label:'医疗保险拒赔：原因、申诉与期限'},
 {phrases:['保险拒赔'],exact:true,path:'book/04-美国医疗系统怎么用.md',section:'6-拒赔后先弄清原因再走书面程序',label:'如果是医疗保险：拒赔申诉与期限'},
 {phrases:['保险拒赔'],exact:true,path:'book/07-保险与灾难风险.md',section:'15-出险后先确保安全再防止损失扩大',label:'其他保险：核对保单、理赔与争议渠道'},
 {phrases:['约不到医生','没有医生接诊','牙医约不到'],path:'checklists/medical-access-blocked.md'},
 {phrases:['账单付不起','付不起医药费','收到催收'],path:'checklists/bill-payment-difficulty.md'},
 {phrases:['银行账户冻结','银行卡被冻结','银行关户'],path:'checklists/bank-account-restriction.md'},
 {phrases:['航班取消','行李没到','飞机延误'],path:'checklists/travel-disruption.md'},
 {phrases:['宠物死了','狗死了','猫死了','宠物去世'],path:'checklists/pet-loss.md'},
 {phrases:['狗丢了','猫丢了','宠物走失'],path:'checklists/lost-pet.md'},
 {phrases:['钱包丢了','工卡丢了','护照丢了'],path:'checklists/lost-wallet-documents.md'},
 {phrases:['药没了','药拿不到','药店没药'],path:'checklists/medication-access-problem.md'},
 {phrases:['学校不给评估','学校评估','孩子转学'],path:'checklists/school-support.md'},
 {phrases:['刚出院','医院出院'],path:'checklists/hospital-discharge-major-diagnosis.md'},
 {phrases:['车被拖了','车不见了','车抛锚'],path:'checklists/vehicle-roadside-ticket-tow.md'},
 {phrases:['被裁员','失业了'],path:'checklists/job-loss.md'}
];
const aliases=[['医保','医疗保险','health insurance','health plan'],['信用冻结','credit freeze'],['遗嘱','will'],['家庭雇员','保姆','nanny','household employee'],['附加证明书','apostille'],['失业','裁员','layoff','job loss'],['搬家','迁居','move'],['保险理赔说明','eob','explanation of benefits'],['网络内','in-network','in network'],['预缴税','预估税','estimated tax'],['通行密钥','passkey']];
const normalizeSearch=value=>value.normalize('NFKC').toLowerCase().replace(/[?？。，,！!]+$/u,'').trim();
const searchIndex=new WeakMap();
function searchable(d,s){
 if(!searchIndex.has(s))searchIndex.set(s,normalizeSearch(d.title+' '+s.markdown));
 return searchIndex.get(s);
}
function searchTerms(query){const exact=aliases.find(g=>g.includes(query));return exact?[exact]:query.split(/\s+/).filter(Boolean).map(t=>aliases.find(g=>g.includes(t))||[t])}
// Each row describes one intent. Terms in a group are alternatives. All groups must match.
// No query text leaves this reader. Explicit editorial mappings still take precedence.
const intents=[
 ['separation-family-safety','如果存在暴力','设备监控、威胁与安全支持',/家暴|家庭暴力|伴侣暴力|被监控|被跟踪|强制控制|跟踪软件|监视我/],
 ['separation-family-safety','如果存在暴力','亲密关系中的安全风险',/老公|老婆|伴侣|前任|对象|配偶|丈夫|妻子|家人/,/跟踪|打我|监控|监视|威胁|定位|动手/],
 ['parents-emergency','住院当天家属如何分工','父母住院时，陪护家属与异地亲人怎样分工',/父母|爸爸|妈妈|爸|妈|母亲|父亲|家人|老人|国内|中国/,/住院|进了?医院|送医|急诊|进了?icu|送到医院|在医院/],
 ['hospital-discharge-major-diagnosis','出院前逐项','出院前要拿到什么',/出院|离院|discharge/],
 ['care-needs-change','先区分','照护安排如何调整',/护工|陪护|照护者|看护|护理员/,/请假|换人|不来|缺|离职|辞职|找|请/],
 ['parents-us-visit','随身资料','探亲抵达后核对入境与停留记录',/妈妈|爸爸|父母|长辈|老人|探亲|爸妈|父亲|母亲/,/探亲|停留|待多久|能待|能住|逗留|哪天走|哪天得走|何时走|几时走|来美国/],
 ['37','3-入境后','查询获准停留时间与入境记录',/i94|入境记录|能待多久|最晚离境|合法停留/],
 ['job-loss','医保衔接','离职或裁员后的保障衔接',/被裁|裁了|裁掉|辞退|失业|裁员|丢工作|没工作|离职|layoff|下岗|开除|cobra/],
 ['04','5-理赔说明','先核对账单与保险理赔说明',/医院|保险|医疗|医保|eob|看病|急诊/,/账单|收费|付了|交钱|要钱|付钱|催款|缴费|bill|还要付|扣款/],
 ['bill-payment-difficulty','医疗账单','医疗费用暂时无力支付',/医院|医疗|看病/,/没钱|没法付|不起|付不了|困难|没保险/],
 ['medication-access-problem','先确认能否安全等待','续药受阻或药物将用完',/药|处方|refill/,/用完|吃完|没了|不够|续|断药|买不到|开不到|配不到|没货|快没|refill/],
 ['two-country-living','两地就医怎样交接病历和药物','两地用药与诊所交接',/药|处方|病历/,/回国|回美|跨境|美国|中国|国内/],
 ['device-number-transition','今天先列','更换手机或号码前，检查哪些账户需要更新',/换手机|换号|换机|转网|转号|旧号|换了手机|携号|手机换|迁移号码|换了号码|转运营商|手机号变/],
 ['two-country-living','手机丢了','在境外恢复登录与付款',/验证码|收不到短信|短信收不到|手机丢|手机不见|短信验证|收不到码|登不上|无法登录/],
 ['bank-account-restriction','核实账户状态排查安全风险','银行账户或银行卡无法使用',/银行|账户|账号|信用卡|借记卡|卡片/,/冻结|受限|锁|用不了|拒付|封|不能用|刷不了|限制|被停|无法使用/],
 ['lost-wallet-documents','','证件遗失、被盗与补办',/护照|钱包|证件|绿卡|驾照|passport/,/丢|遗失|找不到|补办|不见|被偷|被盗|lost/],
 ['rental-lifecycle','押金和','退租、押金与最后一笔账单',/押金|securitydeposit|退租|搬走退钱/],
 ['38','12-海外金融账户报告的合计门槛与签字权','跨境账户申报与资料准备',/fbar|fin(cen)?114|海外账户|境外账户|中国银行|国内银行|国外银行|国内存款|中国存款/,/fbar|fin(cen)?114|账户|申报|报税|报给|要报|用报|税局|irs/],
 ['school-support','入学或','孩子初次入学与转学',/转学|入学|上学|学区|学校报名|读小学|读初中|读高中|enrollment/],
 ['school-support','','校内学习支持与评估',/iep|504计划|特殊教育|学校评估|学习障碍/],
 ['pet-loss','如果宠物刚刚','宠物离世后的安排',/宠物|狗狗|小狗|小猫|猫咪|爱犬|爱猫/,/死亡|过世|去世|离世|死了|走了/],
 ['07','15-出险后','保险理赔与争议渠道',/保险|保单|理赔|车险/,/补件|补材料|补交材料|补资料/],
 ['school-support','','学校要求补材料',/学校|校方|学区/,/补件|补材料|补交材料|补资料/],
 ['subscriptions-large-purchases','先找到','核对扣费方与收费记录',/酒店|宾馆|旅馆/,/押金|扣钱|扣款/],
 ['death-administration','','家人去世后的办理顺序',/死亡证明|身故|过世|去世|离世|走了怎么办|丧事|葬礼|丧葬|丧亲/],
 ['35','18-区分','遗产管理与相关税务',/probate|遗产管理|遗产申报|遗产税|form706/],
 ['39','3-按年度','雇人照护、发薪与工资税',/保姆|阿姨|月嫂|家政|家庭雇员|nanny|雇人带娃/],
 ['travel-disruption','改签还是申请退款','航班中断、改签与退款',/航班|航空|飞机|机票|航司|flight/,/停飞|取消|不飞|延误|退款|退钱|拿回|改签|延迟|退票|cancel/],
 ['immigration-notice-rfe','补件通知','核对补件通知与送达',/rfe|补件|补材料|补交材料|补充材料|补资料|补交文件|补充证据|补文件/],
 ['13','9-写清每个账户的用途','按供款年度核对 401(k) 和 IRA',/401k|403b|退休供款|退休金上限|ira供款|供款限额/],
 ['10','17-遗产税与赠与税要按年度核对','按赠与年度查相应规则',/赠与税|赠与额度|免税赠与|赠与限额|gift(tax|exclusion)/],
 ['12','3-消费投诉','网购投诉、受理地与备用渠道',/12315|网购投诉|投诉商家|投诉店铺/],
 ['cross-border-problem','对方说','核对文件认证与接收条件',/apostille|海牙认证|附加证明书/],
 ['03','0-先报告','紧急情况先说明地点与当前危险',/失去意识|不省人事|没有呼吸|昏迷|急救|叫救护车/]
];
function conceptResults(query,docs){
 const q=query.replace(/[\s,，。、？?()（）.·_\-]/gu,'').replace(/[護來幾進轉臺灣國電機號銀賬戶證藥補辦領媽親學轉學險醫費錢凍結遺產歸飛繳養賃]/g,c=>({
  護:'护',來:'来',幾:'几',進:'进',臺:'台',灣:'湾',國:'国',電:'电',機:'机',號:'号',銀:'银',賬:'账',戶:'户',證:'证',藥:'药',補:'补',辦:'办',領:'领',媽:'妈',親:'亲',學:'学',轉:'转',險:'险',醫:'医',費:'费',錢:'钱',凍:'冻',結:'结',遺:'遗',產:'产',歸:'归',飛:'飞',繳:'缴',養:'养',賃:'赁'
 })[c]||c);
 if(!q)return [];
 const matched=[];
 for(const [key,start,label,...groups] of intents){
  if(!groups.every(rx=>rx.test(q)))continue;
  if(key==='death-administration'&&/宠物|狗狗|小狗|小猫|猫咪|爱犬|爱猫/.test(q))continue;
  if(key==='immigration-notice-rfe'&&!/移民|rfe|uscis|绿卡|入籍|签证/.test(q)&&!/^补件(信|通知)?$/.test(q))continue;
  if(key==='rental-lifecycle'&&/酒店|宾馆|旅馆|租车|诈骗/.test(q))continue;
  const d=docs.find(d=>key.length===2?d.path.startsWith('book/'+key+'-'):d.path==='checklists/'+key+'.md');
  if(!d||matched.some(m=>m.path===d.path))continue;
  const section=start?d.sections.find(s=>s.id.startsWith(start))?.id:undefined;
  matched.push({path:d.path,section,label});
  if(matched.length===3)break;
 }
 return matched;
}
function suggestions(query,docs){
 const explicit=eventQueries.filter(e=>query&&e.phrases.some(p=>e.exact?query===normalizeSearch(p):query.includes(normalizeSearch(p)))).filter(e=>docs.some(d=>d.path===e.path&&(!e.section||d.sections.some(s=>s.id===e.section))));
 const concepts=conceptResults(query,docs);
 const urgent=concepts.filter(x=>x.path.includes('separation-family-safety')||x.path.startsWith('book/03-'));
 if(explicit.length&&!urgent.length)return explicit;
 const combined=[...urgent,...explicit,...concepts];
 return combined.filter((x,i)=>combined.findIndex(y=>y.path===x.path&&y.section===x.section)===i).slice(0,4);
}

function syncSearch(){
 const params=new URLSearchParams({doc:current});
 for(const [id,key] of [['search','q'],['priority','priority'],['evidence','evidence']])if($(id).value.trim())params.set(key,$(id).value.trim());
 history.replaceState(null,'','#'+params);if(docs.length)render();
}
function render(){
 Reader.beforeRender();
 const query=normalizeSearch($('search').value), priority=$('priority').value,evidence=$('evidence').value;
 const out=$('reading');out.replaceChildren();
 document.querySelectorAll('#directory a').forEach(a=>{const active=a.dataset.path===current;a.classList.toggle('active',active);if(active){let parent=a.parentElement;while(parent&&parent!==$('directory')){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}}});
 const view=new URLSearchParams(location.hash.slice(1)).get('view');
 document.body.classList.toggle('utility-view',Boolean(view||query||priority||evidence));
 if(['已在本浏览器标记完成。','已取消完成标记。'].includes($('reader-message').textContent))$('reader-message').hidden=true;
 const savedView=view==='bookmarks';
 if(['tools','paths','desk'].includes(view)){document.querySelector('.intro').hidden=true;$('status').textContent=view==='desk'?'我的待办':view==='tools'?'阅读工具':'场景阅读路线';document.title=$('status').textContent+' · 中美双栖人生指南';ReadingTools[view](out);return}
 if(['updates','privacy'].includes(view)){document.querySelector('.intro').hidden=true;$('status').textContent=view==='updates'?'订阅更新':'隐私与阅读数据';document.title=$('status').textContent+' · 中美双栖人生指南';Reader[view](out);return}
 document.querySelector('.intro').hidden=savedView||current!=='HOME.md'||Boolean(query||priority||evidence);
 if(savedView){Reader.trackView('bookmarks');renderBookmarks(out);return}
 if(query||priority||evidence){
  Reader.trackView('search');lastSearch=location.hash;const terms=searchTerms(query),results=[];
  const suggested=suggestions(query,docs);
  if(suggested.length){const box=el('nav',undefined,'event-suggestions');box.setAttribute('aria-label','相关事件入口');box.append(el('p','建议先看这些办事步骤（不受高级筛选限制）'));for(const e of suggested){const d=docs.find(d=>d.path===e.path);const a=el('a',e.label||d.title);a.href=route(e.path,e.section);box.append(a)}out.append(box)}
  let unfiltered=0;
  for(const d of docs)for(const s of d.sections){const hay=searchable(d,s);const matched=terms.every(group=>group.some(t=>hay.includes(t)));if(matched)unfiltered++;if(matched&&(!(priority||evidence)||s.tags.some(t=>(!priority||t.priorities.includes(priority))&&(!evidence||t.evidence.includes(evidence)))))results.push([d,s])}
  results.sort((a,b)=>{const score=([d,s])=>(query&&s.title.toLowerCase().includes(query)?4:0)+(query&&d.title.toLowerCase().includes(query)?2:0);return score(b)-score(a)});
  $('status').textContent=`全书搜索 · ${suggested.length} 个相关入口 · ${results.length} 个匹配段落`;document.title='搜索 · 中美双栖人生指南';
  if(priority||evidence)out.append(el('p',`高级筛选隐藏了 ${unfiltered-results.length} 个关键词匹配段落，可能只是没有相应标注。准备顺序不是紧急程度；法定期限另看正文。`,'hint'));
  if(!results.length)out.append(el('p',suggested.length?'可以先看上方建议。没有段落同时符合当前关键词和筛选条件。':'没有匹配结果。试试其他关键词，或清除优先级与证据筛选。',suggested.length?'hint':'empty'));
  if(!results.length&&!suggested.length){const help=el('nav',undefined,'search-help');help.setAttribute('aria-label','搜索无结果时的阅读入口');for(const [label,path] of [['按生活事件查找','checklists/life-events-index.md'],['浏览全部章节与清单','CONTENTS.md']]){const a=el('a',label);a.href=route(path);help.append(a)}out.append(help)}
  for(const [d,s] of results){const card=el('section',undefined,'result');card.append(el('span',d.kind+' · '+d.title,'source'));if(d.readingMode)card.append(el('span','阅读定位：'+d.readingMode,'reading-mode'));const h=el('h2');const a=el('a',s.title==='概览'?d.title:s.title);a.href=route(d.path,s.id);h.append(a);card.append(h);for(const b of [...s.priorities,...s.evidence.map(e=>'证据 '+e)])card.append(el('span',b,'badge'));const text=plain(s.markdown);const snippet=normalizeSearch(text);let at=query?snippet.indexOf(query):-1;if(at<0&&query){const hits=terms.flat().map(t=>snippet.indexOf(t)).filter(i=>i>=0);if(hits.length)at=Math.min(...hits)}card.append(el('p',(at>50?'…':'')+text.slice(Math.max(0,at-45),Math.max(0,at-45)+210)+'…'));card.append(bookmarkButton(d,s));out.append(card)}updateBookmarkButtons();return;
 }
 const doc=docs.find(d=>d.path===current);if(!doc){$('status').textContent='未找到章节';out.append(el('p','链接中的章节不存在，请从目录重新选择。','empty'));return}
 $('status').textContent=doc.kind+' · '+doc.title;document.title=doc.title+' · 中美双栖人生指南';
 if(lastSearch){const back=el('a','返回上次搜索','back-search');back.href=lastSearch;out.append(back)}
 if(doc.reviewSummary){const review=el('details',undefined,'review-scope');review.append(el('summary','核验范围与记录'));review.append(safeMarkdown(doc.reviewSummary,doc.path));out.append(review)}
 const toc=el('nav',undefined,'toc');toc.setAttribute('aria-label','本章目录');for(const s of doc.sections.filter(s=>s.level===2)){const a=el('a',s.title);a.href=route(doc.path,s.id);toc.append(a)}if(toc.children.length)out.append(toc);
 const article=el('article');for(const s of doc.sections){const section=el('section');section.id='section-'+s.id;section.append(safeMarkdown(s.markdown,doc.path));ReadingTools.bindTasks(doc,s,section);ReadingTools.share(doc,s,section);const heading=section.querySelector('h1,h2,h3,h4,h5,h6');const save=bookmarkButton(doc,s);if(heading)heading.after(save);else section.prepend(save);article.append(section)}out.append(article);ReadingTools.mount(doc,out);updateBookmarkButtons();const a=el('a','查看本章原文与修改记录 ↗','source');a.href=repo+doc.path;out.append(a);
 const section=new URLSearchParams(location.hash.slice(1)).get('section');Reader.mount(doc,out,doc.sections.find(s=>s.id===section||s.aliases.includes(section)));if(section){const target=doc.sections.find(s=>s.id===section||s.aliases.includes(section));if(target)requestAnimationFrame(()=>$('section-'+target.id)?.scrollIntoView());else{const note=el('p','未找到此段落，已打开对应章节。请使用本章目录选择。','hint');out.prepend(note)}}
}
function navigate(){if(!docs.length)return;if(location.hash==='#content'){render();$('content').focus();return}const params=new URLSearchParams(location.hash.slice(1));const stable=params.get('content');const d=stable?docs.find(d=>d.contentId===stable):docs.find(d=>d.path===params.get('doc')||d.previousPaths.includes(params.get('doc')));current=d?.path||(stable?'__missing__':params.get('doc')||'HOME.md');if(stable&&d){params.set('doc',d.path);const at=params.get('at');if(at){const target=d.sections.find(s=>s.contentId===at);params.set('section',target?.id||'__missing__')}history.replaceState(null,'','#'+params)}$('search').value=params.get('q')||'';$('priority').value=params.get('priority')||'';$('evidence').value=params.get('evidence')||'';render();$('sidebar').classList.remove('open');$('search-menu').setAttribute('aria-expanded','false');$('menu').setAttribute('aria-expanded','false');if(!params.get('section'))window.scrollTo(0,0)}
for(const id of ['search','priority','evidence'])$(id).addEventListener('input',syncSearch);
$('reset').onclick=()=>{for(const id of ['search','priority','evidence'])$(id).value='';lastSearch='';syncSearch()};
$('menu').onclick=()=>ReadingTools.directory();
$('search-menu').onclick=()=>{$('sidebar').classList.add('open');$('search-menu').setAttribute('aria-expanded','true');$('sidebar').scrollIntoView({block:'start'});$('search').focus({preventScroll:true})};
$('print').onclick=()=>window.print();window.addEventListener('hashchange',navigate);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('sidebar').classList.add('open');$('menu').setAttribute('aria-expanded','true');$('search').focus()}});
function readerSignal(ms){
 const controller=new AbortController();
 setTimeout(()=>controller.abort(),ms);
 return controller.signal;
}
async function startReading(){
 let timer;
 try{
  const data=await Promise.race([
   fetch('data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),20000)})
  ]);
  if(!Array.isArray(data)||!data.some(d=>d.path==='HOME.md'))throw Error('missing home');
  await Promise.all([Reader.init(data),ReadingTools.init(data)]);
  docs=data;
  const all=docs.flatMap(d=>d.sections);
  $('filter-coverage').textContent=`${all.length} 个段落中，${all.filter(s=>s.tags.length).length} 个有筛选标注。这不是事实审定率。`;
  directory();
  navigate();
  $('home-search').hidden=false;
 }catch{
  docs=[];
  $('status').textContent='正文暂时无法载入';
  const retry=el('button','重新加载本页');
  retry.onclick=()=>location.reload();
  const links=el('nav',undefined,'event-suggestions');
  links.setAttribute('aria-label','其他阅读方式');
  for(const [name,url] of [['按章节直接阅读','read/index.html'],['打开已保存的章节','offline.html'],['打开 GitHub 完整目录','https://github.com/gjimzhou/US-China-Life-Playbook#readme']]){
   const a=el('a',name);a.href=url;links.append(a);
  }
  $('reading').replaceChildren(el('p','请检查网络后重试。重新加载会保留地址里的章节或搜索词。'),retry,links);
 }finally{clearTimeout(timer)}
}
startReading();
$('home-search').onsubmit=e=>{
 e.preventDefault();
 const q=$('home-query').value.trim();
 if(!q)return;
 location.hash=new URLSearchParams({q}).toString();
 $('content').focus();
};
document.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.classList.contains('skip')){e.preventDefault();$('content').focus();return}if(a&&a.hash===location.hash&&a.hash.startsWith('#doc=')){e.preventDefault();navigate()}});

// Static links remain usable without JavaScript; enhance ordinary clicks only.
document.addEventListener('click',e=>{const a=e.target.closest('a[data-reader-content]');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!docs.length)return;const d=docs.find(d=>d.contentId===a.dataset.readerContent);if(!d)return;const s=d.sections.find(s=>s.contentId===a.dataset.readerSection);e.preventDefault();location.hash=route(d.path,s?.id);$('content').focus({preventScroll:true});});
