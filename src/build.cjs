const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const write=(file,content)=>fs.writeFileSync('../public/'+file,content)
const page=read('page.html')
const shell=page.slice(0,page.indexOf('<div class="layout">'))
const foot=page.match(/<footer>.*?<\/footer>/)[0]
const meta='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'; img-src \'self\' data: blob:"><link rel="stylesheet" href="/studio.css"><link rel="icon" href="/mark.svg">'
const brand='<a class="logo" href="/"><img width="36" height="36" src="/mark.svg" alt="">우리 반 한 장</a>'
const head=d=>shell.replaceAll('DAY_NUM일차',d?d+'일차':'학급 기록실')+meta+'</head><body data-day="'+d+'">'
const frame=page.slice(page.indexOf('<div class="layout">'),page.indexOf('<footer>'))
for(const day of [1,2])write('day'+day+'.html',head(day)+'<header><div class="top">'+brand+'<nav aria-label="기록 메뉴"></nav><div class="row"><div id="undoSlot"></div><a class="switch" href="/day'+(3-day)+'">'+(3-day)+'일차로 이동 ↗</a></div></div></header><main><div id="hero"></div>'+frame+foot.replace('<footer>','<footer><a class="lessonBack" href="https://010'+(4+day)+'.schoolkok.kr/#start" target="_blank" rel="noopener">'+day+'일차 교안 열기 ↗</a>')+'<script src="/exceljs.min.js"></script><script type="module" src="/classbook.js"></script></body></html>')
write('classbook.js',['const day=Number(document.body.dataset.day)',read('app.js'),read('studio.js'),read('classroom.js'),read('progress.js'),read('actions.js')].join('\n'))
write('studio.css',read('studio.css')+'\n'+read('classroom.css')+'\n'+read('progress.css'))
for(const asset of ['school.svg','mark.svg'])write(asset,read(asset))
write('exceljs.min.js',read('package/dist/exceljs.min.js'))
write('index.html',head(0)+'<header><div class="top">'+brand+'<span>오룡초 교원 연수</span></div></header>'+read('home.html')+foot+'<script type="module" src="/home.js"></script></body></html>')
write('home.js',read('home.js'))