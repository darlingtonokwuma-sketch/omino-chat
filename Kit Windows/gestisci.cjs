// Attiva o rimuove esclusivamente Omino Codex nella versione registrata di Antigravity IDE.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {Script} = require('node:vm');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
function replace(file, content) {
  const temp = file + '.' + crypto.randomUUID() + '.tmp';
  fs.writeFileSync(temp,content,{flag:'wx'});
  try { fs.renameSync(temp,file); }
  catch(e) { fs.unlinkSync(temp); throw e; }
}
function check(test, why) { if(!test) throw new Error(why); }
function main() {
  const action = process.argv[2];
  check(['attiva','rimuovi','verifica'].includes(action),'Scegli attiva, verifica o rimuovi.');
  const location = path.join(process.env.USERPROFILE, '.antigravity-ide', 'extensions');
  check(fs.existsSync(path.join(location,'extensions.json')),'Apri Antigravity IDE e installa Codex nel tuo profilo Windows.');
  const list = JSON.parse(read(path.join(location,'extensions.json')).replace(/^\uFEFF/,''));
  const entries = list.filter(entry => entry.identifier.id==='openai.chatgpt');
  check(entries.length===1,'Impossibile identificare una sola versione di Codex in Antigravity IDE.');
  const id = entries[0].relativeLocation;
  check(/^openai\.chatgpt-[\w.-]+$/.test(id),'Percorso estensione non valido.');
  const folder = path.join(location,id);
  const pkg = JSON.parse(read(path.join(folder, 'package.json')));
  check(pkg.name==='chatgpt' && pkg.publisher==='openai' && pkg.version===entries[0].version,'Versione non riconosciuta.');
  const webview = path.join(folder, 'webview');
  const index = path.join(webview, 'index.html');
  const name = 'omino-codex-locale.js';
  const target = path.join(webview, 'assets', name);
  const source = read(path.join(__dirname,'omino.js'));
  const label = '// Omino Codex • personalizzazione locale per Antigravity IDE';
  const tag = '<script type="module" src="./assets/'+name+'"></script>';
  const before = read(index);
  const present = before.includes(tag);
  const original = before.replace(tag,'');
  check(!original.includes(name),'Trovata una personalizzazione diversa. File invariati.');
  const exists = fs.existsSync(target);
  const previous = exists ? read(target) : null;
  check(!exists || previous.startsWith(label),'Esiste un altro file con questo nome. File invariati.');
  check(Buffer.from(before).equals(fs.readFileSync(index)), 'Formato di index.html non riconosciuto.');
  console.log('Codex '+pkg.version+' in Antigravity IDE');
  if(action==='verifica') {
    console.log(present && previous===source ? 'Omino attivo su disco.' : !present && !exists ? 'Omino assente.' : 'Installazione incompleta o diversa.');
    if(present && previous===source) console.log('SHA-256 '+hash(source));
    else process.exitCode = 1;
    return;
  }
  if(action==='rimuovi') {
    if(present) replace(index,original);
    if(exists) fs.unlinkSync(target);
    console.log('Omino rimosso. Le altre personalizzazioni sono invariate.');
  } else {
    check(source.startsWith(label),'File omino.js non valido.');
    new Script(source,{filename:'omino.js'});
    check(original.split('</body>').length===2 && original.includes('<!-- PROD_BASE_TAG_HERE -->') &&
      original.includes('src="./assets/'),'Struttura della finestra non riconosciuta. File invariati.');
    const backups=path.join(process.env.LOCALAPPDATA,'OminoCodex','backup',id);
    const backup=path.join(backups,'index-'+hash(original).slice(0,16)+'.html');
    fs.mkdirSync(backups,{recursive:true});
    if(!fs.existsSync(backup)) fs.writeFileSync(backup,original,{flag:'wx'});
    check(read(backup)===original,'Copia di sicurezza non verificata. File invariati.');
    const html=original.replace('</body>',tag+'</body>');
    if(previous!==source) replace(target,source);
    try {
      check(read(target)===source && read(index)===before,'I file sono cambiati durante la copia. Riprova.');
      if(html!==before) replace(index,html);
    } catch(e) {
      if(previous===null) fs.unlinkSync(target);
      else if(previous!==source) replace(target,previous);
      throw e;
    }
    check(read(index)===html && read(index).replace(tag,'')===read(backup),'Verifica di index.html fallita.');
    console.log('Omino installato. Copia di sicurezza verificata in '+backup);
  }
  console.log('Per applicare la modifica, premi F1 in Antigravity IDE e scegli Developer: Reload Window.');
}
try { main(); }
catch(e) { console.error(e.message); process.exitCode=1; }
