#!/usr/bin/env node
/* Analyze participant-downloaded JSON OFFLINE. No network or GitHub upload.
   Usage: node ops/analyze-ux.mjs private-files/*.json
   Do not commit personal participant exports to source control. */
import fs from 'node:fs';
import { analyzeStudyExports } from '../assessment-v2/study-analysis.js';

const paths=process.argv.slice(2);
if(!paths.length||paths.length>1000){
  console.error('Kullanim: node ops/analyze-ux.mjs /private/ux/*.json');
  process.exit(1);
}
try{
  const rows=paths.map((p,i)=>{
    const stat=fs.statSync(p);
    if(!stat.isFile()||stat.size>1000000)throw Error('Invalid file #'+(i+1));
    try{return JSON.parse(fs.readFileSync(p,'utf8'));}
    catch{throw Error('Invalid JSON in file #'+(i+1));}
  });
  console.log(JSON.stringify(analyzeStudyExports(rows),null,2));
}catch{
  // Paths and raw content are deliberately not printed on error.
  console.error('UX dosyalarindan biri gecersiz veya birden fazla ayni oturum var. Analiz durduruldu.');
  process.exitCode=1;
}
