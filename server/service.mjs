import {OAuth2Client} from 'google-auth-library'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import Q from '../dist/scores.js'
import P from '../dist/public.js'

const digest=value=>createHash('sha256').update(value).digest('hex')
const random=()=>randomBytes(32).toString('base64url')
const now=()=>Math.trunc(Date.now()/1000)
const canonical=text=>text.normalize('NFC').trim().replace(/\s+/gu,' ')
const schema=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const positive=x=>Number.isSafeInteger(x)&&x>0
const error=status=>{throw Object.assign(new Error('Request refused'),{status})}
const need=(ok,status=400)=>{if(!ok)error(status)}
const send=(data,status=200,cookies=[])=>{
 const headers=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'})
 for(const value of cookies)headers.append('Set-Cookie',value)
 return new Response(JSON.stringify(data),{status,headers})
}
function cookie(key,value,seconds){
 return '__Host-quds-'+key+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age='+seconds
}
function token(req,key){
 const prefix='__Host-quds-'+key+'='
 const found=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(prefix))
 return found.length===1?found[0].slice(prefix.length):''
}
function checkAccount(profile,clientId,nonce){
 need(profile&&['accounts.google.com','https://accounts.google.com'].includes(profile.iss)&&
   profile.aud===clientId&&(!profile.azp||profile.azp===clientId)&&
   profile.nonce===nonce&&Number.isInteger(profile.exp)&&profile.exp>now()&&
   typeof profile.sub==='string'&&/^[A-Za-z0-9_-]{1,255}$/.test(profile.sub)&&
   profile.email_verified===true&&typeof profile.email==='string',401)
 const email=profile.email.toLowerCase()
 const domain=email.split('@')[1]
 // Google is authoritative for Gmail addresses or verified Workspace accounts.
 need(/^[^\s@]+@[^\s@]+$/.test(email)&&(domain==='gmail.com'||(profile.hd&&profile.hd.toLowerCase()===domain)),401)
 return {sub:profile.sub,mail:digest(email)}
}
function indexApprovals(directory,approvals){
 const roster=new Map(),slots=new Set()
 need(Array.isArray(approvals)&&approvals.length>0&&Array.isArray(directory)&&directory.length===12,503)
 for(const a of approvals){
  need(schema(a,['email','team','slot','canSubmit'])&&typeof a.email==='string'&&/^[^\s@]+@[^\s@]+$/.test(a.email)&&
   positive(a.team)&&a.team<=12&&Number.isInteger(a.slot)&&directory[a.team-1]?.members[a.slot]&&typeof a.canSubmit==='boolean',503)
  const mail=digest(a.email.toLowerCase()),position=a.team+'/'+a.slot
  need(!roster.has(mail)&&!slots.has(position),503)
  slots.add(position)
  roster.set(mail,{team:a.team,slot:a.slot,canSubmit:a.canSubmit})
 }
 return roster
}

