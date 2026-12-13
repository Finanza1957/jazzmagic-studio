(function() {
  document.title = 'Jazzmagic Guitar Studio Suite 1.7';
  const titoloLogin = document.querySelector('.box-login h1');
  if (titoloLogin) titoloLogin.textContent = 'Jazzmagic Guitar Studio Suite 1.7';
  const badgeTop = document.querySelector('.brand-badge');
  if (badgeTop) badgeTop.textContent = '🎸 Jazzmagic 1.7';

  // Sblocca selezione MP3 fisici su iPadOS
  const inpMediaFix = document.getElementById('inputMediaLocale');
  if (inpMediaFix) inpMediaFix.removeAttribute('accept');

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.box-pitch,.box-tools{background:#141419;border:1px solid var(--border);border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px;margin-top:4px}',
    '.badge-mem{font-size:0.7rem;color:var(--green);text-align:center;padding:2px 0}',
    '.tuner-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}',
    '.btn-note{background:var(--bg-card);color:var(--text-main);border:1px solid var(--border);padding:4px 2px;border-radius:4px;font-size:0.74rem;cursor:pointer;font-weight:600}',
    '.btn-note.active{background:var(--gold);color:#09090b;border-color:var(--gold)}',

    /* VISTE DOPPIO SCHERMO & IPAD */
    'body.view-solo-video .sidebar-libreria, body.view-solo-video #divisoreCentrale, body.view-solo-video #pannelloDx { display: none !important; }',
    'body.view-solo-video #pannelloSx { width: 100% !important; max-width: 100% !important; height: 100% !important; padding: 6px !important; }',
    'body.view-solo-video .media-box { width: 100% !important; height: 100% !important; background: #000 !important; }',
    'body.view-solo-video video, body.view-solo-video #ytContainer { width: 100% !important; height: 100% !important; max-width: 177.78vh !important; max-height: 56.25vw !important; margin: auto !important; }',

    'body.view-solo-pdf #divisoreCentrale { display: none !important; }',
    'body.view-solo-pdf .workspace { flex-direction: column-reverse !important; }',
    'body.view-solo-pdf #pannelloDx { width: 100% !important; flex: 1 1 auto !important; height: auto !important; }',
    'body.view-solo-pdf #pannelloSx { width: 100% !important; height: auto !important; max-height: 38vh !important; flex: 0 0 auto !important; border-top: 1px solid var(--border); padding: 6px 10px !important; }',
    'body.view-solo-pdf .media-box { display: none !important; }',

    /* LIVELLO ANNOTAZIONI APPLE PENCIL SU PDF */
    '.pdf-page-wrap { position: relative; display: inline-block; max-width: 100%; line-height: 0; }',
    '.pdf-annot-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10; }',
    '.annot-active .pdf-annot-canvas { pointer-events: auto; touch-action: none; cursor: crosshair; }',
    '.annot-toolbar { background: #141419; border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; display: none; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.78rem; }',
    '.annot-toolbar.open { display: flex; }',
    '.color-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #52525b; cursor: pointer; padding: 0; }',
    '.color-dot.active { border-color: #ffffff; transform: scale(1.15); box-shadow: 0 0 6px rgba(255,255,255,0.6); }'
  ].join('');
  document.head.appendChild(styleEl);

  // --- 1. PULSANTI VISTA DOPPIO SCHERMO (COMPLETA / SOLO VIDEO / SOLO PDF) ---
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

  // --- 2. PANNELLO INTONAZIONE, PULIZIA AUDIO AL RALLENTATORE, DIAPASON E METRONOMO ---
  const controlsBox = document.querySelector('.controls-box');

  // Aggiunge toggle pulizia audio Hi-Fi sotto la checkbox Time-Stretch esistente
  const chkCleanAudio = document.createElement('input');
  chkCleanAudio.type = 'checkbox';
  chkCleanAudio.checked = true;
  if (controlsBox) {
    const lblClean = document.createElement('label');
    lblClean.style.cssText = 'font-size:0.78rem;color:#93c5fd;display:flex;align-items:center;gap:6px;cursor:pointer;';
    lblClean.appendChild(chkCleanAudio);
    lblClean.appendChild(document.createTextNode('🎧 Filtro Hi-Fi al rallentatore (riduce artefatti metallici sotto il 75%)'));
    controlsBox.appendChild(lblClean);
  }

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
    badgeMem.textContent = '💾 Memoria locale, audio Hi-Fi & note Apple Pencil attivi';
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

  function aggiornaFiltroHiFi() {
    if (!pitchEngine || !audioCtx) return;
    const sliderVelEl = document.getElementById('sliderVel');
    const vel = sliderVelEl ? parseFloat(sliderVelEl.value) : 1.0;
    const attivo = chkCleanAudio.checked && vel < 0.85;

    // Filtro passa-basso adattivo per eliminare gli artefatti metallici ad alta frequenza del time-stretch
    // A 100% -> 20000 Hz (trasparente); a 50% -> ~5800 Hz; a 25% -> ~3800 Hz (caldo e naturale per chitarra)
    const targetFreq = attivo ? Math.max(3200, Math.min(18000, 2600 + Math.pow(vel, 1.35) * 14000)) : 20000;
    const targetQ = attivo ? 0.55 : 0.0001;

    // Leggero boost sui medio-bassi (180 Hz) per compensare lo svuotamento del time-stretch lento
    const warmGain = attivo ? Math.min(3.5, (0.85 - vel) * 5.0) : 0;

    pitchEngine.lpFilter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.03);
    pitchEngine.lpFilter.Q.setTargetAtTime(targetQ, audioCtx.currentTime, 0.03);
    pitchEngine.warmShelf.gain.setTargetAtTime(warmGain, audioCtx.currentTime, 0.03);
  }

  function initPitchEngine() {
    if (mediaNode || typeof videoPlayer === 'undefined') return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    mediaNode = ctx.createMediaElementSource(videoPlayer);

    // Stadio di pulizia Hi-Fi in uscita (LowShelf caldo + LowPass anti-artefatti + Compressore morbido)
    const warmShelf = ctx.createBiquadFilter();
    warmShelf.type = 'lowshelf';
    warmShelf.frequency.value = 190;
    warmShelf.gain.value = 0;

    const lpFilter = ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.value = 20000;
    lpFilter.Q.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 2.2;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.18;

    warmShelf.connect(lpFilter);
    lpFilter.connect(compressor);
    compressor.connect(ctx.destination);

    const dryG = ctx.createGain();
    const wetG = ctx.createGain();
    dryG.gain.value = 1;
    wetG.gain.value = 0;

    // Finestra granulare ottimizzata (52ms con curva di Hann per ridurre l'effetto eco/flanger)
    const bufLen = ctx.sampleRate * 2;
    const sawBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const winBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const sD = sawBuf.getChannelData(0);
    const wD = winBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const p = i / bufLen;
      sD[i] = p;
      // Curva di Hann (0.5 - 0.5*cos(2*pi*p)) per crossfade a energia costante tra i grani
      wD[i] = 0.5 * (1 - Math.cos(2 * Math.PI * p));
    }

    const GRAIN = 0.052;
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

    // Percorso pulito (dry)
    mediaNode.connect(dryG);
    dryG.connect(warmShelf);

    // Percorso intonato (wet)
    mediaNode.connect(d1);
    d1.connect(g1);
    g1.connect(wetG);
    mediaNode.connect(d2);
    d2.connect(g2);
    g2.connect(wetG);
    wetG.connect(warmShelf);

    const t0 = ctx.currentTime + 0.02;
    lfo1.start(t0, 0);
    wLfo1.start(t0, 0);
    lfo2.start(t0, 1.0);
    wLfo2.start(t0, 1.0);

    pitchEngine = { dryG, wetG, lfo1, lfo2, wLfo1, wLfo2, GRAIN, lpFilter, warmShelf };
    aggiornaFiltroHiFi();
  }

  // Collega l'aggiornamento del filtro Hi-Fi ai controlli velocità
  const sliderVelEl = document.getElementById('sliderVel');
  if (sliderVelEl) sliderVelEl.addEventListener('input', aggiornaFiltroHiFi);
  document.querySelectorAll('.speed-btn').forEach(b => b.addEventListener('click', () => setTimeout(aggiornaFiltroHiFi, 10)));
  chkCleanAudio.addEventListener('change', aggiornaFiltroHiFi);

  if (typeof videoPlayer !== 'undefined') {
    videoPlayer.addEventListener('play', function() {
      const tc = pitchSemitoni * 100 + pitchCentesimi;
      const sliderVel = document.getElementById('sliderVel');
      const vel = sliderVel ? parseFloat(sliderVel.value) : 1.0;
      // Attiva WebAudio solo se serve davvero (cambio pitch o filtro Hi-Fi al rallentatore), lasciando bypass puro a 100% / 0st
      if (Math.abs(tc) > 0.05 || (chkCleanAudio.checked && vel < 0.85) || mediaNode) {
        initPitchEngine();
        ensureAudioCtx();
        aggiornaPitch(false);
        aggiornaFiltroHiFi();
      }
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
      if ((modalitaMedia === 'local' || modalitaMedia === 'url') && !videoPlayer.paused && !mediaNode && Math.abs(tc) > 0.05) {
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

  function attaccaOverlayAnnotazioni() {
    if (!areaPdfEl) return;
    const pdfCanvases = areaPdfEl.querySelectorAll('canvas.pdf-canvas');
    pdfCanvases.forEach((pdfCv, index) => {
      if (pdfCv.parentElement && pdfCv.parentElement.classList.contains('pdf-page-wrap')) return;
      const pageNum = index + 1;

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
    obs.observe(areaPdfEl, { childList: true });
  }

  // --- 4. PERSISTENZA LOCALE INDEXEDDB + PRESET BRANI ---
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
})();
