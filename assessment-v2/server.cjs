// Local development only. No account or external API is involved.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,port=Number(process.env.GH_ASSESSMENT_PORT||8791);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/dev-flag.js'){
    res.writeHead(200,{'Content-Type':mime['.js'],'Cache-Control':'no-store'});
    return res.end(req.method==='HEAD'?'':'window.__GH_ASSESSMENT_DEV__=true;');
  }
  let name;
  try{name=decodeURIComponent(pathname==='/'?'/suite.html':pathname);}
  catch{res.writeHead(400);return res.end();}
  const file=path.resolve(root,'.'+name);
  if(!file.startsWith(root+path.sep)||!mime[path.extname(file)]){res.writeHead(404);return res.end();}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end();}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'"});
    res.end(req.method==='HEAD'?'':data);
  });
});
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Assessment port is already in use. Open the existing workshop or set GH_ASSESSMENT_PORT.':err.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log('Assessment workshop: http://127.0.0.1:'+server.address().port));
