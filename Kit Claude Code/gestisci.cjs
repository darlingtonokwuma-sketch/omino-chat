// Omino Claude • tiene Clawd, l'omino arancione di Claude Code, anche nella chat di Antigravity IDE.
// Claude Code lo mostra solo nella schermata vuota. Il kit cambia due punti, senza toccare
// disegno e animazioni originali:
//  1. webview/index.js: toglie la condizione "la conversazione ha già dei messaggi" e lascia
//     sempre attivo il trascinamento, che Claude Code può spegnere a distanza;
//  2. webview/index.css e newLook.css: la regola che nasconde Clawd quando prima di lui c'è
//     un altro elemento ignora il pulsante "Jump to bottom", sempre presente nella chat.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
function replace(file, content) {
  const temp = file + '.' + crypto.randomUUID() + '.tmp';
  fs.writeFileSync(temp, content, {flag: 'wx'});
  try { fs.renameSync(temp, file); }
  catch (e) { fs.unlinkSync(temp); throw e; }
}
function check(test, why) { if (!test) throw new Error(why); }
const UNKNOWN = 'Struttura di questa versione di Claude Code non riconosciuta. File invariati.';

// 1. Punto in cui Claude Code decide se mostrare Clawd sopra la casella dei messaggi:
//    ?!<messaggi presenti>&&!e.isLoading.value&& ... d(<Clawd>,{isStill:...,canDrag:...})
const SCRIPT = {
  name: 'index.js',
  original: /\?!([A-Za-z_$][\w$]*)&&(!e\.isLoading\.value&&(?:[^?:;{}]|\?\.){0,160}?d\([A-Za-z_$][\w$]*,\{isStill:[^}]{0,200}?canDrag:)/g,
  patched: /\?\/\*omino-claude:([A-Za-z_$][\w$]*)\*\/(!e\.isLoading\.value&&(?:[^?:;{}]|\?\.){0,160}?d\([A-Za-z_$][\w$]*,\{isStill:[^}]{0,200}?canDrag:)(?:!0\/\*omino-drag\*\/\|\|)?/g,
  patch: (m, a, b) => '?/*omino-claude:' + a + '*/' + b + '!0/*omino-drag*/||',
  restore: (m, a, b) => '?!' + a + '&&' + b,
  validate(text, site) {
    const name = site[1].replace(/\$/g, '\\$');
    return new RegExp('[,;{\\s]' + name + '=e\\.hasConversationContent\\.value[,;]').test(text) &&
      text.includes('"data-jump-to-bottom"') && text.includes('"data-clawd"');
  }
};
// 2. Regola che nasconde Clawd se prima di lui c'è un elemento diverso dalla barra di stato.
const STYLE = {
  original: /:not\(\[data-engine-surface\]\)~\.(perch_[A-Za-z0-9]+)\{display:none\}/g,
  patched: /:not\(\[data-engine-surface\],\[data-jump-to-bottom\]\)~\.(perch_[A-Za-z0-9]+)\{display:none\}\/\*omino-claude\*\//g,
  patch: (m, a) => ':not([data-engine-surface],[data-jump-to-bottom])~.' + a + '{display:none}/*omino-claude*/',
  restore: (m, a) => ':not([data-engine-surface])~.' + a + '{display:none}',
  validate: () => true
};

function main() {
  const action = process.argv[2];
  check(['attiva', 'rimuovi', 'verifica'].includes(action), 'Scegli attiva, verifica o rimuovi.');
  const location = path.join(process.env.USERPROFILE, '.antigravity-ide', 'extensions');
  check(fs.existsSync(path.join(location, 'extensions.json')), 'Apri Antigravity IDE e installa Claude Code nel tuo profilo Windows.');
  const list = JSON.parse(read(path.join(location, 'extensions.json')).replace(/^﻿/, ''));
  const entries = list.filter(entry => entry.identifier.id === 'anthropic.claude-code');
  check(entries.length === 1, 'Impossibile identificare una sola versione di Claude Code in Antigravity IDE.');
  const id = entries[0].relativeLocation;
  check(/^anthropic\.claude-code-[\w.-]+$/.test(id), 'Percorso estensione non valido.');
  const folder = path.join(location, id);
  const pkg = JSON.parse(read(path.join(folder, 'package.json')));
  check(pkg.name === 'claude-code' && pkg.publisher === 'Anthropic' && pkg.version === entries[0].version, 'Versione non riconosciuta.');
  console.log('Claude Code ' + pkg.version + ' in Antigravity IDE');

  // Analizza tutti i file prima di modificarne uno.
  const jobs = [['index.js', SCRIPT], ['index.css', STYLE], ['newLook.css', STYLE]]
    .map(([name, rule]) => ({name, rule, file: path.join(folder, 'webview', name)}))
    .filter(job => job.name === 'index.js' || fs.existsSync(job.file));
  for (const job of jobs) {
    const {rule, file} = job;
    job.before = read(file);
    check(Buffer.from(job.before).equals(fs.readFileSync(file)), 'Formato di ' + job.name + ' non riconosciuto.');
    job.present = [...job.before.matchAll(rule.patched)].length;
    job.original = job.before.replace(rule.patched, rule.restore);
    check(!/omino-(claude|drag)/.test(job.original), 'Trovata una personalizzazione diversa in ' + job.name + '. File invariati.');
    const sites = [...job.original.matchAll(rule.original)];
    check(sites.length === 1 && rule.validate(job.original, sites[0]), UNKNOWN + ' (' + job.name + ')');
    job.patched = job.original.replace(rule.original, rule.patch);
    check(job.patched !== job.original && job.patched.replace(rule.patched, rule.restore) === job.original,
      'Modifica non reversibile in ' + job.name + '. File invariati.');
  }

  if (action === 'verifica') {
    const active = jobs.every(job => job.before === job.patched);
    const none = jobs.every(job => job.present === 0);
    console.log(active ? 'Omino attivo su disco: resta anche nella chat.' :
      none ? 'Omino solo nella schermata iniziale (comportamento originale).' :
      'Installazione incompleta: riesegui Installa.cmd.');
    for (const job of jobs) console.log('  ' + job.name + ': ' + (job.present ? 'modificato' : 'originale'));
    if (!active) process.exitCode = 1;
    return;
  }

  const target = action === 'rimuovi' ? 'original' : 'patched';
  if (action === 'attiva') {
    const backups = path.join(process.env.LOCALAPPDATA, 'OminoClaude', 'backup', id);
    fs.mkdirSync(backups, {recursive: true});
    for (const job of jobs) {
      const ext = path.extname(job.name);
      job.backup = path.join(backups, path.basename(job.name, ext) + '-' + hash(job.original).slice(0, 16) + ext);
      if (!fs.existsSync(job.backup)) fs.writeFileSync(job.backup, job.original, {flag: 'wx'});
      check(read(job.backup) === job.original, 'Copia di sicurezza di ' + job.name + ' non verificata. File invariati.');
    }
  }
  const done = [];
  try {
    for (const job of jobs) {
      check(read(job.file) === job.before, job.name + ' è cambiato durante la copia. Riprova.');
      if (job[target] !== job.before) { replace(job.file, job[target]); done.push(job); }
      check(read(job.file) === job[target], 'Verifica di ' + job.name + ' fallita.');
    }
  } catch (e) {
    for (const job of done) replace(job.file, job.before);
    throw e;
  }
  if (action === 'rimuovi') console.log('Modifica rimossa. Clawd torna a comparire solo nella schermata iniziale.');
  else console.log('Omino installato: Clawd resta anche nella chat. Copie di sicurezza in ' + path.dirname(jobs[0].backup));
  console.log('Per applicare la modifica, premi F1 in Antigravity IDE e scegli Developer: Reload Window.');
}
try { main(); }
catch (e) { console.error(e.message); process.exitCode = 1; }
