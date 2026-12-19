/* Stammtisch+ – private, installierbare Web-App (ohne Build-Tools) */
const TRANSFER_ACCOUNT={name:'Dominik Winkler',iban:'DE64100110012624836316',display:'DE64 1001 1001 2624 8363 16'};
function transferAccountHTML(){return `<section class="card transfer-account" aria-labelledby="transfer-heading"><h2 id="transfer-heading">Konto für Überweisungen</h2><p class="transfer-owner"><small>Kontoinhaber</small><strong>${esc(TRANSFER_ACCOUNT.name)}</strong></p><div class="transfer-copy-row"><div><small>IBAN</small><code class="transfer-iban">${esc(TRANSFER_ACCOUNT.display)}</code></div><button type="button" class="ghost" data-copy-iban data-action="copy-iban">IBAN kopieren</button></div><p class="transfer-copy-status" role="status" aria-live="polite"></p></section>`;}
async function copyTransferIBAN(button){
 if(!button||button.disabled)return;const panel=button.closest('.transfer-account'),status=panel?.querySelector('.transfer-copy-status');if(!panel||!status)return;
 button.disabled=true;button.textContent='IBAN kopieren';let copied=false;
 try{if(typeof navigator!=='undefined'&&typeof navigator.clipboard?.writeText==='function'){await navigator.clipboard.writeText(TRANSFER_ACCOUNT.iban);copied=true;}}catch{}
 if(!copied){let field;try{if(typeof document.execCommand==='function'){field=document.createElement('textarea');field.value=TRANSFER_ACCOUNT.iban;field.readOnly=true;field.style.position='fixed';field.style.left='-9999px';document.body.appendChild(field);field.select();field.setSelectionRange(0,field.value.length);copied=document.execCommand('copy')===true;}}catch{}finally{field?.remove();}}
 if(panel.isConnected){if(copied){button.textContent='Kopiert ✓';status.textContent='IBAN wurde kopiert.';}else{const iban=panel.querySelector('.transfer-iban');try{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(iban);selection.removeAllRanges();selection.addRange(range);}catch{}status.textContent='Bitte die markierte IBAN manuell kopieren.';}}
 button.disabled=false;
}
let fineMemberFilter='',fineListLimit=10,fineStatusFilter='open';
function fineMemberFilterHTML(){
 const ids=[...new Set([...data.members.map(m=>m.id),...data.fines.map(f=>f.memberId)])];
 if(fineMemberFilter&&!ids.includes(fineMemberFilter)){fineMemberFilter='';fineListLimit=10;}
 const name=id=>data.members.find(m=>m.id===id)?.name||'(gelöschtes Mitglied)';
 return `<div class="field fine-filter"><label for="fine-member-filter">Strafen nach Mitglied filtern</label><select id="fine-member-filter"><option value="">Alle Mitglieder</option>${ids.sort((a,b)=>name(a).localeCompare(name(b),'de')).map(id=>`<option value="${esc(id)}" ${fineMemberFilter===id?'selected':''}>${esc(name(id))}</option>`).join('')}</select></div>`;
}
function filteredFineListHTML(items,admin=false){
 const filters=fineMemberFilterHTML(),statusItems=items.filter(f=>fineStatusFilter==='all'||(fineStatusFilter==='paid'?fineOpen(f)===0:fineOpen(f)>0)),filteredItems=statusItems.filter(f=>!fineMemberFilter||f.memberId===fineMemberFilter),filtered=fineStatusFilter==='paid'?[...filteredItems].sort((a,b)=>finePaidSortDate(b).localeCompare(finePaidSortDate(a))||String(b.id).localeCompare(String(a.id))):orderedFines(filteredItems);
 const statusButtons=`<div class="ranking-filters fine-status-filters" role="group" aria-label="Strafenstatus filtern"><button type="button" class="ranking-filter ${fineStatusFilter==='open'?'is-active':''}" data-fine-status="open" aria-pressed="${fineStatusFilter==='open'}">Offen</button><button type="button" class="ranking-filter ${fineStatusFilter==='paid'?'is-active':''}" data-fine-status="paid" aria-pressed="${fineStatusFilter==='paid'}">Bezahlt</button><button type="button" class="ranking-filter ${fineStatusFilter==='all'?'is-active':''}" data-fine-status="all" aria-pressed="${fineStatusFilter==='all'}">Alle</button></div>`;
 return statusButtons+filters+compactFineListHTML(filtered.slice(0,fineListLimit),admin)+(filtered.length?`<div class="fine-pagination"><p class="muted tiny">${Math.min(fineListLimit,filtered.length)} von ${filtered.length} Strafen</p>${filtered.length>fineListLimit?'<button type="button" class="ghost" data-fines-more>Mehr laden</button>':''}</div>`:'');
}
function orderedFines(items){return [...items].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.id).localeCompare(String(a.id)));}
function fineListDate(value){const s=String(value||'').slice(0,10),m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/),d=s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);return m?`${m[3]}.${m[2]}.${m[1]}`:d?s:'–';}
function finePaymentDate(p){const transaction=cashHistory().find(t=>String(t.id)===String(p.id));return p.date||p.paid_at||p.payment_date||p.paidAt||p.created_at||p.createdAt||transaction?.date||'';}
function fineMeetingDate(f){const meeting=f.meetingId?(data.meetings||[]).find(m=>String(m.id)===String(f.meetingId)):null;const date=meeting?.date||f.meetingDate||'';return date?fineListDate(date):'';}
function finePaidDate(f){if(f.paidDate)return fineListDate(f.paidDate);let paid=0;const payments=data.payments.filter(p=>String(p.fineId)===String(f.id)).sort((a,b)=>String(finePaymentDate(a)).localeCompare(String(finePaymentDate(b)))||String(a.id).localeCompare(String(b.id)));for(const payment of payments){paid+=n(payment.amountCents);if(paid>=n(f.amountCents)){const date=finePaymentDate(payment);return date?fineListDate(String(date).slice(0,10)):'Datum nicht erfasst';}}return '';}
function finePaidSortDate(f){
 const normalize=value=>{
  const s=String(value||'').slice(0,10);
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  const de=s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return de?de[3]+'-'+de[2]+'-'+de[1]:s;
 };
 if(f.paidDate)return normalize(f.paidDate);
 let paid=0;
 const payments=data.payments.filter(p=>String(p.fineId)===String(f.id)).sort((a,b)=>String(finePaymentDate(a)).localeCompare(String(finePaymentDate(b)))||String(a.id).localeCompare(String(b.id)));
 for(const payment of payments){paid+=n(payment.amountCents);if(paid>=n(f.amountCents))return normalize(finePaymentDate(payment));}
 return '';
}
function finePaidBy(f){let paid=0;const payments=data.payments.filter(p=>String(p.fineId)===String(f.id)).sort((a,b)=>String(finePaymentDate(a)).localeCompare(String(finePaymentDate(b)))||String(a.id).localeCompare(String(b.id)));for(const payment of payments){paid+=n(payment.amountCents);if(paid>=n(f.amountCents))return payment.cashierId?(member(payment.cashierId)?.name||''):'';}return '';}
function compactFineListHTML(items,admin=false){
 const fines=items;
 if(!fines.length)return '<p class="muted">Keine Strafen für diese Auswahl.</p>';
 return `<div class="fine-entry-list">${fines.map(f=>{const open=admin?fineOpen(f):Math.max(0,n(f.amountCents)-data.payments.filter(p=>p.fineId===f.id).reduce((sum,p)=>sum+n(p.amountCents),0));const name=admin?(member(f.memberId)?.name||'(gelöschtes Mitglied)'):memberName(f.memberId);return `<article class="fine-entry" data-fine-row="${esc(f.id)}">
 <div class="fine-entry-top"><div class="fine-entry-person"><strong>${esc(name)}</strong><time class="fine-date" ${f.date?`datetime="${esc(f.date)}"`:''}>${fineListDate(f.date)}</time></div><strong class="fine-entry-amount">${money(n(f.amountCents))}</strong></div>
 <div class="fine-entry-reason">${esc(f.reason||'Strafe')}</div>
 ${fineMeetingDate(f)?`<small class="fine-meeting-date">Stammtisch am: ${fineMeetingDate(f)}</small>`:''}
 <div class="fine-entry-bottom"><div><span class="fine-status ${open?'is-unpaid':'is-paid'}">${open?'Nicht bezahlt':'Bezahlt'}</span>${!open&&finePaidDate(f)?`<small class="fine-paid-date">Bezahlt am: ${finePaidDate(f)}${finePaidBy(f)?` (Kassiert von ${esc(finePaidBy(f))})`:''}</small>`:''}</div>${admin?`<div class="fine-actions">${open?`<button type="button" class="smallbtn" data-action="fine-pay" data-id="${esc(f.id)}">Kassieren</button><button type="button" class="smallbtn danger-btn" data-action="fine-delete" data-id="${esc(f.id)}">Strafe löschen</button>`:`<button type="button" class="smallbtn" data-action="fine-payment-reverse" data-id="${esc(f.id)}">Bezahlung stornieren</button><button type="button" class="smallbtn danger-btn" data-action="fine-delete" data-id="${esc(f.id)}">Strafe löschen</button>`}</div>`:''}</div>
 <div class="fine-entry-by">Eingetragen von: ${esc(member(f.createdBy)?.name||'Nicht erfasst')}</div>
 </article>`;}).join('')}</div>`;
}
function voteStatusSymbol(status){return {present:'👍',yes:'👍',absent:'👎',no:'👎',unsure:'❓'}[status]||'';}
function voteStatusLabel(status){return {present:'Dabei',yes:'Dabei',absent:'Nicht dabei',no:'Nicht dabei',unsure:'Unsicher'}[status]||'Noch keine Antwort';}
function voteStatusIcon(status){return `<span class="vote-symbol" aria-hidden="true">${window.FantastixUI?.voteIcon?.(status)||esc(voteStatusSymbol(status))}</span>`;}
function voteStatusHTML(status){const symbol=voteStatusSymbol(status);return symbol?`<span role="img" aria-label="${voteStatusLabel(status)}">${voteStatusIcon(status)}</span>`:'Noch offen';}
function uiSymbol(name,fallback){return `<span class="ui-symbol" aria-hidden="true">${window.FantastixUI?.icon(name)||esc(fallback)}</span>`;}
// App-Icon: bewusst nur 1 für ungelesen; ohne API bleibt die App unverändert nutzbar.
let fxBadgeQueue=Promise.resolve();
function fxSetIconBadge(unread){
 fxBadgeQueue=fxBadgeQueue.catch(()=>{}).then(async()=>{
  if(typeof navigator==='undefined')return;
  if(unread){if(typeof navigator.setAppBadge==='function')await navigator.setAppBadge(1);}
  else if(typeof navigator.clearAppBadge==='function')await navigator.clearAppBadge();
  else if(typeof navigator.setAppBadge==='function')await navigator.setAppBadge(0);
 }).catch(()=>{});return fxBadgeQueue;
}
const DATA_KEY = 'stammtischplus.data.v1';
const CLOUD_KEY = 'stammtischplus.cloud.v1';
const BASELINE_KEY = 'stammtischplus.cloud.baseline.v1';
const SNAP_DB = 'stammtischplus-local-snapshots-v1';
const SNAP_STORE = 'versions';
const SNAP_LIMIT = 50;
const APP_VERSION = window.FX_VERSION || "4.3.19";
const DEFAULT = () => ({version:1,modifiedAt:new Date().toISOString(),members:[],meetings:[],excursions:[],fines:[],payments:[],annualWinners:[]});
const $ = s => document.querySelector(s);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const esc = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n = x => Math.max(0,Number.isFinite(+x)?Math.round(+x):0);
const money = cents => new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format((cents||0)/100);
const moneyToCents = text => {const value=String(text||'').trim().replace(/\s/g,'').replace(/€/g,'').replace(',','.');const f=Number(value);return Number.isFinite(f)&&f>=0?Math.round(f*100):NaN;};
const localDate = d => {const v=d||new Date(); const dt=typeof v==='string'?new Date(v+'T12:00:00'):v;return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`};
const today = ()=>localDate(new Date());
const fmtDate = d => d?new Date(d+'T12:00:00').toLocaleDateString('de-AT',{day:'2-digit',month:'long',year:'numeric'}):'–';
const yearOf = d => String(d||'').slice(0,4);
const initials = name=>String(name).trim().split(/\s+/).map(p=>p[0]||'').slice(0,2).join('').toUpperCase();
const byName = (a,b)=>a.name.localeCompare(b.name,'de');
const memberNo = m => {const raw=m?.memberNumber;if(raw===null||raw===undefined||raw==='')return null;const v=Number(raw);return Number.isSafeInteger(v)&&v>0?v:null;};
const byMemberNo = (a,b)=>(memberNo(a)??Number.MAX_SAFE_INTEGER)-(memberNo(b)??Number.MAX_SAFE_INTEGER)||byName(a,b);
function rotationMembers(){return data.members.filter(m=>m.active!==false&&memberNo(m)!==null).sort(byMemberNo);}
function suggestedOrganizer(date,excludeId=''){const candidates=rotationMembers();if(!candidates.length)return null;const last=[...data.meetings].filter(m=>m.id!==excludeId&&m.date<=date&&m.organizerId&&memberNo(member(m.organizerId))!==null).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0];const previousNo=memberNo(member(last?.organizerId));return candidates.find(m=>previousNo!==null&&memberNo(m)>previousNo)||candidates[0];}
function yearCount(id,year){return stats(id,year).present+(String(year)==='2026'?n(member(id)?.historical2026Count):0);}

const assertData = v => {if(!v||typeof v!=='object'||!Array.isArray(v.members)||!Array.isArray(v.meetings)||!Array.isArray(v.fines)||!Array.isArray(v.payments))throw Error('Ungültiges Datenformat.');if(v.excursions===undefined)v.excursions=[];if(!Array.isArray(v.excursions))throw Error('Ungültige Events.');if(v.annualWinners===undefined)v.annualWinners=[];if(!Array.isArray(v.annualWinners)||v.annualWinners.length>500||!v.annualWinners.every(w=>w&&Number.isInteger(w.year)&&w.year>=1900&&w.year<=9999&&Array.isArray(w.memberIds)&&w.memberIds.length>0&&w.memberIds.length<=250&&w.memberIds.every(id=>typeof id==='string'&&id.length>0&&id.length<250)))throw Error('Ungültige Jahres-Sieger.');return v;};
function validateBackup(v){
 assertData(v);
 if(JSON.stringify(v).length>10*1024*1024)throw Error('Backup zu groß.');
 for(const [name,max] of [['members',2500],['meetings',10000],['fines',30000],['payments',60000]]){
  if(v[name].length>max)throw Error('Zu viele Einträge in '+name+'.');
  if(!v[name].every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.id==='string'&&x.id.length>0&&x.id.length<250))throw Error('Ungültige IDs in '+name+'.');
  if(new Set(v[name].map(x=>x.id)).size!==v[name].length)throw Error('Doppelte IDs in '+name+'.');
 }
 if(!v.members.every(m=>typeof m.name==='string'&&m.name.length<=150&&Number.isSafeInteger(n(m.historicalCount))&&Number.isSafeInteger(n(m.historical2026Count))))throw Error('Ungültige Mitgliederdaten.');
 const nums=v.members.map(memberNo).filter(x=>x!==null);
 if(new Set(nums).size!==nums.length)throw Error('Doppelte Mitgliedsnummern.');
 if(!v.meetings.every(m=>/^\d{4}-\d{2}-\d{2}$/.test(m.date||'')&&m.attendance&&typeof m.attendance==='object'&&!Array.isArray(m.attendance)))throw Error('Ungültige Stammtische.');
 if(!v.meetings.every(m=>m.rankExcluded===undefined||typeof m.rankExcluded==='boolean'))throw Error('Ungültige Ranglisten-Einstellung bei Stammtischen.');
 if(v.excursions.length>2000||!v.excursions.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&typeof x.id==='string'&&x.id.length>0&&x.id.length<250&&typeof x.title==='string'&&x.title.length>0&&x.title.length<=120&&(!x.date||/^\d{4}-\d{2}-\d{2}$/.test(x.date))&&(!x.endDate||(/^\d{4}-\d{2}-\d{2}$/.test(x.endDate)&&!!x.date&&x.endDate>=x.date))&&(!x.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&String(x.location||'').length<=180&&String(x.notes||'').length<=2000&&String(x.organizerOther||'').length<=200&&Array.isArray(x.organizerIds)&&x.organizerIds.length<=250&&x.organizerIds.every(id=>typeof id==='string'&&id.length<250)))throw Error('Ungültige Eventsdaten.');
 if(new Set(v.excursions.map(x=>x.id)).size!==v.excursions.length)throw Error('Doppelte Events-IDs.');
 if(!v.fines.every(f=>Number.isSafeInteger(f.amountCents)&&f.amountCents>=0&&typeof f.memberId==='string'&&typeof f.reason==='string'))throw Error('Ungültige Strafen.');
 if(!v.payments.every(p=>Number.isSafeInteger(p.amountCents)&&p.amountCents>=0&&typeof p.fineId==='string'))throw Error('Ungültige Zahlungen.');
 if(!v.meetings.every(m=>Object.entries(m.attendance).every(([memberId,a])=>memberId.length<250 && a && typeof a==='object' && ['present','absent','unsure'].includes(a.status) && String(a.reason||'').length<=150 && String(a.note||'').length<=300)))throw Error('Ungültige Anwesenheiten.');
 if(v.knownInns!==undefined&&(!Array.isArray(v.knownInns)||v.knownInns.length>10000||!v.knownInns.every(x=>typeof x==='string'&&x.length<=120)))throw Error('Ungültige Gasthäuser.');
 if(v.rsvpCutoffDays!==undefined&&(!Number.isInteger(v.rsvpCutoffDays)||v.rsvpCutoffDays<0||v.rsvpCutoffDays>14))throw Error('Ungültige Abstimmungsfrist.');
 if(v.rsvpReminderHours!==undefined&&(!Number.isInteger(v.rsvpReminderHours)||v.rsvpReminderHours<1||v.rsvpReminderHours>720))throw Error('Ungültige Erinnerungszeit.');
 if(v.rsvpReminderEnabled!==undefined&&typeof v.rsvpReminderEnabled!=='boolean')throw Error('Ungültige Erinnerungseinstellung.');
 if(v.rsvpCutoffHours!==undefined&&(!Number.isInteger(v.rsvpCutoffHours)||v.rsvpCutoffHours<0||v.rsvpCutoffHours>720))throw Error('Ungültige Abstimmungsfrist in Stunden.');
  if(v.noVoteFineEnabled!==undefined&&typeof v.noVoteFineEnabled!=='boolean')throw Error('Ungültige Einstellung für Nicht-Abstimmer-Strafen.');
  if(v.noVoteFineAmountCents!==undefined&&(!Number.isSafeInteger(v.noVoteFineAmountCents)||v.noVoteFineAmountCents<=0||v.noVoteFineAmountCents>100000000000))throw Error('Ungültiger Betrag für Nicht-Abstimmer-Strafen.');
  if(v.noVoteFineStartAt!==undefined&&v.noVoteFineStartAt!==null&&(typeof v.noVoteFineStartAt!=='string'||!Number.isFinite(Date.parse(v.noVoteFineStartAt))))throw Error('Ungültiger Startzeitpunkt für Nicht-Abstimmer-Strafen.');
 const centsOk=x=>Number.isSafeInteger(x)&&Math.abs(x)<1e12;
 if(!v.fines.every(f=>centsOk(f.amountCents) && String(f.reason).length<=600))throw Error('Ungültige Strafbeträge.');
 if(!v.payments.every(p=>centsOk(p.amountCents)))throw Error('Ungültige Zahlungsbeträge.');
 if(v.cashbook){
  const c=v.cashbook;
  if(!Array.isArray(c.transactions)||!Array.isArray(c.excludedPaymentIds)||c.transactions.length>12000)throw Error('Ungültiges Kassenbuch.');
  if(!centsOk(c.openingBalanceCents||0)||!centsOk(c.monthlyAmountCents||0))throw Error('Ungültige Kassenbeträge.');
  if(c.monthlyDay!==undefined&&(!Number.isInteger(c.monthlyDay)||c.monthlyDay<1||c.monthlyDay>31))throw Error('Ungültiger Beitragstag.');
  if(!c.transactions.every(t=>t&&typeof t==='object'&&typeof t.id==='string'&&t.id.length<250&&centsOk(t.amountCents)))throw Error('Ungültige Kassenbuchung.');
 }
 return structuredClone(v);
}

function loadData(){try{const raw=localStorage.getItem(DATA_KEY);return raw?assertData(JSON.parse(raw)):DEFAULT();}catch(err){alert('Gespeicherte Daten konnten nicht geladen werden. Bitte keine neuen Daten speichern, bevor eine Sicherung geprüft wurde.');return DEFAULT();}}
let cashbookListLimit=5;
let adminEntry=null;
const memberHistoryLimits=new Map();
let calendarMonth=today().slice(0,7), calendarSelected=today(), birthdays=[];
let data=loadData(), page=(typeof location!=='undefined'&&new URL(location.href).searchParams.get('push')==='test'?'settings':'home'), rankYear=String(new Date().getFullYear()), cloudClient=null, cloudUser=null, cloudBusy=false, syncTimer=null, syncMessage='Nur auf diesem iPhone', cloudStatus='local';
let snapshotStatus='Noch keine automatische lokale Sicherung', snapshotCount=0, snapshotError=false;
let snapshotWriteQueue=Promise.resolve();
function openSnapshotDB(){return new Promise((resolve,reject)=>{if(!('indexedDB' in window))return reject(Error('Dieser Browser unterstützt keine lokalen Sicherungsversionen.'));const req=indexedDB.open(SNAP_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(SNAP_STORE))db.createObjectStore(SNAP_STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Datenbank konnte nicht geöffnet werden.'));});}
async function readSnapshots(){const db=await openSnapshotDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(SNAP_STORE,'readonly');const r=tx.objectStore(SNAP_STORE).getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.id-a.id));r.onerror=()=>reject(r.error);});}finally{db.close();}}
async function putSnapshot(payload){const copy=JSON.parse(JSON.stringify(assertData(payload)));const db=await openSnapshotDB();try{const saved=await new Promise((resolve,reject)=>{const tx=db.transaction(SNAP_STORE,'readwrite');const store=tx.objectStore(SNAP_STORE);const entry={id:Date.now()*1000+Math.floor(Math.random()*1000),savedAt:new Date().toISOString(),data:copy};store.put(entry);tx.oncomplete=()=>resolve(entry);tx.onerror=()=>reject(tx.error||Error('Lokale Sicherung fehlgeschlagen.'));tx.onabort=()=>reject(tx.error||Error('Lokale Sicherung abgebrochen.'));});const versions=await readSnapshots();if(versions.length>SNAP_LIMIT){await new Promise((resolve,reject)=>{const tx=db.transaction(SNAP_STORE,'readwrite');const store=tx.objectStore(SNAP_STORE);versions.slice(SNAP_LIMIT).forEach(x=>store.delete(x.id));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}snapshotCount=Math.min(versions.length,SNAP_LIMIT);snapshotStatus='Letzter Sicherungsstand: '+new Date(saved.savedAt).toLocaleString('de-AT');snapshotError=false;return saved;}finally{db.close();}}
function queueSnapshot(payload){const captured=JSON.parse(JSON.stringify(payload));snapshotWriteQueue=snapshotWriteQueue.catch(()=>{}).then(()=>putSnapshot(captured)).catch(e=>{snapshotError=true;snapshotStatus='Lokale Sicherung fehlgeschlagen: '+(e.message||String(e));console.warn(snapshotStatus);});return snapshotWriteQueue;}
function persist(){ensureCashbook(data);data.modifiedAt=new Date().toISOString();const serialized=JSON.stringify(data);try{localStorage.setItem(DATA_KEY,serialized);}catch(e){alert('Speichern fehlgeschlagen. Bitte exportiere deine Daten als JSON und prüfe den Gerätespeicher.');throw e;}queueSnapshot(data);markCloudDirty();render();queueSync();}
function doneMeeting(m){return m.date<=today();}
const DASHBOARD_MEETING_START = 150;
function calendarDaysUntil(date){if(!date)return null;const [y,m,d]=date.split('-').map(Number),[ty,tm,td]=today().split('-').map(Number);return Math.max(0,Math.round((Date.UTC(y,m-1,d)-Date.UTC(ty,tm-1,td))/86400000));}
function upcomingMeeting(){return [...data.meetings].filter(m=>m.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt||'').localeCompare(String(b.createdAt||'')))[0]||null;}
function yearLeader(){return rankRows(yearOf(today())).find(m=>m.count>0)||null;}
function member(id){return data.members.find(x=>x.id===id);}
function excursionOrganizers(x){const named=(x.organizerIds||[]).map(id=>member(id)?.name).filter(Boolean);if(String(x.organizerOther||'').trim())named.push(x.organizerOther.trim());return named.length?named.join(', '):'Noch nicht festgelegt';}
function excursionPeriod(x){const period=!x.date?'Termin offen':x.endDate&&x.endDate!==x.date?`${fmtDate(x.date)} – ${fmtDate(x.endDate)}`:fmtDate(x.date);return period+(x.time?' · '+esc(x.time)+' Uhr':'');}
function excursionLastDate(x){return x.endDate||x.date||'';}
function nextExcursion(){const pending=(data.excursions||[]).filter(x=>!x.completed&&(!x.date||excursionLastDate(x)>=today()));return [...pending].sort((a,b)=>Number(!a.date)-Number(!b.date)||String(a.date||'').localeCompare(String(b.date||''))||a.title.localeCompare(b.title,'de'))[0]||null;}
let excursionVotes=[],excursionVoteWarning='';
function excursionVoteCounts(id){const selected=excursionVotes.filter(v=>v.excursion_id===id);return {yes:selected.filter(v=>v.status==='yes').length,unsure:selected.filter(v=>v.status==='unsure').length,no:selected.filter(v=>v.status==='no').length,open:data.members.filter(m=>m.active!==false&&!selected.some(v=>v.member_id===m.id)).length};}
async function reloadExcursionVotes(){if(!cloudReady||!cloudClient||!cloudUser)return;const {data:rows,error}=await cloudClient.rpc('fantastix_excursion_votes_admin_v3');if(error)throw error;excursionVotes=rows||[];const notes=await cloudClient.rpc('fantastix_excursion_vote_notes_read');if(notes.error)throw notes.error;const map=new Map((notes.data||[]).map(x=>[x.excursion_id+'|'+x.member_id,x.note]));excursionVotes.forEach(v=>v.note=map.get(v.excursion_id+'|'+v.member_id)||'');excursionVoteWarning='';if(page==='excursions')render();}

/* Kassa: Zahlungen vor dem Upgrade sind über die Kontostand-Anfangsbuchung abgedeckt.
   Künftige Strafzahlungen werden live aus payments berechnet; Löschungen wirken sofort.
   Monatliche Beiträge und Ausgaben werden als einzelne unveränderliche Buchungen gespeichert. */
const currentMonth = () => today().slice(0,7);
function nextMonth(month){const [y,m]=month.split('-').map(Number);return m===12?`${y+1}-01`:`${y}-${String(m+1).padStart(2,'0')}`;}
const monthOK= value => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value||''));
function ensureCashbook(d){
 if(d.cashbook && Array.isArray(d.cashbook.transactions) && Array.isArray(d.cashbook.excludedPaymentIds)){
  if(!Number.isInteger(d.cashbook.monthlyDay)||d.cashbook.monthlyDay<1||d.cashbook.monthlyDay>31){d.cashbook.monthlyDay=1;return true;}
  return false;
 }
 d.cashbook={openingBalanceCents:0,excludedPaymentIds:d.payments.map(p=>p.id),monthlyAmountCents:1500,monthlyDay:1,monthlyStartMonth:nextMonth(currentMonth()),transactions:[]};
 return true;
}
function cash(){ensureCashbook(data);return data.cashbook;}
function countedPaymentsCents(){const excluded=new Set(cash().excludedPaymentIds);return data.payments.reduce((s,p)=>s+(excluded.has(p.id)?0:n(p.amountCents)),0);}
function accountBalance(){const c=cash();return Math.round(c.openingBalanceCents||0)+countedPaymentsCents()+c.transactions.reduce((s,t)=>s+Math.round(t.amountCents||0),0);}
function signedMoneyToCents(text){const str=String(text??'').trim().replace(/\s/g,'').replace(/€/g,'').replace(',','.');if(!/^-?\d+(\.\d{1,2})?$/.test(str))return NaN;const amount=Number(str);return Number.isSafeInteger(Math.round(amount*100))?Math.round(amount*100):NaN;}
function euroInput(cents){return (cents/100).toFixed(2).replace('.',',');}
function activeCashMembers(){return data.members.filter(m=>m.active!==false);}
function monthlyDueDate(month,day){const [y,m]=month.split('-').map(Number);const lastDay=new Date(Date.UTC(y,m,0)).getUTCDate();return `${month}-${String(Math.min(day,lastDay)).padStart(2,'0')}`;}
function dueMonthlyPosts(){
 const c=cash(),period=currentMonth(); if(!monthOK(c.monthlyStartMonth)||c.monthlyStartMonth>period)return [];
 const recorded=new Set(c.transactions.filter(t=>t.type==='monthly').map(t=>t.month));
 const pending=[];let month=c.monthlyStartMonth,count=0;
 while(month<=period&&count<240){
  if(!recorded.has(month)&&monthlyDueDate(month,c.monthlyDay||1)<=today())pending.push(month);
  month=nextMonth(month);count++;
 }
 return pending;
}
function postMonthlyContributions(){
 const c=cash(),pending=dueMonthlyPosts();if(!pending.length)return false;
 const members=activeCashMembers(),perMember=Math.round(c.monthlyAmountCents||0);
 for(const month of pending)c.transactions.push({id:`monthly-${month}`,type:'monthly',month,date:monthlyDueDate(month,c.monthlyDay||1),memberIds:members.map(m=>m.id),memberCount:members.length,perMemberCents:perMember,amountCents:members.length*perMember,note:'Monatsbeitrag'});
 persist();return true;
}
function cashHistory(){
 const c=cash(), excluded=new Set(c.excludedPaymentIds);
 const pays=data.payments.filter(p=>!excluded.has(p.id)).map(p=>({id:p.id,date:p.date||'',type:'payment',amountCents:n(p.amountCents),note:(member(data.fines.find(f=>f.id===p.fineId)?.memberId)?.name||'Strafzahlung')+' · Strafe'}));
 return [...c.transactions,...pays].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.id).localeCompare(String(a.id)));
}
function finePaid(id){return data.payments.filter(p=>p.fineId===id).reduce((s,p)=>s+n(p.amountCents),0);}
function fineOpen(f){return Math.max(0,n(f.amountCents)-finePaid(f.id));}
let readerProfiles = [],lastOnlineByMember={};
function voteTime(value){
 if(!value)return '';
 const parsed=new Date(value);
 if(!Number.isFinite(parsed.getTime()))return '';
 return new Intl.DateTimeFormat('de-AT',{timeZone:'Europe/Vienna',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(parsed).replace(',', ' · ')+' Uhr';
}

function voteStampText(value,byAdmin=false){return 'Abgestimmt: '+(value?voteTime(value):'Zeitpunkt nicht erfasst')+(byAdmin?' (Durch Admin)':'');}
function voteStampHTML(value,byAdmin=false){return value||byAdmin?`<small class="vote-stamp">${esc(voteStampText(value,byAdmin))}</small>`:'';}

function effectiveAttendance(m,id){const own=m.attendance?.[id];return own&&['present','absent','unsure'].includes(own.status)?own:null;}
function stats(id,year){const meetings=data.meetings.filter(m=>m.rankExcluded!==true&&doneMeeting(m)&&(!year||yearOf(m.date)===String(year)));const present=meetings.filter(m=>effectiveAttendance(m,id)?.status==='present').length;const eligible=meetings.filter(m=>['present','absent'].includes(effectiveAttendance(m,id)?.status)).length;return {present,eligible,pct:eligible?Math.round(100*present/eligible):0};}
function leaders(year){const rows=rankRows(year);return rows.length&&rows[0].count>0?rows.filter(m=>m.count===rows[0].count):[];}
function voteReminderHours(){const h=data.rsvpReminderHours;return Number.isInteger(h)&&h>=1&&h<=720?h:24;}
function voteReminderEnabled(){return data.rsvpReminderEnabled!==false;}
function noVoteFineEnabled(){return data.noVoteFineEnabled!==false;}
function noVoteFineAmountCents(){const value=Number(data.noVoteFineAmountCents);return Number.isSafeInteger(value)&&value>0?value:200;}
function voteDeadlineHours(){const h=Number(data.rsvpCutoffHours);if(data.rsvpCutoffHours!==undefined&&Number.isInteger(h)&&h>=0&&h<=720)return h;const d=Number(data.rsvpCutoffDays);return (Number.isInteger(d)&&d>=0&&d<=14?d:1)*24;}
function allTime(id){return n(member(id)?.historicalCount)+stats(id).present;}
function rankRows(year){return [...data.members].sort((a,b)=>(year?yearCount(b.id,year)-yearCount(a.id,year):allTime(b.id)-allTime(a.id))||a.name.localeCompare(b.name,'de')).map((m,i)=>({...m,place:i+1,count:year?yearCount(m.id,year):allTime(m.id),pct:stats(m.id,year).pct}));}
function icon(k){if(window.FantastixUI)return window.FantastixUI.icon(k);const paths={more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',meetings:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15l2 2 5-5"/>',members:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',ranking:'<path d="M8 21h8M12 17v4M7 4h10v7a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4"/>',fines:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 15h2M7 3v2"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.3 2.3-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-3.2v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1-2.3-2.3.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H4v-3.2h.2a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2.3-2.3.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V4h3.2v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1 2.3 2.3-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v3.2h-.2a1.7 1.7 0 0 0-1.6 1z"/>',excursions:'<path d="M3 17h18l-4-9-5 5-3-4-6 8z"/><path d="M4 21h16M7 4v4M5 6h4"',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15h2M12 15h2M8 19h2"/>',cloud:'<path d="M20 16.6a4 4 0 0 0-2-7.5A6 6 0 0 0 6.4 10 4 4 0 0 0 7 18h11"/><path d="m10 15 2 2 4-4"/>'};return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[k]||paths.home}</svg>`;}
const navItems=[['home','Start'],['meetings','Stammtisch'],['excursions','Events'],['calendar','Kalender'],['ranking','Rangliste'],['members','Mitglieder'],['fines','Kassa'],['settings','Mehr']];
let avatarUrls={},avatarLoadedAt=0;
function memberAvatar(id,label=''){const url=avatarUrls[id];return url?`<img class="avatar avatar-photo" data-profile-photo tabindex="0" role="button" aria-label="Profilbild von ${esc(member(id)?.name||'Mitglied')} vergrößern" src="${esc(url)}" alt="${esc(member(id)?.name||'Mitglied')}" loading="lazy">`:`<div class="avatar">${esc(label)}</div>`;}
async function loadMemberAvatars(force=false){
 if(!cloudClient||!cloudUser||!cloudReady||(!force&&Date.now()-avatarLoadedAt<5*60*1000))return;
 const res=await cloudClient.rpc('fantastix_avatar_directory');if(res.error)throw res.error;
 const list=res.data||[];const found={};
 await Promise.all(list.map(async r=>{const signed=await cloudClient.storage.from('fantastix-avatars').createSignedUrl(r.object_name,3600);if(!signed.error&&signed.data?.signedUrl)found[r.member_id]=signed.data.signedUrl;}));
 avatarUrls=found;avatarLoadedAt=Date.now();render();
}

