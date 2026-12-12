(function() {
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

    /* LAYOUT DUAL-SCREEN (Video su schermo esteso, PDF e controlli su iPad/Principale) */
    'body.dual-screen-active .divisore { display: none !important; }',
    'body.dual-screen-active .media-box { min-height: 54px !important; flex: 0 0 auto !important; background: #141419 !important; border-style: dashed !important; }',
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

  // Salvataggio automatico dell'intonazione per singolo brano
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

  // --- DIAPASON CHITARRA (6 CORDE) ---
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

  // --- METRONOMO DI PRECISIONE ---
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

  // --- PERSISTENZA LOCALE INDEXEDDB + RIPRISTINO PRESET BRANO ---
  let dbLocale = null;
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
      if (f && dbLocale) {
        dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'm', n: f.name, b: f });
        setTimeout(salvaLibreriaSuDb, 200);
      }
      if (f) setTimeout(function() { caricaPresetBrano(f.name); }, 100);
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
    listaMediaEl.addEventListener('click', function() {
      setTimeout(function() {
        if (typeof currentMediaName !== 'undefined' && currentMediaName) caricaPresetBrano(currentMediaName);
      }, 80);
    });
  }

  // --- PULSANTI HEADER PLAYER & MODALITÀ DOPPIO SCHERMO (OTTIMIZZATO IPADOS + DESKTOP) ---
  const pannelloSx = document.getElementById('pannelloSx');
  const headerMedia = pannelloSx ? pannelloSx.querySelector('.panel-header .row-flex') : null;
  const mediaBox = pannelloSx ? pannelloSx.querySelector('.media-box') : null;
  const ytContainerEl = document.getElementById('ytContainer');
  const ytErrorBoxEl = document.getElementById('ytErrorBox');
  const placeholderMediaEl = document.getElementById('placeholderMedia');

  let extVideoWin = null;
  let extVideoCheckTimer = null;
  let btnDualScreen = null;
  let syncVideoTimer = null;

  const placeholderEsterno = document.createElement('div');
  placeholderEsterno.style.cssText = 'display:none;color:#60a5fa;font-size:0.78rem;text-align:center;padding:10px;line-height:1.4';
  placeholderEsterno.innerHTML = '🖥️ <strong>Video attivo sullo schermo esteso</strong><br>Usa i controlli qui sotto (Play/Pausa, Loop, Velocità) per comandarlo';
  if (mediaBox) mediaBox.appendChild(placeholderEsterno);

  function rientraVideoDaSchermoEsteso() {
    if (extVideoCheckTimer) {
      clearInterval(extVideoCheckTimer);
      extVideoCheckTimer = null;
    }
    if (syncVideoTimer) {
      clearInterval(syncVideoTimer);
      syncVideoTimer = null;
    }

    // Ripristina audio sul player principale
    if (videoPlayer) {
      videoPlayer.muted = false;
    }

    if (mediaBox) {
      if (videoPlayer && videoPlayer.parentNode !== mediaBox) mediaBox.appendChild(videoPlayer);
      if (ytContainerEl && ytContainerEl.parentNode !== mediaBox) mediaBox.appendChild(ytContainerEl);
      if (ytErrorBoxEl && ytErrorBoxEl.parentNode !== mediaBox) mediaBox.appendChild(ytErrorBoxEl);
      if (placeholderMediaEl && placeholderMediaEl.parentNode !== mediaBox) mediaBox.appendChild(placeholderMediaEl);
    }
    placeholderEsterno.style.display = 'none';
    document.body.classList.remove('dual-screen-active');

    if (extVideoWin && !extVideoWin.closed) {
      try { extVideoWin.close(); } catch (e) {}
    }
    extVideoWin = null;

    if (btnDualScreen) {
      btnDualScreen.classList.remove('btn-green');
      btnDualScreen.textContent = '🖥️ Schermo Esteso';
    }
  }

  function apriVideoSuSchermoEsteso() {
    if (extVideoWin && !extVideoWin.closed) {
      rientraVideoDaSchermoEsteso();
      return;
    }

    const leftPos = (window.screen && window.screen.availWidth) ? window.screen.availWidth : 100;
    const winFeatures = `popup=yes,width=1280,height=720,left=${leftPos},top=40,resizable=yes`;
    const popup = window.open('', 'JazzmagicVideoExtended', winFeatures);

    if (!popup) {
      alert('Safari/Browser ha bloccato la finestra del secondo schermo. Consenti i pop-up per questo sito nelle impostazioni.');
      return;
    }

    extVideoWin = popup;
    const doc = popup.document;
    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Jazzmagic 1.4 - Video Esteso</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100vw;
      height: 100vh;
      background: #000000;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    #extStage {
      width: 100vw;
      height: 100vh;
      max-width: 177.78vh;
      max-height: 56.25vw;
      background: #050507;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    video {
      width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      object-fit: contain;
      background: #000;
    }
    #ytContainer {
      width: 100% !important;
      height: 100% !important;
    }
    #ytContainer iframe {
      width: 100% !important;
      height: 100% !important;
      border: none;
    }
    .placeholder {
      color: #a1a1aa;
      font-size: 1.1rem;
      text-align: center;
      padding: 20px;
    }
    .yt-error-box {
      color: #fca5a5;
      text-align: center;
      padding: 20px;
      flex-direction: column;
      gap: 10px;
    }
    .ext-bar {
      position: fixed;
      top: 10px;
      right: 12px;
      display: flex;
      gap: 8px;
      align-items: center;
      z-index: 999;
    }
    .ext-hint {
      background: rgba(20, 20, 25, 0.85);
      color: #eab308;
      border: 1px solid #383842;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 0.75rem;
      pointer-events: none;
    }
    .btn-back {
      background: #ef4444;
      color: #fff;
      border: none;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="ext-bar">
    <div class="ext-hint">🎸 Trascina sul monitor esterno (Orizzontale bloccato)</div>
    <button type="button" class="btn-back" id="btnExtClose">✕ Chiudi Esteso</button>
  </div>
  <div id="extStage"></div>
</body>
</html>`);
    doc.close();

    const btnExtClose = doc.getElementById('btnExtClose');
    if (btnExtClose) {
      btnExtClose.addEventListener('click', rientraVideoDaSchermoEsteso);
    }

    const extStage = doc.getElementById('extStage');

    // SU IPADOS / SAFARI: spostare un <video> attivo o un <iframe> YouTube tra due finestre ne blocca il rendering/WebKit.
    // Soluzione: cloniamo il video sincronizzato sul secondo schermo mentre l'originale su iPad continua a gestire audio, pitch, loop e sync PDF!
    if (typeof modalitaMedia !== 'undefined' && (modalitaMedia === 'local' || modalitaMedia === 'url') && videoPlayer && videoPlayer.src) {
      const extVid = doc.createElement('video');
      extVid.src = videoPlayer.src;
      extVid.playsInline = true;
      extVid.muted = true; // L'audio (con eventuale cambio intonazione) esce pulito dal motore principale
      extVid.currentTime = videoPlayer.currentTime || 0;
      extVid.playbackRate = videoPlayer.playbackRate || 1;
      extStage.appendChild(extVid);

      if (!videoPlayer.paused) {
        extVid.play().catch(function() {});
      }

      // Sincronizzazione continua istantanea (play, pausa, seek, loop A-B, velocità)
      syncVideoTimer = setInterval(function() {
        if (!extVideoWin || extVideoWin.closed) return;
        if (extVid.src !== videoPlayer.src) {
          extVid.src = videoPlayer.src;
        }
        if (Math.abs(extVid.playbackRate - videoPlayer.playbackRate) > 0.01) {
          extVid.playbackRate = videoPlayer.playbackRate;
        }
        if (Math.abs(extVid.currentTime - videoPlayer.currentTime) > 0.15) {
          extVid.currentTime = videoPlayer.currentTime;
        }
        if (videoPlayer.paused && !extVid.paused) {
          extVid.pause();
        } else if (!videoPlayer.paused && extVid.paused) {
          extVid.play().catch(function() {});
        }
      }, 100);

    } else if (typeof modalitaMedia !== 'undefined' && modalitaMedia === 'youtube' && typeof currentMediaUrl !== 'undefined' && currentMediaUrl) {
      // Per YouTube creiamo un player dedicato nella finestra esterna sincronizzato con i comandi dell'iPad
      const ytMatch = currentMediaUrl.match(/([A-Za-z0-9_-]{11})/);
      const ytId = ytMatch ? ytMatch[1] : null;
      if (ytId) {
        const ytIframe = doc.createElement('iframe');
        const startSec = (typeof getTempoCorrente === 'function') ? Math.floor(getTempoCorrente()) : 0;
        const originParam = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
        ytIframe.src = `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&start=${startSec}${originParam}`;
        ytIframe.allow = 'autoplay; fullscreen; encrypted-media';
        ytIframe.allowFullscreen = true;
        extStage.appendChild(ytIframe);

        // Muta il player YouTube sull'iPad per evitare doppio audio e sincronizza i comandi via postMessage
        if (typeof ytPlayer !== 'undefined' && ytPlayer && typeof ytPlayer.mute === 'function') {
          try { ytPlayer.mute(); } catch (e) {}
        }

        let lastYtState = -1;
        let lastYtTime = -1;
        syncVideoTimer = setInterval(function() {
          if (!extVideoWin || extVideoWin.closed || !ytIframe.contentWindow) return;
          if (typeof ytPlayer !== 'undefined' && ytPlayer && typeof ytPlayer.getPlayerState === 'function') {
            const st = ytPlayer.getPlayerState();
            const curT = ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0;
            const rate = ytPlayer.getPlaybackRate ? ytPlayer.getPlaybackRate() : 1;

            if (st !== lastYtState) {
              lastYtState = st;
              const cmd = (st === 1) ? 'playVideo' : 'pauseVideo';
              ytIframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: cmd, args: [] }), '*');
            }
            if (lastYtTime >= 0 && Math.abs(curT - lastYtTime) > 1.2) {
              ytIframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [curT, true] }), '*');
            }
            ytIframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [rate] }), '*');
            lastYtTime = curT;
          }
        }, 250);
      }
    } else {
      const msgEmpty = doc.createElement('div');
      msgEmpty.className = 'placeholder';
      msgEmpty.textContent = 'Carica prima un video o un link YouTube sull\'iPad, poi premi Schermo Esteso.';
      extStage.appendChild(msgEmpty);
    }

    placeholderEsterno.style.display = 'block';
    document.body.classList.add('dual-screen-active');

    if (btnDualScreen) {
      btnDualScreen.classList.add('btn-green');
      btnDualScreen.textContent = '🖥️ Riporta Video Qui';
    }

    popup.addEventListener('beforeunload', rientraVideoDaSchermoEsteso);
    extVideoCheckTimer = setInterval(function() {
      if (!extVideoWin || extVideoWin.closed) {
        rientraVideoDaSchermoEsteso();
      }
    }, 500);
  }

  window.addEventListener('beforeunload', function() {
    if (extVideoWin && !extVideoWin.closed) {
      try { extVideoWin.close(); } catch (e) {}
    }
  });

  if (headerMedia && controlsBox) {
    btnDualScreen = document.createElement('button');
    btnDualScreen.type = 'button';
    btnDualScreen.className = 'btn btn-sm';
    btnDualScreen.title = 'Sposta il video su un secondo schermo esteso mantenendo PDF e controlli qui';
    btnDualScreen.textContent = '🖥️ Schermo Esteso';
    btnDualScreen.addEventListener('click', apriVideoSuSchermoEsteso);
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
