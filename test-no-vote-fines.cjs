// No live database calls. Verify the admin controls and persistence of no-vote fine settings.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require(process.env.FANTASTIX_JSDOM||'jsdom');
const alerts=[];
const dom=new JSDOM(fs.readFileSync(__dirname+'/index.html','utf8').replace(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/gi,''),{url:'https://example.test/',runScripts:'outside-only'});
const w=dom.window,d=w.document;
w.scrollTo=()=>{};w.alert=message=>alerts.push(String(message));
w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
w.eval(fs.readFileSync(__dirname+'/ui-icons.js','utf8'));
const source=fs.readFileSync(__dirname+'/app.js','utf8');
w.eval(source.split('/* Interaktionen */')[0]+'\\nwindow.run=code=>eval(code);');
const run=w.run;
run("data={members:[{id:'m1',name:'Anna',active:true}],meetings:[],excursions:[],fines:[],payments:[],annualWinners:[]};page='settings';cloudReady=false;cloudUser=null;render();");
assert.equal(run('noVoteFineEnabled()'),true,'Enabled by default');
assert.equal(run('noVoteFineAmountCents()'),200,'Default amount is 2 euros');
run('voteSettingsForm()');
let form=d.querySelector('form[data-form="vote-settings"]');
assert.ok(form.querySelector('[name="noVoteFineEnabled"]').checked);
assert.equal(form.querySelector('[name="noVoteFineAmount"]').value,'2,00');
assert.match(form.textContent,/Nicht abgestimmt/);
let fd=new w.FormData(form);
w.__fd=fd;run('saveVoteSettings(window.__fd)');
const firstStart=run('data.noVoteFineStartAt');
assert.equal(run('data.noVoteFineEnabled'),true);
assert.equal(run('data.noVoteFineAmountCents'),200);
assert.ok(Number.isFinite(Date.parse(firstStart)),'Activation timestamp is stored');

run('voteSettingsForm()');form=d.querySelector('form[data-form="vote-settings"]');
form.querySelector('[name="noVoteFineEnabled"]').checked=false;
fd=new w.FormData(form);w.__fd=fd;run('saveVoteSettings(window.__fd)');
assert.equal(run('data.noVoteFineEnabled'),false,'Admin can disable automatic fines');
assert.equal(run('data.noVoteFineStartAt'),firstStart,'Disabling does not rewrite the activation timestamp');

run('voteSettingsForm()');form=d.querySelector('form[data-form="vote-settings"]');
form.querySelector('[name="noVoteFineEnabled"]').checked=true;
form.querySelector('[name="noVoteFineAmount"]').value='3,50';
fd=new w.FormData(form);w.__fd=fd;run('saveVoteSettings(window.__fd)');
assert.equal(run('data.noVoteFineEnabled'),true,'Admin can re-enable automatic fines');
assert.equal(run('data.noVoteFineAmountCents'),350,'Custom euro amount is stored in cents');
assert.ok(Date.parse(run('data.noVoteFineStartAt'))>=Date.parse(firstStart),'Re-enabling starts a fresh penalty period');

assert.throws(()=>run("validateBackup({...data,noVoteFineAmountCents:0})"),/Ungültiger Betrag/);
assert.throws(()=>run("validateBackup({...data,noVoteFineEnabled:'yes'})"),/Ungültige Einstellung/);
assert.equal(alerts.length,0);
dom.window.close();
console.log('PASS no-vote fine settings: default enabled at 2 euros, admin toggle, custom amount, activation window and backup validation.');
