const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const write=(file,content)=>fs.writeFileSync('../public/'+file,content)
const page=read('page.html')
const shell=page.slice(0,page.indexOf('<div class="layout">'))
const foot=page.match(/<footer>.*?<\/footer>/)[0]
const meta='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'; img-src \'self\' data: blob:"><link rel="stylesheet" href="/studio.css"><link rel="icon" href="/mark.svg">'
const brand='<a class="logo" href="/"><img width="36" height="36" src="/mark.svg" alt="">오룡 학급수첩</a>'
const head=d=>shell.replaceAll('DAY_NUM일차',d?d+'일차':'학급 기록실')+meta+'</head><body data-day="'+d+'">'
const frame=page.slice(page.indexOf('<div class="layout">'),page.indexOf('<footer>'))
const layout=head(2).replaceAll('우리 반 한 장 · 2일차','오룡 학급수첩 · 관찰과 평가')+'<header><div class="top">'+brand+'<nav aria-label="기록 메뉴"></nav><div class="row"><div id="undoSlot"></div><button data-do="tools" class="soft">AI 도구함</button></div></div></header><main><div id="hero"></div>'+frame+foot.replace('<footer>','<footer><div class="lessonBack"><a href="https://0105.schoolkok.kr/#start" target="_blank" rel="noopener">기초 교안 ↗</a>　<a href="https://0106.schoolkok.kr/#start" target="_blank" rel="noopener">심화 교안 ↗</a></div>')+'<script src="/exceljs.min.js"></script><script type="module" src="/classbook.js"></script></body></html>'
for(const name of ['index','day1','day2'])write(name+'.html',layout)
write('classbook.js',['const day=Number(document.body.dataset.day)',read('app.js'),read('year.js'),read('plans.js'),read('studio.js'),read('classroom.js'),read('progress.js'),read('actions.js')].join('\n'))
write('studio.css',read('studio.css')+'\n'+read('classroom.css')+'\n'+read('progress.css')+'\n'+read('notebook.css')+'\n'+read('desk.css'))
for(const asset of ['school.svg','mark.svg'])write(asset,read(asset))
write('exceljs.min.js',read('package/dist/exceljs.min.js'))
write('home.js',read('home.js'))