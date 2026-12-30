// 교과와 날짜는 공유하고 관찰 근거는 반드시 학생별로 받는다.
function openBatch(score,remaining=false){
 const selected=score?task(plan):null
 if(score&&!selected)return say('교육과정에서 평가 과제를 먼저 선택해 주세요.')
 const rows=db.people.filter(([n])=>!remaining||!db.scores.some(x=>x[0]===n&&x[1]===plan&&x[3]!=='미평가'))
 if(!rows.length)return say('이 과제는 모두 평가했습니다.')
 const group=score?'<div class="hint">'+esc(selected[2])+' · '+esc(std(selected[1])[4])+rubrics(selected)+'</div>':select('bulkCategory','교과 · 영역',categories(),$('#category')?.value||lastCategory)
 modal(`<div class="bar"><h2>학급 ${score?'평가':'관찰'} 입력</h2><span class="tag">${rows.length}명</span></div>
 <p>학생마다 다른 내용을 적어 주세요. 빈 행은 건너뛰고 기존 기록은 유지합니다.</p>
 <form id="batchForm" data-kind="${score?'scores':'notes'}"><div class="grid">${input('bulkDate',score?'평가일':'관찰일',$(score?'#assessed':'#when')?.value||date,'date')}${group}</div>
 <div class="batchRows">${rows.map(([n,name])=>`<div class="bulkRow ${score?'gradeRow':''}" data-number="${n}"><label for="memo${n}"><b>${n}　${esc(name)}</b><small>${db[score?'scores':'notes'].filter(r=>r[0]===n&&(!score||r[1]===plan)).length}건</small></label>${score?'<select aria-label="'+n+'번 평가 결과"><option value="">결과 선택</option><option>매우잘함</option><option>잘함</option><option>보통</option><option value="미평가">미평가 (아직 평가하지 않음)</option></select>':''}<textarea rows="1" maxlength="1800" id="memo${n}" placeholder="${score?'개별 평가 근거':'관찰한 행동이나 발언'}"></textarea></div>`).join('')}</div>
 <div class="bar"><span id="bulkCount" aria-live="polite">작성 0명</span><button class="primary">작성한 기록 저장</button></div><small id="bulkError" role="alert"></small></form>`)
 $('#batchForm').oninput=()=>{
 const count=[...document.querySelectorAll('.bulkRow')].filter(r=>r.querySelector('textarea').value.trim()||r.querySelector('select')?.value).length
 $('#bulkCount').textContent='작성 '+count+'명'
 batchDirty=count>0
 }
}
function batchSave(form){
 const type=form.dataset.kind
 const rows=[],dt=val('bulkDate')
 const error=(row,text)=>{
 $('#bulkError').textContent=row.dataset.number+'번 · '+text
 row.querySelector('textarea').focus()
 }
 for(const el of form.querySelectorAll('.bulkRow')){
 const n=el.dataset.number, memo=el.querySelector('textarea').value.trim(),level=el.querySelector('select')?.value
 if(!memo&&!level)continue
 if(type==='scores'&&(!level||!memo))return error(el,'결과와 근거를 모두 입력하세요.')
 const row=type==='scores'?[n,plan,dt,level,memo]:[n,dt,val('bulkCategory'),memo]
 if(db[type].some(x=>JSON.stringify(x)===JSON.stringify(row)))return error(el,'같은 기록이 이미 있습니다. 내용을 수정하거나 행을 비워 주세요.')
 rows.push(row)
 }
 if(!rows.length){$('#bulkError').textContent='한 명 이상 내용을 작성하세요.';return}
 keepPoint()
 db[type].push(...rows)
 rows.forEach(r=>{
  if(type==='notes')invalidate(r[0],[r[2]])
  else if(r[3]!=='미평가')invalidate(r[0],[std(task(r[1])[1])[2]],false)
 })
 if(type==='notes'){lastCategory=val('bulkCategory');lastDate=dt}
 id=rows[0][0];edit=-1;filter='';cleanRoster()
 save(rows.length+'명의 기록을 저장했습니다.')
}
function showGrowth(){
 const notes=mine('notes').map(r=>[r[1],r[2],r[3]])
 const scores=day===2?mine('scores').map(r=>[r[2],task(r[1])[2]+' · '+r[3],r[4]]):[]
 const rows=[...notes,...scores].sort((a,b)=>a[0].localeCompare(b[0]))
 const reviewed=day===2?mine('drafts').filter(r=>r[4]==='검토 완료'):[]
 const report=`<section class="report"><div class="kicker">오룡 학급수첩　/　가상 학급 실습용</div><h2>${esc(id)}번 ${esc(person()[1])}의 성장 기록</h2>
 <div class="bar"><p>관찰 ${notes.length}건　평가 ${scores.length}건　검토 완료 ${reviewed.length}건</p><small>출력 기준일 ${date}</small></div>
 ${rows.map(([when,title,body])=>`<section class="reportItem"><small>${esc(when)}</small><div><b>${esc(title)}</b><p>${esc(body)}</p></div></section>`).join('')||'<p class="empty">학생을 관찰한 뒤 첫 기록을 남겨 보세요.</p>'}
 ${reviewed.map(r=>`<section class="verified"><b>${esc(r[1])} · ${esc(r[2])}</b><p>${esc(r[3])}</p></section>`).join('')}
 <small>교사가 확인한 문장만 수록합니다. 학교생활기록부의 공식 서식이 아닙니다.</small></section>`
 modal(report+button('print','인쇄 · PDF 저장','primary'))
}
function printStudent(){
 const copy=$('.report')?.cloneNode(true)
 if(!copy)return
 $('#printArea').replaceChildren(copy)
 document.body.classList.add('printing')
 window.print()
}
window.addEventListener('afterprint',()=>{$('#printArea').replaceChildren();document.body.classList.remove('printing')})
function discardBatch(){return !batchDirty||confirm('학급 입력에서 작성한 내용을 저장하지 않고 닫을까요?')}
$('dialog').addEventListener('cancel',e=>{if(!discardBatch())e.preventDefault()})
$('dialog').addEventListener('close',()=>{batchDirty=false})

