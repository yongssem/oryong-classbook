const fs=require('fs')
const read=p=>fs.readFileSync(p,'utf8')
const fonts=['500','800'].map(w=>'@font-face{font-family:Paper;src:url(data:font/woff2;base64,'+fs.readFileSync('../fonts/paperlogy-'+w+'.woff2').toString('base64')+');font-weight:'+(w==='500'?'100 599':'600 900')+';font-display:swap}').join('')
const excel=read('package/dist/exceljs.min.js').replace(/<\/script/gi,'<\\/script')
for(let day of [1,2]){
const page=read('page.html').replaceAll('DAY_NUM',day).replace('FONTS',()=>fonts).replace('EXCEL_LIB',()=>excel).replace('APP_SCRIPT',()=>read('app.js')+'\n'+read('actions.js')).replace('</head>',()=>'<meta name="license" content="ExcelJS · MIT / Paperlogy · OFL"><!--'+(read('package/LICENSE')+'\n'+read('../fonts/OFL.txt')).replaceAll('--','—')+'--></head>')
fs.writeFileSync('../public/day'+day+'.html',page)
}