// This process has no public deployment configuration. Membership is resolved
// exclusively on the server, against a separately approved school mapping.
export function createService({origin,clientId,teacherSub,directory,approvals,dbPath,initial}){
 need(typeof origin==='string'&&new URL(origin).origin===origin&&origin.startsWith('https://')&&
  typeof clientId==='string'&&/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)&&
  typeof teacherSub==='string'&&/^[A-Za-z0-9_-]{1,255}$/.test(teacherSub)&&dbPath,503)
 const roster=indexApprovals(directory,approvals)
 const initialState=P.validate(initial),google=new OAuth2Client(clientId)
 const db=new DatabaseSync(dbPath)
 db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL;')
 db.exec([
  'CREATE TABLE IF NOT EXISTS nonces (id TEXT PRIMARY KEY, nonce TEXT, expires INTEGER)',
  'CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, sub TEXT, mail TEXT, expires INTEGER)',
  'CREATE TABLE IF NOT EXISTS bindings (sub TEXT PRIMARY KEY, mail TEXT UNIQUE, team INTEGER, slot INTEGER, grant_write INTEGER, UNIQUE(team,slot))',
  'CREATE TABLE IF NOT EXISTS versions (resource TEXT, revision INTEGER, at TEXT, actor TEXT, action TEXT, value TEXT, PRIMARY KEY(resource,revision))',
  'CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT, actor TEXT, action TEXT, resource TEXT, outcome TEXT, revision INTEGER)',
  'CREATE INDEX IF NOT EXISTS activity ON audit(actor,outcome,id)'
 ].join(';'))
 const one=(sql,...params)=>db.prepare(sql).get(...params)
 const all=(sql,...params)=>db.prepare(sql).all(...params)
 const run=(sql,...params)=>db.prepare(sql).run(...params)
 const latest=resource=>one('SELECT revision,value FROM versions WHERE resource=? ORDER BY revision DESC LIMIT 1',resource)??{revision:0,value:null}
 const stamp=()=>new Date().toISOString()
 function log(actor,action,resource,outcome,revision=0){
  run('INSERT INTO audit(at,actor,action,resource,outcome,revision) VALUES(?,?,?,?,?,?)',stamp(),actor,action,resource,outcome,revision)
 }
 function transaction(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}
  catch(e){db.exec('ROLLBACK');throw e}
 }
 function append(actor,action,resource,base,value){
  const current=latest(resource)
  need(Number.isSafeInteger(base)&&base===current.revision,409)
  const revision=base+1
  run('INSERT INTO versions VALUES(?,?,?,?,?,?)',resource,revision,stamp(),actor,action,value)
  log(actor,action,resource,'ok',revision)
  return send({revision})
 }
 function identity(principal){
  if(!principal)return {role:'guest'}
  if(principal.sub===teacherSub)return {role:'teacher'}
  const b=one('SELECT * FROM bindings WHERE sub=?',principal.sub)
  const approved=roster.get(principal.mail)
  if(!b||!approved||b.mail!==principal.mail||b.team!==approved.team||b.slot!==approved.slot)return {role:'pending'}
  return {role:'student',team:b.team,slot:b.slot,canSubmit:!!b.grant_write}
 }
 const viewBook=()=>{const b=latest('book');return {book:b.value?Q.validate(JSON.parse(b.value)):Q.blank(),revision:b.revision}}
 function state(){
  const item=latest('public')
  return item.value?P.validate(JSON.parse(item.value)):initialState
 }
 const teamRoute=/^\/api\/teams\/([1-9]|1[0-2])\/submission$/
 const archiveRoute=/^\/api\/(restore|history)\/(book|public|teams\/(?:[1-9]|1[0-2]))$/
 const readRoute=/^\/api\/read\/(teams\/(?:[1-9]|1[0-2]))\/([1-9]\d{0,9})$/
 const grantRoute=/^\/api\/permissions\/([1-9]|1[0-2])$/
 async function handle(req){
  let actor='guest',action='request',resource='api'
  try{
   const url=new URL(req.url),path=url.pathname,method=req.method
   need(url.origin===origin,403)
   if(path==='/state.json'&&method==='GET')return send(state())
   const sessionId=digest(token(req,'session'))
   const principal=one('SELECT * FROM sessions WHERE id=? AND expires>?',sessionId,now())
   actor=principal?.sub||actor
   const match=path.match(teamRoute),archive=path.match(archiveRoute),read=path.match(readRoute),grant=path.match(grantRoute)
   const simple=/^\/api\/(session|nonce|login|register|logout|book|me|audit|public)$/.exec(path)?.[1]
   resource=match?'teams/'+match[1]:archive?.[2]||read?.[1]||(grant?'permissions/'+grant[1]:simple||'unknown')
   action=archive?.[1]||({GET:'read',PUT:'save',DELETE:'delete',POST:'write'}[method]||'request')
   need(!url.search&&!url.hash,400)
   need(req.headers.get('X-Quds-Request')==='portal',403)
   let body
   if(method!=='GET'){
    need(req.headers.get('origin')===origin&&/^(?:application\/json)(?:;|$)/i.test(req.headers.get('content-type')||''),403)
    const text=await req.text()
    need(Buffer.byteLength(text)<=2200000,413)
    try{body=JSON.parse(text)}catch{error(400)}
   }
   if(simple==='nonce'&&method==='POST'){
    need(schema(body,[]))
    const key=random(),nonce=random()
    run('DELETE FROM nonces WHERE expires<=?',now())
    run('DELETE FROM sessions WHERE expires<=?',now())
    need(one('SELECT COUNT(*) AS n FROM nonces').n<2048,429)
    run('INSERT INTO nonces VALUES(?,?,?)',digest(key),nonce,now()+300)
    return send({clientId,nonce},200,[cookie('nonce',key,300)])
   }
   if(simple==='login'&&method==='POST'){
    action='login'
    const id=digest(token(req,'nonce'))
    const challenge=one('DELETE FROM nonces WHERE id=? AND expires>? RETURNING nonce',id,now())
    need(challenge&&schema(body,['credential'])&&typeof body.credential==='string'&&body.credential.length<8192,401)
    let ticket
    try{ticket=await google.verifyIdToken({idToken:body.credential,audience:clientId})}catch{error(401)}
    const verified=checkAccount(ticket.getPayload(),clientId,challenge.nonce)
    const key=random()
    actor=verified.sub
    return transaction(()=>{
     run('DELETE FROM sessions WHERE id=?',sessionId)
     run('INSERT INTO sessions VALUES(?,?,?,?)',digest(key),actor,verified.mail,now()+3600)
     log(actor,action,'account','ok')
     return send(identity(verified),200,[cookie('session',key,3600),cookie('nonce','',0)])
    })
   }
   if(simple==='session'&&method==='GET')return send(identity(principal))
   if(simple==='logout'&&method==='POST'){
    run('DELETE FROM sessions WHERE id=?',sessionId)
    return send({role:'guest'},200,[cookie('session','',0)])
   }
   need(principal,401)
   return transaction(()=>{
    const user=identity(principal)
    if(simple==='register'&&method==='POST'){
     action='bind'
     need(user.role==='pending'&&schema(body,['name'])&&typeof body.name==='string'&&body.name.length<=120,403)
     const assignment=roster.get(principal.mail)
     need(assignment,403)
     const {team,slot,canSubmit}=assignment
     // Name only confirms the preassigned slot. Never search or assign by name.
     need(canonical(body.name)===canonical(directory[team-1].members[slot].name),403)
     need(run('INSERT OR IGNORE INTO bindings VALUES(?,?,?,?,?)',actor,principal.mail,team,slot,Number(canSubmit)).changes===1,409)
     log(actor,action,'teams/'+team,'ok')
     return send(identity(principal))
    }
    if(simple==='me'&&method==='GET'){
     need(user.role==='student',403)
     const g=viewBook().book.groups[user.team-1],m=g.marks[user.slot]
     const activity=all("SELECT at,action,revision FROM audit WHERE actor=? AND outcome='ok' AND action IN ('save','delete') AND resource=? ORDER BY id DESC LIMIT 80",actor,'teams/'+user.team)
     return send({group:Q.sum(g.scores),individual:Q.sum(m),total:Q.sum([...m,...g.scores]),activity})
    }
    if(match){
     need(user.role==='student'&&user.team===Number(match[1])&&user.canSubmit,403)
     const current=latest(resource)
     if(method==='GET')return send({revision:current.revision,exists:current.value!==null})
     if(method==='DELETE'){
      need(schema(body,['base'])&&current.value!==null,409)
      return append(actor,action,resource,body.base,null)
     }
     need(method==='PUT'&&schema(body,['base','html'])&&typeof body.html==='string'&&
      /<[a-z][a-z0-9:-]*[\s/>]/i.test(body.html)&&!body.html.includes('\0')&&Buffer.byteLength(body.html)<=1048576)
     // Student files are data only and are never exposed as HTML responses.
     return append(actor,action,resource,body.base,body.html)
    }
    need(user.role==='teacher',403)
    if(simple==='book'){
     if(method==='GET')return send(viewBook())
     need(method==='POST'&&schema(body,['book','base']))
     try{Q.validate(body.book)}catch{error(400)}
     return append(actor,'grade',resource,body.base,JSON.stringify(body.book))
    }
    if(grant){
     const team=Number(grant[1])
     if(method==='GET'){
      const rows=all('SELECT sub,mail,slot,grant_write FROM bindings WHERE team=? ORDER BY slot',team)
      return send({rows:rows.filter(b=>identity(b).role==='student').map(b=>({slot:b.slot,canSubmit:!!b.grant_write}))})
     }
     need(method==='POST'&&schema(body,['slot','canSubmit'])&&Number.isInteger(body.slot)&&typeof body.canSubmit==='boolean')
     const b=one('SELECT * FROM bindings WHERE team=? AND slot=?',team,body.slot)
     need(b&&identity(b).role==='student',404)
     run('UPDATE bindings SET grant_write=? WHERE sub=?',Number(body.canSubmit),b.sub)
     log(actor,body.canSubmit?'grant':'revoke',resource+'/'+body.slot,'ok')
     return send({ok:true})
    }
    if(simple==='public'&&method==='POST'){
     need(schema(body,['base','announcement'])&&typeof body.announcement==='string'&&Object.hasOwn(P.announcements,body.announcement))
     const {revision,book}=viewBook()
     need(revision===body.base,409)
     const snapshot=P.project(book.groups,body.announcement)
     return append(actor,'publish',resource,latest(resource).revision,JSON.stringify(snapshot))
    }
    if(simple==='audit'&&method==='GET'){
     return send({rows:all('SELECT id,at,actor,action,resource,outcome,revision FROM audit ORDER BY id DESC LIMIT 250')})
    }
    if(archive?.[1]==='history'&&method==='GET'){
     const rows=all("SELECT resource,at,actor,action,revision,(value IS NULL) AS deleted,'ok' AS outcome FROM versions WHERE resource=? ORDER BY revision DESC LIMIT 200",resource)
     return send({rows,latest:latest(resource).revision})
    }
    if(archive?.[1]==='restore'&&method==='POST'){
     need(schema(body,['revision','base'])&&positive(body.revision))
     const snapshot=one('SELECT value FROM versions WHERE resource=? AND revision=?',resource,body.revision)
     need(snapshot,404)
     if(resource==='public')P.validate(JSON.parse(snapshot.value))
     if(resource==='book')Q.validate(JSON.parse(snapshot.value))
     return append(actor,'restore',resource,body.base,snapshot.value)
    }
    if(read&&method==='GET'){
     const snapshot=one('SELECT value FROM versions WHERE resource=? AND revision=?',resource,Number(read[2]))
     need(snapshot?.value,404)
     log(actor,'review',resource,'ok',Number(read[2]))
     return send({html:snapshot.value})
    }
    error(404)
   })
  }catch(e){
   const status=Number.isInteger(e.status)&&e.status>=400&&e.status<=599?e.status:500
   try{log(actor,action,resource,'denied-'+status)}catch{return send({ok:false},503)}
   return send({ok:false},status)
  }
 }
 return {handle,close:()=>db.close()}
}
