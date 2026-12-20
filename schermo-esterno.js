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
      '<small>Tieni aperta la finestra principale di Jazzmagic.<br>Tocca lo schermo per vedere "Schermo intero" ed "Esci".</small>';
    document.body.appendChild(attesa);
    function mostraAttesa(testo) {
      attesa.style.display = 'flex';
      document.getElementById('attesaTesto').textContent = testo;
    }
    function nascondiAttesa() { attesa.style.display = 'none'; }

    var barra = document.createElement('div');
    barra.id = 'barraSchermo';
    barra.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9600;display:none;gap:8px;';
    function bottoneBarra(testo, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = testo;
      b.style.cssText = 'background:#282830;color:#f4f4f5;border:1px solid #555;border-radius:8px;padding:8px 12px;font-size:.85rem;cursor:pointer;';
      b.addEventListener('click', fn);
      return b;
    }
    function pienoSchermo() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      } catch (e) {}
    }
    barra.appendChild(bottoneBarra('⛶ Schermo intero', pienoSchermo));
    barra.appendChild(bottoneBarra('✕ Esci da schermo esterno', function () { location.href = location.pathname; }));
    document.body.appendChild(barra);
    var timerBarra = null;
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#barraSchermo')) return;
      barra.style.display = 'flex';
      clearTimeout(timerBarra);
      timerBarra = setTimeout(function () { barra.style.display = 'none'; }, 5000);
    });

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
    function richiediFile(kind, nome) {
      return new Promise(function (resolve) {
        if (!canale) { resolve(null); return; }
        var h = function (ev) {
          var d = ev.data;
          if (d && d.tipo === 'file' && d.kind === kind && d.nome === nome) {
            canale.removeEventListener('message', h);
            resolve(d.blob);
          }
        };
        canale.addEventListener('message', h);
        canale.postMessage({ tipo: 'richiedi-file', kind: kind, nome: nome });
        setTimeout(function () { canale.removeEventListener('message', h); resolve(null); }, 40000);
      });
    }
    async function ottieniFile(kind, nome) {
      for (var i = 0; i < 3; i++) {
        var b = await leggiDaDb(kind + ':' + nome);
        if (b) return b;
        await new Promise(function (r) { setTimeout(r, 600); });
      }
      mostraAttesa('Trasferisco "' + nome + '" dalla finestra principale...');
      var trasferito = await richiediFile(kind, nome);
      if (trasferito) nascondiAttesa();
      return trasferito;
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
          var blob = await ottieniFile('aud', m.nome);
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
          var blob = await ottieniFile('pdf', p.nome);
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
          if (caricando) return;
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
          if (caricando) return;
          chiavePdf = kp;
          nascondiAttesa();
          caricaPdfSecondario(s.pdf);
          return;
        }
        if (caricando) return;
        nascondiAttesa();
        var area = document.getElementById('areaPdf');
        if (area && area.scrollHeight > 0) {
          var target = null;
          if (typeof s.auto === 'number') {
            target = s.auto * Math.max(0, area.scrollHeight - area.clientHeight);
          } else if (typeof s.scroll === 'number') {
            target = s.scroll * area.scrollHeight;
          }
          if (target !== null && Math.abs(area.scrollTop - target) > 2) area.scrollTop = target;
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
    gruppo.style.cssText = 'display:flex;gap:6px;align-items:center;';
    var btnSchermo = document.createElement('button');
    btnSchermo.type = 'button'; btnSchermo.className = 'btn btn-sm';
    btnSchermo.textContent = '🖥 Schermo esterno';
    btnSchermo.title = 'Da premere nella SECONDA finestra: la trasforma in schermo esterno sincronizzato';
    var statoEl = document.createElement('span');
    statoEl.style.cssText = 'font-size:0.74rem;color:var(--green);white-space:nowrap;';
    gruppo.appendChild(btnSchermo);
    gruppo.appendChild(statoEl);
    topBar.insertBefore(gruppo, btnBlocca);

    var collegati = { video: 0, pdf: 0 };
    function aggiornaPulsanti() {
      var ora = Date.now(), t = [];
      if (ora - collegati.video < 6000) t.push('🟢 Video');
      if (ora - collegati.pdf < 6000) t.push('🟢 Spartito');
      statoEl.textContent = t.join('  ');
      btnSchermo.classList.toggle('btn-green', t.length > 0);
    }
    aggiornaPulsanti();

    function vaiAllaVista(testo) {
      var bottoni = topBar.querySelectorAll('button');
      for (var i = 0; i < bottoni.length; i++) {
        if (bottoni[i].textContent.indexOf(testo) !== -1) { bottoni[i].click(); return; }
      }
    }

    function urlRuolo(ruolo) {
      var u = new URL(location.href);
      u.search = '?schermo=' + ruolo;
      u.hash = '';
      return u.toString();
    }

    function apriScelta() {
      if (document.getElementById('sceltaSchermo')) return;
      var ov = document.createElement('div');
      ov.id = 'sceltaSchermo';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:16px;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#1e1e24;border:1px solid #383842;border-radius:12px;padding:18px;max-width:500px;width:100%;color:#f4f4f5;font-size:.9rem;line-height:1.45;display:flex;flex-direction:column;gap:10px;';
      box.innerHTML = '<strong style="font-size:1.05rem;">🖥 Schermo esterno</strong>' +
        '<div><b>1. Apri la suite in una seconda finestra</b><br>' +
        '<span style="color:#a1a1aa;font-size:.8rem;">Copia l\'indirizzo, apri una nuova finestra di Safari, incollalo nella barra e trascina la finestra sul monitor. ' +
        'Oppure prova "Apri in nuova scheda" e sposta la scheda in una finestra.</span></div>' +
        '<div><b>2. In quella seconda finestra premi di nuovo 🖥 Schermo esterno</b> e scegli cosa mostrare. ' +
        'La finestra principale deve restare aperta.</div>' +
        '<div style="color:#a1a1aa;font-size:.8rem;">Le due finestre devono essere nello stesso browser (entrambe Safari, non in navigazione privata).</div>';
      function pulsante(testo, classe, fn) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn ' + classe; b.textContent = testo;
        b.addEventListener('click', fn);
        return b;
      }
      function scegli(ruolo) {
        if (isInRiproduzione() && !confirm('Questa finestra sta riproducendo un brano e diventera\' lo schermo esterno. Continuare?')) return;
        location.href = urlRuolo(ruolo);
      }
      var indirizzo = location.origin + location.pathname;
      var rigaApri = document.createElement('div');
      rigaApri.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
      var bCopia = pulsante('📋 Copia indirizzo', '', function () {
        var ok = function () { var t = bCopia.textContent; bCopia.textContent = '✅ Copiato!'; setTimeout(function () { bCopia.textContent = t; }, 2000); };
        var man = function () { window.prompt('Copia questo indirizzo:', indirizzo); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(indirizzo).then(ok, man); else man(); } catch (e) { man(); }
      });
      var aApri = document.createElement('a');
      aApri.href = indirizzo; aApri.target = '_blank'; aApri.className = 'btn'; aApri.style.textDecoration = 'none';
      aApri.textContent = '↗ Apri in nuova scheda';
      rigaApri.appendChild(bCopia); rigaApri.appendChild(aApri);
      box.appendChild(rigaApri);
      var tit2 = document.createElement('div');
      tit2.innerHTML = '<b>Cosa deve mostrare QUESTA finestra?</b> <span style="color:#a1a1aa;font-size:.8rem;">(da premere solo nella seconda)</span>';
      box.appendChild(tit2);
      box.appendChild(pulsante('🎬 Solo il VIDEO', 'btn-primary', function () { scegli('video'); }));
      box.appendChild(pulsante('🎼 Solo lo SPARTITO', 'btn-primary', function () { scegli('pdf'); }));
      box.appendChild(pulsante('Annulla', '', function () { ov.remove(); }));
      ov.appendChild(box);
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
    }
    btnSchermo.addEventListener('click', apriScelta);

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

    // Stessa interpolazione usata dalla suite per la "Sync Auto" dello scroll registrato
    function scrollDaTraccia(t) {
      var y = puntiScroll[0].y;
      for (var i = 0; i < puntiScroll.length - 1; i++) {
        var p1 = puntiScroll[i], p2 = puntiScroll[i + 1];
        if (t >= p1.t && t <= p2.t) {
          y = p1.y + ((t - p1.t) / Math.max(0.001, p2.t - p1.t)) * (p2.y - p1.y);
          break;
        } else if (t > p2.t) { y = p2.y; }
      }
      return y;
    }

    function inviaStato() {
      if (!canale) return;
      var ora = Date.now();
      if (ora - collegati.video > 6000 && ora - collegati.pdf > 6000) return;
      var area = document.getElementById('areaPdf');
      var autoScroll = null;
      try {
        if (syncAutoAttivo && !registrandoScroll && puntiScroll.length > 1) autoScroll = scrollDaTraccia(getTempoCorrente());
      } catch (e) { autoScroll = null; }
      try {
        canale.postMessage({
          tipo: 'stato',
          ts: ora,
          media: descrizioneMedia(),
          pdf: descrizionePdf(),
          t: getTempoCorrente(),
          play: isInRiproduzione(),
          rate: velocitaEffettiva(),
          scroll: (area && area.scrollHeight > 0) ? area.scrollTop / area.scrollHeight : 0,
          auto: autoScroll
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
        } else if (d.tipo === 'richiedi-file') {
          var lista = (d.kind === 'pdf') ? filesPdfLocali : filesMediaLocali;
          var trovato = null;
          for (var k = 0; k < lista.length; k++) { if (lista[k].name === d.nome) { trovato = lista[k]; break; } }
          if (trovato) { try { canale.postMessage({ tipo: 'file', kind: d.kind, nome: d.nome, blob: trovato }); } catch (e) {} }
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
