// Optional private deployment behind a trusted HTTPS reverse proxy only.
// No default client, test login, local password or public writer is provided.
import {createServer} from 'node:http'
import {readFileSync,realpathSync,statSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,sep,isAbsolute} from 'node:path'
import {createService} from './service.mjs'

process.umask(0o077)
const site=realpathSync(fileURLToPath(new URL('../dist/',import.meta.url)))
const repo=realpathSync(join(site,'..'))
const {QUDS_ORIGIN:origin,QUDS_GOOGLE_CLIENT:clientId,QUDS_TEACHER_SUB:teacherSub,QUDS_PRIVATE_DIR:folder}=process.env
if(!origin||!clientId||!teacherSub||!folder||!isAbsolute(folder))throw Error('Authorized identity service configuration is missing')
const vault=realpathSync(folder)
if(vault===repo||vault.startsWith(repo+sep)||!statSync(vault).isDirectory()||(statSync(vault).mode&0o077))throw Error('Use a restricted directory outside the checkout')
const read=path=>readFileSync(path,'utf8')
const accounts=join(vault,'approved.json')
const dbPath=join(vault,'school.sqlite')
if(realpathSync(accounts)!==accounts||(existsSync(dbPath)&&realpathSync(dbPath)!==dbPath))throw Error('Unexpected private file alias')
const directory=JSON.parse(read(join(site,'directory.js')).split('window.qudsDirectory = ')[1].trim().slice(0,-1))
const api=createService({origin,clientId,teacherSub,dbPath,directory,approvals:JSON.parse(read(accounts)),initial:JSON.parse(read(join(site,'state.json')))})
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml'}
const http=createServer(async (incoming,out)=>{
 try{
  out.setHeader('X-Robots-Tag','noindex, nofollow, noarchive, nosnippet')
  out.setHeader('X-Content-Type-Options','nosniff')
  out.setHeader('Cache-Control','private, no-store')
  out.setHeader('Referrer-Policy','no-referrer')
  out.setHeader('X-Frame-Options','DENY')
  out.setHeader('Cross-Origin-Opener-Policy','same-origin-allow-popups')
  const url=new URL(incoming.url,origin)
  if(url.origin!==origin||incoming.headers.host!==url.host){out.writeHead(403);return out.end()}
  if(url.pathname.startsWith('/api/')||url.pathname==='/state.json'){
   let size=0
   const chunks=[]
   for await(const chunk of incoming){
    size+=chunk.length
    if(size>2200000){out.writeHead(413);return out.end()}
    chunks.push(chunk)
   }
   const request=new Request(url,{method:incoming.method,headers:incoming.headers,body:size?Buffer.concat(chunks):undefined})
   const result=await api.handle(request)
   for(const [key,value] of result.headers)if(key!=='set-cookie')out.setHeader(key,value)
   const cookies=result.headers.getSetCookie()
   if(cookies.length)out.setHeader('Set-Cookie',cookies)
   out.writeHead(result.status)
   return out.end(Buffer.from(await result.arrayBuffer()))
  }
  const route=url.pathname.replace(/\/$/,'/index.html')
  if(!['HEAD','GET'].includes(incoming.method)||!/^\/(?:(?:apps\/team-(?:[1-9]|1[0-2])\/)?index\.html|[a-z0-9-]+\.(?:js|css|svg))$/.test(route)){
   out.writeHead(404);return out.end()
  }
  const path=join(site,route)
  if(!existsSync(path)||realpathSync(path)!==path){out.writeHead(404);return out.end()}
  let data=read(path)
  if(route==='/index.html')data=data.replace('<head>','<head><meta name="quds-service" content="v3">')
  out.setHeader('Content-Type',mime[route.split('.').pop()])
  out.writeHead(200);out.end(incoming.method==='HEAD'?undefined:data)
 }catch{out.writeHead(500);out.end()}
})
http.listen(8787,'127.0.0.1')