/* Posteingang: Supabase-RPC, keine Browser-Schreibrechte auf andere Konten. */
let fxAlerts=[],fxAlertBusy=false,fxAlertLastLoad=0,fxBadgeLegacyUser=null,fxBadgeNewUser=null;
const fxVisibleLegacyAlerts=()=>fxAlerts.filter(x=>!/(stammtisch.?abstimmung|event.?abstimmung)/i.test(String(x.title||'')));
const fxAlertCount=()=>fxVisibleLegacyAlerts().filter(x=>!x.read_at).length+fxNewAlerts.filter(x=>!x.read_at).length;
function fxSyncIconBadge(){
 const id=cloudUser?.id;if(!id)return fxSetIconBadge(false);
 const oldReady=fxBadgeLegacyUser===id,newReady=fxBadgeNewUser===id;
 const unread=(oldReady&&fxVisibleLegacyAlerts().some(x=>!x.read_at))||(newReady&&fxNewAlerts.some(x=>!x.read_at));
 if(unread||(oldReady&&newReady))return fxSetIconBadge(!!unread);
}
function fxAlertButton(){const n=fxAlertCount();return `<button class="fx-bell" type="button" data-action="fx-inbox" aria-haspopup="dialog" aria-controls="dialog" aria-expanded="${!!$('#dialog')?.open&&!!$('#dialog')?.classList?.contains('fx-inbox-dialog')}" aria-label="Benachrichtigungen, ${n} ungelesen" title="Benachrichtigungen">${window.FantastixUI?.icon('bell')||'🔔'}${n?`<span class="fx-bell-count">${n>99?'99+':n}</span>`:''}</button>`;}
async function fxLoadAlerts(force=false){
 if(!cloudClient||!cloudUser)return;
 const badgeUser=cloudUser.id;
 if(!force&&fxBadgeLegacyUser===badgeUser&&Date.now()-fxAlertLastLoad<15000)return;
 try{const {data:rows,error}=await cloudClient.rpc('fantastix_inbox_list');if(error)throw error;if(cloudUser?.id!==badgeUser)return;fxAlerts=rows||[];fxBadgeLegacyUser=badgeUser;fxAlertLastLoad=Date.now();fxSyncIconBadge();if(!$('#dialog')?.open)render();}
 catch(e){console.warn('Benachrichtigungen nicht verfügbar (SQL 18 installieren):',e.message);}
}
let fxNewAlerts=[];
async function fxLoadNewAlerts(){if(!cloudClient||!cloudUser)return;const badgeUser=cloudUser.id;try{const r=await cloudClient.from('fantastix_updates').select('id,kind,title,body,created_at').eq('recipient_member_id','ADMIN').order('created_at',{ascending:false}).limit(100);if(r.error)throw r.error;const ids=(r.data||[]).map(x=>x.id);let reads=[];if(ids.length){const q=await cloudClient.from('fantastix_update_reads').select('update_id').in('update_id',ids).eq('user_id',cloudUser.id);if(q.error)throw q.error;reads=(q.data||[]).map(x=>x.update_id);}if(cloudUser?.id!==badgeUser)return;fxNewAlerts=(r.data||[]).map(x=>({...x,read_at:reads.includes(x.id)?x.created_at:null}));fxBadgeNewUser=badgeUser;fxSyncIconBadge();}catch(e){console.warn('Neue Meldungen: SQL 20 erforderlich',e.message);}}
async function fxReadNew(id){if(!cloudClient||!cloudUser)return;const list=id?[id]:fxNewAlerts.filter(x=>!x.read_at).map(x=>x.id);if(list.length){const r=await cloudClient.from('fantastix_update_reads').upsert(list.map(update_id=>({update_id,user_id:cloudUser.id})),{onConflict:'update_id,user_id'});if(r.error)return alert(r.error.message);}await fxLoadNewAlerts();paintAdminInbox();render();}
// Dates inside notification text are calendar dates; do not shift them by timezone.
function bellDateText(value){
 return String(value??'').replace(/https?:\/\/\S+|\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g,(match,y,m,d,day,month,year)=>{
  if(y)return d+'.'+m+'.'+y;
  if(year)return day.padStart(2,'0')+'.'+month.padStart(2,'0')+'.'+year;
  return match;
 });
}
function bellTimestamp(value){
 if(!value)return '–';
 const date=new Date(value);if(Number.isNaN(date.valueOf()))return '–';
 return date.toLocaleString('de-AT',{timeZone:'Europe/Vienna',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function fxInboxHTML(){
 function noticeText(x){
  const labels={birthday:'Geburtstag',vote:'Abstimmung',organizer_vote:'Abstimmung zu deinem Termin',organizer_assignment:'Organisator-Zuweisung',fine:'Strafe',paid:'Bezahlte Strafe',vote_reminder:'Abstimmungserinnerung',created:'Neuer Termin',schedule:'Terminänderung',location:'Ortsänderung',deleted:'Termin entfernt',announcement:'Nachricht'};
  const label=labels[x.kind]||'Hinweis',body=String(x.body||'').trim(),title=String(x.title||'Benachrichtigung');
  if(!body)return {label,body:'Du hast eine neue Benachrichtigung erhalten.'};
  if(/[.!?]$/.test(body))return {label,body};
  if(x.kind==='fine')return {label,body:`Du hast eine neue Strafe erhalten. Grund: ${body}.`};
  if(x.kind==='paid')return {label,body:`Deine Strafe wegen „${body}“ wurde vollständig bezahlt.`};
  if(['vote','organizer_vote'].includes(x.kind)&&body.includes(' · ')){
   const [who,...details]=body.split(' · '),action=/zusage/i.test(title)?'zugesagt':/absage/i.test(title)?'abgesagt':'abgestimmt';
   return {label,body:`${who} hat für ${/event/i.test(title)?'das Event':'den Stammtisch'} ${details.join(' · ')} ${action}.`};
  }
  return {label,body:`Zu „${title}“: ${body}.`};
 }

 const old=fxVisibleLegacyAlerts(), fresh=fxNewAlerts;
 const ordered=[...fresh.map(x=>({x,isNew:true})),...old.map(x=>({x,isNew:false}))].sort((a,b)=>(Date.parse(b.x.created_at)||0)-(Date.parse(a.x.created_at)||0));
 const item=(x,isNew)=>`<article class="fx-inbox-item ${x.read_at?'':'unread'}"><div class="fx-inbox-item-top"><span class="fx-type">${esc(noticeText(x).label)}</span>${!x.read_at?'<span class="fx-unread-dot" aria-label="Ungelesen"></span>':''}</div><strong>${esc(bellDateText(x.title))}</strong><p>${esc(bellDateText(noticeText(x).body))}</p><div class="fx-inbox-item-bottom"><small>${esc(bellTimestamp(x.created_at))}</small>${!x.read_at?`<button class="smallbtn" data-action="${isNew?'fx-new-read':'fx-read'}" data-id="${Number(x.id)}" type="button">Gelesen</button>`:''}</div></article>`;
 return `<div class="fx-inbox-content"><div class="fx-inbox-head"><h2>Benachrichtigungen</h2><button class="close" data-inbox-close aria-label="Schließen" type="button">×</button></div><div class="fx-inbox-summary"><span>${fxAlertCount()} ungelesen · ${fresh.length+old.length} Meldungen</span><button class="smallbtn" data-action="fx-read-all" type="button" ${fxAlertCount()?'':'disabled'}>Alle als gelesen</button></div><div class="fx-inbox-list">${ordered.map(({x,isNew})=>item(x,isNew)).join('')||'<p class="muted">Noch keine Benachrichtigungen.</p>'}</div></div>`;
}
function paintAdminInbox(open=false){window.FantastixUI?.renderInbox($('#dialog'),fxInboxHTML(),{open,opener:'.fx-bell'});}
async function fxOpenInbox(){
 const userId=cloudUser?.id;
 paintAdminInbox(true);
 await Promise.all([fxLoadAlerts(true),fxLoadNewAlerts()]);
 if(cloudUser?.id===userId)paintAdminInbox();
}
async function fxMarkAlerts(id=null){
 if(!cloudClient||!cloudUser)return;
 let problems=[];
 // Neue Meldungen werden pro Benutzer in fantastix_update_reads quittiert.
 if(id===null){
  const ids=fxNewAlerts.filter(x=>!x.read_at).map(x=>x.id);
  if(ids.length){const r=await cloudClient.from('fantastix_update_reads').upsert(ids.map(update_id=>({update_id,user_id:cloudUser.id})),{onConflict:'update_id,user_id'});if(r.error)problems.push('Neue Meldungen: '+r.error.message);else fxNewAlerts.forEach(x=>{if(ids.includes(x.id))x.read_at=x.created_at;});}
 }
 // Alte Benachrichtigungen sind ein separates System. Fehler dürfen das
 // Quittieren der neuen Meldungen nicht verhindern.
 if(id!==null||fxVisibleLegacyAlerts().some(x=>!x.read_at)){
  const {error}=await cloudClient.rpc('fantastix_inbox_read',{p_id:id});
  if(error)problems.push('Ältere Meldungen: '+error.message);
 }
 await Promise.all([fxLoadAlerts(true),fxLoadNewAlerts()]);
 paintAdminInbox();render();
 if(problems.length)alert('Ein Teil der Meldungen konnte nicht als gelesen markiert werden: '+problems.join(' | '));
}
function render(force=false){document.querySelector('#nav').style?.setProperty('--nav-count',navItems.length);document.querySelector('#nav').innerHTML=navItems.map(([key,label])=>`<button class="navbutton ${page===key?'active':''}" type="button" data-page="${key}" aria-label="${label}"><span class="tab-icon">${icon(key==='settings'?'more':key)}</span><span>${label}</span></button>`).join('');if(adminEntry&&!force&&$('#admin-entry'))return;const renderers={home:homeHTML,meetings:meetingsHTML,excursions:excursionsHTML,calendar:calendarHTML,members:membersHTML,ranking:rankingHTML,fines:finesHTML,cash:finesHTML,settings:settingsHTML};$('#app').innerHTML=`<header class="top fx-admin-header"><div class="brand"><img class="brand-logo" src="./fantastix-logo.png" alt="FantastiX Logo"><div class="fx-admin-brand-text"><strong>FantastiX</strong><small>Adminmodus · Version ${APP_VERSION}</small></div></div><div class="fx-cloud-head"><button class="fx-cloud-badge" data-page="settings" type="button"><span class="status ${cloudStatus==='connected'?'good':''}"></span>${cloudStatus==='connected'?'Cloud aktiv':'Lokal'}</button>${fxAlertButton()}</div></header>${adminEntry?adminEntryHTML():renderers[page]()}`;window.FantastiXPhotos?.configure({context:()=>({client:cloudClient,user:cloudReady?cloudUser:null,admin:!!(cloudReady&&cloudUser)})});window.FantastiXPhotos?.hydrate();void syncAdminPushPreference().catch(e=>console.warn('Admin-Push-Einstellung:',e.message));}
function pageHead(eyebrow,title,description){return `<div class="eyebrow">${eyebrow}</div><h1 class="title">${title}</h1>${description?`<p class="subtitle">${description}</p>`:''}`;}
function empty(emoji,text,sub=''){return `<div class="empty"><div class="emoji">${emoji}</div><strong>${text}</strong>${sub?`<p class="hint">${sub}</p>`:''}</div>`;}
function voteTimeRemaining(deadline,now=Date.now()){
 const end=Number(deadline);if(deadline===null||deadline===''||!Number.isFinite(end))return 'Abstimmungsfrist nicht verfügbar.';
 if(end<=now)return 'Abstimmung geschlossen.';
 let minutes=Math.ceil((end-now)/60000);
 const days=Math.floor(minutes/1440);minutes%=1440;
 const hours=Math.floor(minutes/60);minutes%=60;
 const parts=[];if(days)parts.push(`${days} ${days===1?'Tag':'Tage'}`);if(hours)parts.push(`${hours} Std.`);if(minutes)parts.push(`${minutes} Min.`);
 return `Noch ${parts.join(' ')} abstimmen`;
}
function voteCountdownHTML(deadline){return `<p class="hint vote-countdown" data-vote-deadline="${deadline??''}">${voteTimeRemaining(deadline)}</p>`;}
function refreshVoteCountdowns(){for(const el of document.querySelectorAll('[data-vote-deadline]'))el.textContent=voteTimeRemaining(el.dataset.voteDeadline);}
function meetingVoteDeadline(m){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(m?.date||''))return null;
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(m.time||'')?m.time:'18:30';
 const [y,month,day]=m.date.split('-').map(Number),[h,min]=time.split(':').map(Number);
 const wall=Date.UTC(y,month-1,day,h,min);
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const localWall=instant=>{const p=Object.fromEntries(fmt.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);};
 let instant=wall;for(let i=0;i<3;i++)instant+=wall-localWall(instant);
 if(localWall(instant)!==wall)return null;
 return instant-voteDeadlineHours()*3600000;
}
function dashboardAttendanceHTML(m){
 const people=data.members.filter(p=>p.active!==false),yes=people.filter(p=>effectiveAttendance(m,p.id)?.status==='present');
 return `<div class="rsvp-preview"><div class="rsvp-faces">${yes.slice(0,8).map(p=>memberAvatar(p.id,initials(p.name))).join('')}${yes.length>8?`<span class="rsvp-more">+${yes.length-8}</span>`:''}</div>${adminCountSummary({yes:yes.length,no:people.filter(p=>effectiveAttendance(m,p.id)?.status==='absent').length,unsure:people.filter(p=>effectiveAttendance(m,p.id)?.status==='unsure').length})}</div>`;
}
function nextEventDetails(x){
 return `<div class="next-date-row"><span class="next-calendar">${uiSymbol('calendar','▦')}</span><strong class="next-date event-date">${excursionPeriod({...x,time:''})}</strong></div><strong class="excursion-title next-event-title">${esc(x.title)}</strong><div class="next-place next-meta"><span>${uiSymbol('clock','◷')}${x.time?esc(x.time)+' Uhr':'Uhrzeit noch offen'}</span><span>${uiSymbol('location','⌖')}${esc(x.location||'Ort noch offen')}</span></div><p class="next-organizer event-organizer">${uiSymbol('members','♙')}<span>Organisatoren: ${esc(excursionOrganizers(x))}</span></p>`;
}
function homeHTML(){
 const completed=data.meetings.filter(m=>m.date<today()).sort((a,b)=>b.date.localeCompare(a.date));
 const latest=completed.slice(0,3),next=upcomingMeeting(),days=next?calendarDaysUntil(next.date):null;
 const pending=data.fines.reduce((sum,f)=>sum+fineOpen(f),0);
 const yearBest=leaders(yearOf(today())), allBest=leaders(null);
 const organizer=next?member(next.organizerId):suggestedOrganizer(today());
 const leaderList=(list)=>list.length?`<div class="leader-list">${list.map(m=>`<span>${esc(m.name)}</span>`).join('')}</div><small>${list[0].count} Teilnahmen</small>`:`<div class="value">–</div>`;
 const greetingName=member(readerProfiles.find(p=>p.user_id===cloudUser?.id)?.member_id)?.name;
 return `${pageHead('','Servus'+(greetingName?', '+esc(greetingName):''),'')}
  <div class="metric-grid dashboard-stats dashboard-v36">
   <div class="metric beer-countdown ${days===0?'beer-today':''}">${days===0?'<div class="value">Heute gibt es Lecker Bierchen! 🍺</div>':`<small>Lecker Bierchen <span class="beer-symbol" aria-hidden="true">🍺</span></small><div class="value">${days===null?'–':days===1?'1 Tag':days+' Tage'}</div><small>bis zum nächsten Stammtisch</small>`}</div>
   <div class="metric"><small>Kontostand ${uiSymbol('fines','💰')}</small><div class="value balance-tile">${money(accountBalance())}</div><small>Offene Strafen: ${money(pending)}</small></div>
   <div class="metric"><small>Ewige Rangliste ${uiSymbol('crown','👑')}</small>${leaderList(allBest)}</div>
   <div class="metric"><small>Jahresführende ${yearOf(today())}</small>${leaderList(yearBest)}</div>
  </div>
  <section class="card next-card"><div class="row"><h2>Nächster Stammtisch</h2></div>
   ${next?`<div class="next-date-row"><span class="next-calendar">${uiSymbol('calendar','▦')}</span><strong class="next-date">${fmtDate(next.date)}</strong></div><div class="next-place next-meta"><span>${uiSymbol('clock','◷')}${esc(next.time||'18:30')} Uhr</span><span>${uiSymbol('location','⌖')}${esc(next.location||'Gasthaus noch offen')}</span></div>${organizer?`<p class="next-organizer">${uiSymbol('members','♙')}<span>Organisator: ${esc(organizer.name)}</span></p>`:''}${voteCountdownHTML(meetingVoteDeadline(next))}${dashboardAttendanceHTML(next)}<button class="button dashboard-open" data-action="meeting-edit" data-id="${next.id}">Stammtisch öffnen</button>`:'<p class="muted">Noch kein nächster Stammtisch eingetragen.</p>'}
  </section>
  <section class="card"><h2>Letzte 3 Stammtische</h2>${latest.length?`<div class="list">${latest.map(m=>`<div class="item"><div class="avatar">${String(new Date(m.date+'T12:00:00').getDate()).padStart(2,'0')}</div><div class="details"><strong>${fmtDate(m.date)}</strong><small>${esc(m.location||'Ohne Gasthaus')} · ${data.members.filter(person=>effectiveAttendance(m,person.id)?.status==='present').length} anwesend</small></div><button class="smallbtn" data-action="meeting-edit" data-id="${m.id}">Öffnen</button></div>`).join('')}</div>`:empty('📅','Noch keine Stammtische')}</section>
  <section class="card next-card excursion-preview"><div class="row"><h2>Nächster Event</h2></div>
   ${nextExcursion()?`${nextEventDetails(nextExcursion())}<button class="button dashboard-open" data-page="excursions">Event öffnen →</button>`:`<p class="muted">Noch kein Event geplant.</p><button class="ghost" data-action="excursion-new" aria-label="Event planen" title="Event planen">+</button>`}
  </section>${strongestStreakHTML()}`;
}
async function loadOnlinePresenceAdmin(){
 if(!cloudClient||!cloudUser||!cloudReady)return;
 const {data:rows,error}=await cloudClient.from('fantastix_activity').select('member_id,last_seen_at');
 if(error){console.warn('Online-Status: SQL 19 erforderlich',error.message);return;}
 lastOnlineByMember=Object.fromEntries((rows||[]).map(r=>[r.member_id,r.last_seen_at]));
 if(page==='members')render();
}
function memberLastOnline(id){
 const raw=lastOnlineByMember[id];if(raw&&Date.now()-new Date(raw).getTime()<3*60*1000)return '🟢 Gerade online';if(!raw)return 'Zuletzt online: Noch keine Aktivität';
 const d=new Date(raw);return Number.isFinite(d.getTime())?'Zuletzt online: '+new Intl.DateTimeFormat('de-AT',{timeZone:'Europe/Vienna',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d)+' Uhr':'Zuletzt online: Unbekannt';
}
// Only recorded attendance counts; future RSVPs and historical offsets cannot form a series.
function pastSeriesMeetings(){return data.meetings.filter(m=>m.date<=today()).sort((a,b)=>b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id)));}
function currentStreak(id){let total=0;for(const m of pastSeriesMeetings()){if(effectiveAttendance(m,id)?.status!=='present')break;total++;}return total;}
function strongestStreakHTML(){
 const rows=data.members.filter(m=>m.active!==false).map(m=>({...m,streak:currentStreak(m.id)}));
 const best=Math.max(0,...rows.map(m=>m.streak)),leaders=rows.filter(m=>m.streak===best).sort(byMemberNo);
 return `<section class="card streak-card"><h2>Stärkste Stammtischserie ${uiSymbol('flame','🔥')}</h2><div class="streak-value">${best}</div><p class="muted tiny">Stammtische in Folge</p>${best?`<div class="leader-list">${leaders.map(m=>`<span>${esc(m.name)}</span>`).join('')}</div>`:'<p class="muted">Aktuell führt kein Mitglied eine Serie.</p>'}</section>`;
}
function memberRoleBadgesHTML(m){
 const roles=readerProfiles.filter(p=>p.member_id===m.id);
 const admin=roles.some(p=>p.is_admin===true),cashier=roles.some(p=>p.is_cashier===true);
 return (admin?'<span class="chip member-profile-role">Admin</span>':'')+(cashier?'<span class="chip member-profile-role">Kassier</span>':'');
}
function memberProfileHeader(m,photo,number,lastSeen){
 return `<header class="member-profile"><div class="member-profile-top">${photo}<div class="member-profile-identity"><h2 class="member-profile-name">${esc(m.name)}</h2><div class="member-profile-tags">${number!==null&&number!==undefined&&number!==''?`<span class="member-profile-number">${uiSymbol('members','♙')}Nr. ${esc(number)}</span>`:''}${memberRoleBadgesHTML(m)}</div></div></div><p class="member-profile-lastseen">${uiSymbol('clock','◷')}<span>${esc(lastSeen)}</span></p></header>`;
}
function memberProfileSummary({series,seriesAvailable=true,openCount,openAmount,finesAvailable=true}){
 return `<div class="member-summary"><div class="metric member-stat"><small class="member-stat-label">Aktuelle Stammtischserie</small><div class="member-stat-value"><div class="value">${esc(seriesAvailable?series:'–')}</div>${uiSymbol('flame','🔥')}</div><small>${seriesAvailable?'Stammtische in Folge':'Stammtische nicht freigegeben'}</small></div><div class="metric member-stat"><small class="member-stat-label">Offene Strafen</small><div class="member-stat-value"><div class="value">${esc(finesAvailable?(openCount??0):'–')}</div>${uiSymbol('fines','€')}</div><small>${finesAvailable?esc(openAmount)+' offen':'Strafen nicht freigegeben'}</small></div></div>`;
}
function memberHistoryRow(meeting,status,dateText){
 return `<div class="item">${termDateBadge(meeting.date)}<div class="details"><strong>${esc(dateText)}</strong><small class="member-history-place">${uiSymbol('location','⌖')}<span>${esc(meeting.location||'Ohne Gasthaus')}</span></small></div><span class="chip ${status==='present'?'yes-chip':status==='absent'?'no-chip':'gray'}">${voteStatusSymbol(status)?voteStatusHTML(status):'Nicht erfasst'}</span></div>`;
}
function yearTrophy(year){return '🏆';}
function annualWinnersHTML(){
 const winners=[...(data.annualWinners||[])].sort((a,b)=>b.year-a.year);
 const holders=leaders(null),leaderCount=holders[0]?.count||0;
 const perpetual=leaderCount>0?'<article class="annual-trophy" aria-label="Ewige Rangliste"><div class="annual-cup" aria-hidden="true">🏆</div><div class="annual-year">EWIG</div><div class="annual-name">'+holders.map(m=>esc(m.name)).join(' & ')+'</div></article>':'';
 const annual=winners.map(w=>'<article class="annual-trophy"><div class="annual-cup" aria-label="Pokal '+esc(w.year)+'">🏆</div><div class="annual-year">'+esc(w.year)+'</div><div class="annual-name">'+w.memberIds.map(id=>esc(member(id)?.name||'Unbekanntes Mitglied')).join(' & ')+'</div></article>').join('');
 return '<section class="trophy-room"><div class="annual-trophy-grid">'+perpetual+annual+'</div></section>';
}
function annualMemberTrophiesHTML(id){const wins=[...(data.annualWinners||[])].filter(w=>w.memberIds.includes(id)).sort((a,b)=>a.year-b.year);return `<section class="member-trophies"><h3 class="member-section-title">Pokale</h3>${wins.length?`<div class="list">${wins.map(w=>`<div class="item"><span class="annual-winner-trophy" aria-label="Jahressieger-Pokal ${w.year}">${yearTrophy(w.year)}</span><div class="details"><strong>Jahressieger ${w.year}</strong></div></div>`).join('')}</div>`:'<p class="muted tiny">Noch keine Pokale.</p>'}</section>`;}
function memberActivityHTML(id){
 const open=data.fines.filter(f=>f.memberId===id&&fineOpen(f)>0),all=pastSeriesMeetings(),recent=all.slice(0,memberHistoryLimits.get(id)||10);
 return `${memberProfileSummary({series:currentStreak(id),openCount:open.length,openAmount:money(open.reduce((sum,f)=>sum+fineOpen(f),0))})}${annualMemberTrophiesHTML(id)}<section class="member-history-section"><h3 class="member-section-title">${uiSymbol('calendar','▦')}Stammtisch-Historie</h3><p class="member-section-hint">${recent.length} von ${all.length} Stammtischen</p><div class="list member-history">${recent.map(m=>memberHistoryRow(m,effectiveAttendance(m,id)?.status,fmtDate(m.date))).join('')||'<p class="muted">Noch keine vergangenen Stammtische.</p>'}</div>${recent.length<all.length?`<button type="button" class="ghost history-more" data-action="member-history-more" data-id="${esc(id)}">Mehr laden ${uiSymbol('more','⋯')}</button>`:''}</section>`;
}
function loadMoreMemberHistory(id){
 if(adminEntry?.kind!=='member'||adminEntry.id!==id)return;
 memberHistoryLimits.set(id,(memberHistoryLimits.get(id)||10)+10);
 const activity=$('#member-activity');if(activity)activity.innerHTML=memberActivityHTML(id);
}
function membersHTML(){const members=[...data.members].sort(byMemberNo);return `${pageHead('','Mitglieder','')}<div class="toolbar"><button class="button" data-action="member-new">+ Mitglied</button><span class="muted tiny">${data.members.length} Mitglieder</span></div><div class="card reader-entry-list">${members.length?members.map(m=>`<div class="reader-entry member-list-row">${memberAvatar(m.id,memberNo(m)===null?initials(m.name):String(memberNo(m)))}<button type="button" class="member-open" data-action="member-edit" data-id="${esc(m.id)}"><span class="reader-entry-info member-entry-info"><strong>${memberNo(m)===null?'':`Nr. ${memberNo(m)} · `}${esc(m.name)} ${m.active===false?'<span class="chip gray">Archiv</span>':''}</strong><small class="member-last-online">${esc(memberLastOnline(m.id))}</small></span><span class="reader-entry-end">Öffnen ›</span></button></div>`).join(''):empty('👥','Noch keine Mitglieder')}</div>`;}
function adminCountSummary(count){return `<span class="reader-counts"><span role="img" aria-label="${count.yes} Zusagen">${voteStatusIcon('present')} ${count.yes}</span><span role="img" aria-label="${count.no} Absagen">${voteStatusIcon('absent')} ${count.no}</span><span role="img" aria-label="${count.unsure||0} unsicher">${voteStatusIcon('unsure')} ${count.unsure||0}</span></span>`;}
function termDateBadge(date){
 const parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));
 const month=parts?['JAN','FEB','MÄR','APR','MAI','JUN','JUL','AUG','SEP','OKT','NOV','DEZ'][Number(parts[2])-1]:null;
 return `<span class="term-date-badge" aria-hidden="true">${month?`<strong>${Number(parts[3])}</strong><small>${month}</small>`:`${uiSymbol('calendar','▦')}<small>Offen</small>`}</span>`;
}
function termDateCaption(date){
 const parsed=new Date(String(date||'')+'T12:00:00Z');
 if(!date||Number.isNaN(parsed.valueOf()))return '<strong>Termin offen</strong>';
 return `<strong>${esc(parsed.toLocaleDateString('de-AT',{weekday:'long',timeZone:'UTC'}))}</strong><small>${esc(String(date).slice(0,4))}</small>`;
}
function termMeta(icon,text){return `<span class="term-meta-row">${uiSymbol(icon,'·')}<span>${esc(text)}</span></span>`;}
function termEntryBody({title,dateText,time,location,organizers,summary}){
 return `<span class="next-date-row term-list-date"><span class="next-calendar">${uiSymbol('calendar','▦')}</span><strong class="next-date">${esc(dateText||title)}</strong></span>${dateText?`<strong class="term-entry-title">${esc(title)}</strong>`:''}<span class="term-entry-meta">${termMeta('clock',time?time+' Uhr':'Uhrzeit noch offen')}${termMeta('location',location)}${organizers?termMeta('members',organizers):''}</span><span class="term-entry-footer">${summary||'<span></span>'}<span class="term-entry-open">Öffnen ${uiSymbol('chevronRight','›')}</span></span>`;
}
let meetingListFilter='upcoming',excursionListFilter='upcoming';
function termFilterControls(kind,selected){return `<div class="ranking-filters term-list-filters" role="group" aria-label="${kind==='meeting'?'Stammtische':'Events'} filtern">${[['upcoming','Anstehend'],['past','Vergangen']].map(([value,label])=>`<button type="button" class="ranking-filter ${selected===value?'is-active':''}" data-term-filter="${kind}" data-filter-value="${value}" aria-pressed="${selected===value}">${label}</button>`).join('')}</div>`;}
function termListGroups(groups,renderEntry,emptyText){
 const visible=groups.filter(group=>group.items.length);
 return visible.length?visible.map(group=>`<section class="card reader-entry-list term-list" aria-label="${esc(group.title)}">${group.items.map(renderEntry).join('')}</section>`).join(''):`<section class="card term-list"><p class="muted">${esc(emptyText)}</p></section>`;
}
function upcomingTermOrder(a,b){return String(a.date||'').localeCompare(String(b.date||''))||String(a.time||'').localeCompare(String(b.time||''))||String(a.title||'').localeCompare(String(b.title||''),'de');}
function pastTermOrder(a,b){return String(b.endDate||b.date||'').localeCompare(String(a.endDate||a.date||''))||String(b.time||'').localeCompare(String(a.time||''));}
function meetingsHTML(){
 const items=(meetingListFilter==='upcoming'?data.meetings.filter(m=>m.date>=today()).sort(upcomingTermOrder):data.meetings.filter(m=>m.date<today()).sort(pastTermOrder));
 const groups=[{title:meetingListFilter==='upcoming'?'Anstehend':'Vergangen',items}];
 const entry=m=>{const entries=data.members.map(p=>effectiveAttendance(m,p.id)).filter(Boolean);return `<button type="button" class="reader-entry" data-action="meeting-edit" data-id="${esc(m.id)}" aria-label="Stammtisch am ${esc(fmtDate(m.date))} öffnen">${termEntryBody({date:m.date,title:fmtDate(m.date),time:m.time||'18:30',location:m.location||'Gasthaus noch offen',organizers:'Organisator: '+(member(m.organizerId)?.name||'Noch offen'),summary:adminCountSummary({yes:entries.filter(x=>x.status==='present').length,unsure:entries.filter(x=>x.status==='unsure').length,no:entries.filter(x=>x.status==='absent').length})})}</button>`;};
 return `${pageHead('','Stammtische','')}<div class="term-action-filter-row"><div class="term-action-filters">${termFilterControls('meeting',meetingListFilter)}</div><button class="button term-add-button" data-action="meeting-new" aria-label="Neuen Stammtisch anlegen" title="Neuer Stammtisch">+</button></div>${termListGroups(groups,entry,'Noch keine Stammtische.')}`;
}
function calendarHTML(){return `${pageHead('','Kalender','Stammtische, Events und Geburtstage.')}${window.FantastiXCalendar.render({...data,birthdays:birthdays.map(b=>({...b,name:member(b.member_id)?.name||'Mitglied'}))},calendarMonth,calendarSelected,true)}`;}
function termStatusHTML(label){const kind={'Heute':'today','Geplant':'planned','Vergangen':'past','Abgeschlossen':'closed','Läuft':'live','In Planung':'draft'}[label]||'draft';return `<span class="chip meeting-status status-${kind}">${esc(label)}</span>`;}
function eventIsPast(x){return !!x.completed||!!(x.endDate||x.date)&&(x.endDate||x.date)<today();}
function eventStatus(x){if(x.completed)return 'Abgeschlossen';if(eventIsPast(x))return 'Vergangen';if(!x.date)return 'In Planung';if(x.date>today())return 'Geplant';if(x.endDate&&x.endDate>x.date)return 'Läuft';return x.date===today()?'Heute':'Vergangen';}
function eventDeadlineInput(value){if(!value)return '';const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;}
function eventDeadlineISO(value){if(!value)return '';const m=/^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/.exec(value);if(!m)return null;const wall=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]),fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),local=ms=>{const p=Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);};let ms=wall;for(let i=0;i<4;i++)ms+=wall-local(ms);return local(ms)===wall?new Date(ms).toISOString():null;}
function eventEndDeadline(x){const end=x?.endDate||x?.date;if(!/^\d{4}-\d{2}-\d{2}$/.test(end||''))return null;return Date.parse(eventDeadlineISO(end+'T23:59')||'')+59999;}
function eventVoteDeadline(x){if(x?.voteDeadlineAt){const custom=Date.parse(x.voteDeadlineAt);if(Number.isFinite(custom))return custom;}return eventEndDeadline(x);}
function excursionsHTML(){
 const list=data.excursions||[],items=(excursionListFilter==='upcoming'?list.filter(x=>!eventIsPast(x)).sort(upcomingTermOrder):list.filter(eventIsPast).sort(pastTermOrder)),groups=[{title:excursionListFilter==='upcoming'?'Anstehend':'Vergangen',items}];
 const entry=x=>`<button type="button" class="reader-entry" data-action="excursion-edit" data-id="${esc(x.id)}" aria-label="Event ${esc(x.title)} öffnen">${termEntryBody({date:x.date,title:x.title,dateText:excursionPeriod({...x,time:''}),time:x.time,location:x.location||'Ort noch offen',organizers:'Organisatoren: '+excursionOrganizers(x),summary:adminCountSummary(excursionVoteCounts(x.id))})}</button>`;
 return `${pageHead('','Events','')}<div class="term-action-filter-row"><div class="term-action-filters">${termFilterControls('excursion',excursionListFilter)}</div><button class="button term-add-button" data-action="excursion-new" aria-label="Event planen" title="Event planen">+</button></div>${termListGroups(groups,entry,'Noch keine Events eingetragen.')}<p class="hint">Events beeinflussen weder Ranglisten noch Strafenkassa.</p>`;
}
function eventVoteSummary(id){return adminCountSummary(excursionVoteCounts(id));}
function excursionForm(id){
 const x=(data.excursions||[]).find(v=>v.id===id)||{id:'',title:'',date:'',endDate:'',location:'',notes:'',organizerIds:[],organizerOther:'',completed:false};
 const already=excursionVotes.filter(v=>v.excursion_id===x.id);
 const ownMemberId=readerProfiles.find(p=>p.user_id===cloudUser?.id)?.member_id;
 const countLabel=()=>eventVoteSummary(x.id);
 const voteHTML=id?`<div class="separator"></div><h3>Rückmeldungen · <span id="excursion-vote-count">${countLabel()}</span></h3>
 <p class="hint">Als Administrator kannst du Rückmeldungen direkt ändern oder auf „Offen“ setzen.</p>
 ${!ownMemberId?'<p class="hint">Tipp: Dein eigenes Admin-Konto kannst du unter Mehr → Benutzer verwalten einem Mitglied zuordnen.</p>':''}
 ${!cloudReady?'<p class="notice warning">Zum Abstimmen bitte zuerst die Admin-Cloud verbinden.</p>':''}
 ${excursionVoteWarning?`<p class="notice warning">${esc(excursionVoteWarning)}</p>`:''}
 <div class="list">${[...data.members].filter(m=>m.active!==false||already.some(v=>v.member_id===m.id)).sort((a,b)=>Number(mineFirst(b,ownMemberId))-Number(mineFirst(a,ownMemberId))||byMemberNo(a,b)).map(m=>{
  const v=already.find(v=>v.member_id===m.id),isMine=ownMemberId===m.id;
  return `<div class="member-att excursion-vote-admin-row" data-excursion-row="${esc(m.id)}">
   <div class="row"><div class="details"><strong>${esc(m.name)}${isMine?' <span class="chip">Ich</span>':''}</strong>
   <small class="excursion-vote-label">${voteStatusHTML(v?.status)}</small>${voteStampHTML(v?.updated_at,!!(v?.admin_cast||v?.admin_locked))}${v?.status==='yes'&&v.note?`<small class="vote-note">📝 ${esc(v.note)}</small>`:''}</div>
   <div class="seg excursion-admin-vote-buttons" role="group" aria-label="Eventszusage für ${esc(m.name)}">
    ${[['yes','Dabei'],['unsure','Unsicher'],['no','Nicht dabei'],['clear','Offen']].map(([status,label])=>`<button type="button" class="excursion-admin-choice ${(!v&&status==='clear')||v?.status===status?'is-selected':''}" data-action="excursion-admin-vote" data-id="${esc(x.id)}" data-member="${esc(m.id)}" data-status="${status}" aria-label="${status==='yes'?'Dabei':status==='no'?'Nicht dabei':status==='unsure'?'Unsicher':'Offen'}" aria-pressed="${String((!v&&status==='clear')||v?.status===status)}" ${!cloudReady||!!excursionVoteWarning?'disabled':''}>${status==='clear'?label:voteStatusIcon(status)}</button>`).join('')}
   </div></div></div>`;
 }).join('')}</div>`:'';
 openAdminEntry(id?'Event bearbeiten':'Event planen',`<form data-form="excursion"><input type="hidden" name="id" value="${esc(x.id)}">
 <div class="field"><label>Bezeichnung *</label><input name="title" maxlength="120" value="${esc(x.title)}" placeholder="z. B. Hüttenwochenende" required></div>
 <div class="field"><label>Datum von (optional)</label><input type="date" name="date" value="${esc(x.date||'')}"></div>
 <div class="field"><label>Datum bis (bei mehrtägigen Events)</label><input type="date" name="endDate" value="${esc(x.endDate||'')}"></div>
 <div class="field"><label for="event-time">Uhrzeit (optional)</label><input id="event-time" type="time" name="time" value="${esc(x.time||'')}"></div>
 <div class="field"><label>Ort / Ziel</label><input name="location" maxlength="180" value="${esc(x.location||'')}" placeholder="Optional"></div>
 <div class="field"><label>Abstimmfrist (optional)</label><input class="event-vote-deadline-input" type="datetime-local" name="voteDeadlineAt" value="${esc(eventDeadlineInput(x.voteDeadlineAt))}"><p class="hint">Ohne eigene Frist endet die Abstimmung am letzten Eventtag um 23:59 Uhr. Die Erinnerung richtet sich nach den Abstimmungseinstellungen.</p></div>
 <div class="field"><label>Beschreibung</label><textarea name="notes" maxlength="2000" placeholder="Optional">${esc(x.notes||'')}</textarea></div>
 <div class="field"><label>Organisatoren (mehrere möglich)</label><div class="organizer-grid">${[...data.members].sort(byMemberNo).map(m=>`<label class="organizer-option"><input type="checkbox" name="organizerIds" value="${esc(m.id)}" ${x.organizerIds?.includes(m.id)?'checked':''}><span>${memberNo(m)!==null?'Nr. '+memberNo(m)+' · ':''}${esc(m.name)}</span></label>`).join('')||'<p class="muted">Noch keine Mitglieder vorhanden</p>'}</div></div>
 <div class="field"><label>Weitere Organisatoren (optional)</label><input name="organizerOther" maxlength="200" value="${esc(x.organizerOther||'')}" placeholder="Namen, durch Komma getrennt"></div>
 <div class="field"><label class="organizer-option"><input type="checkbox" name="completed" ${x.completed?'checked':''}><span>Event abgeschlossen</span></label></div>
 ${footer('Event speichern')}${id?`<div class="separator"></div><button type="button" class="danger-btn" data-action="excursion-delete" data-id="${esc(x.id)}">Event löschen</button>`:''}</form>${voteHTML}`,'excursion',id);
}
function mineFirst(m,memberId){return Boolean(memberId&&m.id===memberId);}
function updateExcursionVoteControls(id){
 const dialog=adminEditorRoot();if(!dialog)return;
 const form=dialog.querySelector('form[data-form="excursion"]');if(!form||form.elements.id.value!==id)return;
 const selected=excursionVotes.filter(v=>v.excursion_id===id);
 const counter=dialog.querySelector('#excursion-vote-count');if(counter)counter.innerHTML=eventVoteSummary(id);
 for(const row of dialog.querySelectorAll('[data-excursion-row]')){
  const v=selected.find(r=>r.member_id===row.dataset.excursionRow),label=row.querySelector('.excursion-vote-label');
  if(label){label.setAttribute('aria-label',voteStatusLabel(v?.status));label.innerHTML=voteStatusHTML(v?.status);let stamp=row.querySelector('.vote-stamp');if(v?.updated_at||v?.admin_cast||v?.admin_locked){if(!stamp){stamp=document.createElement('small');stamp.className='vote-stamp';label.parentElement.appendChild(stamp);}stamp.textContent=voteStampText(v.updated_at,!!(v.admin_cast||v.admin_locked));}else stamp?.remove();let note=row.querySelector('.vote-note');if(v?.status==='yes'&&v.note){if(!note){note=document.createElement('small');note.className='vote-note';label.parentElement.appendChild(note);}note.textContent='📝 '+v.note;label.parentElement.appendChild(note);}else note?.remove();}
  for(const button of row.querySelectorAll('[data-action="excursion-admin-vote"]')){
   const chosen=v?button.dataset.status===v.status:button.dataset.status==='clear';
   button.classList.toggle('is-selected',chosen);button.setAttribute('aria-pressed',String(chosen));
  }
 }
}
async function adminExcursionVote(excursionId,memberId,status){
 if(!cloudReady||!cloudClient||!cloudUser)return alert('Bitte zuerst als Administrator mit der Cloud verbinden.');
 if(excursionVoteWarning)return alert('Eventsabstimmungen sind nicht verfügbar: '+excursionVoteWarning);
 if(!['yes','no','unsure','clear'].includes(status)||!member(memberId)||!(data.excursions||[]).some(x=>x.id===excursionId))return;
 const dialog=adminEditorRoot(),buttons=[...(dialog?.querySelectorAll('[data-action="excursion-admin-vote"]')||[])];
 buttons.forEach(b=>b.disabled=true);
 try{
  const {error}=await cloudClient.rpc('fantastix_excursion_admin_vote',{p_excursion_id:excursionId,p_member_id:memberId,p_status:status});
  if(error)throw error;
  await reloadExcursionVotes();updateExcursionVoteControls(excursionId);
 }catch(e){alert('Eventszusage konnte nicht gespeichert werden: '+(e.message||String(e))+'\nBitte Supabase-SQL-Update 09 prüfen.');}
 finally{buttons.forEach(b=>b.disabled=!cloudReady||!!excursionVoteWarning);}
}
function saveExcursion(fd){
 const id=String(fd.get('id')||''),title=String(fd.get('title')||'').trim(),date=String(fd.get('date')||''),endDate=String(fd.get('endDate')||''),time=String(fd.get('time')||''),location=String(fd.get('location')||'').trim(),notes=String(fd.get('notes')||'').trim(),organizerOther=String(fd.get('organizerOther')||'').trim(),deadlineInput=String(fd.get('voteDeadlineAt')||''),voteDeadlineAt=eventDeadlineISO(deadlineInput);
 if(!title||title.length>120||location.length>180||notes.length>2000||organizerOther.length>200)return alert('Bitte gültige Eventsdaten eintragen.');
 if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))return alert('Ungültiges Startdatum.');
 if(endDate&&(!date||!/^\d{4}-\d{2}-\d{2}$/.test(endDate)||endDate<date))return alert('Enddatum muss am oder nach dem Startdatum liegen.');
 if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return alert('Ungültige Uhrzeit.');
 if(deadlineInput&&!voteDeadlineAt)return alert('Ungültige Abstimmfrist oder Uhrzeit in der Zeitumstellung.');
 if(voteDeadlineAt&&(!date||Date.parse(voteDeadlineAt)>eventEndDeadline({date,endDate})))return alert('Die Abstimmfrist muss spätestens am letzten Eventtag um 23:59 Uhr liegen.');
 const ids=[...new Set(fd.getAll('organizerIds').map(String))];if(ids.some(n=>!member(n)))return alert('Ein Organisator ist nicht mehr vorhanden.');
 const stored=id?(data.excursions||[]).find(x=>x.id===id):null;
 if(id&&!stored)return alert('Event nicht gefunden.');
 const x={id:id||uid(),title,date,endDate,time,location,notes,organizerIds:ids,organizerOther,completed:fd.has('completed'),voteDeadlineAt,createdAt:stored?.createdAt||new Date().toISOString()};
 if(stored)Object.assign(stored,x);else data.excursions.push(x);
 closeModal();persist();
}
function rankingHTML(){const current=Number(yearOf(today()));const years=[...new Set([...Array.from({length:Math.max(1,current-2026+1)},(_,i)=>String(2026+i)),...data.meetings.map(m=>yearOf(m.date))])].filter(y=>/^\d{4}$/.test(y)).sort().reverse();const isAll=rankYear==='all',isWinners=rankYear==='winners';const rows=rankRows(isAll?null:rankYear);return `${pageHead('','Ranglisten','')}<div class="card"><div class="ranking-filters" role="group" aria-label="Rangliste auswählen">${[['all','Ewige Rangliste'],['winners','Jahres-Sieger'],...years.map(y=>[y,y])].map(([value,label])=>`<button type="button" class="ranking-filter ${rankYear===value?'is-active':''}" data-action="rank-year" data-year="${value}" aria-pressed="${rankYear===value}">${label}</button>`).join('')}</div>${isWinners?`<div class="separator"></div>${annualWinnersHTML()}`:rows.length?`<div class="tablewrap"><table class="table"><thead><tr><th>Platz</th><th>Mitglied</th><th>Teilnahmen</th></tr></thead><tbody>${rows.map((m,i)=>`<tr><td><strong>${i<3?['🥇','🥈','🥉'][i]:i+1+'.'}</strong></td><td><div class="ranking-member">${memberAvatar(m.id,initials(m.name))}<span class="ranking-member-name">${memberNo(m)!==null?`<span class="muted">Nr. ${memberNo(m)}</span> · `:''}${esc(m.name)}${m.active===false?' <span class="chip gray">Archiv</span>':''}</span></div></td><td><strong>${m.count}</strong></td></tr>`).join('')}</tbody></table></div>`:empty('🏆','Noch keine Mitglieder')}</div>`;}
function finesHTML(){
 const fines=[...data.fines].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const total=fines.reduce((s,f)=>s+n(f.amountCents),0),paid=data.payments.reduce((s,p)=>s+n(p.amountCents),0);
 const c=cash(),entries=cashHistory().slice(0,cashbookListLimit),next=dueMonthlyPosts();
 const monthly=`<section class="card"><div class="row"><div><h2>Monatsbeitrag</h2><p class="hint">Beitragshöhe, Buchungstag und Startmonat verwalten.</p></div><button type="button" class="smallbtn" data-action="cash-settings">Einstellungen</button></div></section>`;
 return `${pageHead('','Kassa','')}
 <div class="cash-hero"><span>Aktueller Kontostand</span><div class="cash-balance">${money(accountBalance())}</div><div class="cash-hero-actions"><button class="button" data-action="cash-balance">Kontostand ändern</button><button class="ghost" data-action="cash-expense">− Ausgabe</button></div></div>
 <div class="metric-grid cash-metrics-grid"><div class="metric"><small>Strafen gesamt</small><div class="value">${money(total)}</div></div><div class="metric fine-paid-total"><small>Strafen bezahlt</small><div class="value">${money(paid)}</div></div><div class="metric fine-open-total"><small>Strafen offen</small><div class="value" style="color:#b42336!important">${money(total-paid)}</div></div></div>

 <section class="card"><div class="row"><h2>Kassenbuch</h2><button class="smallbtn" data-action="cash-expense">+ Ausgabe</button></div>
 ${entries.length?`<div class="list">${entries.map(t=>`<div class="item"><div class="details"><strong>${t.type==='monthly'?'Monatsbeiträge '+esc(t.month):t.type==='expense'?'Ausgabe':t.type==='adjustment'?'Kontostand angepasst':'Strafe bezahlt'}</strong><small>${fineListDate(t.date)} · ${esc(t.note||'')}${t.type==='monthly'?` · ${t.memberCount} × ${money(t.perMemberCents)}`:''}</small></div><div class="right"><strong class="cash-amount ${t.amountCents<0?'negative':'positive'}">${t.amountCents>0?'+':''}${money(t.amountCents)}</strong>${t.type==='expense'||t.type==='adjustment'?`<div><button class="smallbtn" data-action="cash-reverse" data-id="${t.id}">Stornieren</button></div>`:''}</div></div>`).join('')}</div>${cashHistory().length>cashbookListLimit?'<button type="button" class="ghost" data-cash-more>Mehr laden</button>':''}`:empty('📒','Noch keine Buchungen')}</section>
 <button type="button" class="button fine-create-button" data-action="fine-new">+ Strafe erfassen</button>
 <div class="card"><h2>Offene Strafen pro Mitglied</h2>${data.members.length?`<div class="list fine-member-balances">${[...data.members].sort((a,b)=>{const aa=data.fines.filter(f=>f.memberId===a.id).reduce((s,f)=>s+fineOpen(f),0),bb=data.fines.filter(f=>f.memberId===b.id).reduce((s,f)=>s+fineOpen(f),0);return bb-aa||byName(a,b)}).map(m=>{const mf=fines.filter(f=>f.memberId===m.id),open=mf.reduce((s,f)=>s+fineOpen(f),0);return `<div class="item"><div class="avatar">${esc(initials(m.name))}</div><div class="details"><strong>${esc(m.name)}</strong><small>${mf.length} Strafen</small></div><span class="number ${open?'':'muted'}">${money(open)}</span></div>`}).join('')}</div>`:empty('💶','Noch keine Mitglieder')}</div>
 <section class="card"><h2>Einzelne Strafen</h2>${filteredFineListHTML(fines,true)}</section>${transferAccountHTML()}
${monthly}`;
}
function cashBalanceForm(){modal('Kontostand ändern',`<form data-form="cash-balance"><p class="hint">Der neue Betrag wird als Korrekturbuchung erfasst.</p><div class="field"><label>Neuer Kontostand (€)</label><input name="balance" inputmode="decimal" type="text" value="${euroInput(accountBalance())}" required></div><div class="field"><label>Notiz</label><input name="note" maxlength="180" placeholder="Optional"></div>${footer('Kontostand speichern')}</form>`);}
function cashExpenseForm(){modal('Ausgabe buchen',`<form data-form="cash-expense"><div class="field"><label>Betrag (€)</label><input name="amount" inputmode="decimal" type="text" placeholder="z. B. 25,00" required></div><div class="field"><label>Verwendungszweck</label><input name="note" maxlength="180" placeholder="z. B. Stammtisch-Abend" required></div>${footer('Ausgabe buchen')}</form>`);}
function cashSettingsForm(){const c=cash();modal('Monatsbeitrag',`<form data-form="cash-settings"><div class="field"><label>Betrag pro aktivem Mitglied (€)</label><input name="amount" inputmode="decimal" type="text" value="${euroInput(c.monthlyAmountCents)}" required></div><div class="field"><label>Buchungstag im Monat (1–31)</label><input name="day" type="number" min="1" max="31" step="1" value="${c.monthlyDay||1}" required></div><div class="field"><label>Startmonat</label><input name="startMonth" type="month" value="${esc(c.monthlyStartMonth)}" required></div><p class="hint">In kürzeren Monaten wird am letzten Tag gebucht. Buchungen entstehen beim nächsten Öffnen nach dem Stichtag, höchstens einmal pro Monat.</p>${footer('Einstellungen speichern')}</form>`);}
function saveCashBalance(fd){const target=signedMoneyToCents(fd.get('balance'));if(!Number.isSafeInteger(target))return alert('Bitte einen gültigen Kontostand eingeben.');const delta=target-accountBalance();if(!delta){closeModal();return;}cash().transactions.push({id:uid(),type:'adjustment',date:today(),amountCents:delta,note:String(fd.get('note')||'').trim()||'Manuelle Kontostandkorrektur'});closeModal();persist();}
function saveCashExpense(fd){const amount=moneyToCents(fd.get('amount')),note=String(fd.get('note')||'').trim();if(!Number.isSafeInteger(amount)||amount<=0||!note)return alert('Betrag und Verwendungszweck eingeben.');cash().transactions.push({id:uid(),type:'expense',date:today(),amountCents:-amount,note});closeModal();persist();}
function saveCashSettings(fd){const amount=moneyToCents(fd.get('amount')),startMonth=String(fd.get('startMonth')||''),day=Number(fd.get('day'));if(!Number.isSafeInteger(amount)||amount<0||!monthOK(startMonth)||!Number.isInteger(day)||day<1||day>31)return alert('Gültigen Beitrag, Tag (1–31) und Startmonat eingeben.');const c=cash();c.monthlyAmountCents=amount;c.monthlyStartMonth=startMonth;c.monthlyDay=day;closeModal();persist();postMonthlyContributions();}
function settingsHTML(){
 const active=cloudReady&&cloudUser;
 const sync=active?`<span class="chip">Verbunden</span>`:cloudStatus==='error'?'<span class="chip red">Fehler</span>':'<span class="chip gray">Lokal</span>';
 return `<div class="admin-more">${pageHead('','Mehr','')}<div class="admin-more-version"><span>FantastiX</span><span class="version-tag">Version ${APP_VERSION}</span></div>
 <section class="card"><div class="row"><h2>Cloud & Benutzer</h2>${sync}</div><p class="hint" role="status">${esc(syncMessage)}</p><div class="stack"><button class="button" data-action="cloud-setup">${cloudUser?'Cloud & Freigaben':'Als Administrator anmelden'}</button>${active?'<button class="ghost" data-action="cloud-check">Jetzt synchronisieren</button>':''}<button class="ghost" data-action="reader-access">Benutzer verwalten & zuordnen</button><a href="./lesen.html" class="ghost">Leseransicht öffnen ↗</a></div></section>
 <section class="card"><h2>Abstimmungen & Nachrichten</h2><div class="stack"><button class="ghost" data-action="vote-settings">Abstimmungsfrist · ${voteDeadlineHours()} Stunden</button><button class="button" data-action="notice-new">+ Pop-up-Nachricht senden</button><button class="ghost" data-action="notice-manage">Nachrichten verwalten</button><button class="ghost" type="button" data-action="push-admin" ${active?'':'disabled'}>Testnachricht & Versandverlauf</button></div><details class="admin-more-help"><summary>Hinweise zu Mitteilungen</summary><p class="hint">Neue Nachrichten, veröffentlichte Stammtische und Events werden auch per Push angekündigt. Abstimmungserinnerung: ${voteReminderEnabled()?voteReminderHours()+' Stunden vor Fristende':'ausgeschaltet'}. Test und Versandverlauf beziehen sich auf Push-Mitteilungen.</p></details></section>
 <section class="card"><h2>Stammtisch-Bilder</h2><div class="stack"><button class="ghost" type="button" data-photo-manage ${active?'':'disabled'}>Bilder verwalten</button></div><details class="admin-more-help"><summary>Hinweis zur Bildverwaltung</summary><p class="hint">Hier kannst du die hochgeladenen Bilder ansehen und dauerhaft entfernen.</p></details></section>
 <section class="card"><h2>Sicherungen & Änderungsverlauf</h2><div class="stack"><button class="button" data-action="backup-list">Cloud-Backups & Wiederherstellung</button><button class="ghost" data-action="audit-list">Änderungsverlauf ansehen</button></div><details class="admin-more-details"><summary>Lokale Sicherungen & JSON-Dateien</summary><div class="stack"><button class="ghost" data-action="snapshot-list">Lokale Versionen</button><button class="ghost" data-action="share-json">Backup teilen</button><button class="ghost" data-action="export-json">JSON exportieren</button><label class="ghost">JSON sicher importieren<input id="backupFile" type="file" accept="application/json,.json" style="display:none"></label></div><p class="hint">Lokale Sicherungen liegen nur auf diesem Gerät. Cloud-Backups werden serverseitig gespeichert.</p></details>${snapshotError?`<div class="hint" role="alert">${esc(snapshotStatus)}</div>`:''}</section></div>`;
}