// 기록의 유무만 색으로 표현하고 학생의 능력을 순위화하지 않는다.
function board(){
 const topics=[...new Set([...db.notes.map(r=>r[2]),...db.std.map(s=>s[2])])]
 modal(`<div class="bar"><h2>학급 한눈에</h2><span class="tag">학생 ${db.people.length}명</span></div>
 <p>교과와 기간을 골라 빈 곳을 찾아보세요. 숫자나 ＋를 누르면 해당 학생의 작업 화면으로 이동합니다.</p>
 <div class="grid">${select('boardSubject','교과 · 영역',[['','전체'],...topics],tab===2?std(task(plan)?.[1])?.[2]:'')}${select('boardTime','기록 기간',[['','전체'],['1','오늘'],['7','최근 7일'],['30','최근 30일']])}</div>
 ${day===2?'<div id="boardTasks"></div>':''}
 <div class="bar"><span id="boardSummary" role="status"></span><label class="check"><input id="boardEmpty" type="checkbox">관찰 없는 학생만</label></div><div id="matrix"></div>`)
 $('#boardSubject').onchange=()=>{updateBoardTasks();drawBoard()}
 for(const el of document.querySelectorAll('#boardTime,#boardEmpty'))el.onchange=drawBoard
 updateBoardTasks(tab===2?plan:'')
 drawBoard()
}
function updateBoardTasks(chosen=''){
 if(day!==2)return
 const topic=val('boardSubject')
 const plans=db.plans.filter(p=>!topic||std(p[1])[2]===topic)
 const opts=plans.map(p=>[p[0],planLabel(p)])
 $('#boardTasks').innerHTML=select('boardTask','평가 과제',[['','전체 과제'],...opts],chosen)
 $('#boardTasks').insertAdjacentHTML('beforeend','<small id="boardTitle"></small>')
 $('#boardTask').onchange=drawBoard
}
function drawBoard(){
 const topic=val('boardSubject'),period=Number(val('boardTime'))
 const from=period?new Date(Date.parse(date)-(period-1)*86400000).toISOString().slice(0,10):''
 const keep=(d,t)=>(!topic||topic===t)&&(!period||(d>=from&&d<=date))
 const buckets=new Map(db.people.map(([n,name])=>[n,{name,observed:0,scored:0,latest:''}]))
 for(const [n,d,t] of db.notes){
 if(!keep(d,t))continue
 const b=buckets.get(n)
 b.observed++
 if(d>b.latest)b.latest=d
 }
 const focus=day===2?val('boardTask'):''
 if(day===2)$('#boardTitle').textContent=focus?task(focus)[2]:''
 if(day===2)for(const [n,k,d,level] of db.scores){
 if((!focus||k===focus)&&level!=='미평가'&&keep(d,std(task(k)[1])[2]))buckets.get(n).scored++
 }
 const rows=[...buckets.entries()].filter(([,b])=>!$('#boardEmpty').checked||!b.observed)
 const missing=[...buckets.values()].filter(b=>!b.observed).length
 $('#boardSummary').textContent='관찰 '+(buckets.size-missing)+'명 · 남은 학생 '+missing+'명'
 if(day===2)$('#boardSummary').textContent+=' · 평가 '+[...buckets.values()].filter(b=>b.scored).length+'명'
 const cell=(n,k,count,label)=>`<button class="matrixCell ${count?'filled':''}" aria-label="${n}번 ${label} ${count}건" data-do="${k}:${n}">${count||'＋'}</button>`
 $('#matrix').innerHTML=rows.length?`<table><thead><tr><th>학생</th><th>최근 관찰</th><th>관찰</th>${day===2?'<th>평가</th>':''}</tr></thead><tbody>${rows.map(([n,b])=>`<tr><th scope="row">${n}　${esc(b.name)}</th><td>${b.latest?b.latest.slice(5).replace('-','.'):'—'}</td><td>${cell(n,'jumpNote',b.observed,'관찰')}</td>${day===2?'<td>'+cell(n,'jumpScore',b.scored,'평가')+'</td>':''}</tr>`).join('')}</tbody></table>`:'<p class="empty">선택한 조건에서 모두 기록했어요.</p>'
}
function boardJump(k,score){
 const t=val('boardSubject')
 if(!leave())return
 close();id=k;cleanRoster()
 if(score){
 const chosen=task(val('boardTask')),current=task(plan)
 const match=chosen||(current&&(!t||std(current[1])[2]===t)?current:db.plans.find(p=>!t||std(p[1])[2]===t))
 if(t&&!match){route(1);say(t+' 평가 계획을 먼저 연결하세요.');return}
 if(match){plan=match[0];sharePlan()}
 route(2)
 }else{
 if(t)lastCategory=t
 route(0)
 $('#memo').focus({preventScroll:true})
 }
 $('#view').scrollIntoView({block:'nearest'})
}
