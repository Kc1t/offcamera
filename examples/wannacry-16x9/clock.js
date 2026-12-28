(() => {
  const audio = $('audio'), play = $('#play'), replay = $('#replay'), scrub = $('#scrub');
  const stage = $('#stage'), error = $('#error');
  const TOTAL = 42050;
  const param = new URLSearchParams(location.search).get('t');
  const initial = clamp(Number(param),0,TOTAL);
  if (!Number.isFinite(initial)) throw new Error('Tempo inicial inválido');
  let exporting = false, frame;
  function fitStage() {
    const s = exporting ? 1 : Math.min(innerWidth/W,innerHeight/H);
    stage.style.transform = 'translate(-50%,-50%) scale('+s+')';
  }
  function display(t) {
    render(t);
    scrub.value = Math.round(t);
    $('#t').textContent = (t/1000).toFixed(2).replace('.',',')+' s';
  }
  function advance() {
    if (exporting || audio.paused) return;
    display(audio.currentTime*1000);
    frame = requestAnimationFrame(advance);
  }
  function positionAt(t) {
    audio.currentTime = t/1000;
    display(t);
  }
  async function playFilm() {
    try {
      if (audio.ended) positionAt(0);
      await audio.play();
    } catch (e) {
      if (!exporting && e.name!=='AbortError') error.textContent = 'Falha ao reproduzir a narração. '+e.message;
    }
  }
  function toggle() {
    if (audio.paused) return playFilm();
    audio.pause();
  }
  function ready() {
    if (exporting) return;
    positionAt(initial);
    play.disabled = replay.disabled = false;
  }
  audio.addEventListener('play',()=>{
    if (exporting) return;
    play.textContent = 'Pause';
    cancelAnimationFrame(frame);
    advance();
  });
  audio.addEventListener('pause',()=>{
    cancelAnimationFrame(frame);
    play.textContent = 'Play';
    if (!exporting) display(audio.currentTime*1000);
  });
  audio.addEventListener('error',()=>{error.textContent='Não foi possível carregar a narração.';});
  play.onclick = toggle;
  replay.onclick = ()=>{positionAt(0);return playFilm();};
  scrub.max = TOTAL;
  scrub.oninput = ()=>positionAt(Number(scrub.value));
  addEventListener('keydown',e=>{
    if (exporting || e.code!=='Space' || play.disabled) return;
    e.preventDefault();
    if (!e.repeat) return toggle();
  });
  addEventListener('resize',fitStage);
  window.__filmTotal = () => TOTAL;
  window.__filmExportMode = () => {
    exporting = true;
    cancelAnimationFrame(frame);
    audio.pause();
    document.body.classList.add('exporting');
    fitStage();
  };
  window.__filmSeek = async ms => {
    if (!Number.isFinite(ms)) throw new Error('Tempo inválido');
    display(clamp(ms,0,TOTAL));
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  };
  fitStage();
  display(initial);
  if (audio.readyState>=1) ready();
  else audio.addEventListener('loadedmetadata',ready,{once:true});
})();