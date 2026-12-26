let snapshot=null, unseen=false, lastCategory='국어',lastDate=date,restorePoint=null, batchDirty=false
const subjects=['국어','수학','사회','과학','영어','도덕','음악','미술','체육','실과','통합','창체','생활','기타']
const categories=()=>[...new Set([...subjects,...db.std.map(s=>s[2]),...db.notes.map(x=>x[2])])]
const nextMissing=()=>{
 const start=db.people.findIndex(p=>p[0]===id)
 return [...db.people.slice(start+1),...db.people.slice(0,start)].find(([n])=>!db.notes.some(x=>x[0]===n))
}
function dashboard(){
 const count=new Set(db.notes.map(x=>x[0])).size,left=db.people.length-count
 const reviewed=db.drafts.filter(r=>r[4]==='검토 완료').length
 const title=tab===0?'오늘의 관찰':tabs[tab]
 const waiting=db.drafts.length-reviewed
 const today=db.notes.filter(x=>x[1]===date).length
 const activePlan=task(plan)||db.plans[0]
 const reach=new Set(db.scores.filter(r=>r[1]===activePlan?.[0]&&r[3]!=='미평가').map(r=>r[0])).size
 const assess=day===2&&tab===2&&activePlan
 const metric=assess?reach:count
 const todo=assess?db.people.length-reach:left
 const unit=assess?'평가':'관찰'
 $('#hero').innerHTML=`<div class="bar titleline"><div><div class="kicker">${day}일차 · ${day===1?'기초':'심화'}<span></span>${date.replaceAll('-','. ')}</div><h1>${title}</h1></div><div class="row tools"><small id="status">${conflict?'다른 탭 또는 저장 오류 · 별도 백업 필요':volatile?'임시 보관 · 백업 필요':'이 브라우저에 저장'} · 가상 학생 전용</small>${day===2?button('bring','1일차 가져오기','soft'):''}${button('backup','↓ 전체 백업')}</div></div>
 <section class="metrics" aria-label="우리 반 현황">
 <button type="button" class="progressCard" data-do="board"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25"/><circle cx="30" cy="30" r="25" pathLength="100" stroke-dasharray="${100*metric/db.people.length} 100"/></svg><div><b>${unit}한 학생</b><strong>${metric}<small> / ${db.people.length}명</small></strong></div><span>학급 한눈에 →</span></button>
 <button data-do="remaining"><div><b>${unit} 전 학생</b><strong>${todo}명</strong></div><span>${todo?'바로 보기 →':'전체 보기 →'}</span></button>
 <button data-do="${day===1||tab===0?'batch':waiting?'reviews':'tab:3'}"><div><b>${day===1||tab===0?'오늘의 기록':waiting?'검토 전':'검토 완료'}</b><strong>${day===1||tab===0?today:waiting||reviewed}건</strong></div><span>${day===1||tab===0?'한 번에 쓰기 →':waiting?'검토 목록 →':'AI 기록 →'}</span></button>
 </section>`
 document.body.dataset.screen=String(tab)
 $('nav .active')?.setAttribute('aria-current','page')
}
const prompts=[
 ['핵심 정리','읽은 글의 중심 내용을 찾아 자기 말로 설명함.'],['경청','친구의 말을 끝까지 듣고 이해한 내용을 다시 확인함.'],['근거 제시','글에서 근거가 되는 부분을 찾아 의견을 뒷받침함.']
]
const snippets=new Map([
 ['국어',prompts],
 ['수학',[['풀이 설명','풀이 과정을 순서대로 설명하고 답을 검산함.'],['다른 방법','같은 문제를 다른 방법으로 풀어 두 결과를 비교함.'],['자료 해석','표의 수치를 짚으며 두 결과가 다른 이유를 설명함.']]],
 ['과학',[['관찰','실험 전후의 변화를 그림과 글로 자세히 기록함.'],['예상','관찰 결과와 처음 예상을 비교해 차이를 설명함.'],['실험 설계','바꾸어야 할 조건과 같게 할 조건을 구분함.']]],
 ['사회',[['자료 읽기','두 자료를 비교하고 서로 다른 점을 근거와 함께 설명함.'],['토의','토의에서 여러 의견의 공통점을 찾아 발표함.'],['사례 찾기','배운 개념을 생활 속 사례와 연결해 설명함.']]]
])
const commonSamples=[['협력','모둠에서 역할을 나누고 어려움을 겪는 친구를 도와줌.'],['참여','활동에 필요한 준비물을 스스로 챙기고 맡은 역할을 끝까지 수행함.'],['성찰','활동을 마친 뒤 어려웠던 점과 다음에 바꿀 부분을 구체적으로 이야기함.']]
function suggestions(){
 const box=$('#samples')
 if(!box)return
 const list=snippets.get(val('category'))||commonSamples
 box.innerHTML=list.map(([k,v],i)=>`<button type="button" class="sample" title="${esc(v)}" data-do="sample:${i}">＋ ${k}</button>`).join('')
}
function updateCount(k){
 const el=$('#'+k),out=$('#'+k+'Count')
 if(el&&out)out.textContent=Array.from(el.value).length.toLocaleString('ko-KR')+'자'
}
function cleanRoster(){
 $('#search').value=''
 unseen=$('#unseen').checked=false
}
function keepPoint(){
 snapshot=structuredClone(db)
}
function undoLast(){
 if(!restorePoint||!leave())return
 if(!confirm('마지막 저장 직전의 학급 자료로 되돌릴까요?'))return
 db=restorePoint;restorePoint=null;id=person()?.[0]||db.people[0][0];edit=-1;plan=task(plan)?plan:'';filter='';cleanRoster()
 save('이전 자료를 복원했습니다.')
}
function openBring(){
 try{
 const prior=JSON.parse(localStorage.getItem('oryong-final-v1-1'))
 if(!prior)return modal('<h2>저장된 1일차 기록이 없습니다</h2><p>다른 브라우저에서 만든 기록은 전체 백업으로 불러오세요. 가상 학급 예시로도 시작할 수 있습니다.</p><a class="soft jump" href="/day1-example.xlsx" download>1일차 예시 백업 받기 ↓</a>'+button('import','엑셀 불러오기','primary')+'<a class="soft jump" href="/day1">1일차 관찰 기록장 열기 →</a>')
 const next={...structuredClone(seed),people:prior.people,notes:prior.notes,scores:[],drafts:[]}
 validate(next)
 pending=next
 modal(`<h2>1일차 기록 가져오기</h2><p>원래 1일차 자료는 유지됩니다. 이 화면의 자료는 아래와 같이 교체됩니다.</p><div class="hint">학생 ${db.people.length} → ${next.people.length}명 · 관찰 ${db.notes.length} → ${next.notes.length}건<br>평가 ${db.scores.length}건 · 검토 문장 ${db.drafts.length}건 → 0건</div><p>교육과정과 과제는 연습 예시로 돌아갑니다. 필요한 자료는 먼저 백업하세요.</p>${button('backup','현재 2일차 백업')}${button('carry','확인하고 가져오기','primary')}`)
 }catch{say('가져오지 못했습니다. 1일차 엑셀 백업을 확인하세요.')}
}
$('#search').insertAdjacentHTML('afterend','<label class="check"><input type="checkbox" id="unseen"> 관찰 전 학생만 보기</label>')
$('#unseen').onchange=e=>{unseen=e.target.checked;roster()}
window.addEventListener('resize',()=>{const item=$('.people button.active');if(item&&matchMedia('(max-width:840px)').matches)$('.people').scrollLeft=item.offsetLeft-10})
document.addEventListener('input',e=>{
 const k=e.target.id
 if(k==='category')suggestions()
 if(k==='memo'||k==='draft')updateCount(k)
 if(k==='findText'){
 let n=0
 for(const item of document.querySelectorAll('#history .entry')){
 item.hidden=!item.querySelector('p').textContent.toLowerCase().includes(val(k).toLowerCase())
 if(!item.hidden)n++
 }
 $('#found').textContent=n+'건'
 }
})
window.addEventListener('beforeunload',e=>{if(dirty||batchDirty||volatile&&backupNeeded){e.preventDefault();e.returnValue=true}})
document.addEventListener('keydown',e=>{if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'&&e.target.closest('form')){e.preventDefault();e.target.closest('form').requestSubmit()}})
