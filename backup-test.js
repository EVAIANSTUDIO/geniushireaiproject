#!/usr/bin/env node
/* backup-test.js — real WAL-backed DB snapshot, manifest, restore drill. */
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const { createBackup, verifyBackup, restoreDrill }=require('./ops/backup.js');
const veri=require('./server/db');

let n=0,f=0;
const check=(x,why)=>{n++;if(!x){f++;console.log('  x '+why);}};
(async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'gh-backup-test-'));
  const data=path.join(root,'data'), backups=path.join(root,'snapshots');
  const source=path.join(data,'gh.db');
  let db;
  try {
    db=veri.ac(source);
    const candidate=db.aday.olustur('backup@example.org');
    db.riza.kaydet(candidate.id,'havuz',false,'2026-11-beta-1');
    db.aydinlatma.kaydet(candidate.id,'2026-11-beta-1');
    check(db.ham.gunlukKipi()==='wal' || db.ham.gunlukKipi()==='delete','journal mode missing');
    const created=await createBackup(source,backups);
    check(fs.existsSync(created.backup)&&fs.existsSync(created.manifest),
      'backup file and manifest not created');
    const st=await verifyBackup(created.backup);
    check(st.aday===1 && st.schema>=8,'consistent backup lost candidate/schema');
    check((await restoreDrill(created.backup)).aday===1,
      'isolated restore drill did not reproduce snapshot');
    check((fs.statSync(created.backup).mode & 0o777)===0o600,
      'backup is not 0600 private');
    check((fs.statSync(backups).mode & 0o777)===0o700,
      'backup directory is not 0700 private');
    check((fs.statSync(created.manifest).mode & 0o777)===0o600,
      'manifest is not 0600 private');
    const manifest=JSON.parse(fs.readFileSync(created.manifest,'utf8'));
    check(!!manifest.sha256 && !JSON.stringify(manifest).includes('backup@example.org'),
      'backup manifest leaked candidate PII');
    db.kapat();db=null;
    let bad=false;
    try {await createBackup(source,data);}catch{bad=true;}
    check(bad,'backup allowed inside live database folder');
    fs.appendFileSync(created.backup,Buffer.from('tampered'));
    let corrupt=false;
    try {await verifyBackup(created.backup);}catch{corrupt=true;}
    check(corrupt,'tampered backup accepted');
  }finally{
    if(db)db.kapat();
    fs.rmSync(root,{recursive:true,force:true});
  }
  console.log(f?'x '+f+'/'+n+' backup controls failed':'ok '+n+' backup controls passed');
  process.exit(f?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
