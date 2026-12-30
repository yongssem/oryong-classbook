
const schema={people:['명렬표','번호','이름'],notes:['관찰기록','번호','날짜','영역','관찰내용'],std:['성취기준','코드','학년','교과','단원','성취기준'],plans:['평가계획','평가ID','코드','과제','예정일'],scores:['평가결과','번호','평가ID','날짜','결과','근거'],drafts:['검토문장','번호','항목','교과','문장','검토상태']}
const keys=day===1?['people','notes']:Object.keys(schema)
function excel(){
 const reviewed=db.drafts.filter(r=>r[4]==='검토 완료')
 const samples='<div class="row docs"><a href="/roster.xlsx" download>가상 명렬표 ↓</a><a href="/day1-example.xlsx" download>관찰 백업 예시 ↓</a>'+(day===2?'<a href="/standards.xlsx" download>성취기준 양식 ↓</a>':'')+'</div>'
 return `<article class="stack"><h2>엑셀 · 자료 이어가기</h2><p>학생 ${db.people.length}명　관찰 ${db.notes.length}건 ${day===2?'　평가 '+db.scores.length+'건':''}</p>
 <div class="hint">학급마다 관찰·교육과정·평가를 한 파일에 백업합니다. 명단 교체 전에는 꼭 백업하세요. 새 학급은 학급 설정에서 시작하세요.</div>
 ${room==='previous'&&readLocal(old1)?button('bring','예전 관찰 기록 대조','soft'):''}
 <div class="row">${button('backup','전체 백업 .xlsx','primary')}${button('import','엑셀 불러오기','soft')}${button('template','실습 양식 받기')}</div>${samples}
 <p class="muted">명렬표, 전체 백업 또는 번호와 이름만 들어 있는 한 시트의 명단을 읽습니다. 대조용 파일은 복원에 사용할 수 없습니다. 번호는 1~999까지이며 중복될 수 없습니다. ‘성명’도 인식합니다. 수식은 값으로 바꾼 뒤 불러오세요.</p>
 <details><summary>시트별 열 순서</summary>${keys.map(k=>`<p><b>${schema[k][0]}</b>　${schema[k].slice(1).join(' · ')}</p>`).join('')}<p>날짜는 YYYY-MM-DD 또는 Excel 날짜 형식으로 작성하세요.</p></details></article>
 ${day===2?reviewList():''}
 ${day===2?`<article class="stack"><h3>나이스 입력 전 대조 · ${reviewed.length}건</h3><p>학교에서 허용하는 입력 항목과 서식을 확인하세요. 이 파일은 교사 검토용으로 공식 일괄 업로드 서식과 다를 수 있습니다.</p>${reviewed.map(r=>`<div class="entry"><b>${r[0]}번 · ${esc(r[1])} · ${esc(r[2])}</b><p>${esc(r[3])}</p></div>`).join('')}${button('neis','검토 완료 문장만 .xlsx','primary')}</article>`:''}
 <article class="stack"><h3>자료 보관</h3><p>이 브라우저의 현재 학급에만 저장합니다. 다른 기기나 새 버전으로 옮길 때는 엑셀 백업을 사용하세요. 공유 PC에서는 연습이 끝난 뒤 초기화하세요.</p>${button('reset','가상 예시로 초기화','danger')}</article>`
}
async function workbook(kind){
 const wb=new ExcelJS.Workbook()
 function sheet(name,heads,rows){
 const ws=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]})
 ws.addRow(heads);ws.addRows(rows)
 heads.forEach((h,i)=>{const c=ws.getColumn(i+1);c.width=/내용|근거|성취기준|문장|과제|종합의견|교과학습/.test(h)?55:/항목|이름|교과|단원/.test(h)?24:16;c.alignment={wrapText:true,vertical:'middle'};c.numFmt='@'})
 ws.eachRow((r,i)=>{r.height=i===1?28:Math.min(405,Math.max(26,...r.values.slice(1).map(v=>Math.ceil(String(v).length/23)*18)));if(i===1)r.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF5145AE'}}})})
 ws.autoFilter={from:{row:1,column:1},to:{row:1,column:heads.length}}
 }
 if(kind==='standardTemplate')sheet('성취기준',schema.std.slice(1),seed.std)
 else if(kind==='neis'){
 const reviewed=db.drafts.filter(r=>r[4]==='검토 완료')
 if(!reviewed.length)return say('먼저 근거를 검토하고 완료 문장을 저장하세요.')
 for(const type of ['교과학습발달상황','행동특성 및 종합의견']){
 const sub=type==='교과학습발달상황'
 sheet(type,['번호','이름',...(sub?['교과']:[]),type],reviewed.filter(x=>x[1]===type).map(x=>[x[0],db.people.find(p=>p[0]===x[0])[1],...(sub?[x[2]]:[]),x[3]]))
 }
 }else for(const k of keys)if(k==='plans'&&kind==='backup'&&db.rubrics?.length){
  sheet(schema.plans[0],[...schema.plans.slice(1),...levels.map(l=>'성취수준 '+l)],db.plans.map(p=>[...p,...(db.rubrics.find(r=>r[0]===p[0])?.slice(1)||[])]))
 }else sheet(schema[k][0],schema[k].slice(1),kind==='template'?(k==='people'?seed.people.slice(0,3):k==='std'?seed.std:[]):db[k])
 const versionBeforeWrite=JSON.stringify(db)
 const bytes=await wb.xlsx.writeBuffer(),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download=`오룡학급수첩-${roomName(room)}-${{standardTemplate:'성취기준양식',neis:'나이스입력전대조',template:'실습양식',backup:'전체백업'}[kind]}-${date}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 if(kind==='backup'&&JSON.stringify(db)===versionBeforeWrite)backupNeeded=false
}
function num(s){if(!/^\d{1,3}$/.test(s)||+s===0)throw Error('번호는 1~999로 입력하세요.');return String(+s).padStart(2,'0')}
function uniqueCodes(rows){if(new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('성취기준 코드가 중복됩니다.')}
function validate(d){
 for(const row of d.rubrics||[])if(!Array.isArray(row)||row.length!==4||!d.plans.some(p=>p[0]===row[0])||row.some(v=>typeof v!=='string'||!v.trim()||v.length>2500))throw Error('평가계획의 세 성취수준을 확인하세요.')
 const unique=(k,fn)=>{const seen=new Set();for(const [i,r] of d[k].entries()){const code=fn(r);if(seen.has(code))throw Error(schema[k][0]+' '+(i+2)+'행에 중복된 번호나 코드가 있습니다.');seen.add(code)}}
 if(!d.people.length)throw Error('명렬표가 비었습니다.')
 unique('people',x=>x[0]);unique('std',x=>x[0]);unique('plans',x=>x[0]);unique('drafts',x=>JSON.stringify(x.slice(0,3)))
 for(const [i,r] of d.people.entries())if(!/^\d{2,3}$/.test(r[0])||num(r[0])!==r[0]||r[1]?.length>24)throw Error('명렬표 '+(i+2)+'행의 번호 또는 이름을 확인하세요.')
 for(const k of keys)for(const [j,r] of d[k].entries()){
 const err=()=>{throw Error(schema[k][0]+' '+(j+2)+'행의 값과 연결 번호를 확인하세요.')}
 if(!Array.isArray(r)||r.length!==schema[k].length-1||r.some(v=>typeof v!=='string'||!v.trim()||v.length>3000))err()
 if(['notes','scores','drafts'].includes(k)&&!d.people.some(p=>p[0]===r[0]))err()
 // 이전 백업은 원래 평가 결과 그대로 읽는다.
 if(k==='scores'&&!['매우잘함','잘함','보통','도달','부분 도달','지원 필요','미평가'].includes(r[3]))err()
 const dateCol={notes:1,plans:3,scores:2}[k]
 if(dateCol!==undefined){const v=r[dateCol];if(!/^\d{4}-\d\d-\d\d$/.test(v)||isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)err()}
 if(k==='std'&&!/^[1-6]$/.test(r[1]))err()
 if(k==='plans'&&!d.std.some(s=>s[0]===r[1]))err()
 if(k==='scores'&&!d.plans.some(x=>x[0]===r[1]))err()
 if(k==='drafts'&&(!['행동특성 및 종합의견','교과학습발달상황'].includes(r[1])||(r[1]==='행동특성 및 종합의견'&&r[2]!=='종합')||!['검토 전','검토 완료'].includes(r[4])))err()
 }
}
let pending,pendingKind='all'
async function loadFile(f,planOnly=false){
 if(!f)return
 if(!/\.xlsx$/i.test(f.name)||f.size>5000000)throw Error('5MB 이하의 .xlsx 파일을 선택하세요.')
 const wb=new ExcelJS.Workbook();await wb.xlsx.load(await f.arrayBuffer())
 const names=wb.worksheets.map(s=>s.name)
 if(!names.length)throw Error('시트가 비어 있습니다.')
 const report=['교과학습발달상황','행동특성 및 종합의견']
 if(wb.worksheets.some(s=>report.includes(s.name)||s.getRow(1).values.some(v=>report.includes(String(v).trim()))))throw Error('나이스 대조용 파일입니다. 기록을 복원하려면 전체 백업을 선택하세요.')
 if(!names.includes('명렬표')&&planSheets(wb,f))return
 if(planOnly)throw Error('새김용 평가계획 엑셀을 선택하세요. 명렬표는 학급 관리에서 열어 주세요.')
 const isBackup=names.includes('명렬표')
 const standardsOnly=names.length===1&&names[0]==='성취기준'
 if(day===1&&names.some(n=>['성취기준','평가계획','평가결과','검토문장'].includes(n)))throw Error('이 자료는 2일차에서 불러오세요.')
 if(names.length>1){
  const exact=items=>items.length===names.length&&items.every(k=>names.includes(schema[k][0]))
  if(!isBackup||!exact(['people','notes'])&&!exact(keys))throw Error('전체 백업의 시트 이름이나 개수가 다릅니다. 명렬표·관찰기록 2개 또는 통합 6개 시트를 확인하세요.')
 }
 if(!isBackup&&!standardsOnly){
  const headers=wb.worksheets[0].getRow(1).values.slice(1).filter(v=>v!=null&&String(v).trim()).map(v=>String(v).trim().replace(/^성명$/,'이름'))
  if(headers.length!==2||!headers.includes('번호')||!headers.includes('이름'))throw Error('명단 파일은 번호와 이름 두 열만 사용하세요. 다른 자료는 전체 백업으로 불러오세요.')
 }
 const found={rubrics:[]}
 for(const k of keys){
 let ws=wb.getWorksheet(schema[k][0])
 if(!ws&&k==='people'&&!standardsOnly)ws=wb.worksheets[0]
 if(!ws)continue
 if(ws.rowCount>10001||ws.columnCount>120)throw Error('실습 범위를 초과한 시트입니다.')
 const header=ws.getRow(1).values.slice(1).map(v=>String(v).trim().replace(/^성명$/,'이름'))
 if(schema[k].slice(1).some(h=>header.filter(v=>v===h).length>1))throw Error(ws.name+' 시트에 중복된 열 제목이 있습니다.')
 const cols=schema[k].slice(1).map(h=>header.indexOf(h)+1)
 if(cols.includes(0))throw Error(ws.name+'의 열 제목을 확인하세요. '+schema[k].slice(1).join(' · '))
 found[k]=[]
 ws.eachRow((row,i)=>{
 if(i<2)return
 const r=cols.map(j=>{const c=row.getCell(j);if(c.formula||c.type===6)throw Error(ws.name+' '+i+'행 수식을 값으로 바꿔 주세요.');return c.value instanceof Date?c.value.toISOString().slice(0,10):c.text.trim()})
 if(!r.some(Boolean))return
 if(['people','notes','scores','drafts'].includes(k)){
 try{r[0]=num(r[0])}catch(e){throw Error(ws.name+' '+i+'행 · '+e.message)}
 }
 if(k==='std')r[1]=r[1].replace('학년','')
 if(k==='drafts')r[4]='검토 전'
 if(k==='plans'){
  const extra=levels.map(l=>{const col=header.indexOf('성취수준 '+l);return col<0?'':row.getCell(col+1).text.trim()})
  if(extra.some(Boolean))found.rubrics.push([r[0],...extra])
 }
 found[k].push(r)
 })
 }
 let d=structuredClone(db),note='',changes='',kind='전체 백업',scope='all'
 const rowCount=(label,n)=>'<span class="tag">'+label+' '+n+'개</span>'
 if(found.people){
 d.rubrics=found.rubrics;d.people=found.people;d.notes=found.notes||[];d.scores=[];d.drafts=[]
 if(day===2){
 d.std=found.std??structuredClone(seed.std)
 d.plans=found.plans||(!found.std?structuredClone(seed.plans):[])
 d.scores=found.scores||[];d.drafts=found.drafts||[]
 }
 if(!found.notes?.length&&!found.std)kind='명렬표만'
 else if(day===2&&!found.std)kind='관찰 백업'
 note='명렬표와 관찰 기록'+(day===2?' 및 교육과정·평가·문장':'')+'을 교체합니다. '+(!d.notes.length?'이 파일에는 관찰 기록이 없습니다. ':'')+'먼저 전체 백업을 저장하세요.'
 }else if(found.std?.length){
 uniqueCodes(found.std)
 scope='std';kind='성취기준'
 const map=new Map(d.std.map(s=>[s[0],s]))
 const added=[],updated=[]
 for(const row of found.std){
  const old=map.get(row[0])
  if(!old)added.push(row[0])
  else if(JSON.stringify(old)!==JSON.stringify(row))updated.push(row[0])
  map.set(row[0],row)
 }
 d.std=[...map.values()]
 // 성취기준이 실제로 바뀐 교과의 평가 근거만 다시 확인한다.
 for(const [student,taskId,,level] of d.scores){
  const code=task(taskId)?.[1]
  if(level==='미평가'||!updated.includes(code))continue
  const relevant=[std(code)?.[2],map.get(code)?.[2]]
  for(const r of d.drafts)if(r[0]===student&&r[1]==='교과학습발달상황'&&relevant.includes(r[2]))r[4]='검토 전'
 }
 changes='<div class="row">'+rowCount('추가',added.length)+rowCount('수정',updated.length)+rowCount('동일',found.std.length-added.length-updated.length)+'</div>'
 if(added.length||updated.length)changes+='<p>'+esc([...added,...updated].slice(0,6).join(' · '))+'</p>'
 note='명렬표와 기록은 유지합니다. 바뀐 기준에 연결된 교과 문장만 다시 검토하세요.'
 }else throw Error('명렬표 또는 성취기준을 찾지 못했습니다.')
 validate(d);pending=d;pendingKind=scope
 const decrease=keys.filter(k=>db[k].length>d[k].length)
 const warning=decrease.length?'<p class="warnImport" role="alert">줄어드는 자료 · '+decrease.map(k=>schema[k][0]+' '+(db[k].length-d[k].length)+(k==='people'?'명':'건')).join(' · ')+'</p>':''
 const overview=keys.map(k=>'<div class="'+(decrease.includes(k)?'loss':'')+'"><small>'+schema[k][0]+'</small><b>'+db[k].length+' → '+d[k].length+(k==='people'?'명':'건')+'</b></div>').join('')
 modal('<div class="bar"><h2>불러오기 확인</h2><span class="tag">'+kind+'</span></div><small>'+esc(f.name)+'</small><p class="hint">'+note+'</p>'+warning+changes+'<div class="importPreview">'+overview+'</div>'+(scope==='std'?'':'<p>'+esc(d.people.slice(0,4).map(r=>r.join(' ')).join(' · '))+'</p>')+(day===2&&scope!=='std'?'<small>복원한 문장은 다시 검토해야 내보낼 수 있습니다.</small>':'')+button('backup','현재 자료 전체 백업')+button('apply','이 자료로 적용','primary'))
}
function route(next){tab=next;edit=-1;filter='';render()}
function fail(e){if($('dialog').open)alert(e.message);else say(e.message)}
document.addEventListener('submit',e=>{
 e.preventDefault();const form=e.target.id
 try{
 if([...e.target.querySelectorAll('[required]')].some(x=>!x.value.trim()))throw Error('빈칸을 채워 주세요.')
 if(form==='batchForm')return batchSave(e.target)
 keepPoint()
 if(form==='add'){let n=num(val('number'));if(db.people.some(x=>x[0]===n))throw Error('이미 등록한 번호입니다.');db.people.push([n,val('name')]);db.people.sort((a,b)=>+a[0]-b[0]);id=n;cleanRoster()}
 if(form==='rename'){person()[1]=val('newName');invalidate(id)}
 if(form==='note'){
 const r=[id,val('when'),val('category'),val('memo')];if(!r[3])throw Error('관찰 내용을 입력하세요.')
 if(db.notes.some((x,i)=>i!==edit&&JSON.stringify(x)===JSON.stringify(r)))throw Error('같은 기록이 이미 있습니다.')
 const changedCategories=[r[2],db.notes[edit]?.[2]]
 if(edit<0)db.notes.push(r);else db.notes[edit]=r
 invalidate(id,changedCategories);edit=-1;filter=''
 lastCategory=r[2];lastDate=r[1]
 if(e.submitter?.name==='next'){
 const target=nextMissing()
 if(target){id=target[0];cleanRoster();save('저장했습니다. '+id+'번을 이어서 기록하세요.');$('#memo').focus();return}
 }
 }
 if(form==='standard'){if(!val('goal')||std(val('code')))throw Error('성취기준과 중복 코드를 확인하세요.');db.std.push(['code','grade','sub','unit','goal'].map(val));filter=''}
 if(form==='planForm'){if(!std(val('criterion')))throw Error('성취기준을 먼저 선택하세요.');if(db.plans.some(x=>x[1]===val('criterion')&&x[2]===val('title')&&x[3]===val('planned')))throw Error('같은 기준·과제·예정일의 계획이 이미 있습니다. 수행평가에서 선택하세요.');plan='P'+Date.now();db.plans.push([plan,val('criterion'),val('title'),val('planned')]);tab=2}
 if(form==='score'){if(!val('level'))throw Error('평가 결과를 선택하세요.');if(!val('evidence'))throw Error('평가 근거를 입력하세요.');const row=[id,plan,val('assessed'),val('level'),val('evidence')];if(db.scores.some(r=>JSON.stringify(r)===JSON.stringify(row)))throw Error('같은 평가가 이미 있습니다.');db.scores.push(row);if(row[3]!=='미평가')invalidate(id,[std(task(plan)[1])[2]],false)}
 save()
 }catch(e){snapshot=null;fail(e)}
})
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-do]');if(!a)return
 const [cmd,k]=a.dataset.do.split(':')
 if(['pick','tab','edit','del','drop','cancel','import','reset','room','createRoom','bring','batch','gradeBatch','remaining'].includes(cmd)&&!leave())return
 try{switch(cmd){
 case 'reviews':if(leave()){route(4);$('.reviewBox')?.scrollIntoView({block:'center'})}break
 case 'inspect':inspectDraft(+k);break
 case 'board':board();break
 case 'jumpNote':boardJump(k,false);break
 case 'jumpScore':boardJump(k,true);break
 case 'all':cleanRoster();roster();break
 case 'undo':undoLast();break
 case 'growth':showGrowth();break
 case 'print':printStudent();break
 case 'tools':aiTools();break
 case 'rooms':rooms();break
 case 'room':changeRoom(k);break
 case 'createRoom':createRoom();break
 case 'roomFile':$('#roomFile').click();break
 case 'bring':legacy();break
 case 'batch':openBatch(false);break
 case 'gradeBatch':openBatch(true);break
 case 'remaining':{
 if(day===2&&tab===2&&task(plan)){
 const left=db.people.some(p=>!db.scores.some(r=>r[0]===p[0]&&r[1]===plan&&r[3]!=='미평가'))
 openBatch(true,left);break
 }
 const first=db.people.find(p=>!db.notes.some(x=>x[0]===p[0]))
 cleanRoster();if(first){unseen=$('#unseen').checked=true;id=first[0]}
 route(0);$('#note').scrollIntoView({block:'nearest'});break
 }
 case 'sample':{
 const sample=(snippets.get(val('category'))||commonSamples)[+k][1]
 const el=$('#memo')
 const next=(el.value.trim()?el.value.trim()+' ':'')+sample
 if(next.length>el.maxLength)return say('입력 가능한 길이를 초과했습니다.')
 el.value=next;el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();break
 }
 case 'tab':if(day===2&&tab===2&&+k===3&&task(plan)){mode='교과학습발달상황';subject=std(task(plan)[1])[2]}route(+k);break
 case 'pick':id=k;route((day===1&&tab===1)||(day===2&&[1,4].includes(tab))?0:tab);break
 case 'close':if(discardBatch())close();break
 case 'cancel':route(tab);break
 case 'edit':edit=+k;render();$('#memo').focus();break
 case 'del':if(confirm('관찰 한 건을 삭제할까요?')){keepPoint();const [r]=db.notes.splice(+k,1);edit=-1;invalidate(id,[r[2]]);save('삭제했습니다.')}break
 case 'drop':if(confirm('평가 한 건을 삭제할까요?')){keepPoint();const [r]=db.scores.splice(+k,1);if(r[3]!=='미평가')invalidate(id,[std(task(r[1])[1])[2]],false);save('삭제했습니다.')}break
 case 'remove':if(db.people.length<2)throw Error('학생 한 명 이상이 필요합니다.');if(confirm(person()[1]+' 학생과 연결된 기록을 삭제할까요?')){keepPoint();for(const t of ['people','notes','scores','drafts'])db[t]=db[t].filter(x=>x[0]!==id);id=db.people[0][0];cleanRoster();save('삭제했습니다.')}break
 case 'compose':if(!val('draft')||confirm('현재 문장을 근거 원문으로 교체할까요?')){$('#draft').value=basis().map(x=>x[1]).join(' ');$('#draft').dispatchEvent(new Event('input',{bubbles:true}))}break
 case 'copy':{const p=$('#prompt');p.closest('details').open=true;if(!confirm("가상 자료만 있고 개인정보가 없는지 확인했나요?"))return;try{await navigator.clipboard.writeText(p.textContent);say('복사했습니다. 가상 자료만 사용하세요.')}catch{const range=document.createRange();range.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(range);say('선택한 문장을 직접 복사하세요.')}break}
 case 'draftSave':if(!val('draft')||!basis().length)throw Error('근거와 작성 문장을 모두 확인하세요.');if(val('draft').length>1800)throw Error('1800자 이하로 정리하세요.');keepPoint();const prev=drafted();if(prev)db.drafts.splice(db.drafts.indexOf(prev),1);db.drafts.push([id,mode,course(),val('draft'),$('#review').checked?'검토 완료':'검토 전']);save();break
 case 'standardTemplate':case 'backup':case 'template':case 'neis':await workbook(cmd);break
 case 'planImport':{
 const picker=document.createElement('input')
 picker.type='file';picker.accept='.xlsx'
 picker.onchange=async()=>{try{if($('dialog').open)close();await loadFile(picker.files[0],true)}catch(e){say('가져오기 중단 · '+e.message)}}
 picker.click();break
 }
 case 'import':if($('dialog').open)close();$('#file').click();break
 case 'apply':applyImport('자료를 반영했습니다.');break
 case 'reset':if(confirm('현재 학급을 초기화할까요? 이 작업은 되돌릴 수 없습니다.')){restorePoint=null;snapshot=null;cleanRoster();db=validRoom(room)?{people:structuredClone(seed.people),notes:[],std:[],plans:[],scores:[],drafts:[]}:structuredClone(seed);lastCategory='국어';lastDate=date;id='01';plan='';mode='교과학습발달상황';subject='';$('#search').value='';save('가상 예시를 복원했습니다.')}break
 }}catch(e){fail(e)}
})
$('#manage').onclick=()=>{if(leave()){edit=-1;render();manage()}}
$('#search').oninput=roster
$('#file').onchange=async e=>{let file=e.target.files[0];e.target.value='';try{await loadFile(file)}catch(e){say('가져오기 중단 · '+e.message)}}
document.addEventListener('input',e=>{if(e.target.id==='draft'){$('#review').checked=false;$('#stamp').textContent='수정 중'}})
document.addEventListener('change',e=>{
 const k=e.target.id
 if(!['plan','subject','mode','filter','gradeFilter'].includes(k))return
 if(!leave()){e.target.value=({plan,subject,mode,filter,gradeFilter:filter})[k];return}
 if(k==='plan'){plan=val(k);sharePlan()}else if(k==='subject')subject=val(k);else if(k==='mode')mode=val(k);else filter=val(k)
 edit=-1;render()
})
function applyImport(message){
 if(!pending)return
 keepPoint();edit=-1;db=pending;pending=null
 if(pendingKind==='std'){pendingKind='all';filter='';save(message);return}
 plan='';mode='교과학습발달상황';subject='';id=db.people[0][0];filter='';lastDate=date;lastCategory='국어';cleanRoster();save(message)
}
try{
 storedVersion=localStorage.getItem(key)
 if(storedVersion){
 const prior=JSON.parse(storedVersion)
 validate(prior)
 db=prior
 }else if(room==='previous')loadOld()
}catch{
 volatile=true
 if(storedVersion){storedVersion=null;conflict=true;say('기존 자료를 읽지 못해 예시를 표시합니다. 원본을 덮어쓰지 않습니다.')}
}
restoreView()
render()
chooseLesson()
