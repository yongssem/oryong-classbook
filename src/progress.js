
// 새 탭에는 과제 ID만 전달하고, 학생 선택과 작성 항목은 탭마다 따로 보관한다.
const planKey=key+'-recent-plan'
function recentPlan(){
 try{return task(localStorage.getItem(planKey))?.[0]||''}catch{return ''}
}
function sharePlan(){
 if(day!==2||volatile)return
 try{
  if(localStorage.getItem(key)!==storedVersion)return
  if(task(plan))localStorage.setItem(planKey,plan)
  else localStorage.removeItem(planKey)
 }catch{}
}
const viewKey=key+'-view-v2'
function rememberView(){
 try{sessionStorage.setItem(viewKey,JSON.stringify({tab,id,plan,mode,subject}))}catch{}
}
function restoreView(){
 if(day===2)plan=recentPlan()
 try{
  const v=JSON.parse(sessionStorage.getItem(viewKey))
  if(!v)return
  if(Number.isInteger(v.tab)&&tabs[v.tab])tab=v.tab
  if(db.people.some(p=>p[0]===v.id))id=v.id
  if(day===2){
   if(task(v.plan))plan=v.plan
   if(['행동특성 및 종합의견','교과학습발달상황'].includes(v.mode))mode=v.mode
   if(typeof v.subject==='string')subject=v.subject
  }
 }catch{}
}
function planLabel(row){
 const base=std(row[1])[2]+' · '+row[2]+' · '+row[3]
 const same=db.plans.filter(p=>p[2]===row[2]&&p[3]===row[3]&&std(p[1])[2]===std(row[1])[2])
 return same.length>1?base+' · '+row[1]+' #'+(same.indexOf(row)+1):base
}
function reviewList(){
 const all=db.drafts.filter(r=>r[4]!=='검토 완료')
 if(!all.length)return ''
 const rows=all.map(r=>{
  const name=db.people.find(p=>p[0]===r[0])?.[1]
  const what=r[1]==='교과학습발달상황'?r[2]+' · 교과학습발달상황':'행동특성 및 종합의견'
  return '<button type="button" class="draftLink" data-do="inspect:'+db.drafts.indexOf(r)+'"><span><b>'+esc(r[0]+'번 '+name)+'</b><small>'+esc(what)+'</small></span><strong>검토하기 →</strong></button>'
 }).join('')
 return '<article class="stack reviewBox"><div class="bar"><h3>검토할 문장 <span class="tag">'+all.length+'건</span></h3><small>대조용 엑셀에서 제외됩니다.</small></div><div class="reviewRows">'+rows+'</div></article>'
}
function inspectDraft(i){
 const r=db.drafts[i]
 if(!r||!leave())return
 id=r[0];mode=r[1]
 if(mode==='교과학습발달상황')subject=r[2]
 cleanRoster();route(3)
 $('#draft').focus({preventScroll:true});$('#draft').scrollIntoView({block:'center'})
}
function completeOrNext(){
 const next=db.drafts.find(r=>r[4]!=='검토 완료'&&r!==drafted())
 return next?button('inspect:'+db.drafts.indexOf(next),'다음 검토 문장 →','soft'):''
}
function chooseLesson(){
 const target=location.hash.slice(1)
 const links=day===1?{notes:0,excel:1}:{notes:0,curriculum:1,score:2,group:2,review:3,behavior:3,excel:4,bring:0}
 if(!Object.hasOwn(links,target)||!leave())return
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 if(day===2&&['score','group'].includes(target))plan=recentPlan()||plan
 if(day===2&&target==='review'&&task(plan)){mode='교과학습발달상황';subject=std(task(plan)[1])[2]}
 if(day===2&&target==='behavior')mode='행동특성 및 종합의견'
 route(links[target])
 if(target==='group'&&task(plan))openBatch(true)
 if(target==='bring')say('같은 학급의 관찰 기록과 평가를 함께 사용합니다.')
}
window.addEventListener('hashchange',chooseLesson)

// 같은 일차를 두 창에서 열었을 때 다른 창의 저장 내용을 보여 준다.
// 편집·가져오기 도중이거나 임시 데이터가 남아 있으면 자동으로 교체하지 않는다.
const notice=document.createElement('div')
notice.id='syncWarning';notice.hidden=true;notice.className='warnImport'
notice.setAttribute('role','alert')
notice.textContent='다른 탭에서 기록을 변경했습니다. 작성 중인 내용은 따로 보관한 뒤 새로고침하세요. '
const reloadButton=document.createElement('button')
reloadButton.type='button';reloadButton.textContent='새로고침';reloadButton.className='mini'
reloadButton.onclick=()=>location.reload()
notice.append(reloadButton)
$('#hero').after(notice)
function syncFromBrowser(){
 try{
  const next=localStorage.getItem(key)
  if(next===storedVersion){notice.hidden=true;return}
  if(!next||dirty||batchDirty||edit!==-1||volatile||$('dialog').open){
   notice.hidden=false
   return
  }
  const incoming=JSON.parse(next)
  validate(incoming)
  db=incoming
  storedVersion=next
  restorePoint=snapshot=pending=null
  pendingKind='all'
  if(!person())id=db.people[0][0]
  if(!task(plan))plan=recentPlan()
  filter='';cleanRoster()
  notice.hidden=true
  render()
  say('다른 탭에 저장한 기록을 반영했습니다.')
 }catch{notice.hidden=false}
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)syncFromBrowser()})
window.addEventListener('pageshow',e=>{if(e.persisted)syncFromBrowser()})
$('dialog').addEventListener('close',()=>{if(!notice.hidden)syncFromBrowser()})
