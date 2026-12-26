(function publish(){
 'use strict'
 const announcements=Object.freeze({
  none:'',
  kickoff:'اختر فريقك لعرض مشروعك ومهمتك.',
  paper:'الأحد 27 ديسمبر · 18 رجب · الانطلاق وتسليم ورقة مخطط واحدة لكل فريق حضوريًا.',
  clinic:'الثلاثاء 20 رجب · جهّزوا النسخة التجريبية لعيادة الكود.',
  final:'الخميس 31 ديسمبر · 22 رجب · أرسلوا رابط HTTPS مباشرًا أو ملف HTML حتى 1 ميغابايت. فيديو العرض للمناقشة ولا يُرفق في النموذج.',
  closed:'أُغلق التسليم. تابعوا مستجدات المشاريع في المتجر.'
 })
 const levels=Object.freeze(['قيد التطوير','نسخة تجريبية','منشور'])
 const labels=Object.freeze(['المخطط','التجربة','التسليم'])
 const base='https://abdulazizaljohani.github.io/alquds-hackathon-2026/'
 const strict=(o,expected)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&
   Object.keys(o).sort().join('|')===expected.slice().sort().join('|')&&expected.every(k=>Object.hasOwn(o,k))
 const check=ok=>{if(!ok)throw Error('صيغة الحالة العامة غير معتمدة.')}
 // A closed schema: no free-form text, identifiers, grades or member-level fields.
 function validate(data){
   check(strict(data,['version','announcement','teams'])&&data.version===3)
   check(typeof data.announcement==='string'&&Object.hasOwn(announcements,data.announcement))
   check(Array.isArray(data.teams)&&data.teams.length===12)
   for(let i=0;i<12;i++){
     const t=data.teams[i]
     check(strict(t,['team','steps','release'])&&t.team===i+1)
     check(Array.isArray(t.steps)&&t.steps.length===3&&[0,1,2].every(n=>typeof t.steps[n]==='boolean'))
     check(Number.isInteger(t.release)&&t.release>=0&&t.release<levels.length)
   }
   return data
 }
 // Local grade book is never returned or copied to the publication object.
 function project(teams,announcement){
   return validate({version:3,announcement,teams:teams.map((t,i)=>({
     team:i+1,steps:t.stages.map(s=>s==='مكتمل'),release:['قيد التطوير','تجريبي Beta','منشور ويعمل'].indexOf(t.release)
   }))})
 }
 function stats(data,n){
   check(n===1||n===2)
   const teams=validate(data).teams.slice((n-1)*6,n*6)
   const totals=labels.map((_,i)=>teams.filter(t=>t.steps[i]).length)
   const count=totals.reduce((a,b)=>a+b,0)
   return {teams,totals,count,percent:Math.round(100*count/18)}
 }
 function report(data,section,now=new Date()){
   const {totals,count,percent}=stats(data,section)
   const day=new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Riyadh'}).format(now)
   return [
    `هاكاثون ثانوية القدس | الشعبة ${section} | ${day}`,
    `المحطات المعتمدة ${count} من 18 (${percent}٪)`,
    labels.map((x,i)=>`${x} ${totals[i]} من 6`).join(' · '),
    announcements[data.announcement]||'تابعوا المواعيد في البوابة.',
    base
   ].join('\n')
 }
 async function load(url='state.json'){
   const result=await fetch(url+'?t='+Date.now(),{
     method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
   })
   check(result.ok)
   const text=await result.text()
   check(text.length<=5000)
   return validate(JSON.parse(text))
 }
 const api=Object.freeze({announcements,levels,labels,base,validate,project,stats,report,load})
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.QudsPublic=api
})();
