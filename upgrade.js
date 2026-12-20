(function() {
  document.title = 'Jazzmagic Guitar Studio Suite 2.1';
  const titoloLogin = document.querySelector('.box-login h1');
  if (titoloLogin) titoloLogin.textContent = 'Jazzmagic Guitar Studio Suite 2.1';
  const badgeTop = document.querySelector('.brand-badge');
  if (badgeTop) badgeTop.textContent = '🎸 Jazzmagic 2.1';

  const inpMediaFix = document.getElementById('inputMediaLocale');
  if (inpMediaFix) inpMediaFix.removeAttribute('accept');

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.box-pitch,.box-tools{background:#141419;border:1px solid var(--border);border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px;margin-top:4px;transition:opacity 0.2s}',
    '.dsp-disabled{opacity:0.42;pointer-events:none;user-select:none}',
    '.badge-mem{font-size:0.7rem;color:var(--green);text-align:center;padding:2px 0}',
    '.tuner-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}',
    '.btn-note{background:var(--bg-card);color:var(--text-main);border:1px solid var(--border);padding:4px 2px;border-radius:4px;font-size:0.74rem;cursor:pointer;font-weight:600}',
    '.btn-note.active{background:var(--gold);color:#09090b;border-color:var(--gold)}',

    'body.view-solo-video .sidebar-libreria, body.view-solo-video #divisoreCentrale, body.view-solo-video #pannelloDx { display: none !important; }',
    'body.view-solo-video #pannelloSx { width: 100% !important; max-width: 100% !important; height: 100% !important; padding: 6px !important; }',
    'body.view-solo-video .media-box { width: 100% !important; height: 100% !important; background: #000 !important; }',
    'body.view-solo-video video, body.view-solo-video #ytContainer { width: 100% !important; height: 100% !important; max-width: 177.78vh !important; max-height: 56.25vw !important; margin: auto !important; }',

    'body.view-solo-pdf #divisoreCentrale { display: none !important; }',
    'body.view-solo-pdf .workspace { flex-direction: column-reverse !important; }',
    'body.view-solo-pdf #pannelloDx { width: 100% !important; flex: 1 1 auto !important; height: auto !important; }',
    'body.view-solo-pdf #pannelloSx { width: 100% !important; height: auto !important; max-height: 38vh !important; flex: 0 0 auto !important; border-top: 1px solid var(--border); padding: 6px 10px !important; }',
    'body.view-solo-pdf .media-box { display: none !important; }',

    '.pdf-page-wrap { position: relative; display: inline-block; max-width: 100%; line-height: 0; }',
    '.pdf-annot-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10; }',
    '.annot-active .pdf-annot-canvas { pointer-events: auto; touch-action: none; cursor: crosshair; }',
    '.annot-toolbar { background: #141419; border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; display: none; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.78rem; }',
    '.annot-toolbar.open { display: flex; }',
    '.color-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #52525b; cursor: pointer; padding: 0; }',
    '.color-dot.active { border-color: #ffffff; transform: scale(1.15); box-shadow: 0 0 6px rgba(255,255,255,0.6); }',
    '.btn-del-single { color: #f87171; font-weight: 700; padding: 1px 5px; border-radius: 4px; cursor: pointer; margin-left: 2px; }',
    '.btn-del-single:hover { background: rgba(239, 68, 68, 0.25); }'
  ].join('');
  document.head.appendChild(styleEl);

  // --- 1. PULSANTI VISTA DOPPIO SCHERMO ---
  const topBar = document.querySelector('.top-cloud-bar');
  const btnBlocca = document.getElementById('btnBloccaSuite');
  if (topBar && btnBlocca) {
    const viewGroup = document.createElement('div');
    viewGroup.style.cssText = 'display:flex;gap:4px;align-items:center;margin-left:auto;';

    const btnFull = document.createElement('button');
    btnFull.type = 'button'; btnFull.className = 'btn btn-sm btn-primary'; btnFull.textContent = '🖥️ Completa';

    const btnSoloVideo = document.createElement('button');
    btnSoloVideo.type = 'button'; btnSoloVideo.className = 'btn btn-sm'; btnSoloVideo.textContent = '🎬 Solo Video';

    const btnSoloPdf = document.createElement('button');
    btnSoloPdf.type = 'button'; btnSoloPdf.className = 'btn btn-sm'; btnSoloPdf.textContent = '🎼 Solo PDF';

    function setView(mode) {
      document.body.classList.remove('view-solo-video', 'view-solo-pdf');
      [btnFull, btnSoloVideo, btnSoloPdf].forEach(b => b.classList.remove('btn-primary'));
      if (mode === 'video') {
        document.body.classList.add('view-solo-video');
        btnSoloVideo.classList.add('btn-primary');
      } else if (mode === 'pdf') {
        document.body.classList.add('view-solo-pdf');
        btnSoloPdf.classList.add('btn-primary');
      } else {
        btnFull.classList.add('btn-primary');
      }
    }

    btnFull.addEventListener('click', () => setView('full'));
    btnSoloVideo.addEventListener('click', () => setView('video'));
    btnSoloPdf.addEventListener('click', () => setView('pdf'));

    viewGroup.appendChild(btnFull);
    viewGroup.appendChild(btnSoloVideo);
    viewGroup.appendChild(btnSoloPdf);
    topBar.insertBefore(viewGroup, btnBlocca);
  }

  // --- 2. MOTORE AUDIO NATIVO + EQ STUDIO CHITARRA + INTONAZIONE + METRONOMO ---
  const controlsBox = document.querySelector('.controls-box');
  let guitarEqMode = false;

  const rowEngine = document.createElement('div');
  rowEngine.className = 'row-flex';
  rowEngine.style.cssText = 'justify-content:space-between;background:#141419;border:1px solid var(--border);border-radius:6px;padding:6px 8px;transition:opacity 0.2s;';

  const lblEngine = document.createElement('span');
  lblEngine.style.cssText = 'font-size:0.78rem;font-weight:600;color:#93c5fd;';
  lblEngine.textContent = '🎧 Profilo Audio Slow-Down:';

  const btnToggleEngine = document.createElement('button');
  btnToggleEngine.type = 'button';
  btnToggleEngine.className = 'btn btn-sm';
  btnToggleEngine.textContent = 'Audio Diretto (Nativo)';

  const lblEngineInfo = document.createElement('span');
  lblEngineInfo.style.cssText = 'font-size:0.72rem;color:var(--text-muted);';
  lblEngineInfo.textContent = 'WSOLA Originale';

  rowEngine.appendChild(lblEngine);
  rowEngine.appendChild(btnToggleEngine);
  rowEngine.appendChild(lblEngineInfo);
  if (controlsBox) controlsBox.appendChild(rowEngine);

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
  avvisoYtPitch.style.cssText = 'display:none;font-size:0.72rem;color:#fca5a5;margin-top:2px;';
  avvisoYtPitch.textContent = '⚠️ Modalità YouTube attiva: EQ Studio Chitarra e cambio intonazione funzionano solo su file locali (MP3/MP4) e URL diretti.';

  boxPitch.appendChild(rigaTop); boxPitch.appendChild(rigaSemi); boxPitch.appendChild(rigaCent);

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
    controlsBox.appendChild(avvisoYtPitch);
    controlsBox.appendChild(boxPitch);
    controlsBox.appendChild(boxTools);
  }

  const sidebar = document.getElementById('sidebarLibreria');
  if (sidebar) {
    const badgeMem = document.createElement('div');
    badgeMem.className = 'badge-mem';
    badgeMem.textContent = '💾 Suite 2.1 • Native Slow-Down + EQ Chitarra';
    const listeEl = sidebar.querySelector('.liste-libreria');
    if (listeEl) sidebar.insertBefore(badgeMem, listeEl);
  }

  let audioCtx = null;
  let mediaNode = null;
  let dspChain = null;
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

  function aggiornaStatoControlliYt() {
    const isYt = (typeof modalitaMedia !== 'undefined' && modalitaMedia === 'youtube');
    avvisoYtPitch.style.display = isYt ? 'block' : 'none';
    boxPitch.classList.toggle('dsp-disabled', isYt);
    rowEngine.classList.toggle('dsp-disabled', isYt);
  }

  function aggiornaCatenaEqChitarra() {
    if (!dspChain || !audioCtx) return;
    const sliderVelEl = document.getElementById('sliderVel');
    const vel = sliderVelEl ? parseFloat(sliderVelEl.value) : 1.0;
    const now = audioCtx.currentTime;

    if (guitarEqMode) {
      // Pulizia sub-bassi fangosi durante il rallentamento
      dspChain.hpFilter.frequency.setTargetAtTime(85, now, 0.03);
      // Presenza calda sul registro della chitarra jazz/acustica (1.4 kHz)
      const presenceBoost = vel < 0.95 ? Math.min(3.5, 1.5 + (1.0 - vel) * 3.5) : 1.5;
      dspChain.guitarPresence.gain.setTargetAtTime(presenceBoost, now, 0.03);
      // Attenuazione progressiva degli artefatti metallici sulle alte frequenze quando vel < 0.85
      const lpFreq = vel < 0.85
        ? Math.max(4800, Math.min(16500, 4200 + Math.pow(vel, 1.25) * 13000))
        : 16500;
      dspChain.lpFilter.frequency.setTargetAtTime(lpFreq, now, 0.03);
      // Calore medio-basso compensativo
      const warmGain = vel < 0.85 ? Math.min(2.5, (0.85 - vel) * 3.8) : 0.8;
      dspChain.warmShelf.gain.setTargetAtTime(warmGain, now, 0.03);
    } else {
      // Bypass trasparente dell'equalizzatore
      dspChain.hpFilter.frequency.setTargetAtTime(20, now, 0.03);
      dspChain.guitarPresence.gain.setTargetAtTime(0, now, 0.03);
      dspChain.lpFilter.frequency.setTargetAtTime(20000, now, 0.03);
      dspChain.warmShelf.gain.setTargetAtTime(0, now, 0.03);
    }
  }

  function initDspChain() {
    if (mediaNode || typeof videoPlayer === 'undefined') return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    mediaNode = ctx.createMediaElementSource(videoPlayer);

    // Filtri EQ Studio Chitarra
    const hpFilter = ctx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.value = 20;
    hpFilter.Q.value = 0.7;

    const warmShelf = ctx.createBiquadFilter();
    warmShelf.type = 'lowshelf';
    warmShelf.frequency.value = 210;
    warmShelf.gain.value = 0;

    const guitarPresence = ctx.createBiquadFilter();
    guitarPresence.type = 'peaking';
    guitarPresence.frequency.value = 1450;
    guitarPresence.Q.value = 1.1;
    guitarPresence.gain.value = 0;

    const lpFilter = ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.value = 20000;
    lpFilter.Q.value = 0.55;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 16;
    limiter.ratio.value = 2.2;
    limiter.attack.value = 0.012;
    limiter.release.value = 0.16;

    hpFilter.connect(warmShelf);
    warmShelf.connect(guitarPresence);
    guitarPresence.connect(lpFilter);
    lpFilter.connect(limiter);
    limiter.connect(ctx.destination);

    // Ramo Dry (bypass puro a 0 st | 0 ct) e ramo Wet (solo per trasposizione pitch)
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
      const s = Math.sin(Math.PI * p);
      wD[i] = 0.5 * s * s;
    }

    const GRAIN = 0.068;
    const taps = [];
    const t0 = ctx.currentTime + 0.03;

    for (let k = 0; k < 4; k++) {
      const delay = ctx.createDelay(1.0);
      const gain = ctx.createGain();
      gain.gain.value = 0;

      const lfo = ctx.createBufferSource();
      lfo.buffer = sawBuf;
      lfo.loop = true;

      const depth = ctx.createGain();
      depth.gain.value = GRAIN;
      lfo.connect(depth);
      depth.connect(delay.delayTime);

      const wLfo = ctx.createBufferSource();
      wLfo.buffer = winBuf;
      wLfo.loop = true;
      wLfo.connect(gain.gain);

      mediaNode.connect(delay);
      delay.connect(gain);
      gain.connect(wetG);

      const offset = (k * 0.5);
      lfo.start(t0, offset);
      wLfo.start(t0, offset);

      taps.push({ lfo, wLfo });
    }

    mediaNode.connect(dryG);
    dryG.connect(hpFilter);
    wetG.connect(hpFilter);

    dspChain = { dryG, wetG, taps, GRAIN, hpFilter, warmShelf, guitarPresence, lpFilter };
    aggiornaCatenaEqChitarra();
  }

  function syncAudioProcessing(salva) {
    if (salva === undefined) salva = true;
    aggiornaStatoControlliYt();

    const tc = pitchSemitoni * 100 + pitchCentesimi;
    const userRatio = Math.pow(2, tc / 1200);
    const hz = 440 * userRatio;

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

    const checkPitchEl = document.getElementById('checkPitch');
    const isLocalOrUrl = (typeof modalitaMedia === 'undefined') || modalitaMedia === 'local' || modalitaMedia === 'url';

    // Lo slow-down usa SEMPRE il motore nativo WSOLA del browser (qualità massima senza artefatti granulari)
    if (typeof videoPlayer !== 'undefined' && isLocalOrUrl) {
      const keep = checkPitchEl ? checkPitchEl.checked : true;
      videoPlayer.preservesPitch = keep;
      videoPlayer.mozPreservesPitch = keep;
      videoPlayer.webkitPreservesPitch = keep;
    }

    // Il pitch-shifter Web Audio entra in funzione SOLO se l'utente cambia semitoni o centesimi
    const needsPitchShift = Math.abs(userRatio - 1.0) > 0.002;
    const needsWebAudioGraph = needsPitchShift || guitarEqMode;

    if (typeof modalitaMedia !== 'undefined') {
      if (isLocalOrUrl && !videoPlayer.paused && !mediaNode && needsWebAudioGraph) {
        initDspChain();
      }
    }

    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    if (dspChain && audioCtx) {
      dspChain.dryG.gain.setTargetAtTime(needsPitchShift ? 0 : 1, audioCtx.currentTime, 0.015);
      dspChain.wetG.gain.setTargetAtTime(needsPitchShift ? 1 : 0, audioCtx.currentTime, 0.015);
      const freq = (1 - userRatio) / dspChain.GRAIN;
      const rate = freq * 2;
      dspChain.taps.forEach(t => {
        t.lfo.playbackRate.value = rate;
        t.wLfo.playbackRate.value = Math.abs(rate);
      });
      aggiornaCatenaEqChitarra();
    }

    if (salva) salvaPresetBrano();
  }

  btnToggleEngine.addEventListener('click', function() {
    guitarEqMode = !guitarEqMode;
    btnToggleEngine.textContent = guitarEqMode ? 'EQ Studio Chitarra' : 'Audio Diretto (Nativo)';
    btnToggleEngine.classList.toggle('btn-green', guitarEqMode);
    lblEngineInfo.textContent = guitarEqMode ? 'Presenza + Filtro Hi-Fi' : 'WSOLA Originale';
    if (guitarEqMode && typeof videoPlayer !== 'undefined' && !videoPlayer.paused) {
      initDspChain();
    }
    syncAudioProcessing(false);
  });

  const sliderVelEl = document.getElementById('sliderVel');
  const checkPitchEl = document.getElementById('checkPitch');
  if (sliderVelEl) sliderVelEl.addEventListener('input', () => syncAudioProcessing(false));
  if (checkPitchEl) checkPitchEl.addEventListener('change', () => syncAudioProcessing(false));
  document.querySelectorAll('.speed-btn').forEach(b => b.addEventListener('click', () => setTimeout(() => syncAudioProcessing(false), 15)));

  if (typeof videoPlayer !== 'undefined') {
    videoPlayer.addEventListener('play', function() {
      const tc = pitchSemitoni * 100 + pitchCentesimi;
      if (guitarEqMode || Math.abs(tc) > 0.05 || mediaNode) {
        initDspChain();
        ensureAudioCtx();
      }
      syncAudioProcessing(false);
    });
  }

  const ytContainerEl = document.getElementById('ytContainer');
  if (ytContainerEl) {
    const ytObs = new MutationObserver(() => aggiornaStatoControlliYt());
    ytObs.observe(ytContainerEl, { attributes: true, childList: true });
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
      } else {
        pitchSemitoni = 0;
        pitchCentesimi = 0;
      }
      sliderSemi.value = pitchSemitoni;
      sliderCent.value = pitchCentesimi;
      syncAudioProcessing(false);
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

  sliderSemi.addEventListener('input', function(e) { pitchSemitoni = parseInt(e.target.value, 10) || 0; syncAudioProcessing(true); });
  sliderCent.addEventListener('input', function(e) { pitchCentesimi = parseFloat(e.target.value) || 0; syncAudioProcessing(true); });
  btnSemiMeno.addEventListener('click', function() { pitchSemitoni = Math.max(-12, pitchSemitoni - 1); sliderSemi.value = pitchSemitoni; syncAudioProcessing(true); });
  btnSemiPiu.addEventListener('click', function() { pitchSemitoni = Math.min(12, pitchSemitoni + 1); sliderSemi.value = pitchSemitoni; syncAudioProcessing(true); });
  btnCentMeno.addEventListener('click', function() { pitchCentesimi = Math.max(-100, Number((pitchCentesimi - 1).toFixed(1))); sliderCent.value = pitchCentesimi; syncAudioProcessing(true); });
  btnCentPiu.addEventListener('click', function() { pitchCentesimi = Math.min(100, Number((pitchCentesimi + 1).toFixed(1))); sliderCent.value = pitchCentesimi; syncAudioProcessing(true); });
  btn432.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = Number((1200 * Math.log2(432 / 440)).toFixed(2)); sliderSemi.value = 0; sliderCent.value = pitchCentesimi; syncAudioProcessing(true); });
  btn440.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = 0; sliderSemi.value = 0; sliderCent.value = 0; syncAudioProcessing(true); });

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

  // --- METRONOMO CON LOOKAHEAD SCHEDULER WEB AUDIO (ZERO JITTER) ---
  let metroBpm = 100;
  let metroRunning = false;
  let metroSchedulerId = null;
  let nextNoteTime = 0.0;
  let metroBeat = 0;
  let tapTimes = [];

  function setBpm(nuovo) {
    metroBpm = Math.min(240, Math.max(40, Math.round(nuovo)));
    valBpm.textContent = metroBpm;
    sliderBpm.value = metroBpm;
  }

  function scheduleMetronomeClick(beatNumber, time) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const isAccent = (beatNumber % 4 === 0);
    osc.frequency.setValueAtTime(isAccent ? 1150 : 820, time);
    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  function metronomeScheduler() {
    if (!metroRunning || !audioCtx) return;
    const lookahead = 0.12;
    while (nextNoteTime < audioCtx.currentTime + lookahead) {
      scheduleMetronomeClick(metroBeat, nextNoteTime);
      nextNoteTime += 60.0 / metroBpm;
      metroBeat++;
    }
    metroSchedulerId = setTimeout(metronomeScheduler, 25);
  }

  function startMetronomo() {
    if (metroRunning) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    metroRunning = true;
    metroBeat = 0;
    nextNoteTime = ctx.currentTime + 0.02;
    btnMetroStart.textContent = '⏹ Stop';
    btnMetroStart.classList.add('btn-red');
    metronomeScheduler();
  }

  function stopMetronomo() {
    metroRunning = false;
    if (metroSchedulerId) {
      clearTimeout(metroSchedulerId);
      metroSchedulerId = null;
    }
    btnMetroStart.textContent = '▶ Start';
    btnMetroStart.classList.remove('btn-red');
  }

  sliderBpm.addEventListener('input', function(e) { setBpm(parseInt(e.target.value, 10)); });
  btnBpmMeno.addEventListener('click', function() { setBpm(metroBpm - 1); });
  btnBpmPiu.addEventListener('click', function() { setBpm(metroBpm + 1); });
  btnMetroStart.addEventListener('click', function() { metroRunning ? stopMetronomo() : startMetronomo(); });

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

  // --- 3. SISTEMA ANNOTAZIONI APPLE PENCIL SU PDF ---
  const STORAGE_ANNOTS = 'jazzmagic_pdf_annotations_v1';
  let annotMode = false;
  let annotTool = 'pen';
  let annotColor = '#ef4444';
  let annotOnlyPencil = false;
  let annotHistory = [];

  function getAnnotationsMap() {
    try { return JSON.parse(localStorage.getItem(STORAGE_ANNOTS) || '{}'); } catch (e) { return {}; }
  }

  function saveAnnotationsMap(map) {
    try { localStorage.setItem(STORAGE_ANNOTS, JSON.stringify(map)); } catch (e) {}
  }

  function getPdfKey() {
    return (typeof currentPdfName !== 'undefined' && currentPdfName) ? currentPdfName : null;
  }

  const pannelloDx = document.getElementById('pannelloDx');
  const pdfBar = pannelloDx ? pannelloDx.querySelector('.pdf-bar') : null;
  const areaPdfEl = document.getElementById('areaPdf');

  if (pdfBar && pannelloDx && areaPdfEl) {
    const btnToggleAnnot = document.createElement('button');
    btnToggleAnnot.type = 'button';
    btnToggleAnnot.className = 'btn btn-sm';
    btnToggleAnnot.textContent = '✏️ Annota PDF: OFF';
    pdfBar.appendChild(btnToggleAnnot);

    const annotBar = document.createElement('div');
    annotBar.className = 'annot-toolbar';

    const colori = [
      { hex: '#ef4444', title: 'Rosso Penna', type: 'pen' },
      { hex: '#2563eb', title: 'Blu Penna', type: 'pen' },
      { hex: '#111827', title: 'Nero Penna', type: 'pen' },
      { hex: '#facc15', title: 'Evidenziatore Giallo', type: 'highlighter' },
      { hex: '#4ade80', title: 'Evidenziatore Verde', type: 'highlighter' }
    ];

    const colorBtns = [];
    colori.forEach((c, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'color-dot' + (idx === 0 ? ' active' : '');
      dot.style.backgroundColor = c.hex;
      dot.title = c.title;
      dot.addEventListener('click', () => {
        annotTool = c.type;
        annotColor = c.hex;
        colorBtns.forEach(b => b.classList.remove('active'));
        btnEraser.classList.remove('btn-primary');
        dot.classList.add('active');
      });
      annotBar.appendChild(dot);
      colorBtns.push(dot);
    });

    const btnEraser = document.createElement('button');
    btnEraser.type = 'button'; btnEraser.className = 'btn btn-sm'; btnEraser.textContent = '🧽 Gomma';
    btnEraser.addEventListener('click', () => {
      annotTool = 'eraser';
      colorBtns.forEach(b => b.classList.remove('active'));
      btnEraser.classList.add('btn-primary');
    });

    const btnUndo = document.createElement('button');
    btnUndo.type = 'button'; btnUndo.className = 'btn btn-sm'; btnUndo.textContent = '↩ Annulla';
    btnUndo.addEventListener('click', () => {
      const pdfKey = getPdfKey();
      if (!pdfKey) return;
      const map = getAnnotationsMap();
      if (!map[pdfKey]) return;
      while (annotHistory.length > 0) {
        const last = annotHistory.pop();
        if (last.pdfKey === pdfKey && map[pdfKey][last.pageNum] && map[pdfKey][last.pageNum].length > 0) {
          map[pdfKey][last.pageNum].pop();
          saveAnnotationsMap(map);
          ridisegnaTutteAnnotazioni();
          break;
        }
      }
    });

    const btnClearPage = document.createElement('button');
    btnClearPage.type = 'button'; btnClearPage.className = 'btn btn-sm btn-red'; btnClearPage.textContent = '🗑 Cancella Note';
    btnClearPage.addEventListener('click', () => {
      const pdfKey = getPdfKey();
      if (!pdfKey) return;
      if (!confirm('Vuoi cancellare tutte le annotazioni su questo spartito PDF?')) return;
      const map = getAnnotationsMap();
      delete map[pdfKey];
      saveAnnotationsMap(map);
      ridisegnaTutteAnnotazioni();
    });

    const lblPencilOnly = document.createElement('label');
    lblPencilOnly.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:0.74rem;color:var(--text-muted);margin-left:auto;cursor:pointer;';
    const chkPencil = document.createElement('input');
    chkPencil.type = 'checkbox';
    chkPencil.addEventListener('change', (e) => { annotOnlyPencil = e.target.checked; });
    lblPencilOnly.appendChild(chkPencil);
    lblPencilOnly.appendChild(document.createTextNode('Solo Apple Pencil (scorri col dito)'));

    annotBar.appendChild(btnEraser);
    annotBar.appendChild(btnUndo);
    annotBar.appendChild(btnClearPage);
    annotBar.appendChild(lblPencilOnly);

    pannelloDx.insertBefore(annotBar, areaPdfEl);

    btnToggleAnnot.addEventListener('click', () => {
      annotMode = !annotMode;
      btnToggleAnnot.textContent = annotMode ? '✏️ Annota PDF: ON' : '✏️ Annota PDF: OFF';
      btnToggleAnnot.classList.toggle('btn-gold', annotMode);
      annotBar.classList.toggle('open', annotMode);
      areaPdfEl.classList.toggle('annot-active', annotMode);
    });
  }

  function disegnaTrattoSuCanvas(ctx, w, h, stroke) {
    if (!stroke || !stroke.pts || stroke.pts.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = Math.max(14, w * 0.025);
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = stroke.color || '#facc15';
      ctx.lineWidth = Math.max(16, w * 0.024);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = stroke.color || '#ef4444';
      ctx.lineWidth = Math.max(2.2, w * 0.0032);
    }

    ctx.beginPath();
    const p0 = stroke.pts[0];
    ctx.moveTo(p0[0] * w, p0[1] * h);
    if (stroke.pts.length === 1) {
      ctx.lineTo(p0[0] * w + 0.1, p0[1] * h + 0.1);
    } else {
      for (let i = 1; i < stroke.pts.length; i++) {
        ctx.lineTo(stroke.pts[i][0] * w, stroke.pts[i][1] * h);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function ridisegnaCanvasPagina(overlayCanvas, pageNum) {
    const ctx = overlayCanvas.getContext('2d');
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    const pdfKey = getPdfKey();
    if (!pdfKey) return;
    const map = getAnnotationsMap();
    const strokes = (map[pdfKey] && map[pdfKey][pageNum]) ? map[pdfKey][pageNum] : [];
    strokes.forEach(s => disegnaTrattoSuCanvas(ctx, overlayCanvas.width, overlayCanvas.height, s));
  }

  function ridisegnaTutteAnnotazioni() {
    document.querySelectorAll('.pdf-annot-canvas').forEach(cv => {
      const pNum = Number(cv.dataset.pageNum);
      ridisegnaCanvasPagina(cv, pNum);
    });
  }
  window.jazzRidisegnaNote = ridisegnaTutteAnnotazioni;

  function sincronizzaDimensioniOverlay() {
    document.querySelectorAll('.pdf-page-wrap').forEach(wrap => {
      const pdfCv = wrap.querySelector('canvas.pdf-canvas');
      const overlay = wrap.querySelector('canvas.pdf-annot-canvas');
      if (pdfCv && overlay && (overlay.width !== pdfCv.width || overlay.height !== pdfCv.height)) {
        overlay.width = pdfCv.width;
        overlay.height = pdfCv.height;
        ridisegnaCanvasPagina(overlay, Number(overlay.dataset.pageNum));
      }
    });
  }

  function attaccaOverlayAnnotazioni() {
    if (!areaPdfEl) return;
    const pdfCanvases = areaPdfEl.querySelectorAll('canvas.pdf-canvas');
    pdfCanvases.forEach((pdfCv, index) => {
      const pageNum = index + 1;
      if (pdfCv.parentElement && pdfCv.parentElement.classList.contains('pdf-page-wrap')) {
        sincronizzaDimensioniOverlay();
        return;
      }

      const wrap = document.createElement('div');
      wrap.className = 'pdf-page-wrap';
      pdfCv.parentNode.insertBefore(wrap, pdfCv);
      wrap.appendChild(pdfCv);

      const overlay = document.createElement('canvas');
      overlay.className = 'pdf-annot-canvas';
      overlay.width = pdfCv.width;
      overlay.height = pdfCv.height;
      overlay.dataset.pageNum = String(pageNum);
      wrap.appendChild(overlay);

      const attrObs = new MutationObserver(() => {
        if (overlay.width !== pdfCv.width || overlay.height !== pdfCv.height) {
          overlay.width = pdfCv.width;
          overlay.height = pdfCv.height;
          ridisegnaCanvasPagina(overlay, pageNum);
        }
      });
      attrObs.observe(pdfCv, { attributes: true, attributeFilter: ['width', 'height'] });

      ridisegnaCanvasPagina(overlay, pageNum);

      let drawing = false;
      let currentStroke = null;

      overlay.addEventListener('pointerdown', (e) => {
        if (!annotMode) return;
        if (annotOnlyPencil && e.pointerType !== 'pen') return;
        const pdfKey = getPdfKey();
        if (!pdfKey) return;

        e.preventDefault();
        overlay.setPointerCapture(e.pointerId);
        drawing = true;

        const rect = overlay.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;

        currentStroke = {
          tool: annotTool,
          color: annotColor,
          pts: [[Number(nx.toFixed(4)), Number(ny.toFixed(4))]]
        };

        const ctx = overlay.getContext('2d');
        disegnaTrattoSuCanvas(ctx, overlay.width, overlay.height, currentStroke);
      });

      overlay.addEventListener('pointermove', (e) => {
        if (!drawing || !currentStroke) return;
        e.preventDefault();
        const rect = overlay.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        currentStroke.pts.push([Number(nx.toFixed(4)), Number(ny.toFixed(4))]);

        const ctx = overlay.getContext('2d');
        const len = currentStroke.pts.length;
        if (len >= 2) {
          const seg = {
            tool: currentStroke.tool,
            color: currentStroke.color,
            pts: [currentStroke.pts[len - 2], currentStroke.pts[len - 1]]
          };
          disegnaTrattoSuCanvas(ctx, overlay.width, overlay.height, seg);
        }
      });

      function endStroke(e) {
        if (!drawing || !currentStroke) return;
        drawing = false;
        try { overlay.releasePointerCapture(e.pointerId); } catch (err) {}

        const pdfKey = getPdfKey();
        if (pdfKey) {
          const map = getAnnotationsMap();
          if (!map[pdfKey]) map[pdfKey] = {};
          if (!map[pdfKey][pageNum]) map[pdfKey][pageNum] = [];
          map[pdfKey][pageNum].push(currentStroke);
          saveAnnotationsMap(map);
          annotHistory.push({ pdfKey, pageNum });
          ridisegnaCanvasPagina(overlay, pageNum);
        }
        currentStroke = null;
      }

      overlay.addEventListener('pointerup', endStroke);
      overlay.addEventListener('pointercancel', endStroke);
    });
  }

  if (areaPdfEl) {
    const obs = new MutationObserver(() => {
      attaccaOverlayAnnotazioni();
    });
    obs.observe(areaPdfEl, { childList: true, subtree: true });
  }

  // --- 4. PERSISTENZA LOCALE INDEXEDDB + CANCELLAZIONE SINGOLO ELEMENTO / COPPIA ---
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

  function eliminaSingoloElementoeCoppia(tipo, nomeFile) {
    const getBase = (n) => n.replace(/\.[^/.]+$/, '').toLowerCase().trim();
    const baseTarget = getBase(nomeFile);

    if (tipo === 'media') {
      const pdfCollegato = (typeof filesPdfLocali !== 'undefined')
        ? filesPdfLocali.find(p => getBase(p.name) === baseTarget)
        : null;

      if (typeof filesMediaLocali !== 'undefined') {
        filesMediaLocali = filesMediaLocali.filter(f => f.name !== nomeFile);
      }
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').delete('aud:' + nomeFile);
        if (typeof currentMediaName !== 'undefined' && currentMediaName === nomeFile) {
          tx.objectStore('session').delete('m');
          if (typeof chiudiMedia === 'function') chiudiMedia();
        }
      }

      if (pdfCollegato) {
        if (typeof filesPdfLocali !== 'undefined') {
          filesPdfLocali = filesPdfLocali.filter(p => p.name !== pdfCollegato.name);
        }
        if (dbLocale) {
          const tx2 = dbLocale.transaction(['files', 'session'], 'readwrite');
          tx2.objectStore('files').delete('pdf:' + pdfCollegato.name);
          if (typeof currentPdfName !== 'undefined' && currentPdfName === pdfCollegato.name) {
            tx2.objectStore('session').delete('p');
            if (typeof chiudiPdf === 'function') chiudiPdf();
          }
        }
      }
    } else if (tipo === 'pdf') {
      if (typeof filesPdfLocali !== 'undefined') {
        filesPdfLocali = filesPdfLocali.filter(p => p.name !== nomeFile);
      }
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').delete('pdf:' + nomeFile);
        if (typeof currentPdfName !== 'undefined' && currentPdfName === nomeFile) {
          tx.objectStore('session').delete('p');
          if (typeof chiudiPdf === 'function') chiudiPdf();
        }
      }
    }

    if (typeof aggiornaLibreriaUI === 'function') aggiornaLibreriaUI();
  }

  function aggiungiPulsantiEliminaInLibreria() {
    const listaMediaEl = document.getElementById('listaMedia');
    const listaPdfEl = document.getElementById('listaPdf');

    if (listaMediaEl) {
      listaMediaEl.querySelectorAll('.item-file').forEach(row => {
        if (row.querySelector('.btn-del-single')) return;
        const nameEl = row.querySelector('.item-nome');
        const nome = nameEl ? (nameEl.getAttribute('title') || nameEl.textContent) : '';
        if (!nome) return;

        const delBtn = document.createElement('span');
        delBtn.className = 'btn-del-single';
        delBtn.textContent = '✕';
        delBtn.title = 'Rimuovi questo brano (e l\'eventuale PDF abbinato) dalla memoria';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          eliminaSingoloElementoeCoppia('media', nome);
        });
        row.appendChild(delBtn);
      });
    }

    if (listaPdfEl) {
      listaPdfEl.querySelectorAll('.item-file').forEach(row => {
        if (row.querySelector('.btn-del-single')) return;
        const nameEl = row.querySelector('.item-nome');
        const nome = nameEl ? (nameEl.getAttribute('title') || nameEl.textContent) : '';
        if (!nome) return;

        const delBtn = document.createElement('span');
        delBtn.className = 'btn-del-single';
        delBtn.textContent = '✕';
        delBtn.title = 'Rimuovi questa partitura PDF dalla memoria';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          eliminaSingoloElementoeCoppia('pdf', nome);
        });
        row.appendChild(delBtn);
      });
    }
  }

  const listeLibreriaContainer = document.querySelector('.liste-libreria');
  if (listeLibreriaContainer) {
    const libObserver = new MutationObserver(() => {
      aggiungiPulsantiEliminaInLibreria();
    });
    libObserver.observe(listeLibreriaContainer, { childList: true, subtree: true });
    setTimeout(aggiungiPulsantiEliminaInLibreria, 150);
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

  const btnAzzera = document.getElementById('btnAzzeraTutto');
  if (btnAzzera) {
    btnAzzera.addEventListener('click', function() {
      stopTunerNote();
      stopMetronomo();
      pitchSemitoni = 0;
      pitchCentesimi = 0;
      sliderSemi.value = 0;
      sliderCent.value = 0;
      syncAudioProcessing(false);
      try {
        localStorage.removeItem(PITCH_TRACKS_KEY);
        localStorage.removeItem(STORAGE_ANNOTS);
      } catch (e) {}
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').clear();
        tx.objectStore('session').clear();
      }
    });
  }

  // --- 5. PULSANTE COLLASSA / ESPANDI CONTROLLI VIDEO ---
  const pannelloSx = document.getElementById('pannelloSx');
  const headerMedia = pannelloSx ? pannelloSx.querySelector('.panel-header .row-flex') : null;
  if (headerMedia && controlsBox) {
    const btnToggleCtrl = document.createElement('button');
    btnToggleCtrl.type = 'button';
    btnToggleCtrl.className = 'btn btn-sm btn-gold';
    btnToggleCtrl.title = 'Mostra/Nascondi pannello controlli';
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

  aggiornaStatoControlliYt();
})();
