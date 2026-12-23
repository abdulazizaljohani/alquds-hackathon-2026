const {strict:assert}=require('node:assert'), fs=require('fs'), vm=require('vm');
const content=fs.readFileSync(__dirname+'/../dist/Teacher.html','utf8');
const source=content.split('<script>')[1].split('</script>')[0];
const storage=new Map();
const context={
  Blob, URL, location:{protocol:'file:'},
  addEventListener(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  confirm:()=>true
};
function reload(protocol='file:'){
 const nodes={};
 const ctx=vm.createContext({...context,location:{protocol}, document:{getElementById(id){return nodes[id]??={value:'',hidden:false,querySelector(){return null}}}}});
 vm.runInContext(source,ctx);
 return js=>vm.runInContext(js,ctx);
}
const run=reload();
const fake=run('synthetic()');
const csv=run('exportCsv')(fake);
assert.equal(Buffer.from(csv).subarray(0,3).toString('hex'),'efbbbf');
assert.equal(csv.trim().split('\r\n').length,60);
assert.equal(run('exportCsv')(run('importCsv')(csv)),csv);
assert.equal(run('exportCsv')(run('validate')(JSON.parse(JSON.stringify(fake)))),csv);
assert.equal(run('total([5,10,5,5],[5,5,5])'),40);
assert.equal(run('total([0,0,0,0],[0,0,0])'),0);
assert.equal(run('total([5,10,5,5],[5,null,5])'),null);
assert.equal(run('total([4.5,8.5,3.1,5],[4,3.85,5])'),33.95);
console.log('Scores, blank handling, UTF8 BOM, full CSV and JSON round-trips passed.');
const invalid=[
 t=>t.scores[0]=6,t=>t.scores[1]=-1,t=>t.scores[2]=2.999,
 t=>t.scores[3]='5',t=>t.members[2].scores[0]=Infinity,t=>t.members[1].scores[2]=8,t=>t.members.pop(),
 t=>t.members[1].name=t.members[0].name,t=>t.members[3].code=t.members[0].code,
 t=>t.members[1].role='invalid',t=>t.members[0].name='<script>',t=>t.members[2].code='=FN()',
 t=>t.release='invalid', t=>t.stages[1]='invalid',t=>t.stages.pop(),t=>t.section=2,t=>t.extra=true,
];
for(const change of invalid){
 const d=JSON.parse(JSON.stringify(fake));change(d.teams[0]);assert.throws(()=>run('validate')(d));
}
assert.throws(()=>run('importCsv')(csv.replace('"20"', '"25"')));
assert.throws(()=>run('importCsv')(csv.slice(0,-60)));
assert.throws(()=>run('importCsv')(csv.replace('"5"','"=0"')));
console.log('Rejected 17 malformed JSON and 3 broken CSV cases.');
run("$('demo').onclick()");
assert.equal(run("book.teams.length"),12);
run("move(6)");
assert.equal(run("(document.getElementById('edit').innerHTML.match(/<article/g)||[]).length"),4);
run("move(7)");
run("$('edit').onclick({target:{dataset:{full:'1'},closest(){return {querySelectorAll(){return []}}}}})");
assert.equal(run("sum(current().members[1].scores)"),15);
assert.equal(storage.size,0);
run("$('demo').onclick()");
assert.equal(run("book"),null);
const sample=JSON.parse(JSON.stringify(fake));
sample.teams.forEach(t=>t.members.forEach(m=>m.name=m.name.replace('طالب تجريبي','عضو افتراضي')));
async function load(runner,name,body){
 await runner("$('file').onchange")({target:{files:[{name,size:body.length,text:()=>Promise.resolve(body)}]}});
}
(async()=>{
 await load(run,'mock.json',JSON.stringify(sample));
 assert.equal(run('book.teams.length'),12);
 run("$('edit').oninput({target:{dataset:{student:'-1',part:'2'},value:'5',valueAsNumber:5,max:'5',validity:{valid:true}}})");
 run("$('edit').onchange({target:{dataset:{stage:'2'},value:states[2]}})");
 run("$('phone').onchange({target:{value:'1'.repeat(9)}})");
 assert(!run("JSON.stringify(book)+exportCsv(book)+$('draft').value").includes('1'.repeat(9)));
 const r=reload();
 assert.equal(r("current().scores[2]"),5);
 assert.equal(r("current().stages[2]===states[2]"),true);
 const before=r('JSON.stringify(book)');
 await load(r,'corrupt.json',before.slice(0,-10));
 assert.equal(r('JSON.stringify(book)'),before);
 await load(r,'corrupt.csv','a,b,c');
 assert.equal(r('JSON.stringify(book)'),before);
 await load(r,'restore.csv',run('exportCsv')(sample));
 assert.equal(r('exportCsv(book)'),run('exportCsv')(sample));
 const web=reload('https:');
 assert.equal(web("book"),null);
 await load(web,'mock.json',JSON.stringify(sample));
 assert.equal(web("book"),null);
 r("$('erase').onclick()");
 assert.equal(storage.size,0);
 console.log('Mock DOM events, 4-person team, 15/15, reloading, contact isolation, imports, corrupt-file non-overwrite, file:// gating, erase all passed.');
})().catch(()=>{console.error('Event integration failure');process.exitCode=1});
