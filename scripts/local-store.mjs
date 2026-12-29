// Local equivalent of the SQL and object-storage methods used by this Worker.
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

export function localStore(directory) {
  fs.mkdirSync(directory, {recursive:true,mode:0o700})
  const sqlite = new DatabaseSync(path.join(directory,'residence.sqlite'))
  sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS _local_migrations (filename TEXT PRIMARY KEY)')
  sqlite.exec('BEGIN IMMEDIATE')
  try {
    for (const name of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()) {
      if (sqlite.prepare('SELECT 1 FROM _local_migrations WHERE filename=?').get(name)) continue
      sqlite.exec(fs.readFileSync(path.join('drizzle',name),'utf8'))
      sqlite.prepare('INSERT INTO _local_migrations VALUES (?)').run(name)
    }
    sqlite.exec('COMMIT')
  } catch (err) {
    sqlite.exec('ROLLBACK')
    sqlite.close()
    throw err
  }
  const DB = {
    prepare(sql) {
      const statement=sqlite.prepare(sql)
      let args=[]
      return {
        bind(...params) { args=params; return this },
        async first() { return statement.get(...args) ?? null },
        async all() { return {results:statement.all(...args)} },
        async run() { return {meta:{changes:statement.run(...args).changes}} }
      }
    }
  }
  const mediaDir=path.join(directory,'progress')
  fs.mkdirSync(mediaDir,{recursive:true,mode:0o700})
  function resolveKey(key) {
    if (!/^progress\/[0-9a-f-]{36}$/i.test(key)) throw Error('Unexpected media key')
    return path.join(directory,key)
  }
  const BUCKET={
    async put(key,body) {
      await fs.promises.writeFile(resolveKey(key), Buffer.from(body), {flag:'wx',mode:0o600})
    },
    async delete(key) { await fs.promises.rm(resolveKey(key),{force:true}) },
    async get(key,opts={}) {
      const filename=resolveKey(key)
      if (!fs.existsSync(filename)) return null
      const body=await fs.promises.readFile(filename)
      const size=body.length, m=/^bytes=(\d*)-(\d*)$/.exec(opts.range?.get('range')||'')
      if (m && (m[1]||m[2])) {
        const offset=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
        const end=m[1]&&m[2]?Math.min(Number(m[2])+1,size):size
        if (offset < end) return {body:body.subarray(offset,end),size,range:{offset,length:end-offset}}
      }
      return {body,size}
    }
  }
  return {DB,BUCKET,ADMIN_EMAIL:'admin@localhost.invalid',close:()=>sqlite.close()}
}
