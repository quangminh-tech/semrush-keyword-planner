'use strict';
const S=SEO, $=id=>document.getElementById(id);
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>v==null?'—':S.fmt.format(v);
const storageKey='keyword-planner-v1';
const pageSize=12;
const demoCSV=`Keyword,Intent,Volume,Keyword Difficulty
viện dưỡng lão,Informational,1200,25
viện dưỡng lão là gì,Informational,110,9
tiêu chí chọn viện dưỡng lão,Informational,70,13
chi phí 1 tháng ở viện dưỡng lão,Commercial,300,18
bảng giá viện dưỡng lão,Commercial,90,11
chi phí vào viện dưỡng lão,Commercial,80,17
viện dưỡng lão tphcm,Commercial,260,22
viện dưỡng lão ở tp hcm,Commercial,50,31
viện dưỡng lão nhà bè,Commercial,30,
viện dưỡng lão hà nội,Commercial,190,34
viện dưỡng lão ở hà nội,Commercial,30,14
viện dưỡng lão cao cấp,Commercial,70,10
viện dưỡng lão bình mỹ,Navigational,170,38
viện dưỡng lão bình mỹ củ chi,Navigational,70,20
viện dưỡng lão alh,Navigational,170,14
viện dưỡng lão tuyển dụng,Transactional,40,9
bao nhiêu tuổi thì có thể vào viện dưỡng lão,Informational,40,
viện dưỡng lão tiếng anh,Informational,90,12
`;
function demo(){return {...S.makeProject('Dữ liệu minh họa · số liệu giả lập',S.readCSV(demoCSV)),demo:true};}
function validateProject(p) {
  if(!p || p.version!==1 || typeof p.source!=='string' || !Array.isArray(p.rows) || !p.rows.length || !p.groups || Array.isArray(p.groups) || !p.assignments) throw Error('Tệp JSON dự án không đúng định dạng.');
  const ids=new Set(), groups=Object.create(null), assignments=Object.create(null);
  for(const [id,g] of Object.entries(p.groups)) {
    if(!g || !/^[a-z0-9-]+$/.test(id) || g.id!==id || !S.types.includes(g.type) || !['pillar','subpillar','title'].every(k=>typeof g[k]==='string' && g[k].trim())) throw Error('Cấu hình nhóm trong JSON không hợp lệ.');
    if(['sections','notes'].some(k=>g[k]!=null && typeof g[k]!=='string')) throw Error('Đề bài trong JSON không hợp lệ.');
    if(g.primaryId!=null && !Number.isInteger(g.primaryId)) throw Error('ID từ khóa chính không hợp lệ.');
    groups[id]=g;
  }
  for(const r of p.rows) {
    if(!r || !Number.isInteger(r.id) || r.id<=0 || ids.has(r.id) || typeof r.keyword!=='string' || !r.keyword.trim() || typeof r.intent!=='string') throw Error('Dòng từ khóa trong JSON không hợp lệ.');
    for(const k of ['volume','kd','cpc','density','results']) if(r[k]!==null && (typeof r[k]!=='number' || !Number.isFinite(r[k]) || r[k]<0 || k==='kd' && r[k]>100)) throw Error('Số liệu trong JSON không hợp lệ: '+k);
    const key=p.assignments[r.id];
    if(typeof key!=='string' || !Object.hasOwn(groups,key)) throw Error('Từ khóa thiếu nhóm: '+r.id);
    ids.add(r.id);assignments[r.id]=key;
  }
  if(p.aiIdeas!=null && (!Array.isArray(p.aiIdeas) || p.aiIdeas.some(v=>!v || !['keyword','pillar','subpillar','source','note'].every(k=>typeof v[k]==='string')))) throw Error('Danh sách mở rộng trong JSON không hợp lệ.');
  return {...p,groups,assignments,duplicates:Number.isInteger(p.duplicates)?p.duplicates:0,ignored:Number.isInteger(p.ignored)?p.ignored:0};
}
let project;
try {project=validateProject(JSON.parse(localStorage.getItem(storageKey)));} catch {project=demo();}
let groups=[], byId={}, view='clusters', page=1, timer, filtered=[], scoped=[];
const filters=$('filters').elements;
const titles={clusters:'Cụm chủ đề',keywords:'Danh sách từ khóa',briefs:'Đề bài viết & trang',ideas:'Ý tưởng mở rộng'};
const rank=p=>p?.startsWith('P1')?0:p?.startsWith('P2')?1:p?.startsWith('P3')?2:p==='Cần xác minh số liệu'?3:4;

