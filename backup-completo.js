/* ==========================================================================
   Jazzmagic - Backup completo (.json)
   --------------------------------------------------------------------------
   Sostituisce i pulsanti "Esporta" e "Importa" con una versione che include:
     - tutti i brani/video e gli spartiti PDF caricati nella libreria
     - i link cloud, le tracce di scroll, le intonazioni per brano
     - le annotazioni fatte con la penna e l'immagine di copertina
   (il PIN NON viene esportato, per non bloccarti fuori dall'altro dispositivo)

   Il file e' un normale .json valido. I file sono scritti uno alla volta e
   letti a pezzi in importazione, cosi' non serve tenere tutto in memoria.
   Si possono ancora importare i vecchi backup (solo link e tracce).
   ========================================================================== */
(function () {
  'use strict';

  var FORMATO = 'jazzmagic-backup';
  var MARK_LISTA = '"jm_file_list":[';
  var MARK_B64 = '"b64":"';
  var CHUNK_LETTURA = 3 * 1024 * 1024;       // multiplo di 3 -> base64 senza padding intermedio
  var CHUNK_IMPORT = 4 * 1024 * 1024;
  var SOGLIA_BLOB = 24 * 1024 * 1024;
  var CHIAVE_PIN = 'jazzmagic_pin_v1';

  var btnEsp = document.getElementById('btnEsportaJson');
  var btnImp = document.getElementById('btnImportaJson');
  var inpJson = document.getElementById('inputJson');
  if (!btnEsp || !btnImp || !inpJson) return;

  // Toglie i vecchi comportamenti (clonando gli elementi si perdono i listener)
  function rimpiazza(el) { var n = el.cloneNode(true); el.parentNode.replaceChild(n, el); return n; }
  btnEsp = rimpiazza(btnEsp);
  btnImp = rimpiazza(btnImp);
  inpJson = rimpiazza(inpJson);
  btnEsp.title = 'Esporta un backup COMPLETO (brani, video, spartiti, annotazioni) in un file .json';
  btnImp.title = 'Importa un backup .json (anche completo di brani e spartiti)';

  // ---------------------------------------------------------------- utilita'
  function jsonAscii(v) {
    return JSON.stringify(v).replace(/[\u007f-\uffff]/g, function (c) {
      return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
    });
  }
  function mb(n) { return (n / 1048576).toFixed(n > 1048576 * 100 ? 0 : 1) + ' MB'; }
  function bytesToBinStr(u8) {
    var out = [], step = 0x8000;
    for (var i = 0; i < u8.length; i += step) {
      out.push(String.fromCharCode.apply(null, u8.subarray(i, i + step)));
    }
    return out.join('');
  }
  function binStrToBytes(str) {
    var u8 = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) u8[i] = str.charCodeAt(i);
    return u8;
  }
  function pausa() { return new Promise(function (r) { setTimeout(r, 0); }); }

  function pannello(titolo) {
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9800;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:16px;';
    var box = document.createElement('div');
    box.style.cssText = 'background:#1e1e24;border:1px solid #383842;border-radius:12px;padding:18px;max-width:480px;width:100%;color:#f4f4f5;font-size:.9rem;display:flex;flex-direction:column;gap:10px;';
    var t = document.createElement('strong'); t.textContent = titolo; t.style.fontSize = '1.05rem';
    var riga = document.createElement('div'); riga.style.cssText = 'word-break:break-word;';
    var barra = document.createElement('div'); barra.style.cssText = 'height:10px;background:#2c2c34;border-radius:6px;overflow:hidden;';
    var riempi = document.createElement('div'); riempi.style.cssText = 'height:100%;width:0;background:#f59e0b;transition:width .2s;';
    barra.appendChild(riempi);
    var annulla = document.createElement('button'); annulla.type = 'button'; annulla.className = 'btn'; annulla.textContent = 'Annulla';
    var stato = { annullato: false };
    annulla.addEventListener('click', function () { stato.annullato = true; annulla.textContent = 'Annullamento...'; });
    box.appendChild(t); box.appendChild(riga); box.appendChild(barra); box.appendChild(annulla);
    ov.appendChild(box); document.body.appendChild(ov);
    stato.testo = function (x) { riga.textContent = x; };
    stato.perc = function (p) { riempi.style.width = Math.max(0, Math.min(100, p)) + '%'; };
    stato.chiudi = function () { ov.remove(); };
    stato.nascondiAnnulla = function () { annulla.style.display = 'none'; };
    return stato;
  }

  // ------------------------------------------------------------- ESPORTAZIONE
  function raccogliLocalStorage() {
    var out = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('jazzmagic_') === 0 && k !== CHIAVE_PIN) out[k] = localStorage.getItem(k);
    }
    return out;
  }

  async function esporta() {
    var files = [];
    (typeof filesMediaLocali !== 'undefined' ? filesMediaLocali : []).forEach(function (f) { files.push({ t: 'aud', f: f }); });
    (typeof filesPdfLocali !== 'undefined' ? filesPdfLocali : []).forEach(function (f) { files.push({ t: 'pdf', f: f }); });
    var tot = files.reduce(function (s, x) { return s + x.f.size; }, 0);
    var nAud = files.filter(function (x) { return x.t === 'aud'; }).length;
    var nPdf = files.length - nAud;
    var stima = Math.round(tot * 4 / 3);

    var msg = 'Backup completo:\n' + nAud + ' brani/video e ' + nPdf + ' spartiti\nDimensione del file: circa ' + mb(stima) +
      '\n\nPuò richiedere qualche minuto. Tieni aperta questa pagina finche\' non finisce.';
    if (stima > 1.5 * 1073741824) msg += '\n\nATTENZIONE: il file e\' molto grande e su iPad potrebbe non riuscire. Se fallisce, elimina qualche video dalla libreria e riprova.';
    if (!confirm(msg + '\n\nContinuare?')) return;

    var p = pannello('⬇ Creazione del backup');
    try {
      var blobs = [], acc = [], accLen = 0;
      function aggiungi(s) {
        acc.push(s); accLen += s.length;
        if (accLen >= SOGLIA_BLOB) { blobs.push(new Blob(acc)); acc = []; accLen = 0; }
      }
      var testa = '{"formato":' + jsonAscii(FORMATO) + ',"versione":2,"creato":' + jsonAscii(new Date().toISOString()) +
        ',"localStorage":' + jsonAscii(raccogliLocalStorage()) + ',' + MARK_LISTA + '\n';
      aggiungi(testa);

      var fatti = 0;
      for (var i = 0; i < files.length; i++) {
        var it = files[i], f = it.f;
        p.testo('(' + (i + 1) + '/' + files.length + ') ' + f.name);
        aggiungi((i ? ',\n' : '') + '{"t":' + jsonAscii(it.t) + ',"n":' + jsonAscii(f.name) + ',"tipo":' +
          jsonAscii(f.type || '') + ',"dim":' + f.size + ',' + MARK_B64);
        for (var off = 0; off < f.size; off += CHUNK_LETTURA) {
          if (p.annullato) throw new Error('annullato');
          var buf = new Uint8Array(await f.slice(off, Math.min(off + CHUNK_LETTURA, f.size)).arrayBuffer());
          aggiungi(btoa(bytesToBinStr(buf)));
          fatti += buf.length;
          p.perc(tot ? (fatti / tot) * 100 : 100);
          await pausa();
        }
        aggiungi('"}');
      }
      aggiungi('\n]}');
      if (acc.length) blobs.push(new Blob(acc));
      var finale = new Blob(blobs, { type: 'application/json' });

      p.testo('Salvataggio del file (' + mb(finale.size) + ')...');
      p.nascondiAnnulla();
      var oggi = new Date().toISOString().slice(0, 10);
      var url = URL.createObjectURL(finale);
      var a = document.createElement('a');
      a.href = url; a.download = 'jazzmagic-backup-completo-' + oggi + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
      p.perc(100);
      await new Promise(function (r) { setTimeout(r, 800); });
      p.chiudi();
      alert('Backup creato (' + mb(finale.size) + ').\n\nSe non vedi il download, controlla nella cartella "Download" o in "File".');
    } catch (err) {
      p.chiudi();
      if (err && err.message === 'annullato') alert('Esportazione annullata.');
      else alert('Non sono riuscito a creare il backup: ' + (err && err.message ? err.message : err) +
        '\n\nProva a eliminare qualche video dalla libreria e riprova.');
    }
  }

  // ------------------------------------------------------------- IMPORTAZIONE
  function apriDb() {
    return new Promise(function (resolve, reject) {
      var r = indexedDB.open('JazzmagicLocalDB_v2', 1);
      r.onupgradeneeded = function (e) {
        var d = e.target.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('session')) d.createObjectStore('session', { keyPath: 'k' });
      };
      r.onsuccess = function (e) { resolve(e.target.result); };
      r.onerror = function () { reject(r.error || new Error('Memoria del browser non disponibile')); };
    });
  }
  function scriviFile(db, rec) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put(rec);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
      tx.onabort = function () { reject(tx.error || new Error('scrittura annullata')); };
    });
  }

  function unisciChiave(k, valoreBackup) {
    var locale = localStorage.getItem(k);
    if (locale === null) { localStorage.setItem(k, valoreBackup); return; }
    try {
      var a = JSON.parse(locale), b = JSON.parse(valoreBackup);
      if (Array.isArray(a) && Array.isArray(b)) {
        var visti = {}, out = [];
        a.concat(b).forEach(function (x) { var s = JSON.stringify(x); if (!visti[s]) { visti[s] = 1; out.push(x); } });
        localStorage.setItem(k, JSON.stringify(out));
      } else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        localStorage.setItem(k, JSON.stringify(Object.assign({}, a, b)));
      }
      // altrimenti (es. immagine di copertina) resta quello gia' presente
    } catch (e) { /* valore non JSON: resta quello gia' presente */ }
  }

  async function importaCompleto(file, p) {
    var off = 0, buf = '';
    async function riempi() {
      if (off >= file.size) return false;
      var fine = Math.min(off + CHUNK_IMPORT, file.size);
      var u8 = new Uint8Array(await file.slice(off, fine).arrayBuffer());
      off = fine;
      buf += bytesToBinStr(u8);
      p.perc((off / file.size) * 100);
      return true;
    }
    var errFormato = new Error('Il file e\' incompleto o danneggiato.');

    // 1) intestazione con i dati piccoli (localStorage)
    var pos;
    while ((pos = buf.indexOf(MARK_LISTA)) < 0) { if (!(await riempi())) throw errFormato; }
    var testa = JSON.parse(buf.slice(0, pos).replace(/,\s*$/, '') + '}');
    buf = buf.slice(pos + MARK_LISTA.length);

    var db = await apriDb();
    var importati = 0, falliti = [];

    // 2) i file, uno alla volta
    for (;;) {
      for (;;) {
        buf = buf.replace(/^[\s,}]+/, '');
        if (buf.length) break;
        if (!(await riempi())) throw errFormato;
      }
      if (buf.charAt(0) === ']') break;

      var m;
      while ((m = buf.indexOf(MARK_B64)) < 0) { if (!(await riempi())) throw errFormato; }
      var meta = JSON.parse(buf.slice(0, m).replace(/,\s*$/, '') + '}');
      buf = buf.slice(m + MARK_B64.length);
      p.testo('Importo: ' + meta.n);

      var parti = [], resto = '';
      for (;;) {
        if (p.annullato) throw new Error('annullato');
        var q = buf.indexOf('"');
        var seg = (q < 0 ? buf : buf.slice(0, q));
        var tutto = resto + seg;
        var usa = tutto.length - (tutto.length % 4);
        if (usa > 0) parti.push(binStrToBytes(atob(tutto.slice(0, usa))));
        resto = tutto.slice(usa);
        if (q >= 0) { buf = buf.slice(q + 1); break; }
        buf = '';
        if (!(await riempi())) throw errFormato;
        await pausa();
      }
      if (resto.length) parti.push(binStrToBytes(atob(resto)));

      var nome = meta.n, tipoMime = meta.tipo || (meta.t === 'pdf' ? 'application/pdf' : '');
      var fl = new File(parti, nome, { type: tipoMime });
      parti = null;
      try {
        await scriviFile(db, { id: (meta.t === 'pdf' ? 'pdf:' : 'aud:') + nome, t: meta.t === 'pdf' ? 'pdf' : 'aud', n: nome, b: fl });
        importati++;
      } catch (e) { falliti.push(nome); }
      await pausa();
    }
    db.close();

    // 3) dati piccoli: unione con quelli gia' presenti
    var ls = testa.localStorage || {};
    Object.keys(ls).forEach(function (k) {
      if (k.indexOf('jazzmagic_') === 0 && k !== CHIAVE_PIN && typeof ls[k] === 'string') unisciChiave(k, ls[k]);
    });
    return { importati: importati, falliti: falliti };
  }

  async function importaVecchio(file) {
    var data = JSON.parse(await file.text());
    if (Array.isArray(data.cloud)) unisciChiave('jazzmagic_cloud_v1', JSON.stringify(data.cloud));
    if (data.scrolls && typeof data.scrolls === 'object') unisciChiave('jazzmagic_scrolls_v1', JSON.stringify(data.scrolls));
  }

  inpJson.addEventListener('change', async function (e) {
    var f = e.target.files.item(0);
    e.target.value = '';
    if (!f) return;
    var p = pannello('⬆ Importazione del backup');
    try {
      var inizio = new TextDecoder().decode(await f.slice(0, 600).arrayBuffer());
      if (inizio.indexOf('"formato":"' + FORMATO + '"') >= 0) {
        var r = await importaCompleto(f, p);
        p.chiudi();
        var txt = 'Backup importato.\n' + r.importati + ' file (brani, video, spartiti) aggiunti alla libreria.';
        if (r.falliti.length) txt += '\n\nNon sono riuscito a salvare ' + r.falliti.length + ' file (spazio insufficiente?):\n' + r.falliti.slice(0, 8).join('\n');
        alert(txt + '\n\nLa pagina ora si ricarica.');
      } else {
        p.testo('Backup in formato precedente (solo link e tracce)...');
        await importaVecchio(f);
        p.chiudi();
        alert('Libreria e tracce di sincronizzazione importate.\n\n(Questo file non contiene brani o spartiti: per quelli serve un backup completo.)\n\nLa pagina ora si ricarica.');
      }
      location.reload();
    } catch (err) {
      p.chiudi();
      if (err && err.message === 'annullato') alert('Importazione annullata. I file già importati restano nella libreria dopo il ricaricamento.');
      else { var em = (err && err.message) ? err.message : 'file non valido'; alert('Importazione non riuscita: ' + em + (/[.!]$/.test(em) ? '' : '.')); }
      if (err && err.message === 'annullato') location.reload();
    }
  });

  btnEsp.addEventListener('click', esporta);
  btnImp.addEventListener('click', function () { inpJson.click(); });
})();
