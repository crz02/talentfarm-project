import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
export function openDB(name){
 const sql=new DatabaseSync(name)
 sql.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON')
 if(!sql.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='repairs'").get())sql.exec(readFileSync(new URL('./drizzle/0000_repairs.sql',import.meta.url),'utf8'))
 sql.exec('CREATE TABLE IF NOT EXISTS accounts(name TEXT PRIMARY KEY, salt TEXT NOT NULL, pass TEXT NOT NULL);')
 return {sql,prepare(query){return {bind(...args){let st=sql.prepare(query);return {run:()=>({meta:st.run(...args)}),first:()=>st.get(...args),all:()=>({results:st.all(...args)})}}}}}
}
