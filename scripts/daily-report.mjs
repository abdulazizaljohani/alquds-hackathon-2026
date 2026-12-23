#!/usr/bin/env node
// No writes or student roster access. Default to the approved repository snapshot.
import {readFile} from 'node:fs/promises'
import api from '../dist/public.js'
const flags=process.argv.slice(2)
const sections=flags.filter(s=>s!=='--live')
if(sections.length>1||sections.some(s=>!['1','2'].includes(s))||flags.filter(s=>s==='--live').length>1){
 console.error('Usage: node scripts/daily-report.mjs [1|2] [--live]')
 process.exitCode=2
}else{
 try{
  const state=flags.includes('--live')
    ? await api.load(api.base+'state.json')
    : api.validate(JSON.parse(await readFile(new URL('../dist/state.json',import.meta.url),'utf8')))
  console.log((sections.length?sections.map(Number):[1,2]).map(n=>api.report(state,n)).join('\n\n'))
 }catch{
  console.error('تعذّر قراءة الحالة العامة أو التحقق منها. لم يُنشأ أي تقرير.')
  process.exitCode=1
 }
}
