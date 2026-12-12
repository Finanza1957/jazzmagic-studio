(function() {
  const urlParams = new URLSearchParams(window.location.search);
  const isRicevitoreEsteso = urlParams.get('extvideo') === '1';

  // Helper IndexedDB condiviso (store 'live' per comandi Play/Pausa/Tempo + stato)
  function apriDbEsteso(onReady) {
    if (!window.indexedDB) return;
    try {
      const req = indexedDB.open('JazzmagicExtVideoDB_v1', 1);
      req.onupgradeneeded = function(e) {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('live')) {
          d.createObjectStore('live', { keyPath: 'id' });
        }
      };
      req.onsuccess = function(e) {
        onReady(e.target.result);
      };
    } catch (err) {}
  }

  function scriviStatoSuDb(record) {
    apriDbEsteso(function(db) {
      try {
        const tx = db.transaction('live', 'readwrite');
        tx.objectStore('live').put(record);
      } catch (err) {}
    });
  }

  function leggiStatoDaDb(callback) {
    apriDbEsteso(function(db) {
      try {
        const tx = db.transaction('live', 'readonly');
        const g = tx.objectStore('live').get('current');
        g.onsuccess = function() {
          if (g.result) callback(g.result);
        };
      } catch (err) {}
    });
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
      '.ext-box { color:#e4e4e7; text-align:center; padding:28px; max-width:520px; display:flex; flex-direction:column; align-items:center; gap:14px; }',
      '.ext-badge { position:fixed; top:10px; right:12px; background:rgba(20,20,25,0.88); color:#eab308; border:1px solid #383842; padding:6px 12px; border-radius:6px; font-size:0.78rem; z-index:999; display:flex; align-items:center; gap:8px; }',
      '.ext-btn { background:#3b82f6; color:#fff; border:none; padding:12px 22px; border-radius:10px; font-size:0.98rem; font-weight:600; cursor:pointer; box-shadow:0 6px 20px rgba(59,130,246,0.4); }',
      '.ext-btn-sm { background:#282830; color:#f4f4f5; border:1px solid #383842; padding:4px 9px; border-radius:6px; font-size:0.74rem; cursor:pointer; }',
      '.sync-dot { width:9px; height:9px; border-radius:50%; background:#ef4444; display:inline-block; }',
      '.sync-dot.ok { background:#10b981; box-shadow:0 0 8px #10b981; }',
      '#btnUnlockOverlay { position:fixed; inset:0; background:rgba(0,0,0,0.78); display:none; align-items:center; justify-content:center; z-index:1000; cursor:pointer; }',
      '#btnUnlockOverlay button { background:#10b981; color:#052e16; border:none; padding:16px 28px; border-radius:12px; font-size:1.1rem; font-weight:700; box-shadow:0 10px 30px rgba(0,0,0,0.6); cursor:pointer; }'
    ].join('');
    document.head.appendChild(styleExt);

    const fileInputExt = document.createElement('input');
    fileInputExt.type = 'file';
    fileInputExt.accept = 'video/*,audio/*';
    fileInputExt.style.display = 'none';
    document.body.appendChild(fileInputExt);

    const badge = document.createElement('div');
    badge.className = 'ext-badge';

    const syncDot = document.createElement('span');
    syncDot.className = 'sync-dot';
    syncDot.title = 'Stato collegamento con iPad';
    badge.appendChild(syncDot);

    const syncLabel = document.createElement('span');
    syncLabel.textContent = 'In attesa segnale iPad...';
    badge.appendChild(syncLabel);

    const btnAudioExt = document.createElement('button');
    btnAudioExt.type = 'button';
    btnAudioExt.className = 'ext-btn-sm';
    btnAudioExt.textContent = '🔇 Audio qui: OFF';
    btnAudioExt.title = 'Attiva o disattiva l\'audio direttamente sul monitor esterno';
    badge.appendChild(btnAudioExt);

    const btnCambiaFileExt = document.createElement('button');
    btnCambiaFileExt.type = 'button';
    btnCambiaFileExt.className = 'ext-btn-sm';
    btnCambiaFileExt.textContent = '📂 Scegli Video';
    btnCambiaFileExt.addEventListener('click', function() { fileInputExt.click(); });
    badge.appendChild(btnCambiaFileExt);

    document.body.appendChild(badge);

    const unlockOverlay = document.createElement('div');
    unlockOverlay.id = 'btnUnlockOverlay';
    unlockOverlay.innerHTML = '<button type="button">▶ Tocca qui per sbloccare la sincronia video</button>';
    document.body.appendChild(unlockOverlay);

    const stage = document.createElement('div');
    stage.id = 'extStage';
    document.body.appendChild(stage);

    const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('jazzmagic_dual_sync_v1') : null;
    let extVid = null;
    let extYt = null;
    let currentMediaKey = '';
    let currentExtType = 'none';
    let lastLocalObjectUrl = null;
    let manualLocalVideoLoaded = false;
    let ultimoStatoRicevuto = null;
    let ultimoTsRicevuto = 0;
    let audioLocaleEsteso = false;

    btnAudioExt.addEventListener('click', function() {
      audioLocaleEsteso = !audioLocaleEsteso;
      btnAudioExt.textContent = audioLocaleEsteso ? '🔊 Audio qui: ON' : '🔇 Audio qui: OFF';
      if (extVid) {
        extVid.muted = !audioLocaleEsteso;
      }
    });

    function mostraSchermataAttesa(nomeFileSuggerito) {
      if (manualLocalVideoLoaded) return;
      stage.innerHTML = '';
      const box = document.createElement('div');
      box.className = 'ext-box';
      box.innerHTML =
        '<div style="font-size:2.4rem;">🖥️</div>' +
        '<div style="font-size:1.15rem;font-weight:700;">Schermo Esteso Prontissimo!</div>' +
        '<div style="color:#a1a1aa;font-size:0.88rem;line-height:1.45;">' +
        'Seleziona direttamente qui il tuo file video locale' +
        (nomeFileSuggerito ? ' (<strong style="color:#facc15;">' + nomeFileSuggerito + '</strong>)' : '') +
        ':<br>una volta aperto, restera\' <b>bloccato e sincronizzato</b> con Play, Pausa, Loop e Velocita\' dell\'iPad!' +
        '</div>';

      const btnPick = document.createElement('button');
      btnPick.type = 'button';
      btnPick.className = 'ext-btn';
      btnPick.textContent = '📂 Seleziona Video Locale su questo schermo';
      btnPick.addEventListener('click', function() { fileInputExt.click(); });
      box.appendChild(btnPick);
      stage.appendChild(box);
    }

    mostraSchermataAttesa('');

    unlockOverlay.addEventListener('click', function() {
      unlockOverlay.style.display = 'none';
      if (extVid) {
        extVid.muted = !audioLocaleEsteso;
        extVid.play().catch(function() {});
      }
    });

    function montaVideoElement(urlVideo, data, isManual) {
      extYt = null;
      stage.innerHTML = '';
      extVid = document.createElement('video');
      extVid.src = urlVideo;
      extVid.playsInline = true;
      extVid.setAttribute('playsinline', '');
      extVid.setAttribute('webkit-playsinline', '');
      extVid.muted = !audioLocaleEsteso;
      extVid.defaultMuted = !audioLocaleEsteso;
      // Niente controlli nativi che permettono avvio indipendente: viene pilotato dalla suite iPad
      extVid.controls = false;
      stage.appendChild(extVid);

      if (isManual) {
        manualLocalVideoLoaded = true;
        // Sblocca subito il decoder di Safari tramite il gesto utente, poi si allinea allo stato dell'iPad
        extVid.play().then(function() {
          if (!data || !data.playing) {
            extVid.pause();
          }
          if (data) {
            extVid.currentTime = data.time || 0;
            extVid.playbackRate = data.rate || 1;
          }
        }).catch(function() {});
      }

      extVid.addEventListener('loadedmetadata', function() {
        if (data) {
          extVid.currentTime = data.time || 0;
          extVid.playbackRate = data.rate || 1;
          if (data.playing) {
            const p = extVid.play();
            if (p && typeof p.catch === 'function') {
              p.catch(function() {
                if (!isManual) unlockOverlay.style.display = 'flex';
              });
            }
          } else {
            extVid.pause();
          }
        } else {
          extVid.pause();
        }
      }, { once: true });
    }

    fileInputExt.addEventListener('change', function(e) {
      const f = e.target.files.item(0);
      if (!f) return;
      if (lastLocalObjectUrl) {
        try { URL.revokeObjectURL(lastLocalObjectUrl); } catch (err) {}
      }
      lastLocalObjectUrl = URL.createObjectURL(f);
      currentExtType = 'manual_local';
      currentMediaKey = 'manual:' + f.name;
      montaVideoElement(lastLocalObjectUrl, ultimoStatoRicevuto, true);
    });

    function sincronizzaVideoEsistente(rec) {
      if (!extVid || !rec) return;

      const targetRate = rec.rate || 1;
      if (Math.abs(extVid.playbackRate - targetRate) > 0.01) {
        extVid.playbackRate = targetRate;
      }

      const targetTime = rec.time || 0;
      if (Math.abs(extVid.currentTime - targetTime) > 0.25) {
        try { extVid.currentTime = targetTime; } catch (e) {}
      }

      if (rec.playing) {
        if (extVid.paused) {
          const p = extVid.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function() { unlockOverlay.style.display = 'flex'; });
          }
        }
      } else {
        if (!extVid.paused) {
          extVid.pause();
        }
      }
    }

    function applicaRecordEsteso(rec) {
      if (!rec) return;
      if (rec.ts && rec.ts < ultimoTsRicevuto) return;
      if (rec.ts) ultimoTsRicevuto = rec.ts;
      ultimoStatoRicevuto = rec;

      syncDot.classList.add('ok');
      syncLabel.textContent = rec.active
        ? ('Sync iPad ON (' + (rec.playing ? '▶ Play' : '⏸ Pausa') + ' ' + Math.round((rec.rate || 1) * 100) + '%)')
        : 'Connesso (premi Schermo Esteso su iPad)';

      // Se l'utente ha selezionato il video locale su questo schermo, pilotiamo sempre quello in sincronia!
      if (manualLocalVideoLoaded && extVid) {
        sincronizzaVideoEsistente(rec);
        return;
      }

      if (!rec.active) {
        if (currentExtType !== 'none') {
          unlockOverlay.style.display = 'none';
          currentExtType = 'none';
          currentMediaKey = '';
          extVid = null;
          extYt = null;
          mostraSchermataAttesa(rec.name || '');
        }
        return;
      }

      if (rec.type === 'local_blob') {
        if (rec.blob) {
          const key = 'blob:' + (rec.name || '') + ':' + (rec.mediaId || '');
          if (currentExtType !== 'local_blob' || currentMediaKey !== key) {
            currentExtType = 'local_blob';
            currentMediaKey = key;
            if (lastLocalObjectUrl) {
              try { URL.revokeObjectURL(lastLocalObjectUrl); } catch (e) {}
            }
            lastLocalObjectUrl = URL.createObjectURL(rec.blob);
            montaVideoElement(lastLocalObjectUrl, rec, false);
          }
          sincronizzaVideoEsistente(rec);
        } else {
          if (currentExtType !== 'ask_local' || currentMediaKey !== (rec.name || '')) {
            currentExtType = 'ask_local';
            currentMediaKey = rec.name || '';
            mostraSchermataAttesa(rec.name || '');
          }
        }
      } else if (rec.type === 'url_video' && rec.src) {
        const key = 'url:' + rec.src;
        if (currentExtType !== 'url_video' || currentMediaKey !== key) {
          currentExtType = 'url_video';
          currentMediaKey = key;
          montaVideoElement(rec.src, rec, false);
        }
        sincronizzaVideoEsistente(rec);
      } else if (rec.type === 'youtube' && rec.src) {
        const key = 'yt:' + rec.src;
        if (currentExtType !== 'youtube' || currentMediaKey !== key) {
          currentExtType = 'youtube';
          currentMediaKey = key;
          extVid = null;
          stage.innerHTML = '';
          extYt = document.createElement('iframe');
          const startSec = Math.floor(rec.time || 0);
          const originParam = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '&origin=' + encodeURIComponent(window.location.origin) : '';
          extYt.src = 'https://www.youtube.com/embed/' + rec.src + '?autoplay=' + (rec.playing ? '1' : '0') + '&rel=0&playsinline=1&enablejsapi=1&start=' + startSec + originParam;
          extYt.allow = 'autoplay; fullscreen; encrypted-media';
          extYt.allowFullscreen = true;
          stage.appendChild(extYt);
        } else if (extYt && extYt.contentWindow) {
          const cmd = rec.playing ? 'playVideo' : 'pauseVideo';
          extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: cmd, args: [] }), '*');
          if (rec.seek) {
            extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [rec.time || 0, true] }), '*');
          }
          extYt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [rec.rate || 1] }), '*');
        }
      }
    }

    if (bc) {
      bc.onmessage = function(ev) {
        if (ev.data) applicaRecordEsteso(ev.data);
      };
      bc.postMessage({ type: 'receiver_ping' });
    }

    window.addEventListener('storage', function(ev) {
      if (ev.key === 'jazzmagic_dual_state' && ev.newValue) {
        try { applicaRecordEsteso(JSON.parse(ev.newValue)); } catch (e) {}
      }
    });

    // Polling ad alta frequenza da IndexedDB + localStorage + ping continuo all'iPad
    setInterval(function() {
      leggiStatoDaDb(applicaRecordEsteso);
      try {
        const ls = localStorage.getItem('jazzmagic_dual_state');
        if (ls) applicaRecordEsteso(JSON.parse(ls));
      } catch (e) {}
      if (bc) bc.postMessage({ type: 'receiver_ping' });
    }, 100);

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

    /* LAYOUT DUAL-SCREEN SU IPAD / PRINCIPALE */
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

  // --- PERSISTENZA LOCALE INDEXEDDB + TRACCIAMENTO FILE VIDEO ATTIVO ---
  let dbLocale = null;
  let activeLocalVideoBlob = null;
  let activeLocalVideoId = '';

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
            activeLocalVideoBlob = fl;
            activeLocalVideoId = r.n + '_' + Date.now();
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
        activeLocalVideoBlob = f;
        activeLocalVideoId = f.name + '_' + Date.now();
        if (dbLocale) {
          dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'm', n: f.name, b: f });
          setTimeout(salvaLibreriaSuDb, 200);
        }
        setTimeout(function() { caricaPresetBrano(f.name); }, 100);
        if (dualModeAttivo) inviaStatoAlRicevitore(true, true);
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
          activeLocalVideoBlob = fileTrovato;
          activeLocalVideoId = fileTrovato.name + '_' + Date.now();
          if (dualModeAttivo) inviaStatoAlRicevitore(true, true);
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
            activeLocalVideoBlob = fileTrovato;
            activeLocalVideoId = fileTrovato.name + '_' + Date.now();
            if (dualModeAttivo) inviaStatoAlRicevitore(true, true);
          }
          caricaPresetBrano(currentMediaName);
        }
      }, 80);
    });
  }

  // =========================================================================
  // DOPPIO SCHERMO CON TRASFERIMENTO STATO E SINCRONIA IMMEDIATA SU EVENTI
  // =========================================================================
  const pannelloSx = document.getElementById('pannelloSx');
  const headerMedia = pannelloSx ? pannelloSx.querySelector('.panel-header .row-flex') : null;
  const mediaBox = pannelloSx ? pannelloSx.querySelector('.media-box') : null;
  const bcSender = ('BroadcastChannel' in window) ? new BroadcastChannel('jazzmagic_dual_sync_v1') : null;

  let dualModeAttivo = false;
  let syncBroadcastTimer = null;
  let btnDualScreen = null;
  let lastYtTimeSent = -1;
  let ultimoMediaIdInviato = '';

  const placeholderEsterno = document.createElement('div');
  placeholderEsterno.style.cssText = 'display:none;color:#60a5fa;font-size:0.78rem;text-align:center;padding:12px;line-height:1.4';
  placeholderEsterno.innerHTML = '🖥️ <strong>Video inviato allo Schermo Esteso</strong><br><span style="color:var(--text-muted);font-size:0.72rem;">Usa i controlli qui sotto (Play/Pausa, Loop, Velocità, Intonazione) per comandarlo.</span>';
  if (mediaBox) mediaBox.appendChild(placeholderEsterno);

  function inviaStatoAlRicevitore(forzaSeek, forzaBlob) {
    if (!dualModeAttivo || typeof modalitaMedia === 'undefined') return;
    const nowTs = Date.now();

    if (modalitaMedia === 'local' && videoPlayer && videoPlayer.src) {
      if (!activeLocalVideoBlob && typeof currentMediaName !== 'undefined' && typeof filesMediaLocali !== 'undefined') {
        const fTrovato = filesMediaLocali.find(f => f.name === currentMediaName);
        if (fTrovato) {
          activeLocalVideoBlob = fTrovato;
          activeLocalVideoId = fTrovato.name + '_' + nowTs;
        }
      }

      const statoBase = {
        id: 'current',
        active: true,
        type: 'local_blob',
        name: (typeof currentMediaName !== 'undefined') ? currentMediaName : 'video.mp4',
        mediaId: activeLocalVideoId,
        time: videoPlayer.currentTime || 0,
        playing: !videoPlayer.paused && !videoPlayer.ended,
        rate: videoPlayer.playbackRate || 1,
        seek: !!forzaSeek,
        ts: nowTs
      };

      if (bcSender) bcSender.postMessage(statoBase);
      try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(statoBase)); } catch (e) {}

      const deveInviareBlob = forzaBlob || (activeLocalVideoId !== ultimoMediaIdInviato);
      if (deveInviareBlob && activeLocalVideoBlob) {
        ultimoMediaIdInviato = activeLocalVideoId;
        const recConBlob = Object.assign({}, statoBase, { blob: activeLocalVideoBlob });
        scriviStatoSuDb(recConBlob);
      } else {
        scriviStatoSuDb(statoBase);
      }
    } else if (modalitaMedia === 'url' && videoPlayer && videoPlayer.src) {
      const recUrl = {
        id: 'current',
        active: true,
        type: 'url_video',
        src: videoPlayer.src,
        time: videoPlayer.currentTime || 0,
        playing: !videoPlayer.paused && !videoPlayer.ended,
        rate: videoPlayer.playbackRate || 1,
        seek: !!forzaSeek,
        ts: nowTs
      };
      if (bcSender) bcSender.postMessage(recUrl);
      try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(recUrl)); } catch (e) {}
      scriviStatoSuDb(recUrl);
    } else if (modalitaMedia === 'youtube' && typeof currentMediaUrl !== 'undefined' && currentMediaUrl) {
      const ytMatch = currentMediaUrl.match(/([A-Za-z0-9_-]{11})/);
      const ytId = ytMatch ? ytMatch[1] : null;
      if (ytId) {
        const curT = (typeof getTempoCorrente === 'function') ? getTempoCorrente() : 0;
        const isPlay = (typeof isInRiproduzione === 'function') ? isInRiproduzione() : false;
        const rate = (typeof ytPlayer !== 'undefined' && ytPlayer && ytPlayer.getPlaybackRate) ? ytPlayer.getPlaybackRate() : 1;
        const salto = forzaSeek || (lastYtTimeSent >= 0 && Math.abs(curT - lastYtTimeSent) > 1.2);
        lastYtTimeSent = curT;
        const recYt = {
          id: 'current',
          active: true,
          type: 'youtube',
          src: ytId,
          time: curT,
          playing: isPlay,
          rate: rate,
          seek: salto,
          ts: nowTs
        };
        if (bcSender) bcSender.postMessage(recYt);
        try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(recYt)); } catch (e) {}
        scriviStatoSuDb(recYt);
      }
    }
  }

  // Invio istantaneo quando premi Play, Pausa, Seek o cambi Velocità sull'iPad
  if (typeof videoPlayer !== 'undefined') {
    ['play', 'pause', 'seeked', 'ratechange'].forEach(function(evtName) {
      videoPlayer.addEventListener(evtName, function() {
        if (dualModeAttivo) inviaStatoAlRicevitore(evtName === 'seeked', false);
      });
    });
  }

  function disattivaDualMode() {
    dualModeAttivo = false;
    ultimoMediaIdInviato = '';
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
    const offRec = { id: 'current', active: false, ts: Date.now() };
    if (bcSender) bcSender.postMessage(offRec);
    try { localStorage.setItem('jazzmagic_dual_state', JSON.stringify(offRec)); } catch (e) {}
    scriviStatoSuDb(offRec);
  }

  function attivaDualMode() {
    if (dualModeAttivo) {
      disattivaDualMode();
      return;
    }

    dualModeAttivo = true;
    ultimoMediaIdInviato = '';
    placeholderEsterno.style.display = 'block';
    document.body.classList.add('dual-screen-active');

    if (btnDualScreen) {
      btnDualScreen.classList.add('btn-green');
      btnDualScreen.textContent = '🖥️ Termina Esteso';
    }

    if (typeof modalitaMedia !== 'undefined' && modalitaMedia === 'youtube' && typeof ytPlayer !== 'undefined' && ytPlayer && typeof ytPlayer.mute === 'function') {
      try { ytPlayer.mute(); } catch (e) {}
    }

    inviaStatoAlRicevitore(true, true);
    syncBroadcastTimer = setInterval(function() {
      inviaStatoAlRicevitore(false, false);
    }, 100);
  }

  if (bcSender) {
    bcSender.onmessage = function(ev) {
      if (ev.data && ev.data.type === 'receiver_ping') {
        inviaStatoAlRicevitore(false, false);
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
      scriviStatoSuDb({ id: 'current', active: false, ts: Date.now() });
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').clear();
        tx.objectStore('session').clear();
      }
    });
  }

})();
