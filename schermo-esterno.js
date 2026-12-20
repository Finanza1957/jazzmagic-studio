/* ==========================================================================
   Jazzmagic - Schermo esterno sincronizzato
   --------------------------------------------------------------------------
   Questo file aggiunge la possibilita' di inviare il VIDEO oppure lo SPARTITO
   PDF a una seconda finestra (da trascinare sullo schermo esterno).

   - La finestra PRINCIPALE (iPad) resta il "telecomando": audio, loop,
     velocita', intonazione, metronomo, annotazioni con la penna.
   - La finestra SECONDARIA (schermo esterno) mostra solo video oppure solo PDF
     e si sincronizza da sola. Il suo audio e' sempre spento.

   Le due finestre si parlano tramite BroadcastChannel (stesso browser, stesso
   sito). I file locali vengono letti dalla memoria (IndexedDB) condivisa.
   ========================================================================== */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var RUOLO = params.get('schermo');            // 'video' | 'pdf' | null
  if (RUOLO !== 'video' && RUOLO !== 'pdf') RUOLO = null;

  var STORAGE_ANNOTS_KEY = 'jazzmagic_pdf_annotations_v1';
  var canale = null;
  try { canale = new BroadcastChannel('jazzmagic-schermo'); } catch (e) { canale = null; }

  /* ------------------------------------------------------------------------
     FINESTRA SECONDARIA (schermo esterno)
     ------------------------------------------------------------------------ */
  if (RUOLO) { avviaSecondaria(); } else { avviaPrincipale(); }

  function avviaSecondaria() {
    document.title = 'Jazzmagic - Schermo esterno (' + (RUOLO === 'video' ? 'Video' : 'Spartito') + ')';
    document.body.classList.add('schermo-esterno', 'schermo-' + RUOLO);

    // Salta il PIN: questa finestra viene aperta dalla principale e mostra
    // solo cio' che la principale le invia.
    var login = document.getElementById('schermataLogin');
    var app = document.getElementById('appSuite');
    if (login) login.style.display = 'none';
    if (app) app.style.display = 'flex';

    var css = document.createElement('style');
    css.textContent = [
      'body.schermo-esterno{background:#000;overflow:hidden;}',
      'body.schermo-esterno .top-cloud-bar,body.schermo-esterno .sidebar-libreria,body.schermo-esterno #divisoreCentrale,',
      'body.schermo-esterno .panel-header,body.schermo-esterno .controls-box,body.schermo-esterno .pdf-bar,',
      'body.schermo-esterno .annot-toolbar{display:none !important;}',
      'body.schermo-esterno .workspace{display:block !important;height:100vh;}',
      'body.schermo-esterno .pannello{border:0 !important;border-radius:0 !important;padding:0 !important;background:#000 !important;}',

      'body.schermo-video #pannelloDx{display:none !important;}',
      'body.schermo-video #pannelloSx{display:flex !important;width:100% !important;max-width:100% !important;height:100vh !important;}',
      'body.schermo-video .media-box{flex:1;width:100%;height:100vh;border:0;border-radius:0;background:#000;}',
      'body.schermo-video video{width:100%;height:100%;max-height:100vh;object-fit:contain;background:#000;}',
      'body.schermo-video #ytContainer{width:100%;height:100vh;}',

      'body.schermo-pdf #pannelloSx{display:none !important;}',
      'body.schermo-pdf #pannelloDx{display:flex !important;width:100% !important;max-width:100% !important;height:100vh !important;}',
      'body.schermo-pdf .area-pdf{flex:1;height:100vh;border:0;border-radius:0;padding:0;gap:0;background:#fff;}',
      'body.schermo-pdf .pdf-page-wrap{width:100%;display:block;}',
      'body.schermo-pdf .pdf-canvas{width:100% !important;max-width:100% !important;height:auto !important;box-shadow:none;display:block;}',
      'body.schermo-pdf .pdf-annot-canvas{pointer-events:none !important;}',

      '#attesaSchermo{position:fixed;inset:0;z-index:9000;background:#000;color:#a1a1aa;display:flex;flex-direction:column;',
      'align-items:center;justify-content:center;gap:10px;font:500 1.1rem -apple-system,BlinkMacSystemFont,sans-serif;text-align:center;padding:30px;}',
      '#attesaSchermo small{font-size:.8rem;opacity:.7;}'
    ].join('');
    document.head.appendChild(css);

    var attesa = document.createElement('div');
    attesa.id = 'attesaSchermo';
    attesa.innerHTML = '<div style="font-size:2.4rem">' + (RUOLO === 'video' ? '🎬' : '🎼') + '</div>' +
      '<div id="attesaTesto">In attesa della finestra principale...</div>' +
      '<small>Tieni aperta la finestra principale di Jazzmagic.<br>Doppio tocco: schermo intero (se supportato).</small>';
    document.body.appendChild(attesa);
    function mostraAttesa(testo) {
      attesa.style.display = 'flex';
      document.getElementById('attesaTesto').textContent = testo;
    }
    function nascondiAttesa() { attesa.style.display = 'none'; }

    document.addEventListener('dblclick', function () {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      } catch (e) {}
    });

    // Tiene lo schermo acceso (dove il browser lo permette)
    var wakeLock = null;
    function chiediWakeLock() {
      try {
        if (navigator.wakeLock && document.visibilityState === 'visible') {
          navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
        }
      } catch (e) {}
    }
    chiediWakeLock();
    document.addEventListener('visibilitychange', chiediWakeLock);

    // --- Blocca i caricamenti automatici "ripristina sessione" ---
    var consenti = false;
    var origMedia = window.caricaMediaHtml5;
    var origPdf = window.renderizzaPdf;
    window.caricaMediaHtml5 = function () {
      if (!consenti) return;
      return origMedia.apply(this, arguments);
    };
    window.renderizzaPdf = function () {
      if (!consenti) return Promise.resolve();
      return origPdf.apply(this, arguments);
    };

    // --- Lettura dei file dalla memoria condivisa (IndexedDB) ---
    function leggiDaDb(id) {
      return new Promise(function (resolve) {
        var rq;
        try { rq = indexedDB.open('JazzmagicLocalDB_v2', 1); } catch (e) { resolve(null); return; }
        rq.onupgradeneeded = function (e) {
          var d = e.target.result;
          if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('session')) d.createObjectStore('session', { keyPath: 'k' });
        };
        rq.onerror = function () { resolve(null); };
        rq.onsuccess = function (e) {
          var db = e.target.result;
          try {
            var g = db.transaction('files', 'readonly').objectStore('files').get(id);
            g.onsuccess = function () { resolve(g.result ? g.result.b : null); db.close(); };
            g.onerror = function () { resolve(null); db.close(); };
          } catch (err) { resolve(null); db.close(); }
        };
      });
    }
    async function leggiConRiprova(id) {
      for (var i = 0; i < 8; i++) {
        var b = await leggiDaDb(id);
        if (b) return b;
        await new Promise(function (r) { setTimeout(r, 700); });
      }
      return null;
    }

    var chiaveMedia = null, chiavePdf = null, caricando = false;
    var ultimoStato = 0;

    async function caricaMediaSecondario(m) {
      caricando = true;
      try {
        if (m.m === 'youtube') {
          if (typeof avviaYouTube === 'function' && m.id) avviaYouTube(m.id);
        } else if (m.m === 'url') {
          consenti = true; origMedia(m.url, m.nome || 'Audio', true); consenti = false;
        } else {
          var blob = await leggiConRiprova('aud:' + m.nome);
          if (!blob) { mostraAttesa('Impossibile trovare "' + m.nome + '" nella memoria di questo browser.'); return; }
          consenti = true; origMedia(URL.createObjectURL(blob), m.nome, false); consenti = false;
        }
        videoPlayer.muted = true;
        videoPlayer.controls = false;
        videoPlayer.setAttribute('playsinline', '');
      } finally { caricando = false; }
    }

    async function caricaPdfSecondario(p) {
      caricando = true;
      try {
        // Risoluzione adatta allo schermo esterno (con un tetto per non pesare troppo)
        var s = (window.innerWidth * (window.devicePixelRatio || 1)) / 595;
        pdfScale = Math.min(2.5, Math.max(1.5, s));
        var sorgente;
        if (p.url) {
          sorgente = normalizzaUrlAruba(p.url);
        } else {
          var blob = await leggiConRiprova('pdf:' + p.nome);
          if (!blob) { mostraAttesa('Impossibile trovare "' + p.nome + '" nella memoria di questo browser.'); return; }
          sorgente = { data: await blob.arrayBuffer() };
        }
        consenti = true;
        var pr = origPdf(sorgente, p.nome, p.url || '');
        consenti = false;
        await pr;
      } finally { caricando = false; }
    }

    function sincronizzaHtml5(s) {
      var v = videoPlayer;
      if (!v.src) return;
      v.muted = true;
      if (Math.abs(v.playbackRate - s.rate) > 0.001) v.playbackRate = s.rate;
      var atteso = s.play ? s.t + ((Date.now() - s.ts) / 1000) * s.rate : s.t;
      var soglia = s.play ? 0.3 : 0.05;
      if (isFinite(atteso) && Math.abs(v.currentTime - atteso) > soglia) v.currentTime = atteso;
      if (s.play && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      if (!s.play && !v.paused) v.pause();
    }

    function sincronizzaYouTube(s) {
      if (typeof ytPlayer === 'undefined' || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
      try {
        if (ytPlayer.isMuted && !ytPlayer.isMuted()) ytPlayer.mute();
        if (ytPlayer.getPlaybackRate && Math.abs(ytPlayer.getPlaybackRate() - s.rate) > 0.01) ytPlayer.setPlaybackRate(s.rate);
        var atteso = s.play ? s.t + ((Date.now() - s.ts) / 1000) * s.rate : s.t;
        if (Math.abs(ytPlayer.getCurrentTime() - atteso) > 0.8) ytPlayer.seekTo(atteso, true);
        var stato = ytPlayer.getPlayerState();
        if (s.play && stato !== 1 && stato !== 3) ytPlayer.playVideo();
        if (!s.play && stato === 1) ytPlayer.pauseVideo();
      } catch (e) {}
    }

    function applicaStato(s) {
      ultimoStato = Date.now();
      if (RUOLO === 'video') {
        if (!s.media) {
          if (chiaveMedia) { try { chiudiMedia(); } catch (e) {} chiaveMedia = null; }
          mostraAttesa('Nessun video aperto sulla finestra principale.');
          return;
        }
        var km = JSON.stringify(s.media);
        if (km !== chiaveMedia) {
          chiaveMedia = km;
          nascondiAttesa();
          caricaMediaSecondario(s.media);
          return;
        }
        if (caricando) return;
        nascondiAttesa();
        if (s.media.m === 'youtube') sincronizzaYouTube(s); else sincronizzaHtml5(s);
      } else {
        if (!s.pdf) {
          if (chiavePdf) { try { chiudiPdf(); } catch (e) {} chiavePdf = null; }
          mostraAttesa('Nessuno spartito aperto sulla finestra principale.');
          return;
        }
        var kp = JSON.stringify(s.pdf);
        if (kp !== chiavePdf) {
          chiavePdf = kp;
          nascondiAttesa();
          caricaPdfSecondario(s.pdf);
          return;
        }
        if (caricando) return;
        nascondiAttesa();
        var area = document.getElementById('areaPdf');
        if (area && area.scrollHeight > 0 && typeof s.scroll === 'number') {
          var target = s.scroll * area.scrollHeight;
          if (Math.abs(area.scrollTop - target) > 2) area.scrollTop = target;
        }
      }
    }

    if (canale) {
      canale.onmessage = function (ev) {
        var d = ev.data;
        if (d && d.tipo === 'stato') applicaStato(d);
      };
      var saluta = function () { canale.postMessage({ tipo: 'ciao', ruolo: RUOLO }); };
      saluta();
      setInterval(saluta, 2000);
      window.addEventListener('pagehide', function () { try { canale.postMessage({ tipo: 'addio', ruolo: RUOLO }); } catch (e) {} });
      setInterval(function () {
        if (Date.now() - ultimoStato > 4000) mostraAttesa('Finestra principale non trovata. Aprila e tienila attiva.');
      }, 2000);
    } else {
      mostraAttesa('Questo browser non supporta la sincronizzazione tra finestre.');
    }

    // Quando la principale modifica le annotazioni, ridisegnale qui
    window.addEventListener('storage', function (e) {
      if ((e.key === STORAGE_ANNOTS_KEY || e.key === null) && typeof window.jazzRidisegnaNote === 'function') {
        window.jazzRidisegnaNote();
      }
    });
    return;
  }

  /* ------------------------------------------------------------------------
     FINESTRA PRINCIPALE (iPad) - pulsanti e invio dello stato
     ------------------------------------------------------------------------ */
  function avviaPrincipale() {
    var topBar = document.querySelector('.top-cloud-bar');
    var btnBlocca = document.getElementById('btnBloccaSuite');
    if (!topBar || !btnBlocca) return;

    var gruppo = document.createElement('div');
    gruppo.style.cssText = 'display:flex;gap:4px;align-items:center;';
    var etichetta = document.createElement('span');
    etichetta.textContent = '🖥 Schermo esterno:';
    etichetta.style.cssText = 'font-size:0.74rem;color:var(--text-muted);white-space:nowrap;';

    function creaLink(ruolo, titolo) {
      var u = new URL(location.href);
      u.search = '?schermo=' + ruolo;
      u.hash = '';
      var a = document.createElement('a');
      a.href = u.toString();
      a.target = '_blank';
      a.className = 'btn btn-sm';
      a.style.textDecoration = 'none';
      a.title = titolo;
      return a;
    }
    var btnVideo = creaLink('video', 'Tocca per aprire la finestra del video. Su iPad: tieni premuto e scegli "Apri in nuova finestra"');
    var btnPdf = creaLink('pdf', 'Tocca per aprire la finestra dello spartito. Su iPad: tieni premuto e scegli "Apri in nuova finestra"');
    var btnAiuto = document.createElement('button');
    btnAiuto.type = 'button'; btnAiuto.className = 'btn btn-sm'; btnAiuto.textContent = '❔';
    function urlRuolo(ruolo) {
      var u = new URL(location.href);
      u.search = '?schermo=' + ruolo;
      u.hash = '';
      return u.toString();
    }
    function copia(testo, bottone, etichettaOk) {
      var fatto = function () {
        var prima = bottone.textContent;
        bottone.textContent = '✅ Copiato!';
        setTimeout(function () { bottone.textContent = prima; }, 2000);
      };
      var manuale = function () { window.prompt('Copia questo link (tieni premuto, Seleziona tutto, Copia):', testo); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(testo).then(fatto, manuale);
        } else { manuale(); }
      } catch (e) { manuale(); }
    }
    function apriGuida() {
      if (document.getElementById('guidaSchermo')) return;
      var ov = document.createElement('div');
      ov.id = 'guidaSchermo';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:16px;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#1e1e24;border:1px solid #383842;border-radius:12px;padding:18px;max-width:520px;width:100%;color:#f4f4f5;font-size:.9rem;line-height:1.45;display:flex;flex-direction:column;gap:10px;max-height:92vh;overflow:auto;';
      box.innerHTML = '<strong style="font-size:1.05rem;">🖥 Schermo esterno su iPad</strong>' +
        '<div>1. Premi <b>uno</b> dei due pulsanti qui sotto: il link viene copiato.</div>' +
        '<div>2. Apri una <b>nuova finestra di Safari</b>: tieni premuta l\'icona di Safari nel Dock e scegli "Nuova finestra" (oppure ⌘N con la tastiera).</div>' +
        '<div>3. Nella nuova finestra tocca la barra degli indirizzi, <b>incolla</b> il link e premi Invio.</div>' +
        '<div>4. Trascina quella finestra sul monitor esterno.</div>' +
        '<div style="color:#a1a1aa;font-size:.8rem;">Puoi fare due finestre, una per il video e una per lo spartito. Il pulsante in alto diventa verde quando sono collegate.</div>';
      var riga = document.createElement('div');
      riga.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
      var cv = document.createElement('button'); cv.type = 'button'; cv.className = 'btn btn-primary'; cv.textContent = '📋 Copia link VIDEO';
      var cp = document.createElement('button'); cp.type = 'button'; cp.className = 'btn btn-primary'; cp.textContent = '📋 Copia link SPARTITO';
      var ch = document.createElement('button'); ch.type = 'button'; ch.className = 'btn'; ch.textContent = 'Chiudi';
      cv.addEventListener('click', function () { copia(urlRuolo('video'), cv); });
      cp.addEventListener('click', function () { copia(urlRuolo('pdf'), cp); });
      ch.addEventListener('click', function () { ov.remove(); });
      riga.appendChild(cv); riga.appendChild(cp); riga.appendChild(ch);
      box.appendChild(riga);
      ov.appendChild(box);
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
    }
    btnAiuto.textContent = '📋 Come si fa';
    btnAiuto.addEventListener('click', apriGuida);

    gruppo.appendChild(etichetta);
    gruppo.appendChild(btnVideo);
    gruppo.appendChild(btnPdf);
    gruppo.appendChild(btnAiuto);
    topBar.insertBefore(gruppo, btnBlocca);

    var collegati = { video: 0, pdf: 0 };

    function aggiornaPulsanti() {
      var ora = Date.now();
      var vOn = ora - collegati.video < 6000;
      var pOn = ora - collegati.pdf < 6000;
      btnVideo.textContent = (vOn ? '🟢 ' : '🎬 ') + 'Video';
      btnPdf.textContent = (pOn ? '🟢 ' : '🎼 ') + 'Spartito';
      btnVideo.classList.toggle('btn-green', vOn);
      btnPdf.classList.toggle('btn-green', pOn);
    }
    aggiornaPulsanti();

    function vaiAllaVista(testo) {
      var bottoni = topBar.querySelectorAll('button');
      for (var i = 0; i < bottoni.length; i++) {
        if (bottoni[i].textContent.indexOf(testo) !== -1) { bottoni[i].click(); return; }
      }
    }

    function descrizioneMedia() {
      if (typeof modalitaMedia === 'undefined' || modalitaMedia === 'none') return null;
      if (modalitaMedia === 'youtube') {
        var id = estraiIdYouTube(currentMediaUrl);
        return id ? { m: 'youtube', id: id } : null;
      }
      if (modalitaMedia === 'url') return { m: 'url', url: currentMediaUrl, nome: currentMediaName };
      return { m: 'local', nome: currentMediaName };
    }

    function descrizionePdf() {
      if (typeof pdfDoc === 'undefined' || !pdfDoc || !currentPdfName) return null;
      return { nome: currentPdfName, url: currentPdfUrl || '' };
    }

    function velocitaEffettiva() {
      if (modalitaMedia === 'youtube') return Math.max(0.25, parseFloat(sliderVel.value) || 1);
      return videoPlayer.playbackRate || 1;
    }

    function inviaStato() {
      if (!canale) return;
      var ora = Date.now();
      if (ora - collegati.video > 6000 && ora - collegati.pdf > 6000) return;
      var area = document.getElementById('areaPdf');
      try {
        canale.postMessage({
          tipo: 'stato',
          ts: ora,
          media: descrizioneMedia(),
          pdf: descrizionePdf(),
          t: getTempoCorrente(),
          play: isInRiproduzione(),
          rate: velocitaEffettiva(),
          scroll: (area && area.scrollHeight > 0) ? area.scrollTop / area.scrollHeight : 0
        });
      } catch (e) {}
    }

    if (canale) {
      canale.onmessage = function (ev) {
        var d = ev.data;
        if (!d) return;
        if (d.tipo === 'ciao' && (d.ruolo === 'video' || d.ruolo === 'pdf')) {
          var nuovo = Date.now() - collegati[d.ruolo] > 6000;
          collegati[d.ruolo] = Date.now();
          if (nuovo) {
            vaiAllaVista(d.ruolo === 'video' ? 'Solo PDF' : 'Solo Video');
            inviaStato();
          }
          aggiornaPulsanti();
        } else if (d.tipo === 'addio' && (d.ruolo === 'video' || d.ruolo === 'pdf')) {
          collegati[d.ruolo] = 0;
          aggiornaPulsanti();
        }
      };
    }

    // Eventi immediati del player: play, pausa, salto, cambio velocita'
    ['play', 'pause', 'seeked', 'ratechange', 'loadedmetadata'].forEach(function (nome) {
      videoPlayer.addEventListener(nome, inviaStato);
    });

    // Scorrimento dello spartito (al massimo ~12 volte al secondo)
    var areaPdfEl = document.getElementById('areaPdf');
    var scrollInAttesa = false;
    if (areaPdfEl) {
      areaPdfEl.addEventListener('scroll', function () {
        if (scrollInAttesa) return;
        scrollInAttesa = true;
        setTimeout(function () { scrollInAttesa = false; inviaStato(); }, 80);
      }, { passive: true });
    }

    // Battito regolare: tiene allineati tempo, brano e spartito
    setInterval(function () { inviaStato(); aggiornaPulsanti(); }, 300);
  }
})();
