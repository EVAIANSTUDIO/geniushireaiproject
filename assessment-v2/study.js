/* Three-game, local-only feasibility UX session. No network, accounts,
   scoring, cookies, identifiers supplied by participants or raw event uploads.
   The session token is random and should be treated as pseudonymous if linked
   to a person by a facilitator. */
import {
  STUDY_KEY, RECEIPT_KEY, SIX_ORDERS,
  createStudySession, nextStudyGame, appendStudyEntry,
  validateStudySession, exportStudySession
} from './study-model.js';
import { INFO } from './play-core.js';

const $=id=>document.getElementById(id);
let session=null;
let abandoned=false;

function message(text,id='status') { $(id).textContent=text; }
function newId() {
  const b=new Uint8Array(6);
  crypto.getRandomValues(b);
  return 'UX-'+[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function persist() {
  sessionStorage.setItem(STUDY_KEY,JSON.stringify(session));
}
function clearForm() {
  $('game-survey').reset();
  $('hints').value='0';
  abandoned=false;
}
function readReceipt() {
  try {
    const candidate=JSON.parse(sessionStorage.getItem(RECEIPT_KEY)||'null');
    if(!candidate||!session)return null;
    return candidate.studyVersion===session.version &&
      candidate.sessionId===session.sessionId &&
      candidate.gameId===nextStudyGame(session) ? candidate : null;
  } catch { return null; }
}

function render() {
  const hasSession=!!session;
  $('intro-panel').hidden=hasSession;
  $('session-panel').hidden=!hasSession||session.cursor===3;
  $('done-panel').hidden=!hasSession||session.cursor!==3;
  if(!hasSession)return;

  if(session.cursor===3) {
    const completed=session.entries.filter(x=>x.completed).length;
    const assisted=session.entries.filter(x=>x.hints>0).length;
    $('final-summary').textContent=
      '3 oyundan '+completed+' tanesi tamamlandı; '+
      (3-completed)+' tanesi tamamlanamadı. '+
      assisted+' oyunda en az bir ipucu kullanıldı. Bu yalnız UX gözlemidir.';
    return;
  }

  const game=nextStudyGame(session);
  $('session-heading').textContent='Oyun '+(session.cursor+1)+' / 3';
  $('session-progress').textContent='Tamamlanan veya tamamlanamadığı kaydedilen oyun: '+
    session.cursor+' / 3 · Sıra '+(session.orderIndex+1);
  $('game-heading').textContent=INFO[game].title;
  $('game-guidance').textContent=INFO[game].goal+
    ' Oyunu oynadıktan sonra buraya dön ve soruları yanıtla.';
  $('launch').href='./pilot.html?game='+encodeURIComponent(game)+'&study=1';
  const receipt=readReceipt();
  if(receipt) {
    $('receipt-state').textContent=
      'Üç bölüm başarıyla tamamlandı. Şimdi kısa değerlendirmeyi doldur.';
    $('abandon').hidden=true;
    $('survey-panel').hidden=false;
    $('outcome-hint').textContent='Tamamlama: evet (oyun motoru kaydıyla doğrulandı).';
  } else {
    $('receipt-state').textContent=abandoned
      ? 'Oyunu tamamlayamadın. Kısa değerlendirmeyi doldur.'
      : 'Henüz bu oyunun tamamlandığına dair yerel kayıt yok.';
    $('abandon').hidden=abandoned;
    $('survey-panel').hidden=!abandoned;
    $('outcome-hint').textContent='Tamamlama: hayır. Nedeni de kaydedilecektir.';
  }
  $('reason-row').hidden=!!receipt;
  $('reason').required=!receipt;
}

function readSavedSession() {
  try {
    const raw=sessionStorage.getItem(STUDY_KEY);
    if(!raw)return null;
    const parsed=JSON.parse(raw);
    validateStudySession(parsed);
    return parsed;
  } catch {
    /* Never continue a corrupted record; do not try to silently fix it. */
    sessionStorage.removeItem(STUDY_KEY);
    sessionStorage.removeItem(RECEIPT_KEY);
    message('Önceki çalışma kaydı bozulmuş, güvenli şekilde temizlendi.');
    return null;
  }
}

$('order').value=String(crypto.getRandomValues(new Uint32Array(1))[0]%SIX_ORDERS.length);
session=readSavedSession();
render();

$('begin').onclick=()=>{
  if(!$('adult').checked || !$('voluntary').checked){
    message('Başlamak için 18+ ve gönüllü katılım bilgilerini onaylamalısın.','intro-error');
    return;
  }
  try{
    session=createStudySession({
      sessionId:newId(), orderIndex:Number($('order').value),
      device:$('device').value,
      adult:$('adult').checked,voluntary:$('voluntary').checked
    });
    persist();
    clearForm();
    message('');
    message('','intro-error');
    render();
  }catch(err){message('Çalışma başlatılamadı: '+err.message,'intro-error');}
};

$('abandon').onclick=()=>{
  abandoned=true;
  $('survey-panel').hidden=false;
  render();
};

$('game-survey').onsubmit=e=>{
  e.preventDefault();
  const receipt=readReceipt();
  const completed=!!receipt;
  try{
    const answer={
      completed, clarity:Number($('clarity').value),
      ease:Number($('ease').value), enjoyment:Number($('enjoyment').value),
      hints:Number($('hints').value),
      firstMoveIndependent:$('first-move').value==='yes',
      reason:completed?null:$('reason').value
    };
    if(!$('first-move').value)throw new Error('İlk hamle bilgisi gerekli.');
    const next=appendStudyEntry(session,answer,receipt);
    session=next;
    persist();
    sessionStorage.removeItem(RECEIPT_KEY);
    clearForm();
    message('Oyun değerlendirmesi kaydedildi. Bir sonraki oyuna geçebilirsin.');
    message('','survey-error');
    render();
  }catch(err){
    message('Değerlendirme kaydedilmedi: '+err.message,'survey-error');
  }
};

$('download').onclick=()=>{
  try{
    const summary=exportStudySession(session);
    const json=JSON.stringify(summary,null,2)+'\n';
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    link.href=url;
    link.download='geniushire-ux-'+summary.sessionId+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    message('Dosya yalnızca bu cihaza indirildi. Otomatik paylaşım yapılmadı.');
  }catch(err){message('Dosya oluşturulamadı: '+err.message);}
};

$('discard').onclick=()=>{
  if(!window.confirm('Bu sekmedeki UX çalışma yanıtları ve oyun sonuçları silinsin mi?'))return;
  sessionStorage.removeItem(STUDY_KEY);
  sessionStorage.removeItem(RECEIPT_KEY);
  sessionStorage.removeItem('gh.mvp3.completed');
  session=null;
  clearForm();
  $('adult').checked=false;
  $('voluntary').checked=false;
  message('Bu sekmedeki UX çalışma kaydı silindi; indirilmiş dosyalar etkilenmez.');
  render();
};

window.addEventListener('pageshow',()=>{
  if(session) {
    /* A returning player may have produced a verified gameplay receipt. */
    if(readReceipt())abandoned=false;
    render();
  }
});
