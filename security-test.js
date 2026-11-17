#!/usr/bin/env node
/* security-test.js — rate limit, untrusted headers, TLS proxy, Origin, logs. */
'use strict';
const { createGuvenlik, safeLogPath } = require('./server/guvenlik.js');
const { createApp, canliYayinDenetimi } = require('./server/app.js');
const CFG = require('./server/config.js');
const veri = require('./server/db');
const http = require('node:http');

let n=0,f=0;
const check=(x,why)=>{n++;if(!x){f++;console.log('  x '+why);}};
async function serve(config, run) {
  const db=veri.ac(':memory:');
  const server=createApp({db, guvenlikCfg:config});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  try {await run('http://127.0.0.1:'+server.address().port,server);}
  finally {await new Promise(ok=>server.close(ok)); db.kapat();}
}

/* Node fetch overrides Host to the destination socket. A real reverse proxy
   sends an explicit public Host header, so test that with node:http. */
function proxyRequest(url, opts) {
  const o=opts||{};
  return new Promise((resolve,reject)=>{
    const r=http.request(url,{method:o.method||'GET',headers:o.headers||{}},response=>{
      let data='';
      response.on('data',chunk=>{data+=chunk;});
      response.on('end',()=>resolve({status:response.statusCode,body:data}));
    });
    r.on('error',reject);
    r.end(o.body);
  });
}

(async()=>{
  const baseCfg={...CFG,production:false,rateAuthMax:3,rateApiMax:100,rateMaxKeys:4,rateWindowMs:1000};
  await serve(baseCfg, async base=>{
    const url=base+'/api/giris-iste';
    const opt={method:'POST',headers:{'content-type':'application/json'},body:'{"eposta":"nobody@example.org"}'};
    for(let i=0;i<3;i++)check((await fetch(url,opt)).status===200,'ilk uc giris istegi engellendi');
    const capped=await fetch(url,opt);
    check(capped.status===429,'dorduncu giris istegi 429 olmadi');
    check((await capped.json()).error.code==='cok_fazla_istek','429 kodu yanlis');
    check(Number(capped.headers.get('retry-after'))>=1,'Retry-After yok');
    const health=await fetch(base+'/api/health');
    check(health.status===200,'auth rate limit sagligi engelledi');
    check(health.headers.get('referrer-policy')==='no-referrer','referrer policy yok');
    check(health.headers.get('x-frame-options')==='DENY','framing engeli yok');
    check((health.headers.get('content-security-policy')||'').includes("frame-ancestors 'none'"),
      'CSP frame-ancestors yok');
  });

  const prd={...baseCfg,production:true,trustLocalProxy:true,rateAuthMax:3,
    tabanAdres:'https://geniushire.example'};
  await serve(prd, async base=>{
    const path=base+'/api/health';
    const good={'host':'geniushire.example','x-forwarded-proto':'https','x-real-ip':'198.51.100.44'};
    check((await fetch(path)).status===400,'proxy olmadan production erisimi saglandi');
    check((await proxyRequest(path,{headers:{...good,'x-forwarded-proto':'http'}})).status===400,
      'HTTP istegi proxyden gecti');
    check((await proxyRequest(path,{headers:good})).status===200,'dogru proxy/TLS health engellendi');

    const post=base+'/api/giris-iste';
    const payload={method:'POST',headers:{...good,'content-type':'application/json'},
      body:JSON.stringify({eposta:'unknown@example.org'})};
    check((await proxyRequest(post,payload)).status===403,'Origin olmadan POST production ortaminda kabul edildi');
    check((await proxyRequest(post,{...payload,headers:{...payload.headers,origin:'https://evil.example'}})).status===403,
      'cross-origin POST kabul edildi');
    check((await proxyRequest(post,{...payload,headers:{...payload.headers,origin:'https://geniushire.example'}})).status===200,
      'same-origin POST reddedildi');
    check((await proxyRequest(path,{headers:{...good,host:'evil.example'}})).status===400,
      'host header kontrol edilmiyor');
    const guard=createGuvenlik(prd);
    const mock=(addr,xreal)=>({socket:{remoteAddress:addr},headers:{'x-real-ip':xreal}});
    check(guard.client(mock('203.0.113.10','10.1.1.1'))==='203.0.113.10',
      'public client spoof X-Real-IP basligiyla limit atladi');
    check(guard.client(mock('127.0.0.1','10.1.1.1'))==='10.1.1.1',
      'guvenilir proxy gercek IP okunamadi');
    check(guard.client(mock('127.0.0.1','bogus'))==='127.0.0.1',
      'bozuk IP basligi kabul edildi');
  });

  check(safeLogPath('/api/dogrula/ABCD-1234')==='/api/dogrula/:kod',
    'rapor dogrulama kodu logda acik gorunuyor');
  check(safeLogPath('/api/aday/'+ 'A'.repeat(26))==='/api/aday/:id',
    'aday ID logda acik gorunuyor');

  function preflight(c){
    try {canliYayinDenetimi(c,{ortam:'production',gercekPosta:true});return true;}
    catch{return false;}
  }
  const valid={...CFG,host:'127.0.0.1',tabanAdres:'https://geniushire.example',
    guvenliCerez:true,girisBagiCevaptaDonsun:false,kvkkKati:true,
    hukukOnayiKaydi:'lawyer-signoff',trustLocalProxy:true,
    backupDir:'/var/backups/geniushire',backupReadyRecord:'restore-drill-evidence'};
  check(preflight(valid),'tam konfigure production preflight kapandi');
  check(!preflight({...valid,host:'0.0.0.0'}),'Node public bind preflight onaylandi');
  check(!preflight({...valid,backupReadyRecord:''}),'backup provasi olmadan preflight acildi');
  check(!preflight({...valid,trustLocalProxy:false}),'proxy baglamasi olmadan preflight acildi');
  console.log(f?'x '+f+'/'+n+' security controls failed':'ok '+n+' security controls passed');
  process.exit(f?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
