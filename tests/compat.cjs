const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const ctx=await b.newContext({viewport:{width:1366,height:875},acceptDownloads:true})
const p=await ctx.newPage(),errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
p.on('dialog',d=>{console.log('dialog',d.message());d.accept()})
p.setDefaultTimeout(8000)
const base=process.argv[2]||'http://localhost'
if(!process.argv[2])await ctx.route('**/*',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index';if(!f.includes('.'))f+='.html';return fs.existsSync('public'+f)?r.fulfill({path:'public'+f}):r.abort()})
const go=async path=>{await p.goto(base+path,{timeout:40000});await p.locator('#view article').first().waitFor()}
const act=k=>p.locator('[data-do="'+k+'"]').first().click()
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('oryong-notebook-v1-'+(localStorage.getItem('oryong-current-class')||'demo'))))
const shot=async name=>p.screenshot({path:'.git/notebook-'+name+'.png'})
await go('/')
await p.fill('#memo','가상 메모');await p.click('#note .primary')
const d=await data()
await p.evaluate(d=>{
 localStorage.clear()
 localStorage.setItem('oryong-final-v1-1',JSON.stringify(d))
 localStorage.setItem('oryong-final-v1-2',JSON.stringify({...d,notes:[]}))
},d)
await go('/day1#excel')
await act('bring');await act('apply')
const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('oryong-notebook-v1-previous')))
assert.equal((await read()).notes.length,d.notes.length)
const wb=new (require('../public/exceljs.min.js').Workbook)()
for(const [title,code] of [['국어','4국'],['수학','6수']]){
 const ws=wb.addWorksheet(title)
 ws.addRow(['평가계획'])
 ws.addRow(['성취기준','평가요소'])
 ws.addRow(['['+code+'01-02] 연습 과제','가상 수행평가'])
}
await p.setInputFiles('#file',{name:'3학년 새김.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(await wb.xlsx.writeBuffer())})
await p.locator('#groups input').first().waitFor()
assert.equal(await p.locator('#groups input').count(),1)
await act('addPlans')
assert.equal((await read()).plans.length,d.plans.length+1)
assert.deepEqual((await read()).notes,d.notes)
assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('oryong-final-v1-1'))),d)
assert.deepEqual(errors,[])
console.log('PASS legacy, two columns, incompatible grade')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
