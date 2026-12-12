(function() {
  const urlParams = new URLSearchParams(window.location.search);
  const isRicevitoreEsteso = urlParams.get('extvideo') === '1';

  // Funzione condivisa per salvare/leggere il file video locale in IndexedDB
  function salvaFileVideoEstesoInDb(fileBlob, fileName) {
    if (!window.indexedDB || !fileBlob) return;
    try {
      const req = indexedDB.open('JazzmagicLocalDB_v2', 1);
      req.onupgradeneeded = function(e) {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('session')) d.createObjectStore('session', { keyPath: 'k' });
      };
      req.onsuccess = function(e) {
        const db = e.target.result;
        const tx = db.transaction('session', 'readwrite');
        tx.objectStore('session').put({ k: 'ext_live_video', n: fileName || 'video.mp4', b: fileBlob, ts: Date.now() });
      };
    } catch (err) {}
  }

  function leggiFileVideoEstesoDaDb(callback) {
    if (!window.indexedDB) return;
    try {
      const req = indexedDB.open('JazzmagicLocalDB_v2', 1);
      req.onupgradeneeded = function(e) {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('session')) d.createObjectStore('session', { keyPath: 'k' });
      };
      req.onsuccess = function(e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('session')) return;
        const tx = db.transaction('session', 'readonly');
        const g = tx.objectStore('session').get('ext_live_video');
        g.onsuccess = function() {
          if (g.result && g.result.b) {
            callback(g.result);
          }
        };
      };
    } catch (err) {}
  }

  // =========================================================================
  // MODALITÀ 1: FINESTRA RICEVITORE SUL MONITOR ESTESO (?extvideo=1)
  // =========================================================================
  if (isRicevitoreEsteso) {
    document.title = 'Jazzmagic 1.4 - Video Esteso';
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin:0;padding:0;width:100vw;height:100vh;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif;';

    const styleExt = document.createElement('style');
    styleExt.textContent = [
      '#extStage { width:100vw; height:100vh; max-width:177.78vh; max-height:56.25vw; background:#050507; display:flex; align-items:center; justify-content:center; position:relative; }',
      'video, iframe { width:100% !important; height:100% !important; border:none; object-fit:contain; background:#000; }',
      '.ext-msg { color:#e4e4e7; font-size:1.1rem; text-align:center; padding:24px; line-height:1.5; }',
      '.ext-badge { position:fixed; top:10px; right:12px; background:rgba(20,20,25,0.85); color:#eab308; border:1px solid #383842; padding:6px 12px; border-radius:6px; font-size:0.78rem; z-index:999; pointer-events:none; }',
      '#btnUnlockOverlay { position:fixed; inset:0; background:rgba(0,0,0,0.75); display:none; align-items:center; justify-content:center; z-index:1000; cursor:pointer; }',
      '#btnUnlockOverlay button { background:#10b981; color:#052e16; border:none; padding:16px 28px; border-radius:12px; font-size:1.1rem; font-weight:700; box-shadow:0 10px 30px rgba(0,0,0,0.6); cursor:pointer; }'
    ].join('');
    document.head.appendChild(styleExt);

    const badge = document.createElement('div');
    badge.className = 'ext-badge';
    badge.textContent = '🎸 Monitor Esteso Video (Orizzontale Bloccato)';
    document.body.appendChild(badge);

    const unlockOverlay = document.createElement('div');
    unlockOverlay.id = 'btnUnlockOverlay';
    unlockOverlay.innerHTML = '<button type="button">▶ Tocca qui per avviare il Video sullo Schermo Esteso</button>';
    document.body.appendChild(unlockOverlay);

    const stage = document.createElement('div');
    stage.id = 'extStage';
    stage.innerHTML = '<div class="ext-msg">🖥️ <strong>Schermo Esteso Prontissimo!</strong><br><span style="color:#a1a1aa;font-size:0.9rem;">Torna sulla finestra principale dell\'iPad, tocca <b>Schermo Esteso</b> e premi <b>Play</b>.</span></div>';
    document.body.appendChild(stage);

    const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('jazzmagic_dual_sync_v1') : null;
    let extVid = null;
    let extYt = null;
    let currentExtKey = '';
    let currentExtType = 'none';
    let lastLocalObjectUrl = null;
    let loadingLocalFromDb = false;

    unlockOverlay.addEventListener('click', function() {
      unlockOverlay.style.display = 'none';
      if (extVid) {
        extVid.muted = true;
        extVid.play().catch(function() {});
      }
    });

    function montaVideoElement(urlVideo, data) {
      extYt = null;
      stage.innerHTML = '';
      extVid = document.createElement('video');
      extVid.src = urlVideo;
      extVid.playsInline = true;
      extVid.setAttribute('playsinline', '');
      extVid.setAttribute('webkit-playsinline', '');
      extVid.muted = true;
      extVid.defaultMuted = true;
      extVid.controls = false;
      stage.appendChild(extVid);

      extVid.addEventListener('loadedmetadata', function() {
        extVid.currentTime = data.time || 0;
        extVid.playbackRate = data.rate || 1;
        if (data.playing) {
          const p = extVid.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function() {
              unlockOverlay.style.display = 'flex';
            });
          }
        }
      }, { once: true });
    }

    function aggiornaStatoRicevitore(data) {
      if (!data) return;

      if (data.type === 'close') {
        unlockOverlay.style.display = 'none';
        if (lastLocalObjectUrl) {
          try { URL.revokeObjectURL(lastLocalObjectUrl); } catch (e) {}
          lastLocalObjectUrl = null;
        }
        currentExtType = 'none';
        currentExtKey = '';
        extVid = null;
        extYt = null;
        stage.innerHTML = '<div class="ext-msg">🖥️ <strong>Schermo Esteso in pausa</strong><br><span style="color:#a1a1aa;font-size:0.9rem;">Premi nuovamente <b>Schermo Esteso</b> sull\'iPad per riattivare il video.</span></div>';
        return;
      }

      if (data.type === 'none') {
        if (currentExtType !== 'none') {
          unlockOverlay.style.display = 'none';
          currentExtType = 'none';
          currentExtKey = '';
          extVid = null;
          extYt = null;
          stage.innerHTML = '<div class="ext-msg">🖥️ <strong>In attesa del video dall\'iPad...</strong><br><span style="color:#a1a1aa;font-size:0.9rem;">Carica un file video locale, un link Aruba o YouTube sull\'iPad.</span></div>';
        }
        return;
      }

      if (data.type === 'local_db') {
        const key = 'local_db:' + (data.name || '') + ':' + (data.ts || '');
        if (currentExtType !== 'local_db' || currentExtKey !== key) {
          if (loadingLocalFromDb) return;
          loadingLocalFromDb = true;
          leggiFileVideoEstesoDaDb(function(record) {
            loadingLocalFromDb = false;
            currentExtType = 'local_db';
            currentExtKey = key;
            if (lastLocalObjectUrl) {
              try { URL.revokeObjectURL(lastLocalObjectUrl); } catch (e) {}
            }
            lastLocalObjectUrl = URL.createObjectURL(record.b);
            montaVideoElement(lastLocalObjectUrl, data);
          });
          return;
        }
        if (extVid) {
          if (Math.abs(extVid.playbackRate - (data.rate || 1)) > 0.01) {
            extVid.playbackRate = data.rate || 1;
          }
          if (Math.abs(extVid.currentTime - (data.time || 0)) > 0.25) {
            extVid.currentTime = data.time || 0;
          }
          if (data.playing && extVid.paused) {
            const p = extVid.play();
            if (p && typeof p.catch === 'function') {
              p.catch(function() {
                unlockOverlay.style.display = 'flex';
              });
            }
          } else if (!data.playing && !extVid.paused) {
            extVid.pause();
          }
        }
      } else if (data.type === 'video' && data.src) {
        const key = 'video:' + data.src;
        if (currentExtType !== 'video' || currentExtKey !== key) {
          currentExtType = 'video';
          currentExtKey = key;
          montaVideoElement(data.src, data);
        }
        if (extVid) {
          if (Math.abs(extVid.playbackRate - (data.rate || 1)) > 0.01) {
            extVid.playbackRate = data.rate || 1;
          }
          if (Math.abs(extVid.currentTime - (data.time || 0)) > 0.25) {
            extVid.currentTime = data.time || 0;
          }
          if (data.playing && extVid.paused) {
            const p = extVid.play();
            if (p && typeof p.catch === 'function') {
              p.catch(function() {
                unlockOverlay.style.display = 'flex';
              });
            }
          } else if (!data.playing && !extVid.paused) {
            extVid.pause();
          }
        }
      } else if (data.type === 'youtube' && data.src) {
        const key = 'yt:' + data.src;
        if (currentExtType !== 'youtube' || currentExtKey !== key) {
          currentExtType = 'youtube';
          currentExtKey = key;
          extVid = null;
          stage.innerHTML = '';
          extYt = document.createElement('iframe');
          const startSec = Math.floor(data.time || 0);
          const originParam = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '&origin=' + encodeURIComponent(window.location.origin) : '';
          extYt.src = 'https://www.youtube.com/embed/' + data.src + '?autoplay=' + (data.playing ? '1' : '0') + '&rel=0&playsinline=1&enablejsapi=1&start=' + startSec + originParam;
          extYt.allow = 'autoplay; fullscreen; encrypted-media';
          extYt.allowFullscreen = true;
          stage.appendChild(extYt);
        } else if (extYt && extYt.contentWindow) {
          const cmd = data.playing ? 'playVideo' : 'pauseVideo';
          extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: cmd, args: [] }), '*');
          if (data.seek) {
            extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [data.time || 0, true] }), '*');
          }
          extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [data.rate || 1] }), '*');
        }
      }
    }

    if (bc) {
      bc.onmessage = function(ev) { aggiornaStatoRicevitore(ev.data); };
      bc.postMessage({ type: 'receiver_ready' });
    }
    window.addEventListener('storage', function(ev) {
      if (ev.key === 'jazzmagic_dual_state' && ev.newValue) {
        try { aggiornaStatoRicevitore(JSON.parse(ev.newValue)); } catch (e) {}
      }
    });

    // Polling rapido ogni 120ms direttamente da localStorage + IndexedDB (garantisce funzionamento anche su iPadOS quando Safari sospende BroadcastChannel tra finestre separate)
    setInterval(function() {
      try {
        const saved = localStorage.getItem('jazzmagic_dual_state');
        if (saved) aggiornaStatoRicevitore(JSON.parse(saved));
      } catch (e) {}
    }, 120);

    return;
  }

  // =========================================================================
  // MODALITÀ 2: SUITE PRINCIPALE (IPAD / COMPUTER) - VERSIONE 1.4
  // =========================================================================
  document.title = 'Jazzmagic Guitar Studio Suite 1.4';
  const titoloLogin = document.querySelector('.box-login h1');
  if (titoloLogin) titoloLogin.textContent = 'Jazzmagic Guitar Studio Suite 1.4';
  const badgeTop = document.querySelector('.brand-badge');
  if (badgeTop) badgeTop.textContent = '🎸 Jazzmagic 1.4';

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.box-pitch,.box-tools{background:#141419;border:1px solid var(--border);border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px;margin-top:4px}',
    '.badge-mem{font-size:0.7rem;color:var(--green);text-align:center;padding:2px 0}',
    '.tuner-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}',
    '.btn-note{background:var(--bg-card);color:var(--text-main);border:1px solid var(--border);padding:4px 2px;border-radius:4px;font-size:0.74rem;cursor:pointer;font-weight:600}',
    '.btn-note.active{background:var(--gold);color:#09090b;border-color:var(--gold)}',

    /* LAYOUT DUAL-SCREEN SU IPAD / PRINCIPALE: nasconde il video locale sull'iPad e allarga il PDF */
    'body.dual-screen-active .divisore { display: none !important; }',
    'body.dual-screen-active .media-box { min-height: 54px !important; flex: 0 0 auto !important; background: #141419 !important; border-style: dashed !important; }',
    'body.dual-screen-active .media-box video, body.dual-screen-active .media-box #ytContainer, body.dual-screen-active .media-box #placeholderMedia { display: none !important; }',
    'body.dual-screen-active .pannello-sx { width: 34% !important; min-width: 280px !important; }',
    'body.dual-screen-active .pannello-dx { width: 66% !important; flex: 1 !important; }',

    /* ADATTAMENTO IPAD VERTICALE (PORTRAIT) */
    '@media (orientation: portrait) {',
    '  .workspace { flex-direction: column !important; }',
    '  .divisore { display: none !important; }',
    '  .pannello-sx { width: 100% !important; height: auto !important; max-height: 44vh; border-bottom: 1px solid var(--border); }',
    '  .pannello-dx { width: 100% !important; flex: 1 !important; height: auto !important; }',
    '  body.dual-screen-active .workspace { flex-direction: column-reverse !important; }',
    '  body.dual-screen-active .pannello-dx { width: 100% !important; flex: 1 1 auto !important; height: auto !important; }',
    '  body.dual-screen-active .pannello-sx { width: 100% !important; max-height: 36vh !important; flex: 0 0 auto !important; border-top: 1px solid var(--border); border-bottom: none; }',
    '  body.dual-screen-active .media-box { display: none !important; }',
    '}'
  ].join('');
  document.head.appendChild(styleEl);

  const controlsBox = document.querySelector('.controls-box');

  // --- PANNELLO INTONAZIONE ---
  const boxPitch = document.createElement('div');
  boxPitch.className = 'box-pitch';

  const rigaTop = document.createElement('div');
  rigaTop.className = 'row-flex';
  rigaTop.style.justifyContent = 'space-between';

  const labelTitolo = document.createElement('span');
  labelTitolo.style.cssText = 'font-size:0.8rem;font-weight:600;color:#facc15';
  labelTitolo.appendChild(document.createTextNode('🎛️ Intonazione: '));
  const spanRiepilogo = document.createElement('span');
  spanRiepilogo.textContent = '0 st | 0 ct (440.0 Hz)';
  labelTitolo.appendChild(spanRiepilogo);

  const gruppoPreset = document.createElement('div');
  gruppoPreset.style.cssText = 'display:flex;gap:4px';
  const btn432 = document.createElement('button');
  btn432.type = 'button'; btn432.className = 'btn btn-sm'; btn432.textContent = '432 Hz';
  const btn440 = document.createElement('button');
  btn440.type = 'button'; btn440.className = 'btn btn-sm btn-gold'; btn440.textContent = '440 Hz';
  gruppoPreset.appendChild(btn432); gruppoPreset.appendChild(btn440);
  rigaTop.appendChild(labelTitolo); rigaTop.appendChild(gruppoPreset);

  const rigaSemi = document.createElement('div');
  rigaSemi.className = 'row-flex';
  const lblSemi = document.createElement('span');
  lblSemi.style.cssText = 'font-size:0.76rem;min-width:85px';
  lblSemi.appendChild(document.createTextNode('Semitoni: '));
  const valSemi = document.createElement('strong'); valSemi.textContent = '0';
  lblSemi.appendChild(valSemi);
  const btnSemiMeno = document.createElement('button');
  btnSemiMeno.type = 'button'; btnSemiMeno.className = 'btn btn-sm'; btnSemiMeno.textContent = '-1';
  const sliderSemi = document.createElement('input');
  sliderSemi.type = 'range'; sliderSemi.min = '-12'; sliderSemi.max = '12'; sliderSemi.step = '1'; sliderSemi.value = '0';
  sliderSemi.style.cssText = 'flex:1;accent-color:var(--gold)';
  const btnSemiPiu = document.createElement('button');
  btnSemiPiu.type = 'button'; btnSemiPiu.className = 'btn btn-sm'; btnSemiPiu.textContent = '+1';
  rigaSemi.appendChild(lblSemi); rigaSemi.appendChild(btnSemiMeno); rigaSemi.appendChild(sliderSemi); rigaSemi.appendChild(btnSemiPiu);

  const rigaCent = document.createElement('div');
  rigaCent.className = 'row-flex';
  const lblCent = document.createElement('span');
  lblCent.style.cssText = 'font-size:0.76rem;min-width:85px';
  lblCent.appendChild(document.createTextNode('Centesimi: '));
  const valCent = document.createElement('strong'); valCent.textContent = '0';
  lblCent.appendChild(valCent);
  const btnCentMeno = document.createElement('button');
  btnCentMeno.type = 'button'; btnCentMeno.className = 'btn btn-sm'; btnCentMeno.textContent = '-1';
  const sliderCent = document.createElement('input');
  sliderCent.type = 'range'; sliderCent.min = '-100'; sliderCent.max = '100'; sliderCent.step = '0.1'; sliderCent.value = '0';
  sliderCent.style.cssText = 'flex:1;accent-color:var(--gold)';
  const btnCentPiu = document.createElement('button');
  btnCentPiu.type = 'button'; btnCentPiu.className = 'btn btn-sm'; btnCentPiu.textContent = '+1';
  rigaCent.appendChild(lblCent); rigaCent.appendChild(btnCentMeno); rigaCent.appendChild(sliderCent); rigaCent.appendChild(btnCentPiu);

  const avvisoYtPitch = document.createElement('div');
  avvisoYtPitch.style.cssText = 'display:none;font-size:0.72rem;color:#fca5a5';
  avvisoYtPitch.textContent = 'Nota: il cambio intonazione agisce su file locali (MP3/MP4) e URL diretti, non su YouTube.';

  boxPitch.appendChild(rigaTop); boxPitch.appendChild(rigaSemi); boxPitch.appendChild(rigaCent); boxPitch.appendChild(avvisoYtPitch);

  // --- PANNELLO ACCORDATORE & METRONOMO ---
  const boxTools = document.createElement('div');
  boxTools.className = 'box-tools';

  const rigaMetro = document.createElement('div');
  rigaMetro.className = 'row-flex';
  rigaMetro.style.justifyContent = 'space-between';

  const lblMetro = document.createElement('span');
  lblMetro.style.cssText = 'font-size:0.78rem;font-weight:600;color:#60a5fa';
  lblMetro.appendChild(document.createTextNode('⏱️ Metronomo: '));
  const valBpm = document.createElement('strong'); valBpm.textContent = '100';
  lblMetro.appendChild(valBpm);
  lblMetro.appendChild(document.createTextNode(' BPM'));

  const ctrlMetro = document.createElement('div');
  ctrlMetro.style.cssText = 'display:flex;gap:4px;align-items:center';
  const btnBpmMeno = document.createElement('button');
  btnBpmMeno.type = 'button'; btnBpmMeno.className = 'btn btn-sm'; btnBpmMeno.textContent = '-';
  const sliderBpm = document.createElement('input');
  sliderBpm.type = 'range'; sliderBpm.min = '40'; sliderBpm.max = '240'; sliderBpm.step = '1'; sliderBpm.value = '100';
  sliderBpm.style.cssText = 'width:85px;accent-color:var(--accent)';
  const btnBpmPiu = document.createElement('button');
  btnBpmPiu.type = 'button'; btnBpmPiu.className = 'btn btn-sm'; btnBpmPiu.textContent = '+';
  const btnTap = document.createElement('button');
  btnTap.type = 'button'; btnTap.className = 'btn btn-sm'; btnTap.textContent = 'Tap';
  const btnMetroStart = document.createElement('button');
  btnMetroStart.type = 'button'; btnMetroStart.className = 'btn btn-sm'; btnMetroStart.textContent = '▶ Start';

  ctrlMetro.appendChild(btnBpmMeno); ctrlMetro.appendChild(sliderBpm); ctrlMetro.appendChild(btnBpmPiu);
  ctrlMetro.appendChild(btnTap); ctrlMetro.appendChild(btnMetroStart);
  rigaMetro.appendChild(lblMetro); rigaMetro.appendChild(ctrlMetro);

  const lblTuner = document.createElement('div');
  lblTuner.style.cssText = 'font-size:0.75rem;color:var(--text-muted);display:flex;justify-content:space-between';
  lblTuner.innerHTML = '<span>🎸 Diapason Chitarra (segue l\'intonazione attiva):</span><span id="tunerHzInfo">La = 440.0 Hz</span>';

  const tunerGrid = document.createElement('div');
  tunerGrid.className = 'tuner-grid';
  const corde = [
    { nome: '6ª E2', semi: -29 },
    { nome: '5ª A2', semi: -24 },
    { nome: '4ª D3', semi: -19 },
    { nome: '3ª G3', semi: -14 },
    { nome: '2ª B3', semi: -10 },
    { nome: '1ª E4', semi: -5 }
  ];
  const noteBtns = [];
  corde.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn-note'; b.textContent = c.nome;
    b.dataset.semi = c.semi;
    tunerGrid.appendChild(b);
    noteBtns.push(b);
  });

  boxTools.appendChild(rigaMetro); boxTools.appendChild(lblTuner); boxTools.appendChild(tunerGrid);

  if (controlsBox) {
    controlsBox.appendChild(boxPitch);
    controlsBox.appendChild(boxTools);
  }

  const sidebar = document.getElementById('sidebarLibreria');
  if (sidebar) {
    const badgeMem = document.createElement('div');
    badgeMem.className = 'badge-mem';
    badgeMem.textContent = '💾 Memoria locale & preset brani attivi';
    const listeEl = sidebar.querySelector('.liste-libreria');
    if (listeEl) sidebar.insertBefore(badgeMem, listeEl);
  }

  let audioCtx = null;
  let mediaNode = null;
  let pitchEngine = null;
  let pitchSemitoni = 0;
  let pitchCentesimi = 0;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function initPitchEngine() {
    if (mediaNode || typeof videoPlayer === 'undefined') return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    mediaNode = ctx.createMediaElementSource(videoPlayer);

    const dryG = ctx.createGain();
    const wetG = ctx.createGain();
    dryG.gain.value = 1;
    wetG.gain.value = 0;

    const bufLen = ctx.sampleRate * 2;
    const sawBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const winBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const sD = sawBuf.getChannelData(0);
    const wD = winBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const p = i / bufLen;
      sD[i] = p;
      wD[i] = Math.sin(Math.PI * p);
    }

    const GRAIN = 0.085;
    const d1 = ctx.createDelay(1.0);
    const d2 = ctx.createDelay(1.0);
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0;
    g2.gain.value = 0;

    const lfo1 = ctx.createBufferSource();
    const lfo2 = ctx.createBufferSource();
    lfo1.buffer = sawBuf;
    lfo2.buffer = sawBuf;
    lfo1.loop = true;
    lfo2.loop = true;

    const depth1 = ctx.createGain();
    const depth2 = ctx.createGain();
    depth1.gain.value = GRAIN;
    depth2.gain.value = GRAIN;

    lfo1.connect(depth1);
    depth1.connect(d1.delayTime);
    lfo2.connect(depth2);
    depth2.connect(d2.delayTime);

    const wLfo1 = ctx.createBufferSource();
    const wLfo2 = ctx.createBufferSource();
    wLfo1.buffer = winBuf;
    wLfo2.buffer = winBuf;
    wLfo1.loop = true;
    wLfo2.loop = true;

    wLfo1.connect(g1.gain);
    wLfo2.connect(g2.gain);

    mediaNode.connect(dryG);
    dryG.connect(ctx.destination);
    mediaNode.connect(d1);
    d1.connect(g1);
    g1.connect(wetG);
    mediaNode.connect(d2);
    d2.connect(g2);
    g2.connect(wetG);
    wetG.connect(ctx.destination);

    const t0 = ctx.currentTime + 0.02;
    lfo1.start(t0, 0);
    wLfo1.start(t0, 0);
    lfo2.start(t0, 1.0);
    wLfo2.start(t0, 1.0);

    pitchEngine = { dryG, wetG, lfo1, lfo2, wLfo1, wLfo2, GRAIN };
  }

  if (typeof videoPlayer !== 'undefined') {
    videoPlayer.addEventListener('play', function() {
      initPitchEngine();
      ensureAudioCtx();
      aggiornaPitch(false);
    });
  }

  const PITCH_TRACKS_KEY = 'jazzmagic_pitch_tracks_v1';

  function salvaPresetBrano() {
    if (typeof currentMediaName === 'undefined' || !currentMediaName) return;
    try {
      const archivio = JSON.parse(localStorage.getItem(PITCH_TRACKS_KEY) || '{}');
      archivio[currentMediaName] = { st: pitchSemitoni, ct: pitchCentesimi };
      localStorage.setItem(PITCH_TRACKS_KEY, JSON.stringify(archivio));
    } catch (e) {}
  }

  function caricaPresetBrano(nome) {
    if (!nome) return;
    try {
      const archivio = JSON.parse(localStorage.getItem(PITCH_TRACKS_KEY) || '{}');
      if (archivio[nome]) {
        pitchSemitoni = archivio[nome].st || 0;
        pitchCentesimi = archivio[nome].ct || 0;
        sliderSemi.value = pitchSemitoni;
        sliderCent.value = pitchCentesimi;
        aggiornaPitch(false);
      }
    } catch (e) {}
  }

  let tunerOsc = null;
  let tunerGain = null;
  let activeNoteBtn = null;

  function stopTunerNote() {
    if (tunerOsc) {
      try { tunerOsc.stop(); tunerOsc.disconnect(); } catch (e) {}
      tunerOsc = null;
    }
    if (activeNoteBtn) {
      activeNoteBtn.classList.remove('active');
      activeNoteBtn = null;
    }
  }

  function aggiornaPitch(salva) {
    if (salva === undefined) salva = true;
    const tc = pitchSemitoni * 100 + pitchCentesimi;
    const rt = Math.pow(2, tc / 1200);
    const hz = 440 * rt;

    valSemi.textContent = (pitchSemitoni > 0 ? '+' : '') + pitchSemitoni;
    valCent.textContent = (pitchCentesimi > 0 ? '+' : '') + Number(pitchCentesimi.toFixed(1));
    spanRiepilogo.textContent =
      (pitchSemitoni > 0 ? '+' : '') + pitchSemitoni + ' st | ' +
      (pitchCentesimi > 0 ? '+' : '') + Number(pitchCentesimi.toFixed(1)) + ' ct (' + hz.toFixed(1) + ' Hz)';

    const tunerHzEl = document.getElementById('tunerHzInfo');
    if (tunerHzEl) tunerHzEl.textContent = 'La = ' + hz.toFixed(1) + ' Hz';

    if (tunerOsc && activeNoteBtn && audioCtx) {
      const semiNota = parseFloat(activeNoteBtn.dataset.semi);
      tunerOsc.frequency.setTargetAtTime(hz * Math.pow(2, semiNota / 12), audioCtx.currentTime, 0.01);
    }

    const is432 = pitchSemitoni === 0 && Math.abs(pitchCentesimi - (-31.77)) < 0.2;
    const is440 = pitchSemitoni === 0 && Math.abs(pitchCentesimi) < 0.05;
    btn432.classList.toggle('btn-gold', is432);
    btn440.classList.toggle('btn-gold', is440);

    if (typeof modalitaMedia !== 'undefined') {
      avvisoYtPitch.style.display = (modalitaMedia === 'youtube' && Math.abs(tc) > 0.05) ? 'block' : 'none';
      if ((modalitaMedia === 'local' || modalitaMedia === 'url') && !videoPlayer.paused && !mediaNode) {
        initPitchEngine();
      }
    }

    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    if (pitchEngine && audioCtx) {
      const active = Math.abs(tc) > 0.05;
      pitchEngine.dryG.gain.setTargetAtTime(active ? 0 : 1, audioCtx.currentTime, 0.015);
      pitchEngine.wetG.gain.setTargetAtTime(active ? 1 : 0, audioCtx.currentTime, 0.015);
      const freq = (1 - rt) / pitchEngine.GRAIN;
      const rate = freq * 2;
      pitchEngine.lfo1.playbackRate.value = rate;
      pitchEngine.lfo2.playbackRate.value = rate;
      pitchEngine.wLfo1.playbackRate.value = Math.abs(rate);
      pitchEngine.wLfo2.playbackRate.value = Math.abs(rate);
    }

    if (salva) salvaPresetBrano();
  }

  sliderSemi.addEventListener('input', function(e) { pitchSemitoni = parseInt(e.target.value, 10) || 0; aggiornaPitch(true); });
  sliderCent.addEventListener('input', function(e) { pitchCentesimi = parseFloat(e.target.value) || 0; aggiornaPitch(true); });
  btnSemiMeno.addEventListener('click', function() { pitchSemitoni = Math.max(-12, pitchSemitoni - 1); sliderSemi.value = pitchSemitoni; aggiornaPitch(true); });
  btnSemiPiu.addEventListener('click', function() { pitchSemitoni = Math.min(12, pitchSemitoni + 1); sliderSemi.value = pitchSemitoni; aggiornaPitch(true); });
  btnCentMeno.addEventListener('click', function() { pitchCentesimi = Math.max(-100, Number((pitchCentesimi - 1).toFixed(1))); sliderCent.value = pitchCentesimi; aggiornaPitch(true); });
  btnCentPiu.addEventListener('click', function() { pitchCentesimi = Math.min(100, Number((pitchCentesimi + 1).toFixed(1))); sliderCent.value = pitchCentesimi; aggiornaPitch(true); });
  btn432.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = Number((1200 * Math.log2(432 / 440)).toFixed(2)); sliderSemi.value = 0; sliderCent.value = pitchCentesimi; aggiornaPitch(true); });
  btn440.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = 0; sliderSemi.value = 0; sliderCent.value = 0; aggiornaPitch(true); });

  noteBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      const wasSame = (activeNoteBtn === btn);
      stopTunerNote();
      if (wasSame) return;

      const ctx = ensureAudioCtx();
      if (!ctx) return;

      const tc = pitchSemitoni * 100 + pitchCentesimi;
      const baseA4 = 440 * Math.pow(2, tc / 1200);
      const semiNota = parseFloat(btn.dataset.semi);
      const freq = baseA4 * Math.pow(2, semiNota / 12);

      tunerOsc = ctx.createOscillator();
      tunerGain = ctx.createGain();
      tunerOsc.type = 'triangle';
      tunerOsc.frequency.setValueAtTime(freq, ctx.currentTime);

      tunerGain.gain.setValueAtTime(0.001, ctx.currentTime);
      tunerGain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.04);

      tunerOsc.connect(tunerGain);
      tunerGain.connect(ctx.destination);
      tunerOsc.start();

      activeNoteBtn = btn;
      btn.classList.add('active');
    });
  });

  // --- METRONOMO ---
  let metroBpm = 100;
  let metroTimer = null;
  let metroBeat = 0;
  let tapTimes = [];

  function setBpm(nuovo) {
    metroBpm = Math.min(240, Math.max(40, Math.round(nuovo)));
    valBpm.textContent = metroBpm;
    sliderBpm.value = metroBpm;
    if (metroTimer) {
      stopMetronomo();
      startMetronomo();
    }
  }

  function clickMetronomo() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const isAccent = (metroBeat % 4 === 0);
    osc.frequency.setValueAtTime(isAccent ? 1150 : 820, ctx.currentTime);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
    metroBeat++;
  }

  function startMetronomo() {
    if (metroTimer) return;
    ensureAudioCtx();
    metroBeat = 0;
    clickMetronomo();
    metroTimer = setInterval(clickMetronomo, 60000 / metroBpm);
    btnMetroStart.textContent = '⏹ Stop';
    btnMetroStart.classList.add('btn-red');
  }

  function stopMetronomo() {
    if (metroTimer) {
      clearInterval(metroTimer);
      metroTimer = null;
    }
    btnMetroStart.textContent = '▶ Start';
    btnMetroStart.classList.remove('btn-red');
  }

  sliderBpm.addEventListener('input', function(e) { setBpm(parseInt(e.target.value, 10)); });
  btnBpmMeno.addEventListener('click', function() { setBpm(metroBpm - 1); });
  btnBpmPiu.addEventListener('click', function() { setBpm(metroBpm + 1); });
  btnMetroStart.addEventListener('click', function() { metroTimer ? stopMetronomo() : startMetronomo(); });

  btnTap.addEventListener('click', function() {
    const now = performance.now();
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes = [];
    tapTimes.push(now);
    if (tapTimes.length > 4) tapTimes.shift();
    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      setBpm(60000 / (sum / (tapTimes.length - 1)));
    }
  });

  // --- PERSISTENZA LOCALE INDEXEDDB + SALVATAGGIO FILE VIDEO PER SCHERMO ESTESO ---
  let dbLocale = null;
  let currentLocalFileTs = 0;

  if (window.indexedDB) {
    const reqDb = indexedDB.open('JazzmagicLocalDB_v2', 1);
    reqDb.onupgradeneeded = function(e) {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('session')) d.createObjectStore('session', { keyPath: 'k' });
    };
    reqDb.onsuccess = function(e) {
      dbLocale = e.target.result;
      const tx = dbLocale.transaction(['files', 'session'], 'readonly');
      tx.objectStore('files').getAll().onsuccess = function(ev) {
        (ev.target.result || []).forEach(function(x) {
          const fl = new File([x.b], x.n, { type: x.b.type });
          if (x.t === 'pdf' && typeof filesPdfLocali !== 'undefined' && !filesPdfLocali.some(i => i.name === fl.name)) {
            filesPdfLocali.push(fl);
          }
          if (x.t === 'aud' && typeof filesMediaLocali !== 'undefined' && !filesMediaLocali.some(i => i.name === fl.name)) {
            filesMediaLocali.push(fl);
          }
        });
        if (typeof filesMediaLocali !== 'undefined') filesMediaLocali.sort((a, b) => a.name.localeCompare(b.name));
        if (typeof filesPdfLocali !== 'undefined') filesPdfLocali.sort((a, b) => a.name.localeCompare(b.name));
        if (typeof aggiornaLibreriaUI === 'function') aggiornaLibreriaUI();
      };
      tx.objectStore('session').getAll().onsuccess = async function(ev) {
        for (const r of (ev.target.result || [])) {
          if (r.k === 'm' && r.b && typeof caricaMediaHtml5 === 'function') {
            const fl = new File([r.b], r.n, { type: r.b.type });
            currentLocalFileTs = Date.now();
            salvaFileVideoEstesoInDb(fl, r.n);
            caricaMediaHtml5(URL.createObjectURL(fl), r.n, false);
            caricaPresetBrano(r.n);
          }
          if (r.k === 'p' && r.b && typeof renderizzaPdf === 'function') {
            const fl = new File([r.b], r.n, { type: 'application/pdf' });
            const buf = await fl.arrayBuffer();
            await renderizzaPdf({ data: buf }, r.n);
          }
        }
      };
    };
  }

  function salvaLibreriaSuDb() {
    if (!dbLocale || typeof filesMediaLocali === 'undefined') return;
    const tx = dbLocale.transaction('files', 'readwrite');
    filesMediaLocali.forEach(f => tx.objectStore('files').put({ id: 'aud:' + f.name, t: 'aud', n: f.name, b: f }));
    filesPdfLocali.forEach(f => tx.objectStore('files').put({ id: 'pdf:' + f.name, t: 'pdf', n: f.name, b: f }));
  }

  const inpCartella = document.getElementById('inputCartella');
  if (inpCartella) inpCartella.addEventListener('change', function() { setTimeout(salvaLibreriaSuDb, 200); });

  const inpMedia = document.getElementById('inputMediaLocale');
  if (inpMedia) {
    inpMedia.addEventListener('change', function(e) {
      const f = e.target.files.item(0);
      if (f) {
        currentLocalFileTs = Date.now();
        salvaFileVideoEstesoInDb(f, f.name);
        if (dbLocale) {
          dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'm', n: f.name, b: f });
          setTimeout(salvaLibreriaSuDb, 200);
        }
        setTimeout(function() { caricaPresetBrano(f.name); }, 100);
      }
    });
  }

  const inpPdf = document.getElementById('inputPdfLocale');
  if (inpPdf) {
    inpPdf.addEventListener('change', function(e) {
      const f = e.target.files.item(0);
      if (f && dbLocale) {
        dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'p', n: f.name, b: f });
        setTimeout(salvaLibreriaSuDb, 200);
      }
    });
  }

  const listaMediaEl = document.getElementById('listaMedia');
  if (listaMediaEl) {
    listaMediaEl.addEventListener('click', function(e) {
      const itemEl = e.target.closest('.item-file');
      if (itemEl && typeof filesMediaLocali !== 'undefined') {
        const nomeEl = itemEl.querySelector('.item-nome');
        const nomeCliccato = nomeEl ? (nomeEl.title || nomeEl.textContent) : '';
        const fileTrovato = filesMediaLocali.find(f => f.name === nomeCliccato);
        if (fileTrovato) {
          currentLocalFileTs = Date.now();
          salvaFileVideoEstesoInDb(fileTrovato, fileTrovato.name);
        }
      }
      setTimeout(function() {
        if (typeof currentMediaName !== 'undefined' && currentMediaName) caricaPresetBrano(currentMediaName);
      }, 80);
    });
  }

  const listaPdfEl = document.getElementById('listaPdf');
  if (listaPdfEl) {
    listaPdfEl.addEventListener('click', function() {
      setTimeout(function() {
        if (typeof currentMediaName !== 'undefined' && currentMediaName && typeof filesMediaLocali !== 'undefined') {
          const fileTrovato = filesMediaLocali.find(f => f.name === currentMediaName);
          if (fileTrovato) {
            currentLocalFileTs = Date.now();
            salvaFileVideoEstesoInDb(fileTrovato, fileTrovato.name);
          }
          caricaPresetBrano(currentMediaName);
        }
      }, 80);
    });
  }

  // =========================================================================
  // DOPPIO SCHERMO CON BROADCASTCHANNEL + INDEXEDDB + LOCALSTORAGE POLLING
  // =========================================================================
  const pannelloSx = document.getElementById('pannelloSx');
  const headerMedia = pannelloSx ? pannelloSx.querySelector('.panel-header .row-flex') : null;
  const mediaBox = pannelloSx ? pannelloSx.querySelector('.media-box') : null;

  const bcSender = ('BroadcastChannel' in window) ? new BroadcastChannel('jazzmagic_dual_sync_v1') : null;
  let dualModeAttivo = false;
  let syncBroadcastTimer = null;
  let btnDualScreen = null;
  let lastYtTimeSent = -1;

  const placeholderEsterno = document.createElement('div');
  placeholderEsterno.style.cssText = 'display:none;color:#60a5fa;font-size:0.78rem;text-align:center;padding:12px;line-height:1.4';
  placeholderEsterno.innerHTML = '🖥️ <strong>Video inviato allo Schermo Esteso</strong><br><span style="color:var(--text-muted);font-size:0.72rem;">Usa i controlli qui sotto (Play/Pausa, Loop, Velocità, Intonazione) per comandarlo.</span>';
  if (mediaBox) mediaBox.appendChild(placeholderEsterno);

  function inviaStatoAlRicevitore(forzaSeek) {
    let payload = { type: 'none', src: '', time: 0, playing: false, rate: 1, seek: !!forzaSeek };

    if (typeof modalitaMedia !== 'undefined') {
      if (modalitaMedia === 'local' && videoPlayer && videoPlayer.src) {
        payload = {
          type: 'local_db',
          name: (typeof currentMediaName !== 'undefined') ? currentMediaName : 'video.mp4',
          ts: currentLocalFileTs,
          time: videoPlayer.currentTime || 0,
          playing: !videoPlayer.paused && !videoPlayer.ended,
          rate: videoPlayer.playbackRate || 1,
          seek: !!forzaSeek
        };
      } else if (modalitaMedia === 'url' && videoPlayer && videoPlayer.src) {
        payload = {
          type: 'video',
          src: videoPlayer.src,
          time: videoPlayer.currentTime || 0,
          playing: !videoPlayer.paused && !videoPlayer.ended,
          rate: videoPlayer.playbackRate || 1,
          seek: !!forzaSeek
        };
      } else if (modalitaMedia === 'youtube' && typeof currentMediaUrl !== 'undefined' && currentMediaUrl) {
        const ytMatch = currentMediaUrl.match(/([A-Za-z0-9_-]{11})/);
        const ytId = ytMatch ? ytMatch[1] : null;
        if (ytId) {
          const curT = (typeof getTempoCorrente === 'function') ? getTempoCorrente() : 0;
          const isPlay = (typeof isInRiproduzione === 'function') ? isInRiproduzione() : false;
          const rate = (typeof ytPlayer !== 'undefined' && ytPlayer && ytPlayer.getPlaybackRate) ? ytPlayer.getPlaybackRate() : 1;
          const salto = forzaSeek || (lastYtTimeSent >= 0 && Math.abs(curT - lastYtTimeSent) > 1.2);
          lastYtTimeSent = curT;
          payload = {
            type: 'youtube',
            src: ytId,
            time: curT,
            playing: isPlay,
            rate: rate,
            seek: salto
          };
        }
      }
    }

    if (bcSender) bcSender.postMessage(payload);
    try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(payload)); } catch (e) {}
  }

  function disattivaDualMode() {
    dualModeAttivo = false;
    if (syncBroadcastTimer) {
      clearInterval(syncBroadcastTimer);
      syncBroadcastTimer = null;
    }
    placeholderEsterno.style.display = 'none';
    document.body.classList.remove('dual-screen-active');
    if (btnDualScreen) {
      btnDualScreen.classList.remove('btn-green');
      btnDualScreen.textContent = '🖥️ Schermo Esteso';
    }
    const closeMsg = { type: 'close' };
    if (bcSender) bcSender.postMessage(closeMsg);
    try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(closeMsg)); } catch (e) {}
  }

  function attivaDualMode() {
    if (dualModeAttivo) {
      disattivaDualMode();
      return;
    }

    if (typeof modalitaMedia !== 'undefined' && modalitaMedia === 'local' && typeof currentMediaName !== 'undefined' && typeof filesMediaLocali !== 'undefined') {
      const fLoc = filesMediaLocali.find(f => f.name === currentMediaName);
      if (fLoc) {
        currentLocalFileTs = Date.now();
        salvaFileVideoEstesoInDb(fLoc, fLoc.name);
      }
    }

    dualModeAttivo = true;
    placeholderEsterno.style.display = 'block';
    document.body.classList.add('dual-screen-active');

    if (btnDualScreen) {
      btnDualScreen.classList.add('btn-green');
      btnDualScreen.textContent = '🖥️ Termina Esteso';
    }

    if (typeof modalitaMedia !== 'undefined' && modalitaMedia === 'youtube' && typeof ytPlayer !== 'undefined' && ytPlayer && typeof ytPlayer.mute === 'function') {
      try { ytPlayer.mute(); } catch (e) {}
    }

    setTimeout(function() { inviaStatoAlRicevitore(true); }, 180);
    syncBroadcastTimer = setInterval(function() {
      inviaStatoAlRicevitore(false);
    }, 120);
  }

  if (bcSender) {
    bcSender.onmessage = function(ev) {
      if (ev.data && ev.data.type === 'receiver_ready') {
        inviaStatoAlRicevitore(true);
      }
    };
  }

  if (headerMedia && controlsBox) {
    btnDualScreen = document.createElement('button');
    btnDualScreen.type = 'button';
    btnDualScreen.className = 'btn btn-sm';
    btnDualScreen.title = 'Invia il video al secondo schermo mantenendo PDF e controlli sull\'iPad';
    btnDualScreen.textContent = '🖥️ Schermo Esteso';
    btnDualScreen.addEventListener('click', attivaDualMode);
    headerMedia.insertBefore(btnDualScreen, headerMedia.firstChild);

    const btnToggleCtrl = document.createElement('button');
    btnToggleCtrl.type = 'button';
    btnToggleCtrl.className = 'btn btn-sm btn-gold';
    btnToggleCtrl.title = 'Mostra/Nascondi pannello controlli per ingrandire il video o il PDF';
    btnToggleCtrl.textContent = '🎛️ Controlli';

    let controlliVisibili = true;
    btnToggleCtrl.addEventListener('click', function() {
      controlliVisibili = !controlliVisibili;
      controlsBox.style.display = controlliVisibili ? 'flex' : 'none';
      btnToggleCtrl.classList.toggle('btn-gold', controlliVisibili);
      btnToggleCtrl.textContent = controlliVisibili ? '🎛️ Controlli' : '🎛️ Mostra Controlli';
    });

    headerMedia.insertBefore(btnToggleCtrl, headerMedia.firstChild);
  }

  const btnAzzera = document.getElementById('btnAzzeraTutto');
  if (btnAzzera) {
    btnAzzera.addEventListener('click', function() {
      stopTunerNote();
      stopMetronomo();
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').clear();
        tx.objectStore('session').clear();
      }
    });
  }

})();
