// 성취수준은 평가계획의 선택 열로 보관해 기존 6시트 백업도 읽는다.
const levels=['◎','○','△']
const gradeOfRoom=validRoom(room)?room.split('-')[1]:''
function rubrics(row){
 const values=db.rubrics?.find(x=>x[0]===row[0])
 return values?'<section class="rubric"><b>성취수준</b>'+levels.map((icon,i)=>'<p><strong>'+['매우잘함','잘함','보통'][i]+'</strong> '+esc(values[i+1])+'</p>').join('')+'</section>':''
}
function planSheets(wb,file){
 const groups=[]
 for(const ws of wb.worksheets){
  if(['hidden','veryHidden'].includes(ws.state))continue
  if(ws.rowCount>10000||ws.columnCount>120)throw Error('실습 범위를 초과한 시트입니다.')
  let head,items=[],error=''
  ws.eachRow((row,i)=>{
   if(error)return
   const cells=Array.from({length:ws.columnCount},(_,j)=>row.getCell(j+1))
   const labels=cells.map(c=>c.text.replace(/\s/g,''))
   if(!head){
    if(!labels.includes('평가요소')||!labels.includes('성취기준'))return
    const names=labels.map(v=>v.replace(/^성취수준/,'').replace(/[()]/g,''))
    head=[['평가요소'],['성취기준'],['◎','상','매우잘함'],['○','중','잘함'],['△','하','보통']].map(a=>{
     const idx=names.flatMap((x,k)=>a.includes(x)?[k]:[])
     if(idx.length>1)error='열 이름 중복'
     return idx[0]??-1
    })
    if(labels.includes('영역명')&&head[2]<0&&labels.filter(Boolean).length===3)error='나이스용 대신 새김용 저장을 선택하세요.'
    if(![0,3].includes(head.slice(2).filter(k=>k>=0).length))error='성취수준 세 열을 확인하세요.'
    return
   }
   const values=head.map(k=>cells[k]?.text.trim()||'')
   if(!values.some(Boolean))return
   if(head.some(k=>cells[k]?.formula)||!values[0]||!values[1]||values.some(v=>v.length>2500)||head[2]>=0&&values.slice(2).some(v=>!v))error=i+'행의 빈칸·길이·수식을 확인하세요.'
   items.push(values)
  })
  if(head)groups.push({name:ws.name.trim(),items,error:error||(!items.length?'평가요소 없음':'')})
 }
 if(!groups.length)return false
 const grade=gradeOfRoom||file.name.match(/([1-6])학년/)?.[1]||'4'
 modal('<h2>새김 평가계획 가져오기</h2><p>선택한 과목의 기준과 과제만 추가합니다. 명단·관찰·기존 평가는 그대로 유지됩니다.</p><div class="grid">'+select('planGrade','적용 학년',gradeOfRoom?[grade]:grades,grade)+input('planDate','평가 예정일',date,'date')+'</div><small>엑셀에 날짜가 없어 공통 예정일을 지정합니다. 실제 평가일은 기록할 때 바꿀 수 있습니다.</small><div id="groups" class="stack"></div><p id="planStatus" role="status"></p>'+button('addPlans','선택한 과목 적용','primary'))
 function preview(){
  const g=val('planGrade')
  $('#groups').innerHTML=groups.map(({name,items,error},i)=>{
   const prefix=({국어:'국',수학:'수',사회:'사',과학:'과',도덕:'도',영어:'영',미술:'미',음악:'음',체육:'체',실과:'실','바른생활':'바','슬기로운생활':'슬','즐거운생활':'즐'})[name.replace(/\s/g,'')]
   if(!prefix||(+g<3?!['국','수','바','슬','즐'].includes(prefix):['바','슬','즐'].includes(prefix)||(+g<5&&prefix==='실')))error='학년과 시트의 교과명을 확인하세요.'
   for(const [,criterion] of items)for(const m of criterion.matchAll(/([246])\s*([가-힣]{1,4})\s*\d{2}[-–]\d{2}/g))if(+m[1]!==Math.ceil(+g/2)*2||m[2]!==prefix)error='학년군 또는 교과 코드 불일치'
   return '<section class="planGroup">'+(error?'<b>'+esc(name)+' · 제외</b><p>'+esc(error)+'</p>':'<label class="check"><input type="checkbox" checked value="'+i+'">'+esc(name)+' · '+items.length+'개</label><details><summary>평가요소와 기준 보기</summary>'+items.map(([t,c,...r])=>'<p><b>'+esc(t)+'</b><br>'+esc(c)+(r[0]?'<br>'+r.map((v,k)=>levels[k]+' '+esc(v)).join('<br>'):'')+'</p>').join('')+'</details>')+'</section>'
  }).join('')
  $('#planStatus').textContent=''
 }
 preview();$('#planGrade').onchange=preview
 $('[data-do="addPlans"]').onclick=()=>{
  try{
   const g=val('planGrade'),dt=val('planDate'),selected=[...document.querySelectorAll('#groups input:checked')]
   if(!dt||!selected.length)throw Error('과목과 예정일을 확인하세요.')
   const d=structuredClone(db);d.rubrics??=[]
   let first='',added=0,updated=0
   for(const box of selected){
    const {name,items}=groups[+box.value]
    for(const [title,c,...r] of items){
     let standard=d.std.find(s=>s[1]===g&&s[2]===name&&s[4]===c)
     if(!standard){
      const base=c.match(/[246][가-힣]{1,4}\d{2}[-–]\d{2}/)?.[0]||'계획-'+g+'-'+name
      let code=base,n=1
      while(d.std.some(s=>s[0]===code))code=base+'-'+(++n)
      standard=[code,g,name,'학교 평가계획',c];d.std.push(standard)
     }
     let task=d.plans.find(p=>p[1]===standard[0]&&p[2]===title)
     if(!task){task=['S'+crypto.randomUUID(),standard[0],title,dt];d.plans.push(task);added++}
     first||=task[0]
     if(r[0]){
      const existing=d.rubrics.find(a=>a[0]===task[0])
      if(existing&&r.some((v,i)=>v!==existing[i+1]))throw Error(name+' · '+title+'의 기존 성취수준이 다릅니다. 과제명을 구분해 주세요.')
      if(!existing){d.rubrics.push([task[0],...r]);updated++}
     }
    }
   }
   validate(d)
   if(!added&&!updated){$('#planStatus').textContent='이미 반영한 평가계획입니다.';return}
   keepPoint();db=d;plan=first;tab=2;edit=-1;filter='';save('과제 '+added+'개 · 성취수준 '+updated+'건 추가')
  }catch(e){$('#planStatus').textContent=e.message}
 }
 return true
}
