(function localMarks(){
'use strict'

 // No identities or identifiers are created or stored. The private book consists
 // only of marks by position and 3 stage flags, in the directory's fixed order.
 const states=['لم يبدأ','جارٍ العمل','مكتمل','يحتاج تعديلًا']
 const releases=['قيد التطوير','تجريبي Beta','منشور ويعمل']
 const labels=['المخطط والأدوار','كفاءة التشغيل','واجهة الجوال','الاختبار والفيديو']
 const individual=['تنفيذ الدور','فهم البرمجة بالذكاء الاصطناعي','المناقشة الشفهية']
 const stages=['مخطط الأحد','تجربة الثلاثاء','تسليم الخميس']
 const max=[5,10,5,5],personal=[5,5,5]
 const check=ok=>{if(!ok)throw Error('قيم غير صالحة')}
 const validGrade=(x,m)=>x===null||Number.isFinite(x)&&x>=0&&x<=m&&Math.round(x*100)/100===x
 const row=(arr,limits)=>Array.isArray(arr)&&arr.length===limits.length&&limits.every((m,i)=>validGrade(arr[i],m))
 const sum=values=>values.includes(null)?null:Math.round(values.reduce((a,b)=>a+b,0)*100)/100
 const keys=(o,names)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===names.split(' ').sort().join('|')
 function validate(book){
  check(keys(book,'format groups')&&book.format==='quds-local-v3'&&Array.isArray(book.groups)&&book.groups.length===12)
  for(let i=0;i<12;i++){
   const g=book.groups[i]
   check(keys(g,'scores marks stages release')&&row(g.scores,max))
   check(Array.isArray(g.marks)&&g.marks.length===(i===5?4:5))
   for(const marks of g.marks)check(row(marks,personal))
   check(Array.isArray(g.stages)&&g.stages.length===3&&releases.includes(g.release))
   for(const stage of g.stages)check(states.includes(stage))
  }
  return book
 }
 function blank(){
  return validate({format:'quds-local-v3',groups:Array.from({length:12},(_,i)=>({
   scores:max.map(()=>null),marks:Array.from({length:i===5?4:5},()=>personal.map(()=>null)),
   stages:stages.map(()=>states[0]),release:releases[0]
  }))})
 }

 const bin=value=>Uint8Array.from(atob(value),x=>x.charCodeAt(0))
 const encode=bytes=>{
   let value=''
   for(const b of new Uint8Array(bytes))value+=String.fromCharCode(b)
   return btoa(value)
 }
 const utf=new TextEncoder()
 async function derive(pass,salt){
   const raw=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveKey'])
   return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function open(pass,stored){
   const blob=stored?JSON.parse(stored):null
   if(stored)check(keys(blob,'v salt iv ciphertext')&&blob.v===3&&typeof blob.ciphertext==='string'&&blob.ciphertext.length<1100000)
   const salt=blob?bin(blob.salt):crypto.getRandomValues(new Uint8Array(16))
   check(salt.length===16)
   const key=await derive(pass,salt)
   let book
   if(blob){
     const iv=bin(blob.iv)
     check(iv.length===12)
     const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bin(blob.ciphertext))
     book=validate(JSON.parse(new TextDecoder().decode(decoded)))
   }else book=blank()
   return {key,salt,book,stored}
 }
 async function seal({key,salt},snapshot){
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(snapshot))
   return JSON.stringify({v:3,salt:encode(salt),iv:encode(iv),ciphertext:encode(sealed)})
 }

 const api=Object.freeze({states,releases,labels,individual,stages,max,personal,validGrade,sum,validate,blank,open,seal})
 if(typeof module==="object"&&module.exports)module.exports=api
 else window.QudsScores=api
})();