/* v3.12 – Sicherungen und Änderungsverlauf: serverseitige RLS/RPC-Rechte. */
const cloudSecurityReady=()=>!!(cloudClient&&cloudUser&&cloudReady&&navigator.onLine);
const fmtStamp=val=>new Date(val).toLocaleString('de-AT');
const auditAreaLabels={members:'Mitglied',meetings:'Stammtisch',attendance:'Teilnahme / Stimme',excursions:'Event',fines:'Strafe',payments:'Zahlung',cashbook_transaction:'Kassenbuchung',settings:'Einstellungen',birthday:'Geburtstag',event_vote:'Event-Zusage',user_link:'Benutzerzuordnung',announcement:'Nachricht',publication:'Leserfreigabe',backup:'Wiederherstellung'};
const auditActionLabels={created:'Angelegt',updated:'Geändert',deleted:'Gelöscht',restored:'Wiederhergestellt',published:'Veröffentlicht'};
async function openAudit(){
 if(!cloudSecurityReady())return alert('Bitte mit Supabase als Admin verbinden.');
 try{
  const {data:rows,error}=await cloudClient.from('fantastix_audit_log').select('id,at,actor,area,record_id,action,previous_value,current_value').order('id',{ascending:false}).limit(100);
  if(error)throw error;
  auditEntries=rows||[];
  const actors=Object.fromEntries(readerProfiles.map(p=>[p.user_id,p.username||p.email||'Admin']));
  modal('Änderungsverlauf',`<p class="hint">Die letzten 100 serverseitig erfassten Änderungen. Erfassung beginnt mit Installation von Version 3.12.</p>
  ${auditEntries.length?auditEntries.map(e=>`<div class="item"><div class="details"><strong>${esc(auditAreaLabels[e.area]||e.area)} · ${esc(auditActionLabels[e.action]||e.action)}</strong><small>${esc(fmtStamp(e.at))} · ${esc(actors[e.actor]||(e.actor?'Mitglied':'System'))}</small><small>${esc(e.record_id||'')}</small></div><button class="smallbtn" data-action="audit-detail" data-id="${e.id}">Details</button></div>`).join(''):'<p class="muted">Noch keine protokollierten Änderungen.</p>'}
  <div class="foot"><button class="ghost" data-action="close">Schließen</button></div>`);
 }catch(e){alert('Änderungsverlauf nicht verfügbar: '+e.message+' · SQL 13 prüfen.');}
}
let auditEntries=[];
function auditDetail(id){const x=auditEntries.find(e=>String(e.id)===String(id));if(!x)return;
 const actors=Object.fromEntries(readerProfiles.map(p=>[p.user_id,p.username||p.email||'Admin']));
 const format=obj=>obj===null?'–':JSON.stringify(obj,null,2);
 modal('Änderung im Detail',`<p class="hint">${esc(fmtStamp(x.at))} · ${esc(actors[x.actor]||(x.actor?'Mitglied':'System'))}<br>${esc(auditAreaLabels[x.area]||x.area)}: ${esc(x.record_id||'')}</p><h3>Vorher</h3><pre class="audit-json">${esc(format(x.previous_value))}</pre><h3>Nachher</h3><pre class="audit-json">${esc(format(x.current_value))}</pre><div class="foot"><button class="ghost" data-action="audit-list">Zurück zur Übersicht</button></div>`);
}
let backupEntries=[];
async function openBackups(){
 if(!cloudSecurityReady())return alert('Bitte als Administrator online mit Supabase verbinden.');
 try{
  const {data:rows,error}=await cloudClient.rpc('fantastix_backup_list');if(error)throw error;
  backupEntries=rows||[];
  modal('Cloud-Backups',`<div class="notice">Wöchentliche serverseitige Sicherung (Montag 03:00 UTC), 16 Wochen werden aufbewahrt. Vor jeder Rücksicherung bleibt zusätzlich der aktuelle Datenstand erhalten.</div><p class="hint">Die Sicherung umfasst Verwaltung, Event-Zusagen und Geburtstage. Konten, Login-Passwörter, Push-Abos und Profilbilder werden bei der Wiederherstellung nicht überschrieben. Leserfreigabe bleibt danach AUS.</p><div class="stack"><button class="button" data-action="backup-create">Jetzt Cloud-Sicherung erstellen</button></div>
  ${backupEntries.length?backupEntries.map(b=>`<div class="item"><div class="details"><strong>${esc(fmtStamp(b.created_at))}</strong><small>${esc({weekly:'Automatisch · Woche',manual:'Manuell',pre_restore:'Vor Wiederherstellung'}[b.kind]||b.kind)} · Revision ${esc(b.revision)} · ${Math.ceil(b.bytes/1024)} KB</small></div><div class="right"><button class="smallbtn" data-action="backup-export" data-id="${b.id}">JSON</button><button class="smallbtn" data-action="backup-restore" data-id="${b.id}">Wiederherstellen</button></div></div>`).join(''):'<p class="hint">Noch keine Cloud-Sicherung. Erstelle zuerst eine manuelle Sicherung oder aktiviere den Wochenjob (SQL 14).</p>'}
  <div class="foot"><button class="ghost" data-action="close">Schließen</button></div>`);
 }catch(e){alert('Cloud-Sicherungen nicht verfügbar: '+e.message+' · SQL 13 prüfen.');}
}
async function createCloudBackup(){
 if(!cloudSecurityReady())return alert('Cloud nicht verbunden.');
 try{if(cloudDirty)throw Error('Zuerst lokale Änderungen synchronisieren.');
  const {error}=await cloudClient.rpc('fantastix_backup_create');if(error)throw error;
  await openBackups();alert('Cloud-Sicherung erstellt.');
 }catch(e){alert('Sicherung fehlgeschlagen: '+e.message);}
}
async function exportCloudBackup(id){
 if(!cloudSecurityReady())return;
 try{const {data:payload,error}=await cloudClient.rpc('fantastix_backup_export',{p_id:Number(id)});if(error)throw error;
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='FantastiX_Cloud_Backup_'+id+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
 }catch(e){alert('Sicherung konnte nicht exportiert werden: '+e.message);}
}
async function restoreCloudBackup(id){
 if(!cloudSecurityReady())return alert('Cloud nicht verbunden.');
 if(cloudDirty)return alert('Es liegen ungespeicherte lokale Änderungen vor. Zuerst synchronisieren oder JSON exportieren.');
 const item=backupEntries.find(b=>String(b.id)===String(id));if(!item)return alert('Bitte Sicherungsliste neu laden.');
 let preview;
 try{
  const {data:payload,error}=await cloudClient.rpc('fantastix_backup_export',{p_id:Number(id)});
  if(error)throw error;
  preview=validateBackup(payload.private);
 }catch(e){return alert('Sicherung konnte nicht geprüft werden: '+e.message);}
 if(!confirm('Sicherung vom '+fmtStamp(item.created_at)+'\n'+preview.members.length+' Mitglieder · '+preview.meetings.length+' Stammtische · '+preview.excursions.length+' Events · '+preview.fines.length+' Strafen\n\nAlle zentralen Daten auf diesen Stand zurücksetzen? Eine Vorher-Sicherung wird erstellt. Leserfreigabe wird deaktiviert.'))return;
 const confirmation=prompt('Zum Bestätigen genau WIEDERHERSTELLEN eintippen:');if(confirmation!=='WIEDERHERSTELLEN')return;
 try{
  const remote=await readRemote();if(Number(remote.revision)!==Number(cloudRevision))throw Error('Inzwischen andere Cloud-Revision. Bitte zuerst synchronisieren.');
  const {error}=await cloudClient.rpc('fantastix_backup_restore',{p_backup_id:Number(id),p_expected_revision:Number(remote.revision),p_confirmation:confirmation});if(error)throw error;
  const restored=await readRemote();adoptCloud(restored);publicPublished=false;
  const opts=publicSettings();opts.auto=false;savePublicSettings(opts);
  await readPublication();await reloadExcursionVotes();await loadBirthdaysAdmin();
  closeModal();render();alert('Sicherung wiederhergestellt. Eine zusätzliche Vorher-Sicherung wurde angelegt. Leserfreigabe ist AUS: Daten zuerst prüfen und anschließend manuell veröffentlichen.');
 }catch(e){alert('Wiederherstellen fehlgeschlagen: '+e.message);}
}
async function loadBirthdaysAdmin(){
 if(!cloudClient||!cloudUser||!cloudReady)return;
 const {data:rows,error}=await cloudClient.from('fantastix_birthdays').select('member_id,month,day');if(error)throw error;
 birthdays=rows||[];if(page==='calendar')render();
}
function adminBirthdayHTML(id){
 const b=birthdays.find(b=>b.member_id===id),enabled=!!(cloudReady&&cloudUser);
 return `<div class="birthday-editor"><h3 class="member-section-title">${uiSymbol('calendar','▦')}Geburtstag</h3><p class="muted tiny">Tag und Monat, ohne Geburtsjahr. Zum Entfernen beide Felder leeren und das Mitglied speichern.</p>${enabled?'':'<p class="hint">Zum Ändern bitte zuerst mit der Cloud verbinden.</p>'}<div class="birthday-form"><div class="field"><label for="birthday-day">Tag</label><input id="birthday-day" name="birthdayDay" type="number" min="1" max="31" step="1" value="${b?.day||''}" ${enabled?'':'disabled'}></div><div class="field"><label for="birthday-month">Monat</label><select id="birthday-month" name="birthdayMonth" ${enabled?'':'disabled'}><option value="">Monat</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${b?.month===i+1?'selected':''}>${new Date(2000,i,1).toLocaleDateString('de-AT',{month:'long'})}</option>`).join('')}</select></div></div></div>`;
}
function modal(title,html){$('#dialog').setAttribute('aria-label',title);$('#dialog').classList.remove('fx-inbox-dialog','is-closing');$('#dialog').innerHTML=`<div class="modalbody"><div class="modalhead"><h2>${title}</h2><button type="button" class="close" data-action="close" aria-label="Schließen">×</button></div>${html}</div>`;$('#dialog').showModal();}
function adminEntryHTML(){return `<button type="button" class="smallbtn reader-entry-back" data-action="admin-entry-back">← Zurück</button>${pageHead('',adminEntry.kind==='member'?'Mitglied':esc(adminEntry.title),'')}<section class="card admin-entry" id="admin-entry">${adminEntry.html}</section>`;}
function adminEditorRoot(){return $('#admin-entry')||$('#dialog');}
function openAdminEntry(title,html,kind,id){
 const from=adminEntry?.from||page;
 adminEntry={title,html,kind,id:id||'',from,dirty:false};
 page=kind==='meeting'?'meetings':kind==='member'?'members':'excursions';render(true);
 window.scrollTo({top:0,behavior:'instant'});
}
function leaveAdminEntry(){
 if(!adminEntry)return true;
 if(adminEntry.dirty&&!confirm('Ungespeicherte Änderungen verwerfen und zurückgehen?'))return false;
 closeModal();window.scrollTo({top:0,behavior:'instant'});return true;
}
const footer = (label='Speichern')=>`<div class="foot"><button type="button" class="ghost" data-action="close">Abbrechen</button><button class="button" type="submit">${label}</button></div>`;
function memberForm(id){
 if(id&&!member(id))return;
 if(id)memberHistoryLimits.set(id,10);
 const m=member(id)||{id:'',name:'',memberNumber:null,historicalCount:0,historical2026Count:0,active:true};
 const nextNo=(()=>{let x=1;const used=new Set(data.members.map(memberNo).filter(Boolean));while(used.has(x))x++;return x})();
 const html=`${id?`<div class="member-detail">${memberProfileHeader(m,memberAvatar(m.id,initials(m.name)),memberNo(m),memberLastOnline(m.id))}<div id="member-activity">${memberActivityHTML(id)}</div><section class="member-editor"><h3 class="member-section-title">${uiSymbol('settings','⚙')}Mitglied bearbeiten</h3>`:''}<form data-form="member"><input type="hidden" name="id" value="${esc(m.id)}"><div class="field"><label for="mname">Name</label><input id="mname" name="name" value="${esc(m.name)}" maxlength="100" autocomplete="off" required></div><div class="field"><label for="mnumber">Mitgliedsnummer</label><input id="mnumber" name="memberNumber" type="number" min="1" step="1" value="${memberNo(m)??(id?'':nextNo)}" placeholder="z. B. 12"></div>${id?adminBirthdayHTML(id):''}<div class="field"><label class="member-active-option"><input type="checkbox" name="active" ${m.active!==false?'checked':''}>Bei Monatsbeiträgen und Rotation berücksichtigen</label></div>${footer()}${id?`<details class="member-danger"><summary>Mitglied entfernen</summary><div class="notice danger-note">Unwiderruflich: Das Mitglied wird aus Cloud, Ranglisten, Teilnahme- und Eventdaten sowie den zugehörigen finanziellen Einträgen entfernt. Die Kassa kann sich ändern. Gespeicherte Backups in Supabase werden bereinigt. Eigene externe Backups bleiben davon unberührt.</div><button type="button" class="danger-btn" style="width:100%;margin-top:12px" data-action="member-delete-confirm" data-id="${esc(m.id)}">Mitglied vollständig entfernen</button></details>`:''}</form>${id?'</section></div>':''}`;
 if(id)openAdminEntry(m.name,html,'member',id);else modal('Neues Mitglied',html);
}
function bulk2026Form(){const sorted=[...data.members].sort(byMemberNo);if(!sorted.length)return alert('Bitte zuerst Mitglieder anlegen.');modal('Teilnahmen 2026',`<form data-form="bulk-2026">${sorted.map(m=>`<div class="row field"><label style="flex:1;margin:0" for="baseline-${m.id}">${memberNo(m)!==null?'Nr. '+memberNo(m)+' · ':''}${esc(m.name)}</label><input id="baseline-${m.id}" name="baseline-${m.id}" type="number" min="0" step="1" value="${n(m.historical2026Count)}" required style="max-width:115px" aria-label="2026-Teilnahmen ${esc(m.name)}"></div>`).join('')}${footer('Speichern')}</form>`);}
function saveBulk2026(fd){const updates=[];for(const m of data.members){const x=Number(fd.get(`baseline-${m.id}`));if(!Number.isSafeInteger(x)||x<0)return alert(`Ungültiger 2026-Startwert für ${m.name}.`);if(x>n(m.historicalCount))return alert(`Der 2026-Startwert von ${m.name} darf nicht größer als der Gesamt-Startwert (${n(m.historicalCount)}) sein. Bitte zuerst das Mitglied bearbeiten.`);updates.push([m,x]);}for(const [m,x] of updates)m.historical2026Count=x;closeModal();persist();}
const reasonOptions=['Krankheit','Urlaub','Beruflich verhindert','Privater Termin','Unentschuldigt','Sonstiger Grund'];
function absenceFields(id,entry,linkedFine){const present=entry?.status==='absent';return `<div class="absence-extra ${present?'':'hidden'}" data-absence-for="${id}"><div class="field"><label>Abwesenheitsgrund (optional)</label><input name="reason-${id}" list="reasons-${id}" value="${esc(entry?.reason||'')}" maxlength="150" placeholder="Optional"><datalist id="reasons-${id}">${reasonOptions.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div><div class="field"><label>Bemerkung</label><input name="note-${id}" value="${esc(entry?.note||'')}" maxlength="300" placeholder="Optional"></div><div class="field"><label>Strafe in €</label><input name="fine-${id}" inputmode="decimal" type="text" value="${linkedFine?esc((linkedFine.amountCents/100).toFixed(2).replace('.',',')):''}" placeholder="z. B. 5,00"></div></div>`;}
function knownInns(){return [...new Set([...(data.knownInns||[]),...data.meetings.map(m=>m.location||'')].map(x=>String(x).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));}
function rememberInn(name){if(name)data.knownInns=[...new Set([...knownInns(),name])];}
function meetingForm(id){
 const m=data.meetings.find(x=>x.id===id)||{id:'',date:today(),location:'',notes:'',finalized:true,attendance:{},organizerId:null};
 const attendanceMembers=[...data.members].filter(person=>person.active!==false||Object.hasOwn(m.attendance||{},person.id)).sort(byMemberNo);
 const organizerMembers=[...data.members].filter(person=>person.active!==false||person.id===m.organizerId).sort(byMemberNo);
 const proposed=m.organizerId||(suggestedOrganizer(m.date,m.id)?.id||'');
 openAdminEntry(id?'Stammtisch bearbeiten':'Neuer Stammtisch',`<form data-form="meeting"><input type="hidden" name="id" value="${esc(m.id)}">
 <div class="field"><label>Datum</label><input type="date" name="date" value="${esc(m.date)}" required></div>
 <div class="field"><label>Uhrzeit</label><input type="time" name="time" value="${esc(m.time||'18:30')}" required></div>
 <div class="field"><label>Gasthaus</label><input name="location" list="known-inns" autocomplete="off" maxlength="120" value="${esc(m.location)}" placeholder="Gasthaus auswählen oder eingeben" style="width:100%"><datalist id="known-inns">${knownInns().map(name=>`<option value="${esc(name)}"></option>`).join('')}</datalist></div>
 <div class="field"><label>Organisator</label><select name="organizerId" data-organizer-auto="${id?'off':'on'}"><option value="">Nicht festgelegt</option>${organizerMembers.map(person=>`<option value="${person.id}" ${proposed===person.id?'selected':''}>${memberNo(person)!==null?'Nr. '+memberNo(person)+' · ':''}${esc(person.name)}</option>`).join('')}</select></div>
 <div class="field"><label>Notizen</label><textarea name="notes" maxlength="1000" placeholder="Optional">${esc(m.notes||'')}</textarea></div>
 <div class="field"><label style="display:flex;align-items:flex-start;gap:9px"><input type="checkbox" name="excludeFromRanking" ${m.rankExcluded===true?'checked':''}>Diesen Stammtisch nicht für die Rangliste werten</label><small class="hint">Teilnahmen und Anwesenheit bleiben gespeichert. Nur die Ranglistenwertung wird ausgeschlossen.</small></div>
 <h3>Anwesenheit</h3>
 ${attendanceMembers.length?attendanceMembers.map(person=>{const entry=m.attendance?.[person.id]||{};const linkedFine=data.fines.find(f=>f.meetingId===m.id&&f.memberId===person.id&&f.source==='absence');return `<div class="member-att excursion-vote-admin-row meeting-vote-admin-row"><div class="row"><div class="details"><strong>${memberNo(person)!==null?'Nr. '+memberNo(person)+' · ':''}${esc(person.name)}</strong><small class="meeting-vote-admin-label">${voteStatusHTML(entry.status)}</small>${voteStampHTML(entry.updatedAt,entry.source==='admin')}<small class="vote-note" data-meeting-member-note="${esc(person.id)}" ${['present','unsure'].includes(entry.status)&&entry.note?'':'hidden'}>${entry.note?'📝 '+esc(entry.note):''}</small></div><div class="seg excursion-admin-vote-buttons" role="group" aria-label="Stammtisch-Abstimmung für ${esc(person.name)}"><button type="button" class="excursion-admin-choice ${entry.status==='present'?'is-selected':''}" data-action="attend" data-id="${person.id}" data-status="present" aria-pressed="${entry.status==='present'}" aria-label="Dabei">${voteStatusIcon('present')}</button><button type="button" class="excursion-admin-choice ${entry.status==='unsure'?'is-selected':''}" data-action="attend" data-id="${person.id}" data-status="unsure" aria-pressed="${entry.status==='unsure'}" aria-label="Unsicher">${voteStatusIcon('unsure')}</button><button type="button" class="excursion-admin-choice ${entry.status==='absent'?'is-selected':''}" data-action="attend" data-id="${person.id}" data-status="absent" aria-pressed="${entry.status==='absent'}" aria-label="Nicht dabei">${voteStatusIcon('absent')}</button><button type="button" class="excursion-admin-choice ${!entry.status?'is-selected':''}" data-action="attend" data-id="${person.id}" data-status="clear" aria-pressed="${!entry.status}">Offen</button></div></div><input type="hidden" name="status-${person.id}" value="${esc(entry.status||'')}">${absenceFields(person.id,entry,linkedFine)}</div>`}).join(''):empty('👥','Noch keine Mitglieder')}
 ${id?'<small id="member-cloud-notes" class="muted tiny" role="status">Mitgliedernotizen werden geladen …</small>':''}
 ${footer(id?'Speichern':'Stammtisch speichern')}${id?`<div class="separator"></div><button type="button" class="danger-btn" data-action="meeting-delete" data-id="${m.id}">Stammtisch löschen</button>`:''}</form>`,'meeting',id);
 if(id)loadAdminMeetingNotes(id);
}
async function loadAdminMeetingNotes(id){
 const el=document.getElementById('member-cloud-notes'),root=adminEditorRoot();if(!el||!root)return;
 if(!cloudClient||!cloudUser){el.textContent='Mitgliedernotizen: Cloud-Anmeldung erforderlich.';return;}
 try{
  const {data:rows,error}=await cloudClient.from('fantastix_meeting_notes').select('member_id,note').eq('meeting_id',id);
  if(!el.isConnected||adminEntry?.id!==id)return;
  if(error)throw error;
  const notes=new Map((rows||[]).map(x=>[x.member_id,x.note]));
  for(const note of root.querySelectorAll('[data-meeting-member-note]')){
   const memberId=note.dataset.meetingMemberNote;
   const field=[...root.querySelectorAll('input[name]')].find(input=>input.name==='status-'+memberId);
   const fallback=data.meetings.find(x=>x.id===id)?.attendance?.[memberId]?.note||'';
   const text=notes.has(memberId)?notes.get(memberId):fallback;
   note.textContent=text?'📝 '+text:'';note.hidden=!['present','unsure'].includes(field?.value)||!text;
  }
  el.textContent='';el.hidden=true;
 }catch(error){if(el.isConnected)el.textContent='Mitgliedernotizen konnten nicht geladen werden.';}
}
function fineForm(){
 if(!data.members.length)return alert('Bitte lege zuerst ein Mitglied an.');
 modal('Strafe eintragen',`<form data-form="fine"><div class="field"><label>Mitglied</label><select name="memberId" required>${[...data.members].sort(byName).map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></div><div class="field"><label>Betrag (€)</label><input name="amount" type="text" inputmode="decimal" placeholder="5,00" required></div><div class="field"><label>Grund</label><input name="reason" maxlength="300" placeholder="z. B. Zu spät gekommen" required></div><p class="hint">Erfassungsdatum: ${fmtDate(today())} · wird beim Speichern automatisch gesetzt.</p>${footer('Strafe erfassen')}</form>`);
}
function payForm(id){
 const f=data.fines.find(x=>x.id===id);if(!f)return;const open=fineOpen(f);
 modal('Zahlung erfassen',`<div class="notice"><strong>${esc(member(f.memberId)?.name||'Mitglied')}</strong><br>${esc(f.reason)}<br>Offen: <strong>${money(open)}</strong></div><form data-form="payment"><input name="fineId" type="hidden" value="${f.id}"><p class="hint">Es wird der vollständige offene Betrag von <strong>${money(open)}</strong> verbucht.</p><div class="field"><label>Zahlungsart</label><select name="method"><option>Bar</option><option>Überweisung</option><option>Sonstiges</option></select></div><div class="field"><label>Notiz</label><input name="note" maxlength="200" placeholder="Optional"></div>${footer('Zahlung buchen')}</form>`);
}
function fineView(id){
 const f=data.fines.find(x=>x.id===id);if(!f)return;
 const payments=data.payments.filter(p=>p.fineId===id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 modal('Strafendetails',`<div class="stack"><div><label>Mitglied</label><strong>${esc(member(f.memberId)?.name||'Unbekannt')}</strong></div><div><label>Erfasst am</label><strong>${fmtDate(f.date)}</strong></div><div><label>Grund</label><strong>${esc(f.reason)}</strong></div><div class="row"><div><label>Gesamtbetrag</label><strong>${money(f.amountCents)}</strong></div><div class="right"><label>Offen</label><strong>${money(fineOpen(f))}</strong></div></div></div><div class="separator"></div><h3>Zahlungen</h3>${payments.length?payments.map(p=>`<div class="item"><div class="details"><strong>${money(p.amountCents)}</strong><small>${esc(p.method||'Bar')} ${p.note?`· ${esc(p.note)}`:''}</small></div><button class="smallbtn" data-action="payment-delete" data-id="${p.id}">Stornieren</button></div>`).join(''):empty('🧾','Noch keine Zahlung')}<div class="foot">${fineOpen(f)?`<button class="button" data-action="fine-pay" data-id="${f.id}">Zahlung erfassen</button>`:''}<button class="ghost" data-action="close">Schließen</button></div>${payments.length?'':'<div class="separator"></div><button class="danger-btn" data-action="fine-delete" data-id="'+f.id+'">Unbezahlte Strafe löschen</button>'}`);
}
function attStatus(id,status){const root=adminEditorRoot();const field=root.querySelector(`[name="status-${id}"]`);if(!field)return;if(adminEntry)adminEntry.dirty=true;field.value=status==='clear'||field.value===status?'':status;const parent=field.closest('.member-att');parent.querySelectorAll('[data-action="attend"]').forEach(b=>{const active=b.dataset.status==='clear'?!field.value:field.value===b.dataset.status;b.className=`excursion-admin-choice ${active?'is-selected':''}`;b.setAttribute('aria-pressed',String(active));});const label=parent.querySelector('.meeting-vote-admin-label');if(label)label.innerHTML=voteStatusHTML(field.value);parent.querySelector('.absence-extra').classList.toggle('hidden',field.value!=='absent');const note=parent.querySelector('[data-meeting-member-note]');if(note)note.hidden=!['present','unsure'].includes(field.value)||!note.textContent;}
async function saveMember(fd){
 const id=String(fd.get('id')||''),name=String(fd.get('name')||'').trim(),rawNo=String(fd.get('memberNumber')||'').trim(),number=rawNo===''?null:Number(rawNo);
 if(!name)return alert('Bitte einen Namen eingeben.');
 if(number!==null&&(!Number.isSafeInteger(number)||number<=0))return alert('Die Mitgliedsnummer muss eine positive ganze Zahl sein.');
 if(data.members.some(m=>m.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de')&&m.id!==id))return alert('Dieser Mitgliedsname ist bereits vorhanden.');
 if(number!==null&&data.members.some(m=>memberNo(m)===number&&m.id!==id))return alert(`Mitgliedsnummer ${number} ist bereits vergeben.`);
 let birthdayChange=null;
 if(id&&fd.has('birthdayDay')&&fd.has('birthdayMonth')){
  const dayText=String(fd.get('birthdayDay')||'').trim(),monthText=String(fd.get('birthdayMonth')||'').trim();
  const day=dayText===''?null:Number(dayText),month=monthText===''?null:Number(monthText);
  if((day!==null||month!==null)&&(!Number.isInteger(month)||!Number.isInteger(day)||month<1||month>12||day<1||day>new Date(2000,month,0).getDate()))return alert('Bitte einen gültigen Geburtstag wählen oder beide Felder leeren.');
  const old=birthdays.find(b=>b.member_id===id);
  if((old?.month??null)!==month||(old?.day??null)!==day)birthdayChange={month,day};
 }
 if(birthdayChange){
  if(!cloudReady||!cloudClient||!cloudUser)return alert('Zum Speichern des Geburtstags bitte mit der Cloud verbinden.');
  const button=adminEditorRoot()?.querySelector('form[data-form="member"] button[type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;
  try{
   const {month,day}=birthdayChange;
   const q=month===null?cloudClient.from('fantastix_birthdays').delete().eq('member_id',id):cloudClient.from('fantastix_birthdays').upsert({member_id:id,month,day},{onConflict:'member_id'});
   const {data:rows,error}=await q.select('member_id,month,day');if(error)throw error;
   if(!rows?.some(b=>b.member_id===id))throw Error('Geburtstag wurde nicht gespeichert. Bitte Berechtigung prüfen.');
   birthdays=birthdays.filter(b=>b.member_id!==id);if(month!==null)birthdays.push({member_id:id,month,day});
  }catch(e){alert('Mitglied nicht gespeichert: '+(e.message||String(e)));return;}finally{if(button?.isConnected)button.disabled=false;}
 }
 const previous=member(id)||{};
 const value={...previous,id:id||uid(),name,memberNumber:number,historicalCount:n(previous.historicalCount),historical2026Count:n(previous.historical2026Count),active:fd.has('active')};
 if(id)data.members=data.members.map(m=>m.id===id?value:m);else data.members.push(value);
 closeModal();persist();
}
function saveMeeting(fd){
 const id=String(fd.get('id')||''),date=String(fd.get('date')||''),location=String(fd.get('location')||'').trim(),notes=String(fd.get('notes')||'').trim(),organizerId=String(fd.get('organizerId')||'');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return alert('Bitte ein gültiges Datum auswählen.');
 if(organizerId&&!member(organizerId))return alert('Bitte einen gültigen Organisator auswählen.');
 const previousMeeting=data.meetings.find(t=>t.id===id);
 const members=[...data.members].filter(m=>m.active!==false||Object.hasOwn(previousMeeting?.attendance||{},m.id));
 const attendance={},fineChanges=[];
 for(const m of members){
   const status=String(fd.get(`status-${m.id}`)||'');
   if(status==='present'){
     const prev=previousMeeting?.attendance?.[m.id];
     const presentNote=['present','unsure'].includes(prev?.status)?String(prev.note||''):'';
     const changed=prev?.status!=='present'||String(prev.note||'')!==presentNote;
     attendance[m.id]=changed?{status:'present',note:presentNote,source:'admin',updatedAt:new Date().toISOString()}:prev;
   }
   if(status==='unsure'){const prev=previousMeeting?.attendance?.[m.id];attendance[m.id]=prev?.status==='unsure'?prev:{status:'unsure',note:['present','unsure'].includes(prev?.status)?String(prev.note||''):'',source:'admin',updatedAt:new Date().toISOString()};}
   if(status==='absent'){
     const reason=String(fd.get(`reason-${m.id}`)||'').trim(),note=String(fd.get(`note-${m.id}`)||'').trim();
     const prev=previousMeeting?.attendance?.[m.id];
     const changed=prev?.status!=='absent'||String(prev.reason||'')!==reason||String(prev.note||'')!==note;

     attendance[m.id]=changed?{status:'absent',reason,note,source:'admin',updatedAt:new Date().toISOString()}:prev;
     const rawFine=String(fd.get(`fine-${m.id}`)||'').trim(),amount=rawFine?moneyToCents(rawFine):0;
     if(!Number.isSafeInteger(amount)||amount<0)return alert(`Ungültiger Strafbetrag für ${m.name}.`);
     fineChanges.push({memberId:m.id,amount,reason});
   }
 }
 const mtId=id||uid();
 // When an absence is changed to present/undecided, remove its fine if unpaid.
 for(const existing of data.fines.filter(f=>f.meetingId===mtId&&f.source==='absence')){
   if(attendance[existing.memberId]?.status!=='absent'){
     if(finePaid(existing.id)>0)return alert('Die bezahlte Abwesenheitsstrafe muss zuerst storniert werden, bevor die Anwesenheit geändert wird.');
   }
 }
 for(const item of fineChanges){const existingFine=data.fines.find(f=>f.meetingId===mtId&&f.memberId===item.memberId&&f.source==='absence');if(existingFine&&item.amount<finePaid(existingFine.id))return alert(`Der Strafbetrag darf nicht unter den bereits bezahlten Betrag ${money(finePaid(existingFine.id))} gesenkt werden.`);}
 const time=String(fd.get('time')||'18:30');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return alert('Bitte eine gültige Uhrzeit auswählen.');
 rememberInn(location);
 const record={id:mtId,date,time,location,notes,organizerId:organizerId||null,finalized:true,attendance,rankExcluded:fd.get('excludeFromRanking')==='on',createdAt:previousMeeting?.createdAt||new Date().toISOString()};
 if(id)data.meetings=data.meetings.map(m=>m.id===id?record:m);else data.meetings.push(record);
 data.fines=data.fines.filter(f=>!(f.meetingId===mtId&&f.source==='absence'&&attendance[f.memberId]?.status!=='absent'));
 for(const item of fineChanges){const existingFine=data.fines.find(f=>f.meetingId===mtId&&f.memberId===item.memberId&&f.source==='absence');
   if(existingFine){if(item.amount>0){existingFine.amountCents=item.amount;existingFine.reason=`Abwesenheit: ${item.reason||'ohne Angabe'}`;}else if(!finePaid(existingFine.id)){data.fines=data.fines.filter(f=>f.id!==existingFine.id);}}
   else if(item.amount>0){data.fines.push({id:uid(),memberId:item.memberId,meetingId:mtId,source:'absence',date:today(),reason:`Abwesenheit: ${item.reason||'ohne Angabe'}`,amountCents:item.amount,createdBy:readerProfiles.find(p=>p.user_id===cloudUser?.id)?.member_id||null});}
 }
 closeModal();persist();
}
function saveFine(fd){
 const amount=moneyToCents(fd.get('amount')),memberId=String(fd.get('memberId')),reason=String(fd.get('reason')||'').trim();
 if(!member(memberId)||!reason||!Number.isSafeInteger(amount)||amount<=0)return alert('Bitte Mitglied, Grund und einen positiven Betrag eintragen.');
 data.fines.push({id:uid(),memberId,date:today(),reason,amountCents:amount,meetingId:null,source:'manual',createdBy:readerProfiles.find(p=>p.user_id===cloudUser?.id)?.member_id||null});
 closeModal();persist();
}
function savePayment(fd){
 const fine=data.fines.find(f=>f.id===fd.get('fineId'));if(!fine)return;
 const amount=fineOpen(fine);if(amount<=0)return alert('Diese Strafe ist bereits vollständig bezahlt.');
 const paidDate=today();data.payments.push({id:uid(),fineId:fine.id,date:paidDate,amountCents:amount,method:String(fd.get('method')||'Bar'),note:String(fd.get('note')||'').trim(),cashierId:readerProfiles.find(p=>p.user_id===cloudUser?.id)?.member_id||null});fine.paidDate=paidDate;
 closeModal();persist();
}
async function reloadReaderAdminData(){
 if(!cloudReady||!cloudUser||!cloudClient)return;
 const {data:rows,error}=await cloudClient.rpc('fantastix_admin_list_users');
 if(error)throw error;
 readerProfiles=rows||[];
}
async function permanentlyDeleteMember(id){
 const m=member(id);
 if(!m)return alert('Mitglied nicht gefunden.');
 if(!cloudSecurityReady()||cloudDirty)return alert('Bitte zuerst die Cloud vollständig synchronisieren. Die Löschung ist nur online als Admin möglich.');
 const number=memberNo(m);
 if(number===null)return alert('Für die endgültige Löschung muss das Mitglied eine gültige Mitgliedsnummer haben.');
 if(!confirm(`Mitglied Nr. ${number} · ${m.name} endgültig aus FantastiX entfernen?\n\nAnwesenheiten, Event-Zusagen, Strafen, Zahlungen und anteilige Monatsbuchungen werden bereinigt. Der Kontostand kann sich ändern. Auch vorhandene Supabase-Backups werden bereinigt. Externe JSON-Dateien können nicht automatisch gelöscht werden.\n\nDiese Aktion ist nicht rückgängig zu machen.`))return;
 const typed=prompt(`Zum Bestätigen bitte genau die Mitgliedsnummer ${number} eingeben:`);
 if(typed!==String(number))return alert('Abgebrochen. Mitgliedsnummer stimmt nicht überein.');
 const typedWord=prompt('Zum endgültigen Löschen das Wort LÖSCHEN eingeben:');
 if(typedWord!=='LÖSCHEN')return alert('Abgebrochen. Keine Daten gelöscht.');
 try{
  clearTimeout(syncTimer);
  const {data:result,error}=await cloudClient.rpc('fantastix_admin_delete_member',{
   p_member_id:m.id,p_member_number:number,p_expected_revision:cloudRevision,p_confirmation:'ENDGUELTIG LOESCHEN'
  });
  if(error)throw error;
  // Fotos werden über die Storage-API gelöscht, nicht durch SQL-Manipulation der Storage-Metadaten.
  const owners=Array.isArray(result?.photo_user_ids)?result.photo_user_ids:[];
  let photoError='';
  for(const ownerId of owners){
   const res=await cloudClient.storage.from('fantastix-avatars').remove([ownerId+'/avatar.jpg']);
   if(res.error)photoError+=' '+res.error.message;
  }
  // Bereits gespeicherte alte Stände auf diesem Gerät aus IndexedDB entfernen.
  try{await snapshotWriteQueue;await new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(SNAP_DB);req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Lokale Sicherungen sind gesperrt.'));});}
  catch(e){console.warn('Lokale Sicherung konnte nicht gelöscht werden:',e);}
  const remote=await readRemote();adoptCloud(remote);
  avatarUrls={};await loadMemberAvatars(true).catch(console.warn);
  await reloadReaderAdminData().catch(console.warn);
  // Öffentlichen Kassenstand und Monatsbuchungen aus den bereinigten Daten neu berechnen.
  let publicationError='';
  if(publicPublished){try{await publishPublic(false);}catch(e){publicationError=e.message||String(e);}}
  closeModal();page='members';render();
  alert('Mitglied Nr. '+number+' wurde aus dem aktuellen Cloud-Bestand entfernt.'+(photoError?'\nAchtung, Foto-Datei konnte nicht gelöscht werden:'+photoError:'')+(publicationError?'\nLeser-Kassenstand noch nicht neu veröffentlicht: '+publicationError:''));
 }catch(e){alert('Mitglied NICHT gelöscht oder Löschung nicht bestätigt: '+(e.message||String(e))+'\nBitte Cloud-Datenstand prüfen.');}
}

async function readerAccess(){
 if(!cloudReady){alert('Bitte zuerst als Administrator mit der Cloud verbinden.');return;}
 try{await reloadReaderAdminData();}
 catch(e){alert('Benutzer konnten nicht geladen werden: '+e.message);return;}
 const people=readerProfiles;
 modal('Benutzer und Mitglieder',`<p class="hint">Alle registrierten Konten, auch Administratoren. Pro Mitglied ist ein Konto möglich.</p><form data-form="reader-access">
 ${people.length?people.map(p=>`<div class="reader-admin-row"><div><strong>${esc(p.username||p.email||p.user_id)}</strong>${p.is_admin?'<span class="chip" style="margin-left:6px">Admin</span>':''}<small> ${p.member_id?'Verknüpft':'Noch nicht zugeordnet'}</small><label class="reader-admin-cashier"><input type="checkbox" name="cashier-${esc(p.user_id)}" ${p.is_cashier?'checked':''} ${p.is_admin?'disabled':''}> Kassier</label></div><select name="reader-${esc(p.user_id)}" aria-label="Zuordnung ${esc(p.username||p.email||p.user_id)}"><option value="">Nicht zugeordnet</option>${[...data.members].sort(byMemberNo).map(m=>`<option value="${esc(m.id)}" ${p.member_id===m.id?'selected':''}>${memberNo(m)!==null?'Nr. '+memberNo(m)+' · ':''}${esc(m.name)}</option>`).join('')}</select></div>`).join(''):'<div class="notice">Noch keine Konten registriert.</div>'}
 ${people.length?footer('Alle Zuordnungen speichern'):'<button class="ghost" type="button" data-action="close">Schließen</button>'}</form>`);
}
async function saveReaderAccess(fd){
 if(!cloudReady)return alert('Cloud-Verbindung erforderlich.');
 const selections=readerProfiles.map(p=>({user_id:p.user_id,member_id:String(fd.get('reader-'+p.user_id)||'')||null,is_cashier:!p.is_admin&&fd.has('cashier-'+p.user_id)}));
 const used=new Set();
 for(const r of selections){
   if(r.member_id&&!member(r.member_id))return alert('Unbekanntes Mitglied.');
   if(r.is_cashier&&!r.member_id)return alert('Ein Kassier muss zuerst einem Mitglied zugeordnet werden.');
   if(r.member_id&&used.has(r.member_id))return alert('Jedes Mitglied darf nur einem Konto zugeordnet sein.');
   if(r.member_id)used.add(r.member_id);
 }
 try{
   const {error}=await cloudClient.rpc('fantastix_admin_set_links',{p_links:selections});
   if(error)throw error;
   await reloadReaderAdminData();if(publicPublished)await publishPublic(false);closeModal();alert('Benutzerzuordnungen gespeichert.');
 }catch(e){alert('Zuordnung fehlgeschlagen: '+e.message+' (Bitte Liste neu laden.)');}
}
function voteSettingsForm(){modal('Abstimmungsfrist & Erinnerung',`<form data-form="vote-settings"><div class="field"><label for="vote-hours">Frist: Stunden vor Beginn des Stammtischs</label><input id="vote-hours" name="hours" type="number" min="0" max="720" step="1" value="${voteDeadlineHours()}" required></div><p class="hint">24 = ein Tag vorher · 0 = bis zum Beginn. Maßgeblich ist die Uhrzeit des Stammtischs (Wien).</p><div class="separator"></div><div class="field"><label style="display:flex;align-items:center;gap:9px"><input name="reminderEnabled" type="checkbox" ${voteReminderEnabled()?'checked':''}>Automatische Abstimmungserinnerung</label></div><div class="field"><label for="reminder-hours">Erinnerung: Stunden vor Ablauf der Frist</label><input id="reminder-hours" name="reminderHours" type="number" min="1" max="720" step="1" value="${voteReminderHours()}" required></div><p class="hint">Einmal pro Stammtisch an alle freigeschalteten aktiven Mitglieder, auch wenn sie schon abgestimmt haben. Push erhalten Geräte mit aktivierten Mitteilungen. Beispiel: Stammtisch Freitag 19 Uhr, Frist 24 Stunden, Erinnerung 24 Stunden → Erinnerung Mittwoch 19 Uhr.</p><div class="separator"></div><h3>Strafe bei fehlender Abstimmung</h3><div class="field"><label style="display:flex;align-items:center;gap:9px"><input name="noVoteFineEnabled" type="checkbox" ${noVoteFineEnabled()?'checked':''}>Automatisch eine Strafe anlegen, wenn ein Mitglied nicht rechtzeitig abstimmt</label></div><div class="field"><label for="no-vote-fine-amount">Strafbetrag (€)</label><input id="no-vote-fine-amount" name="noVoteFineAmount" type="text" inputmode="decimal" value="${(noVoteFineAmountCents()/100).toFixed(2).replace('.',',')}" required></div><p class="hint">Die Prüfung läuft serverseitig nach Fristende. Pro Stammtisch und Mitglied wird höchstens eine Strafe mit dem Grund „Nicht abgestimmt“ angelegt. Eine nachträgliche Fristverschiebung erzeugt keine zweite Strafe.</p>${footer('Einstellungen speichern')}</form>`);}
function saveVoteSettings(fd){
 const hours=Number(fd.get('hours')),reminderHours=Number(fd.get('reminderHours')),fineAmount=moneyToCents(fd.get('noVoteFineAmount')),fineEnabled=fd.has('noVoteFineEnabled');
 if(!Number.isInteger(hours)||hours<0||hours>720)return alert('Bitte 0 bis 720 Stunden für die Frist eingeben.');
 if(!Number.isInteger(reminderHours)||reminderHours<1||reminderHours>720)return alert('Bitte 1 bis 720 Stunden für die Erinnerung eingeben.');
 if(!Number.isSafeInteger(fineAmount)||fineAmount<=0||fineAmount>100000000000)return alert('Bitte einen gültigen positiven Strafbetrag eingeben.');
 const wasEnabled=noVoteFineEnabled();
 data.rsvpCutoffHours=hours;data.rsvpReminderHours=reminderHours;data.rsvpReminderEnabled=fd.has('reminderEnabled');
 data.noVoteFineEnabled=fineEnabled;data.noVoteFineAmountCents=fineAmount;
 if(fineEnabled&&(!wasEnabled||!data.noVoteFineStartAt))data.noVoteFineStartAt=new Date().toISOString();
 closeModal();persist();
}

async function noticesAdminList(){
 if(!cloudReady||!cloudClient||!cloudUser)throw Error('Zuerst als Administrator mit der Cloud anmelden.');
 const {data:rows,error}=await cloudClient.rpc('fantastix_admin_notice_list');
 if(error)throw error;
 return rows||[];
}
function newNoticeForm(){
 if(!cloudReady)return alert('Bitte zuerst Cloud verbinden.');
 modal('Pop-up-Nachricht',`<form data-form="notice-create"><div class="field"><label>Überschrift</label><input name="title" maxlength="100" required placeholder="z. B. Stammtisch-Info"></div><div class="field"><label>Nachricht an alle Mitglieder</label><textarea name="body" maxlength="2000" required rows="5" placeholder="Deine Nachricht …"></textarea></div><div class="field"><label>Gültig bis (optional)</label><input name="expiresAt" type="datetime-local"></div><p class="hint">Erscheint einmal als Pop-up und wird zusätzlich als Push-Mitteilung an Mitglieder mit aktivierten Mitteilungen verschickt.</p>${footer('Nachricht senden')}</form>`);
}
async function saveNotice(fd){
 if(!cloudReady)return alert('Cloud-Verbindung erforderlich.');
 const title=String(fd.get('title')||'').trim(),body=String(fd.get('body')||'').trim(),raw=String(fd.get('expiresAt')||'').trim();
 if(!title||title.length>100||!body||body.length>2000)return alert('Bitte Titel und Nachricht eintragen.');
 let expires=null;
 if(raw){const d=new Date(raw);if(!Number.isFinite(d.getTime())||d.getTime()<=Date.now())return alert('Das Ablaufdatum muss in der Zukunft liegen.');expires=d.toISOString();}
 try{
  const {error}=await cloudClient.rpc('fantastix_admin_notice_create',{p_title:title,p_message:body,p_expires_at:expires});
  if(error)throw error;closeModal();alert('Nachricht gesendet.');
 }catch(e){alert('Nachricht konnte nicht gesendet werden: '+(e.message||String(e)));}
}
async function manageNotices(){
 try{const rows=await noticesAdminList();
 modal('Nachrichten verwalten',`<div class="stack">${rows.length?rows.map(r=>`<div class="item"><div class="details"><strong>${esc(r.title)}</strong><small>${esc(r.message)}</small><small style="display:block">Von: ${esc(r.sender_name||'Administrator')}</small><small style="display:block">${new Date(r.created_at).toLocaleString('de-AT')} · ${r.is_active?'Aktiv':'Zurückgezogen'}</small></div>${r.is_active?`<button class="smallbtn" data-action="notice-revoke" data-id="${r.id}">Zurückziehen</button>`:''}</div>`).join(''):'<p class="muted">Noch keine Nachrichten.</p>'}</div>`);
 }catch(e){alert('Nachrichten konnten nicht geladen werden: '+(e.message||String(e)));}
}
async function revokeNotice(id){
 if(!confirm('Nachricht zurückziehen? Mitglieder sehen sie dann nicht mehr.'))return;
 const {error}=await cloudClient.rpc('fantastix_admin_notice_revoke',{p_id:Number(id)});
 if(error)return alert('Zurückziehen fehlgeschlagen: '+error.message);
 await manageNotices();
}
function closeModal(){if($('#dialog').open){if($('#dialog').classList.contains('fx-inbox-dialog'))window.FantastixUI.closeInbox($('#dialog'));else $('#dialog').close();return;}if(adminEntry){const from=adminEntry.from;adminEntry=null;page=from;render();}}
function download(content,name,mime){const blob=new Blob([content],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);}
function exportJSON(){download(JSON.stringify(data,null,2),`FantastiX_Backup_${today()}.json`,'application/json;charset=utf-8');}
async function shareJSON(){const filename=`FantastiX_Backup_${today()}.json`;const file=new File([JSON.stringify(data,null,2)],filename,{type:'application/json'});try{if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'FantastiX Datensicherung'});return;}exportJSON();alert('Dein Browser hat die Sicherung heruntergeladen. Bitte speichere sie über die Dateien-App manuell unter iCloud Drive.');}catch(e){if(e.name!=='AbortError')alert('Teilen fehlgeschlagen: '+(e.message||String(e)));}}
async function snapshotList(){try{await snapshotWriteQueue;const versions=await readSnapshots();if(!versions.length)return alert('Noch keine Sicherungsstände vorhanden. Speichere zuerst eine Änderung in der App.');modal('Lokale Sicherungsstände',`<div class="notice warning">Diese Versionen liegen nur im Browser. Bei einer Wiederherstellung wird der aktuelle Datenstand ersetzt. Exportiere zur Sicherheit vorher eine JSON-Datei.</div><div class="stack" style="margin-top:12px"><button class="ghost" data-action="export-json">↓ Aktuelle Daten sichern</button>${versions.map((v,i)=>`<button class="ghost" data-action="snapshot-restore" data-snapshot="${v.id}">${new Date(v.savedAt).toLocaleString('de-AT')} · ${v.data.members.length} Mitglieder · ${v.data.meetings.length} Stammtische</button>`).join('')}</div>`);}catch(e){alert('Sicherungsstände konnten nicht gelesen werden: '+(e.message||String(e)));}}
async function snapshotRestore(id){try{await snapshotWriteQueue;const versions=await readSnapshots();const v=versions.find(x=>x.id===Number(id));if(!v)return alert('Sicherungsstand nicht mehr vorhanden.');if(!confirm('Alle aktuellen Daten durch den Stand vom '+new Date(v.savedAt).toLocaleString('de-AT')+' ersetzen?'))return;await queueSnapshot(data);data=assertData(structuredClone(v.data));ensureCashbook(data);closeModal();persist();postMonthlyContributions();if(cloudUser&&cloudReady)queueSync();alert('Sicherungsstand lokal wiederhergestellt. Bitte Cloud-Konflikte ggf. prüfen.');}catch(e){alert('Wiederherstellen fehlgeschlagen: '+(e.message||String(e)));}}

/* FantastiX 3.5 – geschützte Administrator-Cloud mit expliziter öffentlicher Veröffentlichung */
const CLOUD_REV_KEY = 'fantastix.cloud.v35.revision';
const CLOUD_CONTEXT_KEY = 'fantastix.cloud.v35.context';
const CLOUD_DIRTY_KEY = 'fantastix.cloud.v35.dirty';
const CLOUD_BASELINE_MODIFIED_KEY = 'fantastix.cloud.v35.baseline-modified-at';
const PUBLIC_SETTINGS_KEY = 'fantastix.public.v35.settings';
let cloudRevision = null, cloudReady = false, cloudDirty = localStorage.getItem(CLOUD_DIRTY_KEY) === '1';
let cloudSaving = false, pendingRemote = null, publishing = false, publicPublished = false;
const getCloudConfig = () => {
 const cfg = window.FANTASTIX_CLOUD;
 if (!cfg || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(String(cfg.url||'').trim()) ||
     !/^sb_publishable_[\w-]{15,}$|^eyJ[A-Za-z0-9._-]{40,}$/.test(String(cfg.key||'').trim())) return null;
 return {url:cfg.url.trim().replace(/\/$/,''),key:cfg.key.trim()};
};
const publicSettings = () => {
 const defaults = {members:true, meetings:true, excursions:false, absences:false, fines:false, cash:false, auto:false};
 try {return {...defaults,...JSON.parse(localStorage.getItem(PUBLIC_SETTINGS_KEY)||'{}')};}
 catch{return defaults;}
};
const savePublicSettings = opts => localStorage.setItem(PUBLIC_SETTINGS_KEY,JSON.stringify(opts));
const activeCloudContext=()=>cloudUser&&getCloudConfig()?getCloudConfig().url+'|'+cloudUser.id:'';
const hasData = d => !!(d.members?.length||d.meetings?.length||d.excursions?.length||d.fines?.length||d.payments?.length||d.cashbook?.transactions?.length||d.cashbook?.openingBalanceCents);
function markCloudDirty(){cloudDirty=true;localStorage.setItem(CLOUD_DIRTY_KEY,'1');}
function markCloudClean(revision){cloudDirty=false;cloudRevision=revision;localStorage.setItem(CLOUD_DIRTY_KEY,'0');localStorage.setItem(CLOUD_REV_KEY,String(revision));localStorage.setItem(CLOUD_CONTEXT_KEY,activeCloudContext());localStorage.setItem(CLOUD_BASELINE_MODIFIED_KEY,String(data.modifiedAt||''));}
function hasUnpublishedLocalChanges(){const baseline=localStorage.getItem(CLOUD_BASELINE_MODIFIED_KEY);return baseline===null?cloudDirty:String(data.modifiedAt||'')!==baseline;}
function canAdoptRemoteWithoutConflict(){return !cloudDirty||!hasUnpublishedLocalChanges();}
function cloudForm(){
 const cfg=getCloudConfig();
 if(!cfg)return modal('Cloud einrichten',`<div class="notice warning">Trage deine Supabase-Projekt-URL und deinen Publishable Key in <strong>cloud-config.js</strong> ein und lade die Datei auf GitHub Pages hoch. Hinweise zur Einrichtung stehen in README.md.</div><button class="ghost" data-action="close">Schließen</button>`);
 if(!cloudUser)return modal('Administrator-Anmeldung',`<form data-form="cloud-auth"><div class="field"><label>E-Mail</label><input type="email" name="email" autocomplete="username" required></div><div class="field"><label>Passwort</label><input type="password" name="password" autocomplete="current-password" minlength="6" required></div>${footer('Anmelden')}</form>`);
 const opts=publicSettings();
 modal('Cloud & Freigaben',`<div class="notice ${cloudReady?'':'warning'}">${esc(syncMessage)}</div>
  <div class="stack" style="margin:14px 0"><button class="ghost" data-action="cloud-check">Jetzt synchronisieren</button>
   ${!cloudReady?`<button class="button" data-action="cloud-choose">Datenbestand auswählen</button>`:''}
   <button class="ghost" data-action="cloud-logout">Administrator abmelden</button></div>
  <div class="separator"></div><h3>Geschützte Leseransicht</h3>
  <p class="hint">Nur registrierte und von dir einem Mitglied zugeordnete Benutzer sehen die freigegebenen Daten.</p>
  <form data-form="public-settings">
   ${[['members','Mitglieder & Ranglisten'],['meetings','Stammtische & Anwesenheiten'],['excursions','Events & Zusagen (inkl. Mitgliedernamen)'],['absences','Abwesenheitsgründe & Notizen'],['fines','Strafen & Zahlungen'],['cash','Kontostand & Kassenbuch']].map(([k,label])=>`<div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" name="${k}" ${opts[k]?'checked':''}>${label}</label></div>`).join('')}
   <div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" name="auto" ${opts.auto?'checked':''}>Nach Änderungen automatisch neu veröffentlichen</label></div>
   <div class="notice warning">Strafen, Zahlungen und Abwesenheitsgründe enthalten möglicherweise sensible Angaben. Gib sie nur mit entsprechender Berechtigung frei.</div>
   <div class="stack" style="margin-top:13px"><button class="button" type="submit">Auswahl speichern & veröffentlichen</button><button class="ghost" type="button" data-action="cloud-unpublish">Öffentliche Ansicht abschalten</button></div>
  </form>
  <div class="separator"></div><a class="button" href="./lesen.html" target="_blank" rel="noopener">Leseransicht öffnen ↗</a>`);
}
async function initCloudClient(){
 const cfg=getCloudConfig();if(!cfg)throw Error('cloud-config.js muss zuerst mit Supabase-Projektdaten eingerichtet werden.');
 if(cloudClient)return cloudClient;
 const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.57.0');
 cloudClient=createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 return cloudClient;
}
async function readRemote(){
 if(!cloudClient)throw Error('Keine Cloud-Verbindung.');
 const {data:remote,error}=await cloudClient.from('fantastix_private').select('content,revision,updated_at').eq('id','main').maybeSingle();
 if(error)throw error;
 if(!remote)throw Error('Keine Administratorberechtigung oder die SQL-Einrichtung fehlt.');
 assertData(remote.content);return remote;
}
async function readPublication(){
 const {data:rec,error}=await cloudClient.from('fantastix_public').select('is_published,published_at').eq('id','main').maybeSingle();
 if(error)throw error;publicPublished=rec?.is_published===true;return publicPublished;
}
async function connectCloud(silent=true){
 if(cloudBusy)return;cloudBusy=true;
 try{
  await initCloudClient();
  const {data:auth,error}=await cloudClient.auth.getUser();if(error && !/Auth session missing/i.test(error.message))throw error;
  cloudUser=auth?.user||null;
  if(cloudUser)await syncCloud(true);
  else {cloudReady=false;cloudStatus='local';syncMessage='Nicht angemeldet';}
 }catch(e){cloudReady=false;cloudStatus='error';syncMessage=e.message||String(e);if(!silent)alert('Cloud: '+syncMessage);}
 finally{cloudBusy=false;render();}
}
async function cloudAuth(fd){
 try{
  await initCloudClient();
  const {error}=await cloudClient.auth.signInWithPassword({email:String(fd.get('email')||'').trim(),password:String(fd.get('password')||'')});
  if(error)throw error;
  const {data:verified,error:whoError}=await cloudClient.auth.getUser();if(whoError)throw whoError;
  cloudUser=verified.user;
  await readRemote(); // RLS überprüft die Administratorberechtigung serverseitig.
  closeModal();await syncCloud(true);render();
 }catch(e){cloudUser=null;cloudReady=false;cloudStatus='error';syncMessage=e.message||String(e);alert('Anmeldung abgelehnt: '+syncMessage);}
}
function adoptCloud(remote){
 const payload=assertData(structuredClone(remote.content));
 queueSnapshot(data);data=payload;ensureCashbook(data);
 localStorage.setItem(DATA_KEY,JSON.stringify(data));queueSnapshot(data);
 markCloudClean(remote.revision);cloudReady=true;cloudStatus='connected';syncMessage='Cloud-Daten geladen';render();
 postMonthlyContributions();
}
function cloudChooseModal(remote,reason){
 pendingRemote=remote;cloudReady=false;cloudStatus='warning';syncMessage='Datenbestand auswählen';
 modal('Datenstand auswählen',`<div class="notice warning">${esc(reason)} Behalte vorher eine JSON-Sicherung.</div>
 <div class="stack" style="margin-top:14px"><button class="ghost" data-action="export-json">JSON-Sicherung herunterladen</button>
 <button class="button" data-action="cloud-download">Cloud-Daten übernehmen</button>
 <button class="danger-btn" data-action="cloud-upload">Lokale Daten als neuen Cloud-Stand speichern</button></div>`);
}
async function syncCloud(silent=false){
 if(!cloudUser||!cloudClient||!navigator.onLine||cloudSaving)return;
 try{
  const remote=await readRemote();
  const previous=localStorage.getItem(CLOUD_CONTEXT_KEY)===activeCloudContext()?localStorage.getItem(CLOUD_REV_KEY):null;
  if(!cloudReady){
   if(previous!==null && Number(previous)===Number(remote.revision)){
    cloudRevision=remote.revision;cloudReady=true;cloudStatus='connected';syncMessage='Cloud verbunden';
    if(cloudDirty&&!hasUnpublishedLocalChanges())markCloudClean(remote.revision);
    else if(cloudDirty)queueSync();
   } else if(!hasData(data)){
    adoptCloud(remote);
   } else if(previous!==null && canAdoptRemoteWithoutConflict()){
    adoptCloud(remote);
   } else if(!hasData(remote.content) && !cloudDirty && previous!==null){
    cloudChooseModal(remote,'Die Cloud ist leer. Soll dein lokaler Datenstand hochgeladen werden?');
   } else {
    cloudChooseModal(remote,'Es liegen lokale Daten und ein Cloud-Datenbestand vor. Bitte wähle bewusst einen Stand aus.');
   }
  }else if(Number(remote.revision)!==Number(cloudRevision)){
   if(!canAdoptRemoteWithoutConflict())cloudChooseModal(remote,'Die Cloud wurde anderswo geändert und lokal liegen eigene, noch nicht synchronisierte Änderungen vor.');
   else adoptCloud(remote);
  }else if(cloudDirty){queueSync();}
  else{cloudStatus='connected';syncMessage='Synchronisiert';}
  await readPublication();
  if(cloudReady){fxLoadAlerts(true).catch(()=>{});try{await reloadReaderAdminData();}catch(e){console.warn('Benutzer konnten nicht geladen werden:',e);}try{await loadMemberAvatars();}catch(e){console.warn('Fotos derzeit nicht verfügbar:',e);}try{await loadBirthdaysAdmin();}catch(e){console.warn('Geburtstage derzeit nicht verfügbar:',e);}try{await reloadExcursionVotes();}catch(e){excursionVoteWarning='Eventszusagen derzeit nicht abrufbar: '+(e.message||String(e));console.warn(excursionVoteWarning);}}
 }catch(e){cloudStatus='error';syncMessage=e.message||String(e);if(!silent)alert('Cloud-Synchronisierung: '+syncMessage);}
 render();
}
async function cloudUpload(force=false){
 if(!cloudClient||!cloudUser||!navigator.onLine)throw Error('Keine Internetverbindung oder keine Administratoranmeldung.');
 if(cloudSaving)return;
 if(!cloudReady&&!force)throw Error('Bitte zuerst einen Datenbestand auswählen.');
 cloudSaving=true;
 try{
  let expected=cloudRevision;
  if(force){const r=await readRemote();expected=r.revision;}
  const snapshot=structuredClone(data);
  const {data:rows,error}=await cloudClient.from('fantastix_private')
   .update({content:snapshot,revision:expected+1,updated_at:new Date().toISOString()})
   .eq('id','main').eq('revision',expected).select('revision');
  if(error)throw error;
  if(!rows||rows.length!==1){const fresh=await readRemote();cloudChooseModal(fresh,'Ein anderer Cloud-Stand wurde inzwischen gespeichert.');throw Error('Cloud-Konflikt. Daten bitte bewusst abgleichen.');}
  cloudRevision=rows[0].revision;cloudReady=true;cloudStatus='connected';syncMessage='Gesichert · '+new Date().toLocaleTimeString('de-AT');
  const unchanged=data.modifiedAt===snapshot.modifiedAt && JSON.stringify(data)===JSON.stringify(snapshot);
  if(unchanged){markCloudClean(cloudRevision);if(publicSettings().auto && publicPublished)await publishPublic(false);}
  else{markCloudDirty();queueSync();}
  return true;
 }finally{cloudSaving=false;render();}
}
function queueSync(){
 if(!cloudUser||!cloudReady)return;
 clearTimeout(syncTimer);
 syncTimer=setTimeout(()=>cloudUpload().catch(e=>{cloudStatus='error';syncMessage=e.message||String(e);render();}),1100);
}
function publicSnapshot(opts){
 const allowMembers=Boolean(opts.members),allowMeetings=Boolean(opts.meetings),allowAbsences=Boolean(opts.absences&&opts.meetings),allowFines=Boolean(opts.fines),allowCash=Boolean(opts.cash);
 const members=(allowMembers||opts.excursions)?data.members.map(m=>({id:m.id,name:m.name,memberNumber:m.memberNumber??null,active:m.active!==false,...(allowMembers?{historicalCount:n(m.historicalCount),historical2026Count:n(m.historical2026Count)}:{})})):[];
 const meetings=allowMeetings?data.meetings.map(m=>({id:m.id,date:m.date,location:m.location||'',notes:allowAbsences?(m.notes||''):'',organizerId:m.organizerId||null,time:m.time||'18:30',attendance:Object.fromEntries(data.members.map(p=>[p.id,effectiveAttendance(m,p.id)]).filter(([,v])=>['present','absent','unsure'].includes(v?.status)).map(([id,v])=>[id,allowAbsences?{status:v.status,reason:v.reason||'',note:v.note||'',source:v.source||'admin'}:{status:v.status,note:['present','unsure'].includes(v.status)?v.note||'':'',source:v.source||'admin'}]))})):[];
 const fines=allowFines?data.fines.map(f=>({id:f.id,memberId:f.memberId,meetingId:f.meetingId||null,meetingDate:f.meetingId?(data.meetings||[]).find(m=>String(m.id)===String(f.meetingId))?.date||'':'',date:f.date||'',paidDate:finePaidDate(f),reason:(f.source==='absence'&&!allowAbsences?'Abwesenheitsstrafe':f.reason),amountCents:n(f.amountCents),source:f.source||'manual'})):[];
 const payments=allowFines?data.payments.map(p=>({id:p.id,fineId:p.fineId,date:finePaymentDate(p),amountCents:n(p.amountCents),method:p.method||'Bar'})):[];
 const cashbook=allowCash?{balanceCents:accountBalance(),monthlyAmountCents:cash().monthlyAmountCents,monthlyDay:cash().monthlyDay||1,monthlyStartMonth:cash().monthlyStartMonth,transactions:cashHistory().filter(t=>allowFines||t.type!=='payment').map(t=>({id:t.id,type:t.type,month:t.month||'',note:t.note||'',amountCents:t.amountCents,date:t.date||''}))}:null;
 const excursions=opts.excursions?(data.excursions||[]).map(x=>({id:x.id,title:x.title,date:x.date||'',endDate:x.endDate||'',time:x.time||'',location:x.location||'',notes:x.notes||'',organizerIds:(x.organizerIds||[]).filter(id=>!!member(id)),organizerOther:x.organizerOther||'',completed:x.completed===true,voteDeadlineAt:x.voteDeadlineAt||''})):[];
 const roles=readerProfiles.filter(p=>p.member_id).map(p=>({memberId:p.member_id,isAdmin:p.is_admin===true,isCashier:p.is_cashier===true}));
 const annualWinners=allowMembers?(data.annualWinners||[]).map(w=>({year:w.year,memberIds:w.memberIds.filter(id=>data.members.some(m=>m.id===id))})).filter(w=>w.memberIds.length):[];
 return {schemaVersion:4,rsvpCutoffHours:voteDeadlineHours(),publishedAt:new Date().toISOString(),sections:{members:allowMembers,meetings:allowMeetings,excursions:!!opts.excursions,absences:allowAbsences,fines:allowFines,cash:allowCash},members,meetings,excursions,fines,payments,cashbook,roles,annualWinners};
}
async function publishPublic(ask=true){
 if(publishing)return;
 if(!cloudReady||!cloudUser)throw Error('Zuerst als Administrator verbinden und synchronisieren.');
 const opts=publicSettings();
 if(!opts.members&&!opts.meetings&&!opts.excursions&&!opts.fines&&!opts.cash)throw Error('Bitte mindestens einen Bereich freigeben.');
 if(ask && !confirm('Diese Inhalte werden für registrierte, von dir verknüpfte Leser sichtbar. Bei sensiblen Angaben die Zustimmung beachten. Veröffentlichen?'))return;
 publishing=true;
 try{
  if(cloudDirty){await cloudUpload();if(cloudDirty)throw Error('Bitte zuerst den Cloud-Konflikt klären.');}
  const doc=publicSnapshot(opts);
  const {data:rows,error}=await cloudClient.from('fantastix_public')
   .update({content:doc,is_published:true,published_at:doc.publishedAt})
   .eq('id','main').select('is_published');
  if(error)throw error;
  if(!rows||rows.length!==1)throw Error('Keine Berechtigung zum Veröffentlichen.');
  publicPublished=true;syncMessage='Leseransicht aktualisiert';render();
 }finally{publishing=false;}
}
async function unpublishPublic(){
 if(!cloudReady)throw Error('Bitte Administrator anmelden.');
 if(!confirm('Leserfreigabe deaktivieren? Die bisherigen Daten bleiben privat gespeichert.'))return;
 const {data:rows,error}=await cloudClient.from('fantastix_public').update({is_published:false,published_at:null}).eq('id','main').select('is_published');
 if(error)throw error;if(!rows||rows.length!==1)throw Error('Keine Administratorberechtigung.');
 publicPublished=false;const opts=publicSettings();opts.auto=false;savePublicSettings(opts);syncMessage='Leseransicht deaktiviert';render();
}


/* Admin: eigener Gerätetest und geschützte Versandübersicht. */
let pushAdmin={userId:null,result:null,busy:false,error:'',notice:''},pushAdminSubscription=null,pushAdminTimer=null,pushAdminRun=0;
let adminPrefSync=null,adminPrefLastUser=null,adminPrefLastAt=0;
function adminPushStoredPreference(userId=cloudUser?.id){try{const value=localStorage.getItem('fantastix-admin-general-push:'+userId);return value===null?null:value==='enabled';}catch{return null;}}
function rememberAdminPushPreference(enabled,userId=cloudUser?.id){try{localStorage.setItem('fantastix-admin-general-push:'+userId,enabled?'enabled':'disabled');}catch{}}
async function syncAdminPushPreference(force=false){
 if(!cloudReady||!cloudUser||!cloudClient||!pushAdminSupported()||pushAdminPermission()!=='granted')return;
 if(adminPrefSync)return adminPrefSync;
 const uid=cloudUser.id,client=cloudClient;
 if(!force&&adminPrefLastUser===uid&&Date.now()-adminPrefLastAt<5*60000)return;
 adminPrefLastUser=uid;adminPrefLastAt=Date.now();
 const pending=(async()=>{try{const reg=await navigator.serviceWorker.getRegistration(new URL('./',location.href).href);const sub=await reg?.pushManager.getSubscription();if(!sub||cloudUser?.id!==uid||!cloudReady)return;
  const {data,error}=await client.rpc('fantastix_admin_push_preferences',{p_endpoint:sub.endpoint,p_general_push_enabled:adminPushStoredPreference(uid)});if(error)throw error;
  if(cloudUser?.id!==uid||!cloudReady)return;if(data?.registered)rememberAdminPushPreference(data.general_push_enabled,uid);
 }finally{if(adminPrefSync===pending)adminPrefSync=null;}})();adminPrefSync=pending;return pending;
}
async function saveAdminPushGeneralPreference(muted){
 if(!cloudReady||!cloudUser||pushAdmin.busy||!pushAdminSubscription||!pushAdmin.result?.device_registered)return;
 const uid=cloudUser.id,run=pushAdminRun;pushAdmin.busy=true;pushAdmin.error='';pushAdmin.notice='';paintPushAdmin();
 try{if(adminPrefSync)await adminPrefSync;if(!pushAdminCurrent(uid,run))return;const {data,error}=await cloudClient.rpc('fantastix_admin_push_preferences',{p_endpoint:pushAdminSubscription.endpoint,p_general_push_enabled:!muted});if(error)throw error;if(!pushAdminCurrent(uid,run))return;if(!data?.registered)throw Error('Dieses Geräteabo gehört nicht mehr zu deinem Admin-Konto. Bitte die Registrierung aktualisieren.');rememberAdminPushPreference(data.general_push_enabled,uid);adminPrefLastUser=uid;adminPrefLastAt=Date.now();pushAdmin.result.general_push_enabled=data.general_push_enabled;pushAdmin.notice=muted?'Alle Push-Mitteilungen außer dem Admin-Push-Test sind in dieser Admin-App deaktiviert. Die Mitglieder-App bleibt unabhängig.':'Push-Mitteilungen sind in dieser Admin-App wieder aktiviert. Es werden nur neue Nachrichten gesendet.';
 }catch(e){if(pushAdminCurrent(uid,run))pushAdmin.error='Push-Einstellung nicht gespeichert: '+(e.message||String(e));}
 finally{if(pushAdminCurrent(uid,run)){pushAdmin.busy=false;paintPushAdmin();}}
}

function pushAdminSupported(){return !!(window.isSecureContext&&'Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window&&window.FANTASTIX_PUSH_PUBLIC_KEY);}
function pushAdminUnavailableReason(){if(!window.isSecureContext)return 'Push benötigt einen sicheren HTTPS-Aufruf.';if(!window.FANTASTIX_PUSH_PUBLIC_KEY)return 'Der öffentliche Push-Schlüssel fehlt. Bitte die vorhandene push-config.js prüfen.';return 'Push ist hier nicht verfügbar. Auf dem iPhone: FantastiX in Safari zum Home-Bildschirm hinzufügen und die installierte App öffnen.';}
function pushAdminPermission(){return typeof Notification==='undefined'?'unsupported':Notification.permission;}
function pushAdminCurrent(userId,run){return cloudReady&&cloudUser?.id===userId&&pushAdmin.userId===userId&&pushAdminRun===run&&!!$('#push-admin-panel')&&$('#dialog').open;}
function stopPushAdmin(){if(pushAdminTimer!==null){clearInterval(pushAdminTimer);pushAdminTimer=null;}pushAdminRun++;pushAdminSubscription=null;pushAdmin={userId:null,result:null,busy:false,error:'',notice:''};}
function pushAdminDate(value){if(!value)return '–';const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('de-AT',{timeZone:'Europe/Vienna'}):'–';}
function pushAdminStateLabel(row){return ({pending:'Ausstehend',sending:'In Versand',sent:'Vom Push-Dienst angenommen',inactive:'Nicht mehr aktuell'})[row.state]||(row.state==='failed'?(row.retry_scheduled?'Fehler · weiterer Versuch geplant':'Fehlgeschlagen · keine weiteren Versuche'):'Unbekannter Status');}
function pushAdminHTML(){
 const result=pushAdmin.result,permission=pushAdminPermission(),supported=pushAdminSupported();
 const ready=!!(result?.device_registered&&pushAdminSubscription&&permission==='granted');
 const disabled=pushAdmin.busy?'disabled':'';
 const device=!supported?pushAdminUnavailableReason():permission==='denied'?'Mitteilungen sind blockiert. Bitte in den Browser- oder Geräteeinstellungen erlauben.':ready?'Dieses Gerät ist für dein Admin-Konto registriert.':permission==='granted'?'Mitteilungen sind erlaubt. Dieses Gerät bitte noch für dein Admin-Konto registrieren.':'Mitteilungen für dieses Gerät wurden noch nicht erlaubt.';
 return `<section class="push-admin-device"><h3>Test an dieses Gerät</h3><p>${esc(device)}</p><label class="admin-push-preference"><input type="checkbox" data-action="push-admin-general" ${result?.general_push_enabled===false?'checked':''} ${disabled||!ready?'disabled':''}><span>Push-Mitteilungen in dieser Admin-App deaktivieren (außer Admin-Push-Test)</span></label><p class="hint">Empfohlen bei zwei App-Symbolen: Alle Push-Mitteilungen kommen über die Mitglieder-App. Diese Admin-App empfängt nur noch den Admin-Push-Test. Die Glocke bleibt unverändert. Die Einstellung gilt nur für diese Installation und wird beim ersten Öffnen standardmäßig aktiviert.</p><div class="stack">${supported&&permission!=='denied'&&!ready?`<button class="ghost" type="button" data-action="push-admin-enable" ${disabled}>Dieses Gerät für Push aktivieren</button>`:''}<button class="button" type="button" data-action="push-admin-test" ${disabled||!ready?'disabled':''}>Testnachricht an dieses Gerät senden</button><button class="ghost" type="button" data-action="push-admin-refresh" ${disabled}>Versandstatus aktualisieren</button></div><p class="hint">Nur dieses Gerät erhält den Test. Versand beim nächsten regulären Lauf, normalerweise innerhalb von zwei Minuten. Zwischen Tests mindestens eine Minute warten.</p></section>
 ${pushAdmin.error?`<p class="notice danger-note" role="alert">${esc(pushAdmin.error)}</p>`:''}${pushAdmin.notice?`<p class="notice" role="status">${esc(pushAdmin.notice)}</p>`:''}
 ${pushAdmin.busy?'<p class="hint" role="status">Wird aktualisiert …</p>':''}
 ${result?`<section class="push-admin-overview"><h3>Push-Ereignisse der letzten ${Number(result.scope_days)||30} Tage</h3><p class="hint">Stammtisch-, Event-, Nachrichten-, Organisator-, Gasthaus-, Geburtstags-, Strafen-, Abstimmungserinnerungs- und Test-Pushs.</p><div class="push-admin-counts">${[['pending','Ausstehend'],['sending','In Versand'],['sent','Angenommen'],['failed','Fehler'],['inactive','Nicht mehr aktuell']].map(([key,label])=>`<div><strong>${n(result.counts?.[key])}</strong><span>${label}</span></div>`).join('')}</div><p class="hint">${n(result.registered_devices)} registrierte Geräte insgesamt · ${n(result.own_devices)} für dein Konto.<br>„Angenommen“ bestätigt die Annahme durch den Push-Dienst, nicht die Anzeige oder das Lesen am Gerät.</p><p class="hint">Letzter erfolgreicher Abruf der Warteschlange durch den Versandserver: ${result.last_server_poll?esc(pushAdminDate(result.last_server_poll)):'Noch kein Abruf seit Einrichtung.'}</p>${result.server_poll_stale?'<p class="notice warning" role="status">Seit mehr als sechs Minuten wurde kein erfolgreicher Abruf erfasst. Bitte den Zeitplan und die Logs der Versandfunktion prüfen.</p>':''}<p class="hint">Stand: ${esc(pushAdminDate(result.checked_at))}. Automatische Aktualisierung alle 10 Sekunden, solange dieses Fenster geöffnet ist.</p><h3>Letzte ${result.deliveries?.length||0} Zustellungen (maximal 100)</h3><div class="push-admin-list">${(result.deliveries||[]).map(row=>`<article class="push-admin-row"><div class="row"><strong>${esc(row.title)}</strong><span class="chip ${row.state==='failed'?'red':row.state==='sent'?'':'gray'}">${esc(pushAdminStateLabel(row))}</span></div><p>${esc(row.recipient)} · Gerät ${esc(row.device_id)}${row.kind==='admin_test'?' · Eigener Gerätetest':''}</p><small>Erstellt: ${esc(pushAdminDate(row.created_at))} · Versuche: ${n(row.attempts)}</small>${row.sent_at?`<small>Angenommen: ${esc(pushAdminDate(row.sent_at))}</small>`:''}${row.device_removed?'<small>Ungültiges Geräteabo wurde entfernt.</small>':''}${row.retry_scheduled?`<small>Nächster Versuch frühestens: ${esc(pushAdminDate(row.next_attempt_at))}</small>`:''}${row.last_error?`<p class="push-admin-error">${esc(row.last_error)}</p>`:''}</article>`).join('')||'<p class="muted">Noch keine Zustellungen im angezeigten Zeitraum.</p>'}</div></section>`:''}`;
}
function paintPushAdmin(){const panel=$('#push-admin-panel');if(!panel)return;const action=document.activeElement?.dataset?.action;panel.innerHTML=pushAdminHTML();if(action)panel.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});}
async function loadPushAdmin(preserveError=false){
 if(!cloudReady||!cloudUser||pushAdmin.busy||!$('#push-admin-panel'))return;
 const userId=cloudUser.id,run=pushAdminRun;pushAdmin.busy=true;paintPushAdmin();
 try{await syncAdminPushPreference();const {data:result,error}=await cloudClient.rpc('fantastix_admin_push_status',{p_endpoint:pushAdminSubscription?.endpoint||null});if(error)throw error;if(!result||!Array.isArray(result.deliveries))throw Error('Unbekannte Antwort des Versandstatus.');
  if(!pushAdminCurrent(userId,run))return;pushAdmin.result=result;if(!preserveError)pushAdmin.error='';
 }catch(e){if(pushAdminCurrent(userId,run))pushAdmin.error='Versandstatus konnte nicht geladen werden: '+(e.message||String(e))+' Falls die Einrichtung fehlt, bitte SQL 27 installieren.';}
 finally{if(pushAdminCurrent(userId,run)){pushAdmin.busy=false;paintPushAdmin();}}
}
async function openPushAdmin(){
 if(!cloudReady||!cloudUser||!cloudClient)return alert('Bitte zuerst als Administrator mit der Cloud verbinden und synchronisieren.');
 stopPushAdmin();const userId=cloudUser.id,run=pushAdminRun;pushAdmin.userId=userId;
 modal('Push-Test & Versandstatus','<div id="push-admin-panel"></div>');paintPushAdmin();
 if(pushAdminSupported()&&pushAdminPermission()==='granted'){
  try{const registration=await navigator.serviceWorker.getRegistration(new URL('./',location.href).href);const sub=await registration?.pushManager.getSubscription();if(!pushAdminCurrent(userId,run))return;pushAdminSubscription=sub||null;}
  catch{if(!pushAdminCurrent(userId,run))return;}
 }
 if(!pushAdminCurrent(userId,run))return;await loadPushAdmin();
 if(pushAdminCurrent(userId,run))pushAdminTimer=setInterval(()=>{if(!document.hidden)loadPushAdmin(true);},10000);
}
async function adminPushRegistration(){
 const registration=await navigator.serviceWorker.register(new URL('./service-worker.js',location.href).href,{scope:'./',updateViaCache:'none'});
 if(registration.active?.state==='activated')return registration;
 await new Promise((resolve,reject)=>{
  const worker=registration.installing||registration.waiting||registration.active;
  let settled=false;const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);worker?.removeEventListener('statechange',check);navigator.serviceWorker.removeEventListener('controllerchange',check);error?reject(error):resolve();};
  const check=()=>{if(registration.active?.state==='activated')finish();else if(worker?.state==='redundant')finish(Error('Der Service Worker konnte nicht aktiviert werden. Bitte die App aktualisieren.'));};
  const timer=setTimeout(()=>finish(Error('Der Service Worker wurde nicht rechtzeitig aktiv. Bitte die App neu öffnen.')),20000);
  worker?.addEventListener('statechange',check);navigator.serviceWorker.addEventListener('controllerchange',check);check();
 });return registration;
}
function adminPushKey(){const text=String(window.FANTASTIX_PUSH_PUBLIC_KEY||'');const raw=atob((text+'='.repeat((4-text.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));}
async function enableAdminPush(){
 if(!cloudReady||!cloudUser||pushAdmin.busy||!$('#push-admin-panel'))return;
 if(!pushAdminSupported())return;
 const userId=cloudUser.id,run=pushAdminRun;pushAdmin.busy=true;pushAdmin.error='';
 try{
  // Permission prompt stays in the user-click call stack (also required by iOS).
  const permission=await Notification.requestPermission();if(!pushAdminCurrent(userId,run))return;
  if(permission!=='granted')throw Error('Mitteilungen wurden nicht erlaubt. Bitte die Geräteeinstellungen prüfen.');
  paintPushAdmin();const reg=await adminPushRegistration();if(!pushAdminCurrent(userId,run))return;
  let sub=await reg.pushManager.getSubscription();const key=adminPushKey();
  if(sub?.options?.applicationServerKey){const current=new Uint8Array(sub.options.applicationServerKey);if(current.length!==key.length||current.some((v,i)=>v!==key[i])){await sub.unsubscribe();sub=null;}}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  if(!pushAdminCurrent(userId,run))return;
  const {error}=await cloudClient.rpc('fantastix_push_subscribe',{p_subscription:sub.toJSON()});if(error)throw error;
  if(!pushAdminCurrent(userId,run))return;pushAdminSubscription=sub;await syncAdminPushPreference(true);if(!pushAdminCurrent(userId,run))return;pushAdmin.notice='Dieses Gerät wurde für dein Admin-Konto registriert.';
 }catch(e){if(pushAdminCurrent(userId,run))pushAdmin.error='Push-Aktivierung fehlgeschlagen: '+(e.message||String(e));}
 finally{if(pushAdminCurrent(userId,run)){pushAdmin.busy=false;await loadPushAdmin(true);}}
}
async function sendAdminPushTest(){
 if(!cloudReady||!cloudUser||pushAdmin.busy||!$('#push-admin-panel'))return;
 if(!pushAdmin.result?.device_registered||!pushAdminSubscription||pushAdminPermission()!=='granted')return;
 const userId=cloudUser.id,run=pushAdminRun;pushAdmin.busy=true;pushAdmin.error='';pushAdmin.notice='';paintPushAdmin();
 try{const {error}=await cloudClient.rpc('fantastix_admin_push_test',{p_endpoint:pushAdminSubscription.endpoint});if(error)throw error;
  if(!pushAdminCurrent(userId,run))return;pushAdmin.notice='Testnachricht für dieses Gerät eingereiht. Bitte bis zum nächsten Versandlauf warten (normalerweise höchstens zwei Minuten).';
 }catch(e){if(pushAdminCurrent(userId,run))pushAdmin.error='Test konnte nicht eingereiht werden: '+(e.message||String(e));}
 finally{if(pushAdminCurrent(userId,run)){pushAdmin.busy=false;await loadPushAdmin(true);}}
}

/* Interaktionen */
document.addEventListener('click',async ev=>{
 const termFilter=ev.target.closest('[data-term-filter]');if(termFilter){if(termFilter.dataset.termFilter==='meeting')meetingListFilter=termFilter.dataset.filterValue;else excursionListFilter=termFilter.dataset.filterValue;render();return;}
 const fineStatus=ev.target.closest('[data-fine-status]');if(fineStatus){fineStatusFilter=fineStatus.dataset.fineStatus;fineListLimit=10;render();return;}
 if(ev.target.closest('[data-fines-more]')){fineListLimit+=10;render();return;}if(ev.target.closest('[data-cash-more]')){cashbookListLimit+=5;render();return;}const calendarNav=ev.target.closest('[data-calendar-move],[data-calendar-day],[data-calendar-today]');
 if(calendarNav){if(calendarNav.dataset.calendarMove){calendarMonth=window.FantastiXCalendar.move(calendarMonth,Number(calendarNav.dataset.calendarMove));calendarSelected=calendarMonth+'-01';}else if(calendarNav.hasAttribute('data-calendar-today')){calendarSelected=today();calendarMonth=calendarSelected.slice(0,7);}else{calendarSelected=calendarNav.dataset.calendarDay;calendarMonth=calendarSelected.slice(0,7);}render();return;}
 const el=ev.target.closest('[data-action],[data-page]');if(!el)return;
 const action=el.dataset.action,id=el.dataset.id;if(action==='fx-new-read'){fxReadNew(Number(id));return;}if(action==='fx-new-read-all'){fxReadNew();return;}if(el.dataset.page){if(!leaveAdminEntry())return;page=el.dataset.page;render();if(page==='members')loadOnlinePresenceAdmin().catch(console.warn);window.scrollTo({top:0,behavior:'instant'});return;}
 switch(action){case'copy-iban':await copyTransferIBAN(el);break;case'push-admin':await openPushAdmin();break;case'push-admin-refresh':await loadPushAdmin();break;case'push-admin-enable':await enableAdminPush();break;case'push-admin-test':await sendAdminPushTest();break;case'push-admin-general':await saveAdminPushGeneralPreference(el.checked);break;case'fx-inbox':await fxOpenInbox();break;case'fx-read':await fxMarkAlerts(Number(id));break;case'fx-new-read':await fxReadNew(Number(id));break;case'fx-read-all':await fxMarkAlerts(null);break;case'close':if($('#dialog').open)closeModal();else leaveAdminEntry();break;case'admin-entry-back':leaveAdminEntry();break;case'member-new':memberForm();break;case'member-edit':memberForm(id);break;case'member-history-more':loadMoreMemberHistory(id);break;case'member-delete-confirm':await permanentlyDeleteMember(id);break;case'bulk-2026':bulk2026Form();break;case'meeting-new':if(!data.members.filter(m=>m.active!==false).length){alert('Bitte zuerst ein aktives Mitglied anlegen.');memberForm();}else meetingForm();break;case'meeting-edit':meetingForm(id);break;case'excursion-new':excursionForm();break;case'excursion-edit':excursionForm(id);break;case'excursion-admin-vote':await adminExcursionVote(id,el.dataset.member,el.dataset.status);break;case'attend':attStatus(id,el.dataset.status);break;case'fine-new':fineForm();break;case'fine-pay':payForm(id);break;case'fine-view':fineView(id);break;case'cash-balance':cashBalanceForm();break;case'cash-expense':cashExpenseForm();break;case'cash-settings':cashSettingsForm();break;case'cash-reverse':{const tx=cash().transactions.find(t=>t.id===id);if(tx&&['expense','adjustment'].includes(tx.type)&&confirm('Diese Buchung stornieren?')){cash().transactions=cash().transactions.filter(t=>t.id!==id);persist();}break;}case'rank-year':rankYear=el.dataset.year;render();break;case'export-json':exportJSON();break;case'share-json':await shareJSON();break;case'snapshot-list':await snapshotList();break;case'snapshot-restore':await snapshotRestore(el.dataset.snapshot);break;
 case'excursion-delete':{const x=data.excursions.find(v=>v.id===id);if(x&&confirm('Event endgültig löschen? Bisherige Zusagen werden nicht mehr angezeigt.')){data.excursions=data.excursions.filter(v=>v.id!==id);closeModal();persist();}break;}
 case'meeting-delete':{const m=data.meetings.find(x=>x.id===id),linked=data.fines.filter(f=>f.meetingId===id);if(!m)break;if(linked.some(f=>finePaid(f.id)>0))return alert('Stammtisch mit bereits bezahlten Strafen kann nicht gelöscht werden.');if(confirm('Diesen Stammtisch und seine unbezahlten Abwesenheitsstrafen endgültig löschen?')){data.meetings=data.meetings.filter(x=>x.id!==id);data.fines=data.fines.filter(f=>f.meetingId!==id);closeModal();persist();
 if(!navigator.onLine||!cloudUser||!cloudReady)alert('Lokal gelöscht. Im Mitgliederportal verschwindet der Stammtisch, sobald dein Gerät wieder online ist und der neue Cloud-Stand synchronisiert wurde.');
 }break;}
 case'payment-delete':{const p=data.payments.find(x=>x.id===id);if(p&&confirm('Diese Zahlung stornieren? Der Betrag wird wieder offen.')){const fid=p.fineId;data.payments=data.payments.filter(x=>x.id!==id);const fine=data.fines.find(f=>f.id===fid);if(fine&&finePaid(fid)<n(fine.amountCents))fine.paidDate='';closeModal();persist();fineView(fid);}break;}
 case'fine-payment-reverse':{const f=data.fines.find(x=>x.id===id);if(f&&finePaid(f.id)>=n(f.amountCents)&&confirm('Die gesamte Bezahlung dieser Strafe stornieren? Die Strafe wird wieder offen.')){data.payments=data.payments.filter(p=>p.fineId!==id);f.paidDate='';closeModal();persist();}break;}
 case'fine-delete':{const f=data.fines.find(x=>x.id===id);if(f&&confirm(finePaid(f.id)>0?'Diese Strafe und alle zugehörigen Zahlungen endgültig löschen?':'Diese noch unbezahlte Strafe endgültig löschen?')){data.fines=data.fines.filter(x=>x.id!==id);data.payments=data.payments.filter(p=>p.fineId!==id);closeModal();persist();}break;}
 case'audit-list':await openAudit();break;case'audit-detail':auditDetail(id);break;case'backup-list':await openBackups();break;case'backup-create':await createCloudBackup();break;case'backup-export':await exportCloudBackup(id);break;case'backup-restore':await restoreCloudBackup(id);break;case'notice-new':newNoticeForm();break;case'notice-manage':await manageNotices();break;case'notice-revoke':await revokeNotice(id);break;case'reader-access':await readerAccess();break;case'vote-settings':voteSettingsForm();break;case'cloud-setup':cloudForm();break;
 case'cloud-check':closeModal();await syncCloud();break;
 case'cloud-choose':closeModal();await syncCloud();break;
 case'cloud-download':if(pendingRemote&&confirm('Lokale Daten durch den Cloud-Stand ersetzen? Vorher JSON sichern!')){adoptCloud(pendingRemote);pendingRemote=null;closeModal();}break;
 case'cloud-upload':if(confirm('Lokale Daten als Cloud-Stand speichern? Der vorherige Cloud-Stand wird ersetzt.')){try{await cloudUpload(true);pendingRemote=null;closeModal();render();}catch(e){alert('Upload fehlgeschlagen: '+e.message)}}break;
 case'cloud-unpublish':try{await unpublishPublic();closeModal();cloudForm();}catch(e){alert(e.message);}break;
 case'cloud-logout':if(cloudClient&&confirm('Administrator abmelden? Lokale Daten bleiben auf diesem Gerät.')){await cloudClient.auth.signOut();window.FantastiXPhotos?.reset();cloudUser=null;fxBadgeLegacyUser=null;fxBadgeNewUser=null;fxSetIconBadge(false);cloudReady=false;cloudStatus='local';syncMessage='Abgemeldet';closeModal();render();}break;
 }
});
document.addEventListener('submit',async ev=>{const form=ev.target;if(!form.matches('form[data-form]'))return;ev.preventDefault();const fd=new FormData(form);switch(form.dataset.form){case'member':await saveMember(fd);break;case'bulk-2026':saveBulk2026(fd);break;case'meeting':saveMeeting(fd);break;case'excursion':saveExcursion(fd);break;case'fine':saveFine(fd);break;case'payment':savePayment(fd);break;case'cash-balance':saveCashBalance(fd);break;case'cash-expense':saveCashExpense(fd);break;case'cash-settings':saveCashSettings(fd);break;case'cloud-auth':await cloudAuth(fd);break;
 case'notice-create':await saveNotice(fd);break;case'reader-access':await saveReaderAccess(fd);break;case'vote-settings':saveVoteSettings(fd);break;case'public-settings':{
  const opts={members:fd.has('members'),meetings:fd.has('meetings'),excursions:fd.has('excursions'),absences:fd.has('absences')&&fd.has('meetings'),fines:fd.has('fines'),cash:fd.has('cash'),auto:fd.has('auto')};
  if(!opts.members&&!opts.meetings&&!opts.excursions&&!opts.fines&&!opts.cash){alert('Bitte mindestens einen Datenbereich auswählen.');break;}
  if(!cloudReady){alert('Bitte zuerst mit der Cloud synchronisieren.');break;}
  if(!confirm('Achtung: Die ausgewählten Inhalte sind für deine freigegebenen Leser sichtbar, einschließlich eventuell sensibler Daten. Wirklich freigeben?'))break;
  savePublicSettings(opts);
  try{await publishPublic(false);closeModal();alert('Leseransicht aktualisiert.');}
  catch(e){alert('Veröffentlichen fehlgeschlagen: '+e.message);}
  break;
 }}});
$('#dialog').addEventListener('close',()=>{if(!$('#dialog').open)stopPushAdmin();});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type!=='fantastix-admin-push-open'||($('#dialog').open&&!$('#push-admin-panel'))||!leaveAdminEntry())return;page='settings';render();if(cloudReady&&cloudUser)openPushAdmin();});
document.addEventListener('input',e=>{if(adminEntry&&e.target.closest('#admin-entry form'))adminEntry.dirty=true;});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='fine-member-filter'){fineMemberFilter=t.value;fineListLimit=10;render();return;}if(adminEntry&&t.closest('#admin-entry form'))adminEntry.dirty=true;if(t?.name==='organizerId'&&t.matches('[data-organizer-auto]')){t.dataset.organizerAuto='off';return;}if(t?.name==='date'&&t.closest('form[data-form="meeting"]')){const form=t.closest('form');const chooser=form.querySelector('[name="organizerId"]');if(chooser?.dataset.organizerAuto==='on'){const meetingId=form.querySelector('[name="id"]')?.value||'';chooser.value=suggestedOrganizer(t.value,meetingId)?.id||'';}return;}if(t?.id!=='backupFile')return;
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(file.size>10*1024*1024)throw Error('Die Sicherung ist größer als 10 MB.');
  const imported=validateBackup(JSON.parse(await file.text()));
  if(!confirm('Vorhandene Daten durch dieses JSON-Backup ersetzen? Eine neue lokale Sicherung wird vorher angelegt.'))return;
  await queueSnapshot(data);
  data=imported;ensureCashbook(data);
  persist();postMonthlyContributions();
  alert('Import abgeschlossen. Bei aktiver Cloud-Synchronisierung werden die Änderungen hochgeladen.');
 }catch(err){alert('Import nicht möglich: '+(err.message||String(err)));}
});
// Bei neuen Mitgliederstimmen den zentralen Datenstand regelmäßig übernehmen.
setInterval(()=>{if(!document.hidden&&cloudReady&&cloudUser&&!cloudDirty&&!$('#dialog').open&&!adminEntry&&!cloudBusy&&!cloudSaving)syncCloud(true);},60000);
window.addEventListener('online',()=>{if(cloudUser&&!adminEntry)syncCloud()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){postMonthlyContributions();if(cloudUser&&!adminEntry)syncCloud();}});
if(ensureCashbook(data)){try{localStorage.setItem(DATA_KEY,JSON.stringify(data));}catch(e){console.warn('Kassa-Migration konnte nicht gesichert werden:',e);}}
postMonthlyContributions();render();readSnapshots().then(v=>{snapshotCount=v.length;if(v.length){snapshotStatus='Letzter Sicherungsstand: '+new Date(v[0].savedAt).toLocaleString('de-AT');}else if(data.members.length||data.meetings.length||data.fines.length||data.payments.length){queueSnapshot(data);}if(page==='settings')render();}).catch(e=>{snapshotError=true;snapshotStatus='Lokale Sicherung nicht verfügbar: '+(e.message||String(e));});if(getCloudConfig())connectCloud();
if('serviceWorker'in navigator && window.isSecureContext){navigator.serviceWorker.register('./service-worker.js').catch(console.warn);}

async function fxRefreshBells(){await Promise.all([fxLoadAlerts(true),fxLoadNewAlerts()]);render();}
setInterval(()=>{if(!document.hidden&&cloudUser)fxRefreshBells();},45000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloudUser)fxRefreshBells();});
setTimeout(()=>{if(cloudUser){fxLoadAlerts(true);fxLoadNewAlerts().then(()=>render())};},3500);

setInterval(()=>{if(!document.hidden&&cloudReady&&cloudUser)loadOnlinePresenceAdmin().catch(console.warn);},120000);

// Update only the hint, preserving open forms and entered values.
setInterval(refreshVoteCountdowns,30000);
