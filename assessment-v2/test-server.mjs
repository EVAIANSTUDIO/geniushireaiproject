import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
await import('./play-scene.js'); // Parse the actual renderer, not only its HTTP response.
const child=spawn(process.execPath,[fileURLToPath(new URL('./server.cjs',import.meta.url))],{env:{...process.env,GH_ASSESSMENT_PORT:'0'},stdio:['ignore','pipe','pipe']});
try{
 const address=await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('server startup timed out')),10000);
  let output='';child.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(match){clearTimeout(timeout);resolve(match[0]);}});child.on('error',reject);
 });
 for(const [path,expected]of [['/','text/html'],['/index.html','text/html'],['/suite.js','text/javascript'],['/scene.js','text/javascript'],['/games.js','text/javascript'],['/registry.js','text/javascript'],['/suite.css','text/css'],['/world.css','text/css'],['/retro.css','text/css'],['/dev-flag.js','text/javascript']]){
  const response=await fetch(address+path);assert.equal(response.status,200,path);assert(response.headers.get('content-type').startsWith(expected));assert(response.headers.get('content-security-policy')||path==='/dev-flag.js');
 }
 for(const path of ['/play-core.js','/play-scene.js','/play.css','/assessment.html','/assessment.js'])assert.equal((await fetch(address+path)).status,200,path);
 const head=await fetch(address+'/suite.css',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
 assert.equal((await fetch(address+'/suite.js',{method:'POST'})).status,405);
 for(const path of ['/missing.js','/server.cjs','/%ZZ','/%2e%2e%2fREADME.md','/%2e%2e%5cREADME.md'])assert((await fetch(address+path)).status>=400,path);
 console.log('assessment server: root hub, legacy entry, modules, CSS, HEAD, methods and path rejection passed');
}finally{child.kill();await once(child,'exit');}
