window.addEventListener('load', () => {
  const sources = {
    2: 'video/02-spheres.mp4',
    3: 'video/03-plate.mp4',
    9: 'video/09-radial.mp4',
    13: 'video/13-token.mp4',
    15: 'video/15-strip.mp4'
  };
  let still = false, current = null, printing = false;
  const clips = [];
  for (const [id, source] of Object.entries(sources)) {
    const n = Number(id), slide = document.getElementById(id);
    if (!slide) continue;
    const svg = slide.closest('svg');
    const dial = n === 3;
    const bg = n === 9 || n === 15;
    const host = n === 13 ? slide : bg ? svg.querySelector('figure') :
      slide.querySelector(n === 2 ? 'thead' : 'thead th:nth-child(2)');
    if (!host) continue;
    const vid = document.createElement('video');
    vid.preload = 'none';
    vid.loop = vid.muted = vid.playsInline = true;
    vid.setAttribute('muted','');
    vid.title = 'Щелчок — пауза или продолжение. V — статичный кадр';
    const width = bg ? '88%' : n === 2 ? '100%' : n === 3 ? '222px' : '319px';
    const height = n === 2 ? '350px' : 'auto';
    if (n !== 13) host.style.position = 'relative';
    vid.style.cssText = 'display:none;position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);width:'+width+';height:'+height+';object-fit:cover;cursor:pointer;pointer-events:auto;background:white';
    const table = n === 13 && slide.querySelector('table');
    let labels;
    if (table) {
      vid.style.width = '1080px';
      vid.style.top = '405px';
      labels = document.createElement('div');
      labels.style.cssText = 'display:none;position:absolute;top:634px;left:100px;width:1080px;text-align:center;font-size:28px;font-weight:600';
      labels.innerHTML = '<div style="width:50%">Схема освещения</div><div style="width:50%">Вид сверху</div>';
      slide.appendChild(labels);
    }
    host.appendChild(vid);
    const angle = dial && slide.querySelector('tbody tr:first-child td:nth-child(2)');
    const original = angle && angle.innerHTML;
    const entry = {svg,vid,reset,update,source};
    function reset(){
      vid.pause();
      vid.style.display = 'none';
      if (angle) angle.innerHTML = original;
      if (table) { table.style.visibility = ''; labels.style.display = 'none'; }
    }
    function update(time){
      if (!dial || current !== entry) return;
      const frame = Math.min(343,Math.floor(time*24+0.001));
      const k = Math.min(frame,343-frame);
      const deg = k < 20 ? 0 : k < 64 ? k-19 : k < 108 ? 45 : Math.min(k-62,90);
      const label = deg+'°';
      if (angle.textContent !== label) (angle.querySelector('strong') || angle).textContent = label;

    }
    if (dial && vid.requestVideoFrameCallback) {
      function tick(_,info){ update(info.mediaTime); vid.requestVideoFrameCallback(tick); }
      vid.requestVideoFrameCallback(tick);
    } else vid.ontimeupdate = () => update(vid.currentTime);
    vid.onplaying = () => {
      if (current !== entry) return reset();
      if (table) { table.style.visibility = 'hidden'; labels.style.display = 'flex'; }
      vid.style.display='block';
      update(vid.currentTime);
    };
    vid.onerror = reset;
    vid.onclick = e => {e.preventDefault();e.stopPropagation();toggle();};
    clips.push(entry);
  }
  function toggle(){
    if (!current) return;
    const {vid,reset} = current;
    if (vid.paused) vid.play().catch(reset);
    else vid.pause();
  }
  function sync(){
    const next = !printing && !still && clips.find(c=>c.svg.classList.contains('bespoke-marp-active')) || null;
    if (next === current) return;
    if (current) current.reset();
    current = next;
    if (!next) return;
    if (!next.vid.hasAttribute('src')) next.vid.src = next.source;
    else next.vid.currentTime = 0;
    next.vid.play().catch(next.reset);
  }
  const obs = new MutationObserver(sync);
  for (const c of clips) obs.observe(c.svg,{attributes:true,attributeFilter:['class']});
  window.addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code==='KeyV'){still=!still; sync();}
    if (e.code==='KeyK') toggle();
  });
  window.addEventListener('beforeprint',()=>{printing=true;sync();});
  window.addEventListener('afterprint',()=>{printing=false;sync();});
  sync();
});
