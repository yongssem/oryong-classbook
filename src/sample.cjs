const X=require('../public/exceljs.min.js'),w=new X.Workbook()
for(const [name,values] of [['국어',['장면을 떠올리며 이야기 읽기','[4국02-01] 글의 의미를 파악하며 유창하게 글을 읽는다.','장면에 맞게 목소리와 말투를 조절하여 유창하게 읽는다.','글의 내용을 파악하며 소리 내어 읽는다.','도움을 받아 이야기의 일부를 읽는다.']],['수학',['두 자료 비교하기','표를 읽고 두 자료의 차이를 설명한다.','수치를 들어 차이를 설명한다.','자료의 차이를 찾는다.','도움을 받아 표를 읽는다.']]]){
const s=w.addWorksheet(name);s.addRow(['평가요소','성취기준','성취수준 ◎','성취수준 ○','성취수준 △']);s.addRow(values);s.columns.forEach(c=>{c.width=35;c.alignment={wrapText:true}});s.getRow(2).height=64
}
w.xlsx.writeBuffer().then(b=>require('fs').writeFileSync('public/sample-plan.xlsx',b))