for(const i of [1,2]){
 try{
 const data=JSON.parse(localStorage.getItem('oryong-final-v1-'+i))
 if(data)document.querySelector('#resume'+i).textContent='관찰 '+data.notes.length+'건 · 이어서 열기 →'
 }catch{}
}