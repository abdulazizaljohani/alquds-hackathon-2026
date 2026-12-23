// Isolated API contract tests. Only the Google network boundary is mocked.
// No real Google account, school record, remote database or listening port.
import test from 'node:test'
import assert from 'node:assert/strict'
import {OAuth2Client} from 'google-auth-library'
import {createService} from './service.mjs'
import Q from '../dist/scores.js'
import P from '../dist/public.js'
const origin='https://school.invalid',clientId='unit.apps.googleusercontent.com'
const directory=Q.blank().groups.map((g,i)=>({team:i+1,members:g.marks.map((_,j)=>({name:'Synthetic '+(i+1)+' '+j}))}))
const approvals=[['a',1,0],['b',2,0],['c',1,1]].map(([id,team,slot])=>({email:id+'@school.invalid',team,slot,canSubmit:true}))
const initial=P.project(Q.blank().groups,'none')
const config={origin,clientId,teacherSub:'teacher',dbPath:':memory:',directory,approvals,initial}
test('no service with incomplete authority or ambiguous member mappings',()=>{
 for(const patch of [{teacherSub:''},{clientId:''},{origin:'http://school.invalid'},{approvals:[]},{approvals:[approvals[0],approvals[0]]}]){
  assert.throws(()=>createService({...config,...patch}))
 }
})
function fixture(t){
 const service=createService(config)
 t.after(()=>service.close())
 let claims
 t.mock.method(OAuth2Client.prototype,'verifyIdToken',async options=>{
  assert.equal(options.audience,clientId)
  if(options.idToken!=='test-credential')throw Error('invalid')
  return {getPayload:()=>claims}
 })
 const request=async (jar,path,body,expected=200,method=body===undefined?'GET':'POST',overrides={})=>{
  const headers={'X-Quds-Request':'portal',origin,'content-type':'application/json',cookie:[...jar].map(a=>a.join('=')).join('; '),...overrides}
  const r=await service.handle(new Request(origin+(path.startsWith('/')?path:'/api/'+path),{headers,method,body:JSON.stringify(body)}))
  assert.equal(r.status,expected,method+' '+path)
  assert.match(r.headers.get('cache-control'),/no-store/)
  for(const line of r.headers.getSetCookie()){
   for(const flag of ['__Host-', 'HttpOnly','Secure','SameSite=Strict','Path=/'])assert.ok(line.includes(flag))
   jar.set(...line.split(';')[0].split('='))
  }
  return r.json()
 }
 async function sign(id,patch={},expected=200){
  const jar=new Map()
  const {nonce}=await request(jar,'nonce',{})
  claims={nonce,aud:clientId,iss:'https://accounts.google.com',exp:Math.floor(Date.now()/1000)+200,
   sub:id,email:id+'@school.invalid',hd:'school.invalid',email_verified:true,...patch}
  const duplicate=new Map(jar)
  const data=await request(jar,'login',{credential:'test-credential'},expected)
  await request(duplicate,'login',{credential:'test-credential'},401)
  return {jar,data}
 }
 async function linked(id,team,slot){
  const {jar}=await sign(id)
  const info=await request(jar,'register',{name:directory[team-1].members[slot].name})
  assert.deepEqual(info,{role:'student',team,slot,canSubmit:true})
  return jar
 }
 return {request,sign,linked}
}
test('single-use login, audience, issuer, nonce, mail authority, expiry and origin',async t=>{
 const {request,sign}=fixture(t)
 for(const patch of [{iss:'untrusted'},{aud:'foreign'},{exp:0},{nonce:'wrong'},{hd:''},{email_verified:false}])await sign('a',patch,401)
 const guest=new Map()
 await request(guest,'nonce',{},403,'POST',{origin:'https://foreign.invalid'})
 await request(guest,'nonce',{},403,'POST',{'X-Quds-Request':''})
 await request(guest,'nonce',{})
 await request(guest,'login',{credential:'unverifiable'},401)
 const {jar}=await sign('a')
 const old=new Map(jar)
 await request(jar,'logout',{})
 assert.deepEqual(await request(old,'session'),{role:'guest'})
})
test('an entered name cannot select someone else, unknown emails cannot join, accounts bind exactly once',async t=>{
 const {request,sign}=fixture(t)
 const {jar,data}=await sign('a')
 assert.equal(data.role,'pending')
 await request(jar,'register',{name:directory[1].members[0].name},403)
 await request(jar,'register',{name:directory[0].members[0].name,team:2},403)
 await request(jar,'me',undefined,403)
 await request(jar,'teams/1/submission',{base:0,html:'<p>test</p>'},403,'PUT')
 const outsider=await sign('uninvited')
 await request(outsider.jar,'register',{name:directory[0].members[0].name},403)
 await request(jar,'register',{name:directory[0].members[0].name})
 const duplicate=await sign('different-sub',{email:approvals[0].email})
 await request(duplicate.jar,'register',{name:directory[0].members[0].name},409)
 const renew=await sign('a')
 assert.equal(renew.data.role,'student')
 const switched=await sign('a',{email:approvals[1].email})
 assert.equal(switched.data.role,'pending')
})
test('direct team authorization, revocation, audit, deletion, immutable revisions and rollback',async t=>{
 const {request:r,sign,linked}=fixture(t)
 const a=await linked('a',1,0),b=await linked('b',2,0),teacher=(await sign('teacher')).jar,guest=new Map()
 const path='teams/1/submission',payload={base:0,html:'<p>first</p>'}
 await r(guest,path,payload,401,'PUT')
 await r(a,path,payload,403,'PUT',{origin:'https://foreign.invalid'})
 await r(a,path,payload,200,'PUT')
 await r(a,path,payload,409,'PUT')
 await r(a,'teams/2/submission',payload,403,'PUT')
 await r(b,path,{base:1},403,'DELETE')
 await r(b,path,undefined,403)
 await r(a,'permissions/1',{slot:0,canSubmit:true},403)
 await r(teacher,'permissions/1',{slot:0,canSubmit:false})
 await r(a,path,{base:1,html:'<div>blocked</div>'},403,'PUT')
 await r(teacher,'permissions/1',{slot:0,canSubmit:true})
 assert.deepEqual((await r(teacher,'permissions/1')).rows,[{slot:0,canSubmit:true}])
 await r(a,path,{base:1,html:'<p>next</p>'},200,'PUT')
 await r(a,path,{base:2},200,'DELETE')
 assert.deepEqual(await r(a,path),{exists:false,revision:3})
 await r(a,'read/teams/1/2',undefined,403)
 await r(a,'history/teams/1',undefined,403)
 await r(a,'restore/teams/1',{revision:1,base:3},403)
 await r(teacher,'restore/teams/1',{revision:1,base:3})
 const restored=await r(teacher,'read/teams/1/4')
 assert.equal(restored.html,payload.html)
 assert.equal((await r(teacher,'history/teams/1')).rows.length,4)
 await r(a,'audit',undefined,403)
 await r(guest,'audit',undefined,401)
 const audit=(await r(teacher,'audit')).rows
 assert.ok(audit.some(e=>e.actor==='a'&&e.action==='save'&&e.resource==='teams/1'&&e.outcome==='ok'&&e.revision===2&&e.at))
 assert.ok(audit.some(e=>e.actor==='a'&&e.resource==='teams/2'&&e.outcome==='denied-403'))
 assert.ok(audit.some(e=>e.actor==='guest'&&e.outcome==='denied-401'))
 assert.ok(!JSON.stringify(audit).includes('@'))
 assert.equal((await r(a,'me')).activity.length,3)
})
test('students see only their own marks, including within one team, while the public gets only approved progress',async t=>{
 const {request:r,sign,linked}=fixture(t)
 const guest=new Map(),teacher=(await sign('teacher')).jar
 const a=await linked('a',1,0),b=await linked('b',2,0),c=await linked('c',1,1)
 const book=Q.blank(),g=book.groups[0]
 g.scores=[5,10,5,5];g.marks[0]=[1,3,4];g.marks[1]=[5,5,5];g.stages[0]='مكتمل'
 await r(guest,'me',undefined,401)
 await r(guest,'book',undefined,401)
 await r(a,'book',undefined,403)
 await r(a,'book',{book,base:0},403)
 await r(a,'me?team=2',undefined,400)
 await r(a,'me/2',undefined,403)
 await r(a,'public',{base:0,announcement:'none'},403)
 await r(teacher,'book',{book,base:0})
 assert.deepEqual(await r(a,'me'),{group:25,individual:8,total:33,activity:[]})
 assert.deepEqual(await r(c,'me'),{group:25,individual:15,total:40,activity:[]})
 assert.deepEqual(await r(b,'me'),{group:null,individual:null,total:null,activity:[]})
 assert.deepEqual(await r(guest,'/state.json?t=100'),initial)
 await r(teacher,'public',{announcement:'none',base:1,grades:[]},400)
 await r(teacher,'public',{announcement:'clinic',base:1})
 const published=await r(guest,'/state.json?t=200')
 assert.deepEqual(published,P.project(book.groups,'clinic'))
 assert.ok(!/marks|scores|email|actor|audit|@|Synthetic/.test(JSON.stringify(published)))
 await r(teacher,'book',{book:Q.blank(),base:1})
 await r(teacher,'restore/book',{revision:1,base:2})
 assert.deepEqual((await r(teacher,'book')).book,book)
 await r(teacher,'book',{book,base:1},409)
 g.marks[0]=[10,3,4]
 await r(teacher,'book',{book,base:3},400)
})
