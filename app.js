const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),form=$('form')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const uid=()=>crypto.randomUUID(),icon=n=>n?'<i style="--icon:url(icons/'+n+'.svg)"></i>':''
const btn=(a,t,i='',cl='')=>`<button type="button" class="${cl}" data-act="${a}">${icon(i)}${esc(t)}</button>`
const pages={home:['教學總覽','layout-dashboard'],classes:['班級管理','graduation-cap'],books:['課程講義','book-open'],docs:['重要文件','folder-open']}
const regions=['台灣實體','大陸線上'],groups=['課程介紹','課程海報','開課說明']
const originals=groups.flatMap((cat,i)=>(i===1?['.png','-簡體版.png']:['.png','-簡體版.png','.pdf','.txt']).map(ext=>({cat,name:cat+ext,kind:'docs'}))).map((f,i)=>({...f,id:'f'+i}))
const initial={courses:[{id:'intro',name:'易經智慧入門班'},{id:'mid',name:'中級班'},{id:'advanced',name:'大師班'}],files:originals,classes:[{id:'first',name:'入門 01',course:'intro',region:regions[1],schedule:'每週三 19:30–22:00，共八堂',date:'',place:'',ids:['f1','f5','f7'],students:[]}]}
let db,state,page,selected,area='',cat='',query='',timer,submit,version=0
const openDB=indexedDB.open('yidao-teaching',1)
openDB.onupgradeneeded=()=>openDB.result.createObjectStore('data')
openDB.onerror=()=>main.textContent='無法使用本機儲存，請允許瀏覽器儲存網站資料。'
openDB.onsuccess=async()=>{db=openDB.result;await reload();window.onhashchange=route;route()}
async function reload(){
 const req=db.transaction('data').objectStore('data').get('state')
 state=await new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result||structuredClone(initial));req.onerror=no})
 version=state.version||0
}
async function save(msg,hash){
 try{
 await new Promise((ok,no)=>{
 const tx=db.transaction('data','readwrite'),s=tx.objectStore('data'),read=s.get('state')
 read.onsuccess=()=>{if((read.result?.version||0)!==version)return tx.abort();state.version=version+1;s.put(state,'state')}
 tx.oncomplete=ok;tx.onabort=no
 })
 version=state.version;dialog.close();if(hash&&location.hash!=='#'+hash)location.hash=hash;else render()
 toast(msg)
 }catch{await reload();dialog.close();route();alert('儲存失敗，已重新讀取。請檢查空間或其他分頁是否修改了資料。')}
}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3200)}
function route(){
 let [key,id,filter]=location.hash.slice(1).split('/')
 page=Object.hasOwn(pages,key)?key:'home';selected=id;cat=filter?decodeURIComponent(filter):'';area=query='';dialog.close();render();scrollTo(0,0)
}
const course=c=>state.courses.find(x=>x.id===c.course)?.name||''
const match=(...v)=>v.join(' ').toLowerCase().includes(query.toLowerCase())
const search=hint=>`<label class="search">${icon('search')}<input type="search" placeholder="${hint}" value="${esc(query)}"></label>`
function render(){
 $('nav').innerHTML=Object.entries(pages).map(([k,[t,i]])=>`<a href="#${k}" class="${page===k?'active':''}">${icon(i)}${t}</a>`).join('')
 const live=state.classes.filter(c=>c.date),students=live.flatMap(c=>c.students)
 const home=page==='home'
 if(page==='classes'&&selected){
 const c=state.classes.find(x=>x.id===selected)
 if(c)return detail(c)
 }
 if(home||page==='classes'){
 main.innerHTML=(home?`<section class="hero">${art}<h1>教學總覽</h1><div class="stats">${[['graduation-cap','已開班級',live.length],['users','學生人次',students.length],['folder-open','教材與文件',state.files.length]].map(([i,t,n])=>`<div><span>${icon(i)}${t}</span><b>${n}</b></div>`).join('')}</div></section>`:'')+
 `<div class="row heading"><h2>${home?'班級一覽':'班級管理'}</h2>${home?'':btn('courses','管理課程','settings-2')}${btn('class','開設班級','plus','primary')}</div>
 <div class="row bar"><div class="tabs">${['全部',...regions].map((t,i)=>btn('area:'+i,t,'',(area||'全部')===t?'on':'')).join('')}</div>${search('搜尋班級、課程或學生')}</div><div id="list"></div>`+
 (home?`<div class="row heading"><h2>招生文件</h2><a href="#docs">全部文件 ${icon('chevron-right')}</a></div><div class="groups">${groups.map((g,i)=>{
 const files=state.files.filter(f=>f.kind==='docs'&&f.cat===g)
 return `<a class="group box g${i}" href="#docs//${encodeURIComponent(g)}"><span class="tile">${icon(['book-open','image','file-text'][i])}</span><div><strong>${g}</strong><small>${files.length} 份文件</small></div>${icon('chevron-right')}</a>`
 }).join('')}</div>`:'')
 }else{
 const cats=[...new Set([...(page==='books'?['入門','中級','大師']:groups),...state.files.filter(f=>f.kind===page).map(f=>f.cat)])]
 main.innerHTML=`<div class="row heading"><h2>${pages[page][0]}</h2>${btn('upload',page==='docs'?'上傳文件':'上傳講義','upload','primary')}</div><div class="row bar"><select id="cat" aria-label="分類"><option value="">全部分類</option>${options(cats,cat)}</select>${search('搜尋檔名或分類')}</div><div id="list"></div>`
 $('#cat').onchange=e=>{cat=e.target.value;list()}
 }
 $('.search input').oninput=e=>{query=e.target.value.trim();list()};list()
}
function list(){
 if(page==='classes'||page==='home'){
 $('#list').innerHTML=state.classes.filter(c=>(!area||c.region===area)&&match(c.name,course(c),...c.students.map(s=>s.name))).map(c=>`<a class="box classrow" href="#classes/${c.id}"><span class="tile">${icon(c.region===regions[0]?'map-pin':'monitor')}</span><div class="name"><strong>${esc(c.name)}</strong> <em>${c.region}</em> ${!c.date?'<em class="draft">草稿</em>':''}<small>${esc(course(c))}</small></div><div>${icon('calendar-days')}${c.date||'待確認開課日'}<small>${esc(c.schedule)}</small></div><div>${icon('users')}${c.students.length} 人<small>已繳費 ${c.students.filter(s=>s.paid).length} 人</small></div><div>${icon('paperclip')}${c.ids.length} 份文件</div>${icon('chevron-right')}</a>`).join('')||'<div class="box empty">沒有符合的班級</div>'
 }else $('#list').innerHTML=files(state.files.filter(f=>f.kind===page&&(!cat||cat===f.cat)&&match(f.name,f.cat)),true)
}
function format(f){
 const name=f.data?f.name:originals.find(x=>x.id===f.id).name
 if(/\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(name))return 'image'
 if(/\.(txt|md|csv)$/i.test(name))return 'text'
 if(/\.pdf$/i.test(name))return 'pdf'
 return ''
}
async function readText(f){
 if(!f.data)return bundledText[f.id]
 const response=await fetch(url(f))
 return response.text()
}
async function drawPdf(el,f,num=1){
 let task
 el.textContent='載入 PDF 中…'
 try{
  const pdf=await import('./pdfjs/pdf.min.js')
  pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.js',document.baseURI).href
  if(!el.isConnected)return
  const source=f.data?{data:new Uint8Array(await (await fetch(url(f))).arrayBuffer())}:{url:url(f)}
  task=pdf.getDocument({...source,wasmUrl:new URL('pdfjs/wasm/',document.baseURI).href})
  const doc=await task.promise
  const sheet=await doc.getPage(num)
  const size=sheet.getViewport({scale:1})
  const scale=Math.min((el.id==='preview'?1680:840)/size.width,3200/size.height)
  const viewport=sheet.getViewport({scale})
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
  await sheet.render({canvas,viewport}).promise
  el.replaceChildren(canvas)
  if(el.id==='preview'&&el.isConnected){
   el.scrollTop=0
   $('#pdfPages').innerHTML=(num>1?btn('previous:'+f.id,'上一頁'):'')+' '+num+' / '+doc.numPages+' '+(num<doc.numPages?btn('next:'+f.id,'下一頁'):'')
   el.dataset.page=num
  }
 }catch(err){console.warn(err);el.textContent='無法顯示 PDF，請下載查看'}
 finally{if(task)await task.destroy()}
}
const pdfCards=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){
  pdfCards.unobserve(target)
  if(target.isConnected)drawPdf(target,state.files.find(f=>f.id===target.dataset.pdf))
 }
},{rootMargin:'500px'})
function files(items,manage=false){
 pdfCards.disconnect()
 queueMicrotask(()=>{
  main.querySelectorAll('[data-pdf]').forEach(el=>pdfCards.observe(el))
  main.querySelectorAll('[data-thumb]').forEach(img=>{
   img.onerror=()=>img.replaceWith('無縮圖')
   img.src=url(state.files.find(f=>f.id===img.dataset.thumb))
  })
  main.querySelectorAll('[data-summary]').forEach(async el=>{
   try{
    const text=await readText(state.files.find(f=>f.id===el.dataset.summary))
    el.textContent=text.trim().replaceAll('**','').replace(/\r?\n\s*\r?\n/g,'\n\n').slice(0,1200)||'空白文件'
   }catch{el.textContent='無法讀取摘要'}
  })
 })
 if(!items.length)return '<div class="box empty">此處尚無文件</div>'
 return '<div class="fileGrid">'+items.map(f=>{
  const type=format(f)
  const content=type==='image'?`<img loading="lazy" data-thumb="${f.id}" alt="">`:
   type==='pdf'?`<span class="sheet" data-pdf="${f.id}">載入 PDF 中…</span>`:
   type==='text'?`<span class="summary" data-summary="${f.id}"></span>`:icon('file-text')
  return `<article class="box file"><button type="button" data-act="view:${f.id}" class="fileCover"><span class="paper">${content}</span><span class="filename">${esc(f.name)}</span></button><div class="row fileActions"><small class="grow">${esc(f.cat)}</small>${btn('download:'+f.id,'下載','download')}${manage?btn('edit:'+f.id,'管理','pencil'):''}</div></article>`
 }).join('')+'</div>'
}
function detail(c){
 main.innerHTML=`<a href="#classes" class="back">${icon('arrow-left')}班級管理</a>
 <div class="row heading"><h2>${esc(c.name)} <em>${c.region}</em></h2>${btn('class:'+c.id,c.date?'編輯班級':'確認開班','pencil','primary')}</div>
 <div class="box info">${icon('graduation-cap')}${esc(course(c))}　 ${icon('calendar-days')}${c.date||'草稿，請確認開課日'}　 ${esc(c.schedule)}　${esc(c.place)}</div>
 <div class="row heading"><h2>學生名單</h2><span>${c.students.length} 人 · 已繳 ${c.students.filter(s=>s.paid).length} 人</span>${btn('student','新增學生','plus','primary')}</div>
 ${c.students.map(s=>`<div class="row box student"><strong>${esc(s.name)}</strong><div class="grow">${esc(s.contact)}<small>${esc(s.note)}</small></div><label><input type="checkbox" data-pay="${s.id}" ${s.paid?'checked':''}> 已繳費</label>${btn('student:'+s.id,'編輯','pencil')}</div>`).join('')||'<div class="box empty">尚未加入學生</div>'}
 <div class="row heading"><h2>教材與文件</h2>${btn('class:'+c.id,'調整文件','paperclip')}</div>${files(state.files.filter(f=>c.ids.includes(f.id)))}
 <p>${btn('deleteClass:'+c.id,'刪除班級','trash-2','danger')}</p>`
}
function options(arr,value){return arr.map(x=>`<option ${x===value?'selected':''}>${esc(x)}</option>`).join('')}
const field=(label,key,value='',type='text',extra='')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${extra}></label>`
const required='required pattern=".*\\S.*"'
function modal(title,body,handler,ok='儲存'){
 form.innerHTML=`<div class="row"><h2>${title}</h2>${btn('close','關閉','x','link')}</div>${body}${handler?`<div class="row end">${btn('close','取消')}<button class="primary">${ok}</button></div>`:''}`
 submit=handler;dialog.showModal();dialog.scrollTop=0
}
form.onsubmit=async e=>{e.preventDefault();if(!submit)return;let b=form.querySelector('[type=submit],button.primary:last-child');if(b)b.disabled=true;try{let fd=new FormData(form);await submit(Object.fromEntries([...fd].map(([k,v])=>[k,typeof v==='string'?v.trim():v])),fd)}catch(err){alert('無法完成操作。'+err.message)}finally{if(b)b.disabled=false}}
function editClass(c){
 const newName=()=>field('新增課程名稱','newCourse','','text',required)
 modal(c?'編輯班級':'開設班級',`<label>上課區域<select name="region">${options(regions,c?.region||area)}</select></label>
 <label>課程<select name="course">${state.courses.map(x=>`<option value="${x.id}" ${x.id===c?.course?'selected':''}>${esc(x.name)}</option>`).join('')}<option value="new">＋ 新增課程</option></select></label><div id="newCourse"></div>
 ${field('班級名稱','name',c?.name,'text',required+' placeholder="例如 入門 02"')}
 ${field('開課日期','date',c?.date,'date','required')}
 ${field('上課時間','schedule',c?.schedule,'text',required+' placeholder="例如 每週三 19:30–22:00"')}
 ${field('地點或線上會議連結（選填）','place',c?.place)}
 <strong>選擇教材與文件</strong><div class="choices">${['books','docs'].map(k=>`<b>${pages[k][0]}</b>`+ (state.files.filter(f=>f.kind===k).map(f=>`<label><input type="checkbox" name="ids" value="${f.id}" ${c?.ids.includes(f.id)?'checked':''}> ${esc(f.cat)} · ${esc(f.name)}</label>`).join('')||'<small>可先開班，上傳後再勾選</small>')).join('')}</div>`,async(d,fd)=>{
 if(d.newCourse){d.course=uid();state.courses.push({id:d.course,name:d.newCourse});delete d.newCourse}
 const item=c||{id:uid(),students:[]}
 Object.assign(item,d,{ids:fd.getAll('ids')});if(!c)state.classes.unshift(item)
 await save(c?.date?'班級已更新':'已開班','classes/'+item.id)
 },c?.date?'儲存':'確認開班')
 form.elements.course.onchange=e=>$('#newCourse').innerHTML=e.target.value==='new'?newName():''
}

function read(file){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)})}
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
function url(f){return f.data||'assets/'+encodeURIComponent(originals.find(x=>x.id===f.id).name)}
function backup(){
 modal('資料備份',`<p>只有網站內建的 10 份文件會公開。新增資料保存在這台裝置的目前瀏覽器，清除網站資料或使用無痕模式可能造成遺失。</p><p>備份包含學生聯絡資料、繳費狀態和上傳檔案，請妥善保管。換裝置時可在此還原。</p>${btn('export','下載完整備份','download','primary')}<hr><label>從備份還原<input type="file" id="restore" accept=".json"></label>`)
 $('#restore').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
 const data=JSON.parse(await file.text()),valid=id=>typeof id==='string'&&/^[\w-]+$/.test(id)
 for(const items of [data.courses,data.files,data.classes]){
 if(!Array.isArray(items)||!items.every(x=>valid(x.id)&&typeof x.name==='string'))throw Error()
 }
 for(const c of data.classes)if(!regions.includes(c.region)||typeof c.date!=='string'||!/^([0-9]{4}-\d\d-\d\d)?$/.test(c.date)||!Array.isArray(c.ids)||!Array.isArray(c.students)||!c.students.every(s=>valid(s.id)))throw Error()
 for(const f of data.files)if(typeof f.cat!=='string'||(f.data?!/^data:[^,]*;base64,[a-z0-9+/=]*$/i.test(f.data):!originals.some(x=>x.id===f.id)))throw Error()
 if(confirm('還原將覆蓋目前的所有本機資料，確定繼續？')){state=data;await save('已還原','home')}
 }catch{alert('無法讀取備份，請選擇本網站匯出的 JSON 檔。')}
 }
}
document.addEventListener('change',e=>{
 const id=e.target.dataset.pay
 if(id){state.classes.find(c=>c.id===selected).students.find(s=>s.id===id).paid=e.target.checked;save('已更新繳費狀態')}
})
document.addEventListener('click',async e=>{
 const action=e.target.closest('[data-act]')?.dataset.act;if(!action||!state)return
 const [a,id]=action.split(':'),c=state.classes.find(x=>x.id===selected),f=state.files.find(x=>x.id===id)
 switch(a){
 case 'close':dialog.close();break
 case 'area':area=regions[Number(id)-1]||'';render();break
 case 'backup':backup();break
 case 'export':{
 const u=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));download(u,'易道講堂備份-'+new Date().toISOString().slice(0,10)+'.json');setTimeout(()=>URL.revokeObjectURL(u),30000);break}
 case 'class':editClass(state.classes.find(x=>x.id===id));break
 case 'deleteClass':if(confirm('確定刪除這個班級及其學生名單？文件庫會保留。')){state.classes=state.classes.filter(x=>x!==c);save('已刪除班級','classes')}break
 case 'courses':modal('管理課程',state.courses.map(x=>`<div class="row"><span class="grow">${esc(x.name)}</span>${btn('course:'+x.id,'編輯','pencil')}</div>`).join('')+btn('course','新增課程','plus','primary'));break
 case 'course':{
 const x=state.courses.find(t=>t.id===id)
 modal(x?'編輯課程':'新增課程',field('課程名稱','name',x?.name,'text',required)+(x&&!state.classes.some(t=>t.course===id)?btn('deleteCourse:'+id,'刪除課程','trash-2','danger'):''),d=>{if(x)x.name=d.name;else state.courses.push({id:uid(),name:d.name});return save('課程已儲存')});break}
 case 'deleteCourse':if(confirm('確定刪除課程？')){state.courses=state.courses.filter(t=>t.id!==id);save('已刪除課程')}break
 case 'student':{
 const s=c.students.find(x=>x.id===id)
 modal(s?'編輯學生':'新增學生',field('姓名','name',s?.name,'text',required)+field('聯絡資料','contact',s?.contact,'text','placeholder="電話、LINE、微信或 Email"')+field('備註','note',s?.note)+`<label><input type="checkbox" name="paid" ${s?.paid?'checked':''}> 已繳學費</label>`+(s?btn('deleteStudent:'+id,'移除學生','trash-2','danger'):''),d=>{d.paid=!!d.paid;if(s)Object.assign(s,d);else c.students.push({...d,id:uid()});return save('學生資料已儲存')});break}
 case 'deleteStudent':if(confirm('確定移除學生資料？')){c.students=c.students.filter(x=>x.id!==id);save('已移除學生')}break
 case 'upload':case 'edit':{
 const kind=f?.kind||page
 modal(f?'管理文件':'上傳至'+pages[kind][0],(f?field('檔名','name',f.name,'text',required):'<label>選擇檔案（可多選）<input type="file" name="uploads" multiple required></label>')+
 field('分類（可直接輸入新分類）','cat',f?.cat||cat,'text',required+' list="categories"')+`<datalist id="categories">${options([...new Set([...(kind==='books'?['入門','中級','大師']:groups),...state.files.filter(x=>x.kind===kind).map(x=>x.cat)])])}</datalist>`+(f?btn('deleteFile:'+id,'從本機清單移除','trash-2','danger'):'<small>上傳後僅保存在此瀏覽器。</small>'),async(d,fd)=>{
 if(f)Object.assign(f,d)
 else{
 const items=await Promise.all(fd.getAll('uploads').map(async x=>({kind,cat:d.cat,id:uid(),name:x.name,data:await read(x)})))
 state.files.unshift(...items);cat=query=''
 }
 await save('文件已儲存')
 });break}
 case 'deleteFile':if(confirm('確定從本機清單及所有班級移除此文件？公開的原始檔不受影響。')){state.files=state.files.filter(x=>x!==f);for(const x of state.classes)x.ids=x.ids.filter(i=>i!==id);save('已移除文件')}break
 case 'download':download(url(f),f.name);break
 case 'previous':case 'next':{
 const box=$('#preview')
 $('#pdfPages').textContent=''
 await drawPdf(box,f,Number(box.dataset.page)+(a==='next'?1:-1))
 break}
 case 'zoom':{
 const box=$('#preview')
 const enlarged=box.classList.toggle('enlarged')
 e.target.closest('button').textContent=enlarged?'縮小':'放大'
 break}
 case 'view':{
 const u=url(f),type=format(f)
 modal(esc(f.name),'<div class="row">'+(type==='image'?btn('zoom','放大'):'')+(type==='text'?btn('copy','複製全文'):'')+btn('download:'+id,'下載','download','primary')+'</div><div id="preview" tabindex="0">請下載後查看此格式</div>')
 const box=$('#preview')
 if(type==='image'){
  const img=new Image()
  img.alt=f.name
  img.onerror=()=>box.textContent='圖片載入失敗，請下載查看。'
  img.src=u;box.replaceChildren(img)
 }else if(type==='pdf'){
  box.previousElementSibling.insertAdjacentHTML('afterbegin','<span class="row grow" id="pdfPages"></span>')
  await drawPdf(box,f)
 }
 else if(type==='text'){
  box.textContent='讀取中…'
  try{box.textContent=(await readText(f)).trim()||'空白文件'}catch{box.textContent='文字載入失敗，請下載查看。'}
 }
 break}
 case 'copy':{
 const button=e.target.closest('button')
 try{await navigator.clipboard.writeText($('#preview').textContent);button.textContent='已複製'}
 catch{const range=document.createRange();range.selectNodeContents($('#preview'));getSelection().removeAllRanges();getSelection().addRange(range);button.textContent='已選取，請手動複製'}
 break}
 }
})
