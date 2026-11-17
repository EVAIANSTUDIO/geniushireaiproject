#!/usr/bin/env node
/* Browser-shell smoke for the Stage 6 volunteer interface (jsdom, offline). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {STUDY_KEY,validateStudySession,exportStudySession} from './study-model.js';

const html=fs.readFileSync(fileURLToPath(new URL('./study.html',import.meta.url)),'utf8');
const dom=new JSDOM(html,{url:'http://127.0.0.1:8787/pilot/study.html'});
globalThis.window=dom.window;
globalThis.document=dom.window.document;
globalThis.sessionStorage=dom.window.sessionStorage;
globalThis.localStorage=dom.window.localStorage;
const $=id=>document.getElementById(id);
let checks=0;
const ok=(value,msg)=>{assert(value,msg);checks++;};
window.confirm=()=>true;
await import('./study.js');

ok(!$('intro-panel').hidden && $('session-panel').hidden,
  'first entry must show participant information');
$('begin').click();
ok($('intro-error').textContent.includes('18+'),
  'adult and voluntary gate cannot be bypassed');

$('adult').checked=true;
$('voluntary').checked=true;
$('order').value='4';
$('device').value='tablet';
$('begin').click();
ok($('intro-panel').hidden && !$('session-panel').hidden,
  'valid consent starts local study');
let current=JSON.parse(sessionStorage.getItem(STUDY_KEY));
ok(validateStudySession(current) && current.device==='tablet' &&
   current.orderIndex===4,'participant setup retained');
ok($('launch').getAttribute('href').includes('study=1'),
  'game link must route to facilitated study');

for(let i=0;i<3;i++){
 const before=JSON.parse(sessionStorage.getItem(STUDY_KEY));
 ok(before.cursor===i,'one survey at a time');
 $('abandon').click();
 ok(!$('survey-panel').hidden,'abandonment still requires feedback');
 $('clarity').value='2';
 $('ease').value='3';
 $('enjoyment').value='4';
 $('hints').value=String(i);
 $('first-move').value='no';
 $('reason').value='controls';
 $('game-survey').dispatchEvent(new window.Event('submit',{
   bubbles:true,cancelable:true
 }));
 current=JSON.parse(sessionStorage.getItem(STUDY_KEY));
 ok(current.cursor===i+1,'survey appended to local-only progress');
 ok(current.entries[i].completed===false &&
   current.entries[i].reason==='controls' &&
   current.entries[i].observation===null,
   'aborted game must not fabricate observation');
}
ok(!$('done-panel').hidden && $('session-panel').hidden,
  'complete protocol should show final offline export');
const exported=exportStudySession(current);
ok(exported.games.length===3 && exported.games.every(x=>x.completed===false),
  'abandonments are not hidden by a success-only summary');
ok(!localStorage.getItem(STUDY_KEY),
  'UX protocol must never write persistent localStorage');
$('discard').click();
ok(sessionStorage.getItem(STUDY_KEY)===null,
  'participant withdrawal deletes tab-local study responses');
ok(!$('intro-panel').hidden,'withdrawn study returns to introduction');
dom.window.close();
console.log('ok '+checks+' Stage 6 volunteer UI workflow checks passed');
