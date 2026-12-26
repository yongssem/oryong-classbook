let unseen=false
function dashboard(){
 const count=new Set(db.notes.map(x=>x[0])).size
 const left=db.people.length-count
 const title=tab===0?'오늘의 관찰':tabs[tab]
 const reviewed=db.drafts.filter(x=>x[4]==='검토 완료').length
 $('#hero').innerHTML=`<div class="bar"><div><small>DAY 0${day}　/　${day===1?'기초':'심화'}　·　${date}</small><h1>${title}</h1></div><div class="row"><small id="status">${volatile?'임시 보관 · 백업 필요':'● 이 브라우저에 저장'}　·　가상 자료 전용</small>${day===2?button('bring','1일차 가져오기','soft'):''}${button('backup','↓ 전체 백업')}</div></div>
 <section class="metrics"><div><b>관찰한 학생</b><strong>${count} / ${db.people.length}명</strong><progress value="${count}" max="${db.people.length}"></progress></div>
 <div><b>전체 관찰</b><strong>${db.notes.length}건</strong><small>오늘 ${db.notes.filter(x=>x[1]===date).length}건</small></div>
 <div><b>${day===2?'수행평가':'관찰 전'}</b><strong>${day===2?db.scores.length+'건':left+'명'}</strong><small>${day===2?'검토 완료 '+reviewed+'건':'왼쪽 목록에서 확인'}</small></div></section>`
}
$('#search').insertAdjacentHTML('afterend','<label class="check"><input type="checkbox" id="unseen"> 관찰 전 학생만 보기</label>')
$('#unseen').onchange=e=>{unseen=e.target.checked;roster()}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-do="bring"]')&&leave()){
 try{
 const prior=JSON.parse(localStorage.getItem('oryong-final-v1-1'))
 if(!prior)return say('저장된 1일차 자료가 없습니다. 엑셀에서 백업을 불러오세요.')
 const next={...structuredClone(seed),people:prior.people,notes:prior.notes,scores:[],drafts:[]}
 validate(next)
 if(!confirm('1일차 학생 '+next.people.length+'명과 관찰 '+next.notes.length+'건을 가져옵니다. 현재 2일차 자료 전체가 교체되고 평가와 검토 기록도 초기화됩니다. 백업을 마쳤나요?'))return
 db=next;id=db.people[0][0];edit=-1;tab=0;plan='';filter='';$('#search').value='';unseen=$('#unseen').checked=false;save('1일차 기록을 가져왔습니다.')
 }catch{say('가져오지 못했습니다. 1일차 엑셀 백업을 확인하세요.')}
 }
})
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&e.target.closest('form')){e.preventDefault();e.target.closest('form').requestSubmit()}})