function tell(message){
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,4400);
}
function save(){
  try {localStorage.setItem(storageKey,JSON.stringify(project));return true;}
  catch {tell('Trình duyệt chưa lưu tự động được. Dùng Lưu dự án JSON để giữ kết quả.');return false;}
}
function fileDownload(data,name,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function sortOptions(values){return [...new Set(values)].sort(S.sortText);}
function options(select,values,label='Tất cả'){
  const old=select.value;
  select.replaceChildren(new Option(label,''));
  for(const item of values){
    const [value,title]=Array.isArray(item)?item:[item,item];
    select.add(new Option(title,value));
  }
  select.value=[...select.options].some(o=>o.value===old)?old:'';
}
function dynamicOptions(){
  options(filters.pillar,sortOptions(groups.map(g=>g.pillar)));
  const pillarGroups=groups.filter(g=>!filters.pillar.value || g.pillar===filters.pillar.value);
  options(filters.subpillar,sortOptions(pillarGroups.map(g=>g.subpillar)));
  const groupItems=pillarGroups.filter(g=>!filters.subpillar.value || g.subpillar===filters.subpillar.value);
  options(filters.group,groupItems.slice().sort((a,b)=>S.sortText(a.title,b.title)).map(g=>[g.id,g.title]));
  const intents=sortOptions(project.rows.flatMap(r=>r.intent.split(/[,;]+/).map(s=>s.trim()).filter(Boolean)));
  options(filters.intent,[...intents.map(x=>[x,S.intents[x.toLowerCase()] || x]), ...(project.rows.some(r=>!r.intent)?[['__missing','Thiếu Intent']]:[])]);
}
function rebuild(){
  groups=S.groupRows(project.rows,project.groups,project.assignments);
  byId=Object.fromEntries(groups.map(g=>[g.id,g]));
  $('source').textContent=project.source+' · '+n(project.rows.length)+' từ khóa'+(project.duplicates?' · '+n(project.duplicates)+' dòng trùng đã gộp':'')+(project.ignored?' · '+n(project.ignored)+' dòng bỏ qua':'')+(project.assignedByAI?' · AI đã nhập '+n(project.assignedByAI)+' từ khóa ở lần gần nhất':'');
  dynamicOptions();render();
}
function choose(newProject){
  project=newProject;
  $('filters').reset();page=1;view='clusters';$('sort').value='volume';
  rebuild();
  return save();
}
function filteredRows(){
  const q=S.norm(filters.search.value);
  const value=key=>filters[key].value===''?null:Number(filters[key].value);
  const vmin=value('vmin'), vmax=value('vmax'), kmin=value('kmin'), kmax=value('kmax');
  const error=(vmin!==null && vmax!==null && vmin>vmax)||(kmin!==null && kmax!==null && kmin>kmax)
    ? 'Giá trị tối thiểu cần nhỏ hơn hoặc bằng giá trị tối đa.'
    : [filters.vmin,filters.vmax,filters.kmin,filters.kmax].some(input=>!input.validity.valid)
      ? 'Volume phải từ 0 trở lên. KD nằm trong khoảng 0–100.'
      : filters.kd.value==='missing' && (kmin!==null || kmax!==null) ? 'Bỏ khoảng KD để xem các từ khóa thiếu KD.' : '';
  $('filter-message').hidden=!error;$('filter-message').textContent=error;
  if(error) return [];
  const inRange=(num,min,max)=>(min===null && max===null) || (num!==null && (min===null||num>=min) && (max===null||num<=max));
  return project.rows.filter(r=>{
    const g=byId[project.assignments[r.id]];
    const intent=filters.intent.value;
    return (!q || [r.keyword,g.title,g.pillar,g.subpillar].some(s=>S.norm(s).includes(q))) &&
      (!filters.pillar.value || filters.pillar.value===g.pillar) &&
      (!filters.subpillar.value || filters.subpillar.value===g.subpillar) &&
      (!filters.group.value || filters.group.value===g.id) &&
      (!filters.status.value || filters.status.value===g.state) &&
      (!intent || (intent==='__missing'? !r.intent : r.intent.split(/[,;]+/).map(s=>s.trim()).includes(intent))) &&
      (!filters.kd.value || (filters.kd.value==='known' ? r.kd!==null : r.kd===null)) &&
      inRange(r.kd,kmin,kmax) && inRange(r.volume,vmin,vmax);
  });
}
const tag=(value,cl='')=>'<span class="tag '+cl+'">'+escapeHTML(value)+'</span>';
const kdTag=k=>k===null?'<span class="sub">—</span>':tag(n(k),k<=29?'easy':k<=49?'medium':'hard');
const priorityTag=g=>tag(g.priority,rank(g.priority)===0?'p1':rank(g.priority)===1?'p2':g.state==='Cần duyệt'?'review':'');
const groupButton=g=>'<button class="row-button" type="button" data-group="'+escapeHTML(g.id)+'">'+escapeHTML(g.title)+'</button>';
function render(){
  for(const b of $('tabs').querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',String(b.dataset.tab===view));
  $('view-title').textContent=titles[view];
  $('sort-label').hidden=view==='ideas';
  $('new-group').hidden=view==='ideas';
  filtered=filteredRows();
  const [allOption,filteredOption]=$('settings-scope').options;
  allOption.textContent='Toàn bộ dự án ('+n(project.rows.length)+')';
  filteredOption.textContent='Kết quả sau lọc ('+n(filtered.length)+')';
  const map=new Map();
  for(const r of filtered){const id=project.assignments[r.id];if(!map.has(id))map.set(id,[]);map.get(id).push(r);}
  scoped=groups.filter(g=>map.has(g.id)).map(g=>({...g,visible:map.get(g.id),visibleVolume:S.sum(map.get(g.id))}));
  const briefs=scoped.filter(g=>g.state==='Đề xuất triển khai');
  $('stats').innerHTML=[
    ['Từ khóa sau lọc',filtered.length],['Tổng Volume',S.sum(filtered)],
    ['Bài / trang đề xuất',briefs.length],['Từ khóa thiếu KD',filtered.filter(r=>r.kd===null).length]
  ].map(([label,value])=>'<article class="stat"><span>'+label+'</span><strong>'+n(value)+'</strong></article>').join('');
  $('open-export').disabled=!project.rows.length;
  const order=$('sort').value;
  const groupSorter=(a,b)=>order==='kd'?(a.main.kd??101)-(b.main.kd??101)||b.visibleVolume-a.visibleVolume:order==='priority'?rank(a.priority)-rank(b.priority)||b.visibleVolume-a.visibleVolume:order==='name'?S.sortText(a.title,b.title):b.visibleVolume-a.visibleVolume;
  const rowSorter=(a,b)=>order==='kd'?(a.kd??101)-(b.kd??101)||(b.volume??-1)-(a.volume??-1):order==='priority'?rank(byId[project.assignments[a.id]].priority)-rank(byId[project.assignments[b.id]].priority)||(b.volume??-1)-(a.volume??-1):order==='name'?S.sortText(a.keyword,b.keyword):(b.volume??-1)-(a.volume??-1);
  let list, headers, row, label;
  if(view==='clusters'){
    list=scoped.slice().sort(groupSorter);label='cụm';
    headers=['Pillar · Subpillar','Nhóm · Từ khóa chính','Từ khóa','Volume lọc','KD chính','Ưu tiên'];
    row=g=>['<span class="main-text">'+escapeHTML(g.pillar)+'</span><span class="sub">'+escapeHTML(g.subpillar)+'</span>',groupButton(g)+'<span class="sub">'+escapeHTML(g.main.keyword)+'</span>',numeric(n(g.visible.length)),numeric(n(g.visibleVolume)),numeric(kdTag(g.main.kd)),priorityTag(g)];
  } else if(view==='keywords'){
    list=filtered.slice().sort(rowSorter);label='từ khóa';
    headers=['Từ khóa','Intent','Volume','KD','Nhóm','Thao tác'];
    row=r=>{
      const g=byId[project.assignments[r.id]];
      return ['<span class="main-text">'+escapeHTML(r.keyword)+'</span><span class="sub">'+(g.main.id===r.id?'Từ khóa chính':'Từ khóa phụ')+'</span>',escapeHTML(r.intent.split(/[,;]+/).map(v=>S.intents[v.trim().toLowerCase()]||v.trim()).join(' · ')||'—'),numeric(n(r.volume)),numeric(kdTag(r.kd)),groupButton(g),'<button class="text-button small-action" data-move="'+r.id+'">Chuyển nhóm</button>'];
    };
  } else if(view==='briefs'){
    list=briefs.slice().sort(groupSorter);label='đề bài';
    headers=['Đề bài · Từ khóa chính','Pillar','Định dạng','Volume chính','KD chính','Ưu tiên'];
    row=g=>[groupButton(g)+'<span class="sub">'+escapeHTML(g.main.keyword)+'</span>',escapeHTML(g.pillar),escapeHTML(g.type),numeric(n(g.main.volume)),numeric(kdTag(g.main.kd)),priorityTag(g)];
  } else {
    const all=filtered.length===project.rows.length, seeds=new Set(scoped.map(g=>g.main.keyword)), themes=new Set(scoped.map(g=>JSON.stringify([g.pillar,g.subpillar]))), ai=project.aiIdeas||[], seen=new Set(ai.map(i=>S.norm(i.keyword)));
    list=[...ai,...S.ideaRows(groups,project.rows).filter(i=>!seen.has(S.norm(i.keyword)))].filter(i=>all || seeds.has(i.source) || themes.has(JSON.stringify([i.pillar,i.subpillar])));
    label='gợi ý';headers=['Từ khóa mở rộng','Pillar · Subpillar','Nguồn','Ghi chú'];
    row=i=>['<span class="main-text">'+escapeHTML(i.keyword)+'</span>',escapeHTML(i.pillar)+'<span class="sub">'+escapeHTML(i.subpillar)+'</span>',escapeHTML(i.source),escapeHTML(i.note)];
  }
  const totalPages=Math.max(1,Math.ceil(list.length/pageSize));page=Math.min(page,totalPages);
  const from=(page-1)*pageSize;
  const table='<div class="table-scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escapeHTML(h)+'</th>').join('')+'</tr></thead><tbody>'+list.slice(from,from+pageSize).map(item=>'<tr>'+row(item).map(c=>typeof c==='object'?'<td class="num">'+c.html+'</td>':'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  $('view-meta').textContent=n(list.length)+' '+label+' · '+n(filtered.length)+' / '+n(project.rows.length)+' từ khóa'+(view==='ideas'?' · gợi ý chưa có Volume/KD':'');
  $('content').innerHTML=list.length?table:'<p class="empty">Chưa có kết quả phù hợp với bộ lọc hiện tại.</p>';
  $('pages').hidden=!list.length;
  $('page-text').textContent=list.length?(from+1)+'–'+Math.min(from+pageSize,list.length)+' / '+list.length:'';
  $('prev').disabled=page<=1;$('next').disabled=page>=totalPages;
}
const numeric=html=>({html});
function openModal(title,html,focus){
  $('modal-title').textContent=title;$('modal-body').innerHTML=html;
  if(!$('modal').open)$('modal').showModal();
  if(focus)$(focus)?.focus();
}
function closeModal(){$('modal').close();}
function reportError(error){
  const out=$('dialog-error');
  if(out){out.textContent=error.message;out.hidden=false;}
}
const errorHTML='<p class="feedback" id="dialog-error" role="alert" hidden></p>';
const control=(label,html)=>'<label class="dialog-label">'+label+html+'</label>';
function revealSettings(focus) {
  const panel=$('project-settings');
  panel.hidden=false;
  panel.scrollIntoView({block:'nearest'});
  if(focus) $(focus).focus({preventScroll:true});
}
function settingsStatus(id, message, isError=false) {
  const element=$(id);
  element.textContent=message;
  element.hidden=!message;
  element.classList.toggle('feedback',isError);
}
async function readImportFile(file) {
  if(!file) throw Error('Chọn tệp để nhập.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const encoding=bytes[0]===255 && bytes[1]===254?'utf-16le':bytes[0]===254 && bytes[1]===255?'utf-16be':'utf-8';
  const text=new TextDecoder(encoding,{fatal:true}).decode(bytes);
  return /\.json$/i.test(file.name)?validateProject(JSON.parse(text)):S.makeProject(file.name,S.readCSV(text));
}
$('settings-import').onsubmit=async event=>{
  event.preventDefault();
  const input=$('settings-file'), button=$('settings-import-button');
  button.disabled=true;
  settingsStatus('settings-import-status','Đang đọc dữ liệu…');
  try {
    const imported=await readImportFile(input.files[0]);
    const saved=choose(imported);
    input.value='';
    settingsStatus('settings-import-status','Đã nhập và phân nhóm '+n(imported.rows.length)+' từ khóa.'+(saved?'':' Dùng Lưu dự án JSON để giữ kết quả.'));
  } catch(error) {
    settingsStatus('settings-import-status',error.message,true);
  } finally {
    button.disabled=false;
  }
};
let verified = null, aiBusy = false;
const aiStatus = 'settings-ai-status';
function resetModels(){
  verified=null;
  $('settings-model').replaceChildren(new Option('Kiểm tra API key trước',''));
  $('settings-model').disabled=true;
  $('settings-test').disabled=true;
  $('settings-ai-button').disabled=true;
  settingsStatus(aiStatus,'');
}
function setAIBusy(busy){
  aiBusy=busy;
  for(const id of ['settings-provider','settings-key','settings-check','forget-settings-key','settings-scope']) $(id).disabled=busy;
  $('settings-model').disabled=busy || !verified;
  $('settings-test').disabled=busy || !verified;
  $('settings-ai-button').disabled=busy || !verified;
}
function aiHeaders(provider,key){return {'Content-Type':'application/json','X-AI-Provider':provider,Authorization:'Bearer '+key};}
async function aiRequest(path,provider,key,body){
  const response=await fetch(path,{method:'POST',cache:'no-store',headers:aiHeaders(provider,key),body:JSON.stringify(body)});
  const payload=await response.json().catch(()=>null);
  if(!response.ok || !payload) throw Error(payload?.error || 'Máy chủ trả HTTP '+response.status+'. Kiểm tra log Render.');
  return payload;
}
$('settings-provider').onchange=()=>{
  const gemini=$('settings-provider').value==='gemini';
  const field=$('settings-key');field.value='';
  field.placeholder=gemini?'Key từ Google AI Studio':'sk-…';
  $('settings-key-label').textContent=gemini?'Gemini API key':'OpenAI API key';
  resetModels();
};
$('settings-key').oninput=resetModels;
$('settings-check').onclick=async()=>{
  if(aiBusy)return;
  const provider=$('settings-provider').value,key=$('settings-key').value.trim();
  if(!key)return settingsStatus(aiStatus,'Nhập API key trước.',true);
  resetModels();setAIBusy(true);
  settingsStatus(aiStatus,'Đang kiểm tra API key và tải danh sách model…');
  try {
    const data=await aiRequest('/api/ai/models',provider,key,{});
    const select=$('settings-model');select.replaceChildren();
    for(const item of data.models) select.add(new Option(item.label+' · '+item.id,item.id));
    select.value=data.recommended;
    verified={provider,key};
    settingsStatus(aiStatus,'Đã tải '+n(data.models.length)+' model. Chọn model rồi chạy AI để xác nhận quyền tạo nội dung.');
  } catch(error){settingsStatus(aiStatus,error.message,true);}
  finally{setAIBusy(false);}
};
$('settings-model').onchange=()=>settingsStatus(aiStatus,'Đã chọn model mới. Có thể test trước khi chạy.');
$('settings-test').onclick=async()=>{
  if(aiBusy || !verified)return;
  const {provider,key}=verified,model=$('settings-model').value;
  setAIBusy(true);settingsStatus(aiStatus,'Đang test model bằng dữ liệu giả lập…');
  try {
    const prompt='Kiểm tra kết nối. Dữ liệu giả lập duy nhất: ID 1, từ khóa mẫu. Trả một nhóm tiếng Việt hợp lệ với primary_id 1, keyword_ids [1], type Bài hướng dẫn, sections [H2 mẫu], notes rỗng và ideas rỗng.';
    const data=await aiRequest('/api/ai/analyze',provider,key,{model,prompt});
    if(!Array.isArray(data.result?.groups) || data.result.groups.length!==1 || data.result.groups[0]?.primary_id!==1 || JSON.stringify(data.result.groups[0]?.keyword_ids)!=='[1]')throw Error('Model trả kết quả không đúng cấu trúc kiểm tra.');
    settingsStatus(aiStatus,'Test thành công: '+model+' có thể tạo kết quả JSON. Không thay đổi dự án.');
  }catch(error){settingsStatus(aiStatus,error.message,true);}
  finally{setAIBusy(false);}
};
function makeBatches(rows,base){
  // Keep existing clusters adjacent; use one global request for up to 100 rows.
  const sorted=[...rows].sort((a,b)=>String(base.assignments[a.id]).localeCompare(String(base.assignments[b.id])));
  const batches=[];let batch=[];
  for(const row of sorted){
    if(batch.length && (batch.length>=100 || S.promptFor([...batch,row],base).length>36000)){batches.push(batch);batch=[];}
    batch.push(row);
  }
  if(batch.length)batches.push(batch);
  return batches;
}
$('settings-ai').onsubmit=async event=>{
  event.preventDefault();if(aiBusy)return;
  const rows=$('settings-scope').value==='all'?project.rows:filtered;
  if(!rows.length)return settingsStatus(aiStatus,'Bộ lọc hiện tại không có từ khóa.',true);
  const provider=$('settings-provider').value,key=$('settings-key').value.trim(),model=$('settings-model').value;
  if(!verified || verified.provider!==provider || verified.key!==key || !model)return settingsStatus(aiStatus,'Kiểm tra API key và chọn model trước.',true);
  const snapshot=JSON.stringify(project),base=project,batches=makeBatches(rows,base);
  const combined={groups:[],ideas:[]};let completed=0;
  setAIBusy(true);
  try {
    for(const [i,batch] of batches.entries()){
      settingsStatus(aiStatus,'Đang phân tích lượt '+(i+1)+'/'+batches.length+' · '+completed+'/'+rows.length+' từ khóa đã xử lý…');
      const payload=await aiRequest('/api/ai/analyze',provider,key,{model,prompt:S.promptFor(batch,base)});
      if(JSON.stringify(project)!==snapshot)throw Error('Dự án đã thay đổi trong khi chạy AI. Hãy chạy lại.');
      const allowed=new Set(batch.map(row=>row.id)),result=payload.result;
      const ids=Array.isArray(result?.groups)?result.groups.flatMap(group=>group?.keyword_ids||[]):[];
      if(ids.length!==allowed.size || new Set(ids).size!==allowed.size || ids.some(id=>!allowed.has(id)))throw Error('AI trả thiếu, trùng hoặc thừa ID ở lượt '+(i+1)+'. Dữ liệu gốc được giữ nguyên.');
      S.applyAI(base,JSON.stringify(result));
      combined.groups.push(...result.groups);combined.ideas.push(...(result.ideas||[]));completed+=batch.length;
    }
    if(JSON.stringify(project)!==snapshot)throw Error('Dự án đã thay đổi. Không ghi đè kết quả.');
    project=S.applyAI(base,JSON.stringify(combined));page=1;rebuild();
    const saved=save();
    settingsStatus(aiStatus,'Đã cập nhật '+n(rows.length)+' từ khóa qua '+batches.length+' lượt.'+(batches.length>1?' Kiểm tra các cụm tương đồng giữa các lượt.':'')+(saved?'':' Dùng Lưu dự án JSON để giữ kết quả.'));
  }catch(error){settingsStatus(aiStatus,error.message+' Chưa áp dụng kết quả AI.',true);}
  finally{setAIBusy(false);}
};
$('forget-settings-key').onclick=()=>{$('settings-key').value='';resetModels();$('settings-key').focus();};

function modalAI(){
  const generate=()=>{
    const rows=$('ai-scope').value==='all'?project.rows:filtered;
    $('ai-prompt').value=rows.length?S.promptFor(rows,project):'';
  };
  openModal('Phân tích với AI','<p>Sao chép prompt sang công cụ AI bạn dùng, rồi dán JSON trả về để cập nhật nhóm, từ khóa chính, dàn ý và gợi ý mở rộng. Từ khóa ngoài phạm vi JSON giữ nhóm đã có.</p><div class="dialog-grid">'+control('Phạm vi prompt','<select id="ai-scope"><option value="all">Toàn bộ dự án ('+n(project.rows.length)+')</option><option value="filtered">Kết quả lọc ('+n(filtered.length)+')</option></select>')+control('Prompt','<textarea id="ai-prompt" rows="4" readonly></textarea>')+'<div class="dialog-actions"><button class="button secondary" id="copy-ai">Sao chép prompt</button><button class="button secondary" id="download-ai">Tải prompt TXT</button></div><form id="ai-form">'+control('JSON từ AI','<textarea id="ai-response" rows="4" placeholder="Dán JSON trả về" required></textarea>')+errorHTML+'<div><button class="button dark">Áp dụng kết quả AI</button></div></form></div>');
  generate();
  $('ai-scope').onchange=generate;
  $('copy-ai').onclick=async()=>{
    try{await navigator.clipboard.writeText($('ai-prompt').value);tell('Đã sao chép prompt.');}
    catch{$('ai-prompt').focus();$('ai-prompt').select();tell('Đã chọn prompt. Dùng Ctrl+C hoặc ⌘C để sao chép.');}
  };
  $('download-ai').onclick=()=>fileDownload($('ai-prompt').value,'prompt-phan-nhom-tu-khoa.txt','text/plain;charset=utf-8');
  $('ai-form').onsubmit=e=>{
    e.preventDefault();
    try {
      const next=S.applyAI(project,$('ai-response').value);
      project=next;page=1;rebuild();
      const saved=save();closeModal();if(saved)tell('Đã áp dụng cho '+n(next.assignedByAI)+' từ khóa.');
    } catch(error) {reportError(error);}
  };
}
function exportDialog(){
  openModal('Tải kế hoạch Excel','<p>File gồm tổng quan, Pillar/Subpillar, từ khóa, đề bài chi tiết, nhóm cần theo dõi và ý tưởng mở rộng.</p><div class="dialog-actions"><button class="button dark" id="export-all">Toàn bộ · '+n(project.rows.length)+' từ khóa</button><button class="button secondary" id="export-filtered" '+(!filtered.length?'disabled':'')+'>Theo bộ lọc · '+n(filtered.length)+' từ khóa</button></div>'+errorHTML);
  const run=(rows,scope)=>{
    try {
      fileDownload(Workbook.makeWorkbook(project,rows,scope),'ke-hoach-tu-khoa-semrush'+(scope==='Toàn bộ'?'':'-da-loc')+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      closeModal();tell('Đã tạo Excel.');
    } catch(error){reportError(error);}
  };
  $('export-all').onclick=()=>run(project.rows,'Toàn bộ');
  $('export-filtered').onclick=()=>run(filtered,'Theo bộ lọc');
}
const detail=(label,value)=>'<div><span>'+label+'</span>'+escapeHTML(value??'—')+'</div>';
function showGroup(id){
  const g=byId[id];if(!g)return;
  const b=S.planArticle(g,groups);
  const outline=b.sections?'<h3>Dàn ý H2</h3><ol class="outline">'+b.sections.split('|').filter(x=>x.trim()).map(x=>'<li>'+escapeHTML(x.trim())+'</li>').join('')+'</ol>':'';
  const list=g.rows.map(r=>'<li><span>'+escapeHTML(r.keyword)+(g.main.id===r.id?' · Chính':'')+'</span><span>'+n(r.volume)+' Vol. / '+n(r.kd)+' KD</span></li>').join('');
  openModal(g.title,'<div class="details">'+detail('Pillar',g.pillar)+detail('Subpillar',g.subpillar)+detail('Từ khóa chính',g.main.keyword)+detail('Ưu tiên',g.priority)+detail('Volume cả cụm',n(g.total))+detail('KD trung bình · '+n(g.missing)+' thiếu KD',n(g.average))+(b.path?detail('URL dự kiến',b.path):'')+'</div><p>'+escapeHTML(b.goal)+'</p>'+outline+(b.faq?'<h3>FAQ gợi ý</h3><p>'+escapeHTML(b.faq)+'</p>':'')+(b.cta?'<h3>CTA</h3><p>'+escapeHTML(b.cta)+'</p>':'')+(b.links?'<h3>Liên kết nội bộ</h3><p>'+escapeHTML(b.links)+'</p>':'')+'<h3>Ghi chú</h3><p>'+escapeHTML(b.notes)+'</p><h3>Toàn bộ từ khóa trong cụm</h3><ul class="keyword-list">'+list+'</ul><button class="button secondary" id="edit-group">Sửa nhóm và đề bài</button>');
  $('edit-group').onclick=()=>editGroup(g);
}
function editGroup(g){
  const initial=filtered.length?filtered:project.rows;
  const items=g?g.rows:initial;
  const idOptions=items.map(r=>'<option value="'+r.id+'" '+(r.id===g?.main.id?'selected':'')+'>'+escapeHTML(r.keyword)+'</option>').join('');
  const input=(key,value,max=250)=>'<input name="'+key+'" maxlength="'+max+'" value="'+escapeHTML(value)+'" required>';
  openModal(g?'Sửa nhóm và đề bài':'Thêm nhóm từ khóa','<form id="group-form">'+control('Pillar',input('pillar',g?.pillar))+control('Subpillar',input('subpillar',g?.subpillar))+control('Tiêu đề nhóm / bài',input('title',g?.title))+control('Định dạng','<select name="type">'+S.types.map(t=>'<option '+(t===g?.type?'selected':'')+'>'+escapeHTML(t)+'</option>').join('')+'</select>')+control(g?'Từ khóa chính':'Từ khóa đầu tiên của nhóm','<select name="primaryId" required>'+(g?'<option value="">Tự chọn theo Volume và KD</option>':'<option value="">Chọn từ khóa</option>')+idOptions+'</select>')+control('Dàn ý H2 · mỗi dòng một mục','<textarea name="sections" rows="4" maxlength="1800">'+escapeHTML((g?.sections||'').split('|').join('\n'))+'</textarea>')+control('Ghi chú','<textarea name="notes" rows="2" maxlength="1200">'+escapeHTML(g?.notes||'')+'</textarea>')+errorHTML+'<div><button class="button dark">Lưu nhóm</button></div></form>');
  $('group-form').onsubmit=e=>{
    e.preventDefault();
    const f=e.currentTarget.elements;
    if(!f.pillar.value.trim()||!f.subpillar.value.trim()||!f.title.value.trim()){reportError(Error('Điền pillar, subpillar và tiêu đề.'));return;}
    const id=g?.id??('nhom-'+Date.now().toString(36));
    project.groups[id]={id,pillar:f.pillar.value.trim(),subpillar:f.subpillar.value.trim(),title:f.title.value.trim(),type:f.type.value,sections:f.sections.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join('|'),notes:f.notes.value.trim(),primaryId:Number(f.primaryId.value)||null};
    if(!g)project.assignments[Number(f.primaryId.value)]=id;
    rebuild();const saved=save();closeModal();if(saved)tell('Đã lưu nhóm.');
  };
}
function moveKeyword(id){
  const r=project.rows.find(k=>k.id===id);
  if(!r)return;
  const current=project.assignments[id];
  openModal('Chuyển nhóm từ khóa','<form id="move-form"><p>'+escapeHTML(r.keyword)+'</p>'+control('Nhóm đích','<select id="target-group">'+groups.map(g=>'<option value="'+escapeHTML(g.id)+'" '+(g.id===current?'selected':'')+'>'+escapeHTML(g.pillar+' · '+g.title)+'</option>').join('')+'</select>')+'<div><button class="button dark">Lưu thay đổi</button></div></form>');
  $('move-form').onsubmit=e=>{
    e.preventDefault();
    project.assignments[id]=$('target-group').value;
    rebuild();const saved=save();closeModal();if(saved)tell('Đã chuyển từ khóa.');
  };
}

$('filters').addEventListener('input',()=>{dynamicOptions();page=1;render();});
$('filters').addEventListener('submit',e=>e.preventDefault());
$('reset-filter').onclick=()=>{$('filters').reset();dynamicOptions();page=1;render();};
$('sort').onchange=()=>{page=1;render();};
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){view=b.dataset.tab;page=1;render();}};
$('content').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.group)showGroup(b.dataset.group);if(b?.dataset.move)moveKeyword(Number(b.dataset.move));};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
$('open-import').onclick=()=>revealSettings('settings-file');
$('open-ai').onclick=()=>revealSettings('settings-key');
$('manual-ai').onclick=modalAI;
if(location.pathname==='/settings') $('project-settings').hidden=false;
window.addEventListener('pagehide',()=>{$('settings-key').value='';resetModels();});
$('open-export').onclick=exportDialog;
$('new-group').onclick=()=>editGroup(null);
$('backup').onclick=()=>fileDownload(JSON.stringify(project,null,2),'du-an-tu-khoa.json','application/json;charset=utf-8');
$('close-modal').onclick=closeModal;
$('load-demo').onclick=()=>{
  if(project.demo){tell('Đang xem dữ liệu minh họa.');return;}
  openModal('Mở dữ liệu minh họa','<p>Dữ liệu minh họa sẽ thay dự án hiện tại. Bạn có thể tải JSON để giữ lại dự án.</p><div class="dialog-actions"><button class="button secondary" id="save-before-demo">Lưu dự án JSON</button><button class="button dark" id="confirm-demo">Mở minh họa</button></div>');
  $('save-before-demo').onclick=$('backup').onclick;
  $('confirm-demo').onclick=()=>{choose(demo());closeModal();};
};
rebuild();
