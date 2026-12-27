// 같은 학급은 관찰과 평가에서 하나의 저장본을 읽는다. 옛 저장 키는 읽기만 한다.
const old1='oryong-final-v1-1',old2='oryong-final-v1-2',prefix='oryong-notebook-v1-',activeKey='oryong-current-class'
const schoolYear=Number(date.slice(0,4))-(Number(date.slice(5,7))<3?1:0)
function readLocal(k){try{return localStorage.getItem(k)}catch{return null}}
const validRoom=s=>/^\d{4}-[1-6]-[1-9]\d?$/.test(s)
const initialRoom=()=>readLocal(old2)||readLocal(old1)?'previous':'demo'
const storedRoom=readLocal(activeKey)
const room=validRoom(storedRoom)||['previous','demo'].includes(storedRoom)?storedRoom:initialRoom()
const key=prefix+room
const roomName=r=>validRoom(r)?r.replace(/^(\d+)-(\d)-(\d+)$/,'$1학년도 $2학년 $3반'):r==='previous'?'기존 기록장':'연습 학급'
const grades=['1','2','3','4','5','6']
function changeRoom(r,data){
 if(volatile&&backupNeeded)throw Error('현재 자료를 전체 백업한 뒤 다시 시도하세요.')
 if(data){
  validate(data)
  if(readLocal(prefix+r))throw Error('이미 있는 학급입니다. 위 목록에서 선택하세요.')
  localStorage.setItem(prefix+r,JSON.stringify(data))
 }
 localStorage.setItem(activeKey,r)
 dirty=false;batchDirty=false;location.assign('/#notes');if(location.pathname==='/')location.reload()
}
function rooms(){
 const ids=new Set(['demo',room])
 if(readLocal(old1)||readLocal(old2))ids.add('previous')
 for(const k of Object.keys(localStorage))if(k.startsWith(prefix)&&validRoom(k.slice(prefix.length)))ids.add(k.slice(prefix.length))
 modal('<h2>학급 관리</h2><p>학년도와 반별로 따로 보관합니다. 기기 변경 전에는 학급마다 백업하세요.</p><div class="row">'+[...ids].sort().reverse().map(r=>button('room:'+r,roomName(r),r===room?'primary':'soft')).join('')+'</div>'+
 '<h3>새 학급 시작</h3><div class="grid">'+input('year','학년도',schoolYear,'number')+select('gradeNew','학년',grades,'4')+input('roomNo','반','1','number')+'</div>'+
 '<label>번호와 이름 붙여넣기<textarea id="pasteList" rows="4" placeholder="01 하늘&#10;02 바다"></textarea></label><small>가상 명렬표로 실습하세요. 번호와 이름을 공백 또는 탭으로 구분합니다.</small>'+
 button('createRoom','명단으로 학급 만들기','primary')+button('roomFile','명렬표 엑셀 열기','soft')+
 '<input hidden type="file" id="roomFile" accept=".xlsx"><a class="jump" download href="/roster.xlsx">가상 명렬표 받기 ↓</a>')
 $('#roomFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  const field=$('#pasteList')
  try{
   if(f.size>5242880)throw Error('5MB 이하의 명렬표를 선택하세요.')
   const wb=new ExcelJS.Workbook();await wb.xlsx.load(await f.arrayBuffer())
   const s=wb.getWorksheet('명렬표')||wb.worksheets[0],h=s.getRow(1).values.map(x=>String(x).trim())
   const no=h.indexOf('번호'),name=h.findIndex(x=>['이름','성명'].includes(x))
   if(no<1||name<1||s.rowCount>1000||wb.worksheets.some(w=>['교과학습발달상황','행동특성 및 종합의견'].includes(w.name)))throw Error('번호와 이름 열이 있는 명렬표를 선택하세요.')
   const lines=[]
   s.eachRow((r,i)=>{if(i===1)return
    const a=r.getCell(no),b=r.getCell(name)
    if(a.formula||b.formula||!b.text.trim()||/[\r\n]/.test(b.text))throw Error(i+'행을 확인하세요.')
    lines.push(num(a.text.trim())+' '+b.text.trim())
   })
   if(field.isConnected){field.value=lines.join('\n');field.focus()}
  }catch(err){alert(err.message)}
 }
}
function createRoom(){
 const r=[val('year'),val('gradeNew'),val('roomNo')].join('-')
 if(!validRoom(r))throw Error('학년도 네 자리와 1~99반을 확인하세요.')
 const people=val('pasteList').split(/\r?\n/).filter(Boolean).filter(l=>!/^번호\s+(이름|성명)$/.test(l.trim())).map((l,i)=>{
  const m=l.trim().match(/^(\d{1,3})\s+(.+)$/)
  if(!m)throw Error((i+1)+'번째 줄에 번호와 이름을 입력하세요.')
  return [num(m[1]),m[2].trim()]
 })
 changeRoom(r,{people,notes:[],std:[],plans:[],scores:[],drafts:[]})
}
function legacy(){
 const previous=JSON.parse(readLocal(old1))
 if(!previous)return say('관찰과 평가가 이미 같은 명단을 사용합니다.')
 const next=structuredClone(db)
 const known=new Set(next.notes.map(r=>JSON.stringify(r)))
 let skipped=0
 for(const r of previous.notes){
  const p=previous.people.find(x=>x[0]===r[0])
  if(!p||!next.people.some(x=>x[0]===p[0]&&x[1]===p[1])){skipped++;continue}
  if(!known.has(JSON.stringify(r))){next.notes.push(r);known.add(JSON.stringify(r));for(const d of next.drafts)if(d[0]===r[0]&&(d[1]==='행동특성 및 종합의견'||d[2]===r[2]))d[4]='검토 전'}
 }
 validate(next)
 pending=next;pendingKind='std'
 modal('<h2>예전 관찰 기록 대조</h2><p>번호와 이름이 모두 같은 학생의 새 기록 '+(next.notes.length-db.notes.length)+'건 · 학생 불일치 '+skipped+'건 제외</p><p>평가는 유지하고 근거가 추가된 문장은 다시 검토합니다. 같은 학급인지 확인하세요.</p>'+button('apply','중복 없이 추가','primary'))
}
const external=(url,label)=>'<a class="external" href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>'
const extractor=external('https://gemini.google.com/share/951e831183a34b015a08eb531fec712c','새김 평가계획 추출기')
const writer=external('https://neis.2030class.com/gemini','새김 교과·행동특성 작성')
const gemini=external('https://gemini.google.com/app','Gemini Canvas')
function aiTools(){
 modal('<h2>AI 도구함</h2><p>도구만 새 창으로 엽니다. 학급 자료는 자동 전송하지 않습니다.</p><h3>평가계획 준비</h3>'+extractor+'<p>한글 평가계획서에서 과목을 확인하고 ‘새김용 저장’을 누르세요. 성취수준을 포함하면 평가할 때 기준이 함께 표시됩니다.</p>'+button('planImport','새김 엑셀 불러오기','primary')+'<h3>학기 말 기록</h3>'+writer+gemini+'<small>가상 자료만 사용하고, 결과는 교사가 검토하세요.</small>')
}
function loadOld(){
 if(room!=='previous')return
 const full=readLocal(old2),old=JSON.parse(full||readLocal(old1))
 if(!old)return
 const next=full?old:{...old,std:[],plans:[],scores:[],drafts:[]}
 validate(next);db=next
}
