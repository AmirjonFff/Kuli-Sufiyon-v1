import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function bindings(){
 const sqlite=new DatabaseSync(':memory:')
 for(const f of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync('drizzle/'+f,'utf8'))
 function prepare(s){
  const stmt=sqlite.prepare(s)
  let args=[]
  return {bind(...a){args=a;return this},async all(){return {results:stmt.all(...args)}},async first(){return stmt.get(...args)||null},async run(){const r=stmt.run(...args);return {meta:{changes:r.changes}}}}
 }
 const bucket=new Map()
 return {DB:{prepare},BUCKET:{get:async k=>bucket.get(k),put:async(k,body)=>bucket.set(k,{body}),delete:async k=>bucket.delete(k)},ADMIN_EMAIL:'preview@example.invalid'}
}
