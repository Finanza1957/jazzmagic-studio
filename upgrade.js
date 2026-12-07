(function() {
  document.title = 'Jazzmagic Guitar Studio Suite 1.2';
  const titoloLogin = document.querySelector('.box-login h1');
  if (titoloLogin) titoloLogin.textContent = 'Jazzmagic Guitar Studio Suite 1.2';

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.box-pitch{background:#141419;border:1px solid var(--border);border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px;margin-top:4px}',
    '.badge-mem{font-size:0.7rem;color:var(--green);text-align:center;padding:2px 0}'
  ].join('');
  document.head.appendChild(styleEl);

  const scatolaControlli = document.querySelector('.scatola-controlli');
  const boxPitch = document.createElement('div');
  boxPitch.className = 'box-pitch';

  const rigaTop = document.createElement('div');
  rigaTop.className = 'riga-controlli';
  rigaTop.style.justifyContent = 'space-between';

  const labelTitolo = document.createElement('span');
  labelTitolo.style.cssText = 'font-size:0.8rem;font-weight:600;color:#fbbf24';
  labelTitolo.appendChild(document.createTextNode('Intonazione: '));
  const spanRiepilogo = document.createElement('span');
  spanRiepilogo.id = 'riepilogoPitch';
  spanRiepilogo.textContent = '0 st | 0 ct (440.0 Hz)';
  labelTitolo.appendChild(spanRiepilogo);

  const gruppoPreset = document.createElement('div');
  gruppoPreset.style.cssText = 'display:flex;gap:4px';

  const btn432 = document.createElement('button');
  btn432.type = 'button';
  btn432.className = 'btn';
  btn432.style.cssText = 'padding:3px 7px;font-size:0.72rem';
  btn432.textContent = '432 Hz';

  const btn440 = document.createElement('button');
  btn440.type = 'button';
  btn440.className = 'btn btn-gold';
  btn440.style.cssText = 'padding:3px 7px;font-size:0.72rem';
  btn440.textContent = '440 Hz';

  gruppoPreset.appendChild(btn432);
  gruppoPreset.appendChild(btn440);
  rigaTop.appendChild(labelTitolo);
  rigaTop.appendChild(gruppoPreset);

  const rigaSemi = document.createElement('div');
  rigaSemi.className = 'riga-controlli';
  const lblSemi = document.createElement('span');
  lblSemi.style.cssText = 'font-size:0.76rem;min-width:85px';
  lblSemi.appendChild(document.createTextNode('Semitoni: '));
  const valSemi = document.createElement('strong');
  valSemi.textContent = '0';
  lblSemi.appendChild(valSemi);

  const btnSemiMeno = document.createElement('button');
  btnSemiMeno.type = 'button';
  btnSemiMeno.className = 'btn';
  btnSemiMeno.style.padding = '2px 7px';
  btnSemiMeno.textContent = '-1';

  const sliderSemi = document.createElement('input');
  sliderSemi.type = 'range';
  sliderSemi.min = '-12';
  sliderSemi.max = '12';
  sliderSemi.step = '1';
  sliderSemi.value = '0';
  sliderSemi.style.cssText = 'flex:1;accent-color:var(--gold)';

  const btnSemiPiu = document.createElement('button');
  btnSemiPiu.type = 'button';
  btnSemiPiu.className = 'btn';
  btnSemiPiu.style.padding = '2px 7px';
  btnSemiPiu.textContent = '+1';

  rigaSemi.appendChild(lblSemi);
  rigaSemi.appendChild(btnSemiMeno);
  rigaSemi.appendChild(sliderSemi);
  rigaSemi.appendChild(btnSemiPiu);

  const rigaCent = document.createElement('div');
  rigaCent.className = 'riga-controlli';
  const lblCent = document.createElement('span');
  lblCent.style.cssText = 'font-size:0.76rem;min-width:85px';
  lblCent.appendChild(document.createTextNode('Centesimi: '));
  const valCent = document.createElement('strong');
  valCent.textContent = '0';
  lblCent.appendChild(valCent);

  const btnCentMeno = document.createElement('button');
  btnCentMeno.type = 'button';
  btnCentMeno.className = 'btn';
  btnCentMeno.style.padding = '2px 7px';
  btnCentMeno.textContent = '-1';

  const sliderCent = document.createElement('input');
  sliderCent.type = 'range';
  sliderCent.min = '-100';
  sliderCent.max = '100';
  sliderCent.step = '0.1';
  sliderCent.value = '0';
  sliderCent.style.cssText = 'flex:1;accent-color:var(--gold)';

  const btnCentPiu = document.createElement('button');
  btnCentPiu.type = 'button';
  btnCentPiu.className = 'btn';
  btnCentPiu.style.padding = '2px 7px';
  btnCentPiu.textContent = '+1';

  rigaCent.appendChild(lblCent);
  rigaCent.appendChild(btnCentMeno);
  rigaCent.appendChild(sliderCent);
  rigaCent.appendChild(btnCentPiu);

  const avvisoYtPitch = document.createElement('div');
  avvisoYtPitch.style.cssText = 'display:none;font-size:0.72rem;color:#fca5a5';
  avvisoYtPitch.textContent = 'Nota: il cambio intonazione agisce su file locali (MP3/MP4) e URL diretti, non su YouTube.';

  boxPitch.appendChild(rigaTop);
  boxPitch.appendChild(rigaSemi);
  boxPitch.appendChild(rigaCent);
  boxPitch.appendChild(avvisoYtPitch);

  if (scatolaControlli) scatolaControlli.appendChild(boxPitch);

  const sidebar = document.getElementById('sidebarLibreria');
  if (sidebar) {
    const badgeMem = document.createElement('div');
    badgeMem.className = 'badge-mem';
    badgeMem.textContent = 'Memoria locale attiva (PC / iPad)';
    const primoTitolo = sidebar.querySelector('.titolo-sezione-lib');
    if (primoTitolo) sidebar.insertBefore(badgeMem, primoTitolo);
  }
  let audioCtx = null;
  let mediaNode = null;
  let pitchEngine = null;
  let pitchSemitoni = 0;
  let pitchCentesimi = 0;

  function initPitchEngine() {
    if (audioCtx || typeof riproduttore === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    audioCtx = new AC();
    mediaNode = audioCtx.createMediaElementSource(riproduttore);

    const dryG = audioCtx.createGain();
    const wetG = audioCtx.createGain();
    dryG.gain.value = 1;
    wetG.gain.value = 0;

    const bufLen = audioCtx.sampleRate * 2;
    const sawBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const winBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const sD = sawBuf.getChannelData(0);
    const wD = winBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const p = i / bufLen;
      sD[i] = p;
      wD[i] = Math.sin(Math.PI * p);
    }

    const GRAIN = 0.085;
    const d1 = audioCtx.createDelay(1.0);
    const d2 = audioCtx.createDelay(1.0);
    const g1 = audioCtx.createGain();
    const g2 = audioCtx.createGain();
    g1.gain.value = 0;
    g2.gain.value = 0;

    const lfo1 = audioCtx.createBufferSource();
    const lfo2 = audioCtx.createBufferSource();
    lfo1.buffer = sawBuf;
    lfo2.buffer = sawBuf;
    lfo1.loop = true;
    lfo2.loop = true;

    const depth1 = audioCtx.createGain();
    const depth2 = audioCtx.createGain();
    depth1.gain.value = GRAIN;
    depth2.gain.value = GRAIN;

    lfo1.connect(depth1);
    depth1.connect(d1.delayTime);
    lfo2.connect(depth2);
    depth2.connect(d2.delayTime);

    const wLfo1 = audioCtx.createBufferSource();
    const wLfo2 = audioCtx.createBufferSource();
    wLfo1.buffer = winBuf;
    wLfo2.buffer = winBuf;
    wLfo1.loop = true;
    wLfo2.loop = true;

    wLfo1.connect(g1.gain);
    wLfo2.connect(g2.gain);

    mediaNode.connect(dryG);
    dryG.connect(audioCtx.destination);
    mediaNode.connect(d1);
    d1.connect(g1);
    g1.connect(wetG);
    mediaNode.connect(d2);
    d2.connect(g2);
    g2.connect(wetG);
    wetG.connect(audioCtx.destination);

    const t0 = audioCtx.currentTime + 0.02;
    lfo1.start(t0, 0);
    wLfo1.start(t0, 0);
    lfo2.start(t0, 1.0);
    wLfo2.start(t0, 1.0);

    pitchEngine = { dryG, wetG, lfo1, lfo2, wLfo1, wLfo2, GRAIN };
  }

  if (typeof riproduttore !== 'undefined') {
    riproduttore.addEventListener('play', function() {
      if (!audioCtx) initPitchEngine();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      aggiornaPitch();
    });
  }

  function aggiornaPitch() {
    const tc = pitchSemitoni * 100 + pitchCentesimi;
    const rt = Math.pow(2, tc / 1200);
    const hz = 440 * rt;

    valSemi.textContent = (pitchSemitoni > 0 ? '+' : '') + pitchSemitoni;
    valCent.textContent = (pitchCentesimi > 0 ? '+' : '') + Number(pitchCentesimi.toFixed(1));
    spanRiepilogo.textContent =
      (pitchSemitoni > 0 ? '+' : '') + pitchSemitoni + ' st | ' +
      (pitchCentesimi > 0 ? '+' : '') + Number(pitchCentesimi.toFixed(1)) + ' ct (' + hz.toFixed(1) + ' Hz)';

    const is432 = pitchSemitoni === 0 && Math.abs(pitchCentesimi - (-31.77)) < 0.2;
    const is440 = pitchSemitoni === 0 && Math.abs(pitchCentesimi) < 0.05;
    btn432.classList.toggle('btn-gold', is432);
    btn440.classList.toggle('btn-gold', is440);

    if (typeof modalitaMedia !== 'undefined') {
      avvisoYtPitch.style.display = (modalitaMedia === 'youtube' && Math.abs(tc) > 0.05) ? 'block' : 'none';
      if (modalitaMedia === 'local' && !riproduttore.paused && !audioCtx) initPitchEngine();
    }

    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    if (pitchEngine) {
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
  }

  sliderSemi.addEventListener('input', function(e) { pitchSemitoni = parseInt(e.target.value, 10) || 0; aggiornaPitch(); });
  sliderCent.addEventListener('input', function(e) { pitchCentesimi = parseFloat(e.target.value) || 0; aggiornaPitch(); });
  btnSemiMeno.addEventListener('click', function() { pitchSemitoni = Math.max(-12, pitchSemitoni - 1); sliderSemi.value = pitchSemitoni; aggiornaPitch(); });
  btnSemiPiu.addEventListener('click', function() { pitchSemitoni = Math.min(12, pitchSemitoni + 1); sliderSemi.value = pitchSemitoni; aggiornaPitch(); });
  btnCentMeno.addEventListener('click', function() { pitchCentesimi = Math.max(-100, Number((pitchCentesimi - 1).toFixed(1))); sliderCent.value = pitchCentesimi; aggiornaPitch(); });
  btnCentPiu.addEventListener('click', function() { pitchCentesimi = Math.min(100, Number((pitchCentesimi + 1).toFixed(1))); sliderCent.value = pitchCentesimi; aggiornaPitch(); });
  btn432.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = Number((1200 * Math.log2(432 / 440)).toFixed(2)); sliderSemi.value = 0; sliderCent.value = pitchCentesimi; aggiornaPitch(); });
  btn440.addEventListener('click', function() { pitchSemitoni = 0; pitchCentesimi = 0; sliderSemi.value = 0; sliderCent.value = 0; aggiornaPitch(); });

  let dbLocale = null;
  if (window.indexedDB) {
    const reqDb = indexedDB.open('JazzmagicLocalDB', 1);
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
          if (x.t === 'pdf' && typeof libreriaPdfLocali !== 'undefined' && !libreriaPdfLocali.some(i => i.name === fl.name)) libreriaPdfLocali.push(fl);
          if (x.t === 'aud' && typeof libreriaAudioLocali !== 'undefined' && !libreriaAudioLocali.some(i => i.name === fl.name)) libreriaAudioLocali.push(fl);
        });
        if (typeof libreriaAudioLocali !== 'undefined') libreriaAudioLocali.sort((a, b) => a.name.localeCompare(b.name));
        if (typeof libreriaPdfLocali !== 'undefined') libreriaPdfLocali.sort((a, b) => a.name.localeCompare(b.name));
        if (typeof aggiornaInterfacciaLibreria === 'function') aggiornaInterfacciaLibreria();
      };
      tx.objectStore('session').getAll().onsuccess = async function(ev) {
        for (const r of (ev.target.result || [])) {
          if (r.k === 'm' && r.b && typeof caricaMediaLocaleOUrl === 'function') caricaMediaLocaleOUrl(new File([r.b], r.n, { type: r.b.type }), r.n, true);
          if (r.k === 'p' && r.b && typeof caricaPdfDaFile === 'function') await caricaPdfDaFile(new File([r.b], r.n, { type: 'application/pdf' }));
        }
      };
    };
  }

  function salvaLibreriaSuDb() {
    if (!dbLocale || typeof libreriaAudioLocali === 'undefined') return;
    const tx = dbLocale.transaction('files', 'readwrite');
    libreriaAudioLocali.forEach(f => tx.objectStore('files').put({ id: 'aud:' + f.name, t: 'aud', n: f.name, b: f }));
    libreriaPdfLocali.forEach(f => tx.objectStore('files').put({ id: 'pdf:' + f.name, t: 'pdf', n: f.name, b: f }));
  }

  const inpCart = document.getElementById('scegliCartella');
  const inpMult = document.getElementById('scegliFileMultipli');
  if (inpCart) inpCart.addEventListener('change', () => setTimeout(salvaLibreriaSuDb, 150));
  if (inpMult) inpMult.addEventListener('change', () => setTimeout(salvaLibreriaSuDb, 150));

  const inpMediaSing = document.getElementById('scegliMediaSingolo');
  if (inpMediaSing) {
    inpMediaSing.addEventListener('change', function(e) {
      const f = e.target.files.item(0);
      if (f && dbLocale) dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'm', n: f.name, b: f });
      setTimeout(aggiornaPitch, 100);
    });
  }

  const inpPdfSing = document.getElementById('scegliPdfSingolo');
  if (inpPdfSing) {
    inpPdfSing.addEventListener('change', function(e) {
      const f = e.target.files.item(0);
      if (f && dbLocale) dbLocale.transaction('session', 'readwrite').objectStore('session').put({ k: 'p', n: f.name, b: f });
    });
  }

  const btnAzzera = document.getElementById('tastoAzzeraLib');
  if (btnAzzera) {
    btnAzzera.addEventListener('click', function() {
      if (dbLocale) {
        const tx = dbLocale.transaction(['files', 'session'], 'readwrite');
        tx.objectStore('files').clear();
        tx.objectStore('session').clear();
      }
    });
  }
})();
