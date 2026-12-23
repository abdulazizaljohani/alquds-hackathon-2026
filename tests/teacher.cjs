'use strict'
const assert=require('node:assert/strict')
const Q=require('../dist/scores.js')
const P=require('../dist/public.js')
const fs=require('node:fs')
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto
async function test(){
 const blank=Q.blank(),book=structuredClone(blank)
 assert.equal(blank.groups.flatMap(t=>t.marks).length,59)
 assert.equal(Q.sum([0,null]),null)
 assert.equal(Q.sum([0,0,0]),0)
 for(const group of book.groups){
  group.scores=[5,10,5,5]
  for(const m of group.marks)m.fill(5)
  for(const m of group.marks)assert.equal(Q.sum([...group.scores,...m]),40)
 }
 for(const f of [
  x=>x.groups[0].marks[0].push(4),x=>x.groups[6].scores[1]=11,x=>x.groups[5].marks.push([1,2,3]),
  x=>x.groups[1].marks[2][1]=-1,x=>x.groups[0].stages[2]='?',x=>x.groups[0].release=1,
  x=>x.groups[0].marks[0][0]=true,x=>x.groups[0].id=2,x=>x.extra=[],x=>x.groups[2].scores[1]=1.123
 ]){
  const sample=structuredClone(book);f(sample);assert.throws(()=>Q.validate(sample))
 }
 const password=crypto.randomUUID(),session=await Q.open(password,null)
 const encrypted=await Q.seal(session,JSON.stringify(book))
 assert.ok(!encrypted.includes('scores')&&!encrypted.includes('marks'))
 assert.deepEqual((await Q.open(password,encrypted)).book,book)
 await assert.rejects(Q.open(crypto.randomUUID(),encrypted))
 const corrupt=JSON.parse(encrypted)
 corrupt.ciphertext=(corrupt.ciphertext[0]==='S'?'X':'S')+corrupt.ciphertext.slice(1)
 await assert.rejects(Q.open(password,JSON.stringify(corrupt)))
 book.groups[0].stages[0]='مكتمل'
 const progress=P.project(book.groups,'paper')
 assert.equal(P.stats(progress,1).count,1)
 assert.equal(P.stats(progress,2).count,0)
 assert.equal(P.stats(progress,1).percent,6)
 const report=P.report(progress,1)
 assert.equal(report.split('\n').length,5)
 assert.ok(!/marks|scores|اسم الطالب|درجات الأفراد/.test(report))
 for(const f of [
  x=>x.teams[0].marks=[0],x=>x.teams[0].member=1,x=>x.announcement='unapproved',x=>x.teams.pop(),
  x=>x.teams[0].team=2,x=>x.teams[0].steps=[1,false,false],x=>x.teams[0].release=-1,
  x=>x.email='forbidden',x=>x.grades=[],x=>x.audit=[],x=>x.teams[0].steps.push(false)
 ]){
  const sample=structuredClone(progress);f(sample);assert.throws(()=>P.validate(sample))
 }
 const live=P.validate(JSON.parse(fs.readFileSync(require.resolve('../dist/state.json'),'utf8')))
 assert.equal(live.teams.length,12)
 console.log('Grading, recovery, public allowlist and report checks passed.')
}
test().catch(()=>{console.error('Private test failed.');process.exitCode=1})
