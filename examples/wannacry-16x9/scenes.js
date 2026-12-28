const ms = (word, n) => Math.round(at(word, n) * 1000);
const easeEnter = (t, start, duration = 420) => easeSoft(seg(t, start, start + duration));
const dash = (el, p) => { el.style.strokeDasharray = clamp(p) + ' 1'; };
const ADDRESS = 'www.••••••…';
const MACHINES = 200000, COUNTRY_LIST = 150;
const PRICE = 'US$ 10', CENTS = ',69';
const start = {
  opening:ms('um'), hook:ms('gastando'), date:ms('maio'), ransom:ms('vírus'),
  scale:ms('segundo'), analysis:ms('pesquisador'), registry:ms('registra'),
  circuit:ms('vírus',2), returnTo:ms('sem')
};
const title = letters($('#name')), month = letters($('#month')), year = letters($('#year'));
document.querySelectorAll('.domain').forEach(el => { el.textContent = ADDRESS; });
const screens = [...document.querySelectorAll('.scene')];

function focusAt(t, focusPoints) {
  return focusPoints.reduce(({x,y,z}, [a,b,c,d,e]) => {
    const u = seg(t,a,a+b), k = u*u*u*(u*(u*6-15)+10);
    return {x:mix(x,c,k), y:mix(y,d,k), z:mix(z,e,k)};
  }, {x:0,y:0,z:1});
}

const atlas = document.createElement('canvas');
atlas.width = W; atlas.height = H;
const geo = atlas.getContext('2d');
const project = (lon,lat) => [W/2 + lon*5, H/2 + (14-lat)*5.7];
for (const [country,polygons] of Object.entries(window.COUNTRIES)) {
  if (country === 'Antarctica') continue;
  geo.beginPath();
  for (const ringShape of polygons) {
    ringShape.forEach(([lon,lat],i) => {
      const [x,y] = project(lon,lat);
      if (i === 0) geo.moveTo(x,y);
      else geo.lineTo(x,y);
    });
    geo.closePath();
  }
  geo.fillStyle = '#a39f98'; geo.fill();
  geo.strokeStyle = '#14161a'; geo.lineWidth = 1.5; geo.stroke();
}
geo.globalCompositeOperation = 'source-atop';
geo.fillStyle = '#15151970';
for (let y=0;y<H;y+=6) for (let x=0;x<W;x+=6) geo.fillRect(x,y,3,3);

function computer(c,x,y,size,locked) {
  c.save(); c.translate(x,y); c.scale(size,size);
  c.fillStyle = '#101116'; c.strokeStyle = locked ? '#fb7865' : '#b6b3ad'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(-50,-39,100,70,7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0,31); c.lineTo(0,43); c.moveTo(-26,44); c.lineTo(26,44); c.stroke();
  c.fillStyle = c.strokeStyle;
  if (locked) {
    c.fillRect(-14,-6,28,21); c.beginPath(); c.arc(0,-6,10,Math.PI,2*Math.PI); c.stroke();
    c.fillStyle='#401d1a'; c.fillRect(-2,0,4,9);
  }
  c.restore();
}

function rise(titleLetters,t,marker,options) {
  // O pequeno overshoot de easeRise pode gerar blur negativo e preservar o filtro do quadro anterior.
  titleLetters.forEach(letter => { letter.style.filter = 'none'; });
  rises(titleLetters,t,marker,options);
}
function opening(t) {
  rise(title,t,-65,{step:47,dur:530,dy:76});
  const c = $('#network').getContext('2d');
  c.clearRect(0,0,W,H);
  c.globalAlpha = .43*easeEnter(t,ms('mundo'),310);
  c.drawImage(atlas,0,0);
  const positions = [[245,310],[540,176],[915,151],[1320,158],[1640,291],[1650,780],[1280,900],[915,926],[536,863],[220,710]];
  for (const [i,[x,y]] of positions.entries()) {
    const p = easeEnter(t,ms('ataque')+i*67,340);
    c.globalAlpha = p;
    const [a,b] = positions[(i+1)%positions.length];
    c.strokeStyle = '#aaa69e80'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x,y); c.lineTo(mix(x,a,p),mix(y,b,p)); c.stroke();
    computer(c,x,y,p*1.12,t>=ms('travando')+i*61);
  }
  c.globalAlpha = 1;
}

function hook(t) {
  popIn($('.value'),easeEnter(t,start.hook),{esc:1.24,dy:0,blur:14});
  $('#ten').style.opacity = easeEnter(t,ms('dez'),220);
  $('#doubt').style.opacity = easeEnter(t,ms('dez',2),180);
  dash($('#strike'),easeIO(seg(t,ms('dólares',2),ms('dólares',2)+460)));
}
function date(t) {
  rise(month,t,start.date,{dy:55});
  rise(year,t,ms('2017'),{dy:55});
}

const files = Array.from({length:12}, () => {
  const el = document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','0 0 200 240');
  el.innerHTML = '<use href="#page"/><use href="#padlock" width="127" height="152" x="91" y="112"/>';
  $('#files').append(el);
  return el;
});
function ransom(t) {
  popIn($('#desktop'),easeEnter(t,start.ransom),{dy:64});
  popIn($('#virus-label'),easeEnter(t,ms('WannaCry')));
  files.forEach((el,i) => {
    popIn(el,easeEnter(t,start.ransom+70*i,360));
    const k = easeEnter(t,ms('sequestrar')+i*132,245);
    el.firstElementChild.style.opacity = 1-.49*k;
    el.lastElementChild.style.opacity = k;
  });
  popIn($('#notice'),easeEnter(t,ms('pede'),300),{esc:1.16,dy:0});
  popIn($('#charge'),easeEnter(t,ms('resgate'),240));
  popIn($('#coin'),easeEnter(t,ms('bitcoin'),220),{esc:.6});
}
const windows = [54,119,516,581].flatMap(x => [216,302,388].map(y => [x,y]));
$('#panes').innerHTML = [...windows,[227,272],[285,272],[343,272],[401,272]].map(([x,y]) =>
  '<rect x="'+x+'" y="'+y+'" width="43" height="52" fill="'+(y===272?'#35373b':'#d3c7a8')+'"/>').join('');

function scale(t) {
  const c = $('#map').getContext('2d');
  c.clearRect(0,0,W,H);
  const swap = easeIO(seg(t,ms('em',2),ms('países')));
  const zoom = easeIO(seg(t,ms('incluindo'),ms('Inglaterra')));
  c.save();
  c.globalAlpha = .6*(1-swap);
  for (let i=0;i<84;i++) {
    const x = 135+(i%12)*150, y = 135+Math.floor(i/12)*136;
    const p = easeEnter(t,start.scale+i*11,340);
    if (Math.abs(x-960)<540 && Math.abs(y-540)<240) continue;
    computer(c,x,y,p*.96,t>=ms('duzentos')+i*10);
  }
  c.restore();
  const [ukX,ukY] = project(-1.5,52.5);
  c.save();
  c.translate(mix(ukX,560,zoom),mix(ukY,514,zoom));
  c.scale(1+zoom*4,1+zoom*4);
  c.translate(-ukX,-ukY);
  c.globalAlpha = swap*(.52+.22*zoom);
  c.drawImage(atlas,0,0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#db5c47'; c.globalAlpha = swap*.83*(1-zoom);
  c.fillRect(0,0,W*seg(t,ms('cento'),ms('incluindo')),H);
  c.restore();
  c.save(); c.globalAlpha = zoom;
  c.strokeStyle = '#f0ece8'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(560,514); c.lineTo(766,410); c.lineTo(1080,410); c.stroke();
  c.beginPath(); c.arc(560,514,20,0,Math.PI*2); c.fillStyle = '#eb604f'; c.fill(); c.stroke();
  c.restore();
  const countries = t >= ms('cento');
  const total = countries ? COUNTRY_LIST : MACHINES;
  const p = countries ? seg(t,ms('cento'),ms('países')) : seg(t,ms('duzentos'),ms('computadores',2));
  $('#number').textContent = (countries?'':'≈ ')+Math.round(total*easeSoft(p)).toLocaleString('pt-BR');
  $('#unit').textContent = countries ? 'Países' : 'Computadores';
  popIn($('#source'),easeEnter(t,ms('Europol'))*(1-zoom));
  const vis = countries ? easeEnter(t,ms('cento'),230) : easeEnter(t,ms('duzentos'),220)*(1-seg(t,ms('em',2),ms('cento')));
  popIn($('#tally'),vis*(1-zoom));
  popIn($('#hospital'),easeEnter(t,ms('hospitais')));
}
const colors = ['#a28577','#878987','#9daca0','#726867','#727682'];
const draws = rng(2017);
const bars = Array.from({length:11},(_,i) => {
  const queue = document.createElement('div');
  queue.style.paddingLeft = (i%4)*54+'px';
  if (i!==4 && i!==5) {
    queue.innerHTML = Array.from({length:5},() => {
      const width = Math.round(62+draws()*225);
      const color = colors[Math.floor(draws()*colors.length)];
      return '<i style="width:'+width+'px;background:'+color+'"></i>';
    }).join('');
  }
  $('#code').append(queue);
  return queue;
});

function analysis(t) {
  const end = t>=start.returnTo;
  const opens = easeEnter(t,ms('abre'),630);
  const show = end ? easeEnter(t,start.returnTo,400) : easeEnter(t,start.analysis);
  popIn($('#terminal'),show,{esc:.89});
  const header = t < ms('registrou') ? 'Monitoramento' : ADDRESS;
  $('#terminal .bar span').textContent = end ? header : 'WannaCry';
  const person = end ? show : show*(1-opens);
  $('#person').style.transform = 'translate('+(end?-485:-680*opens)+'px,'+(end?128:120*(1-show))+'px) scale('+(end?.85:1)+')';
  $('#person').style.opacity = person;
  $('#code').style.opacity = end ? 0 : .5+.5*opens;
  bars.forEach((el,i) => { el.style.clipPath = 'inset(0 '+100*(1-easeEnter(t,start.analysis+66*i))+'% 0 0)'; });
  $('#address').style.opacity = end ? 0 : easeEnter(t,ms('código'));
  $('.marker').style.setProperty('--marker',easeIO(seg(t,ms('acha'),ms('site'))));
  popIn($('#absent'),end ? 0 : easeEnter(t,ms('não'),290));
  $('#chart').style.opacity = end ? 1 : 0;
  dash($('#line'),seg(t,ms('acompanhar'),ms('ataque',2)+340));
}
function registry(t) {
  popIn($('#browser'),easeEnter(t,start.registry),{dy:65});
  popIn($('#registry .top'),easeEnter(t,start.registry));
  popIn($('#web'),easeEnter(t,ms('domínio')));
  $('#browser .url').textContent = ADDRESS.slice(0,Math.ceil(ADDRESS.length*seg(t,start.registry,ms('domínio'))));
  const digits = Number(t>=ms('sessenta'))*2+Number(t>=ms('nove'));
  $('#price').textContent = PRICE + CENTS.slice(0,digits);
  popIn($('#price'),easeEnter(t,ms('dez',3),290));
  const clique = ms('centavos')+265;
  const move = easeIO(seg(t,ms('sessenta'),clique));
  const arrow = $('#arrow');
  arrow.style.transform = 'translate('+460*(1-move)+'px,'+220*(1-move)+'px)';
  arrow.style.opacity = seg(t,ms('sessenta'),ms('nove'))*(1-seg(t,clique+115,clique+400));
  const btn = $('#buy');
  btn.textContent = t<clique ? 'Registrar' : 'Registrado';
  btn.style.background = t<clique ? 'var(--fg)' : 'var(--green)';
  btn.style.scale = 1-.08*Math.max(0,1-Math.abs(t-clique)/140);
  popIn(btn,easeEnter(t,ms('domínio')));
}
function circuit(t) {
  const summary = t < ms('Antes');
  const enter = easeEnter(t,start.circuit,220);
  const switchOff = summary ? ms('para') : ms('desligava');
  const cut = easeIO(seg(t,switchOff,switchOff+(summary?190:370)));
  const searchFn = summary ? 0 : seg(t,ms('checava'),ms('site',2)+260);
  const lap = summary ? 0 : seg(t,ms('existisse'),ms('desligava'));
  const detail = easeEnter(t,ms('Então'),870);
  const thread = summary ? 0 : easeEnter(t,ms('Antes'));
  $('#wires').style.opacity = thread*(1-detail);
  dash($('#query'),searchFn*(1-cut));
  dash($('#answer'),lap);
  popIn($('#site'),(summary?0:easeEnter(t,ms('site',2)))*(1-detail));
  $('#site svg').style.color = lap>0?'var(--green)':'var(--fg)';
  popIn($('#virus'),thread*(1-detail));
  $('#virus svg').style.filter = 'grayscale('+cut+') brightness('+(1-.52*cut)+')';
  popIn($('#plate'),enter,{dy:0,esc:.84});
  $('#plate .label').style.opacity = easeEnter(t,ms('botão'));
  $('#key').style.transform = 'translateX('+206*(1-cut)+'px)';
  $('#socket').style.backgroundColor = 'rgb('+mix(189,36,cut)+','+mix(58,39,cut)+','+mix(46,41,cut)+')';
}

const scenes = [
  [start.opening,'opening',opening,[[ms('ataque'),670,0,0,.94]]],
  [start.hook,'hook',hook,[[ms('dez',2),340,64,0,1.12]]],
  [start.date,'date',date],
  [start.ransom,'ransom',ransom,[[ms('tranca'),540,0,50,1.08],[ms('pede'),355,0,55,1]]],
  [start.scale,'scale',scale],
  [start.analysis,'analysis',analysis,[[ms('acha'),750,-25,-55,1.54]]],
  [start.registry,'registry',registry,[[ms('dólares',3),675,0,100,1.19]]],
  [start.circuit,'circuit',circuit,[[start.circuit,240,0,0,1.49],[ms('Antes'),600,0,0,1],[ms('Então'),1080,0,42,1.62]]],
  [start.returnTo,'analysis',analysis]
];
const glitch = Glitch.turnOn($('#stage'),[start.date,start.circuit].map(at=>({at})),{preset:'impact',tracking:0,strength:.78});
function render(t) {
  worldEl(t);
  $('#waveDisp').setAttribute('scale', (10*(.75+.25*Math.sin(t*.0022))).toFixed(2));
  $('#waveOff').setAttribute('dx', (Math.sin(t*.0011)*45).toFixed(1));
  $('#waveOff').setAttribute('dy', ((t*.045)%160).toFixed(1));
  $('.grain').style.backgroundPosition = (t*.13)%120+'px '+(t*.09)%120+'px';
  const [,id,paint,focusPoints=[]] = scenes.findLast(([start])=>t>=start);
  screens.forEach(el=>{el.style.display = el.id===id?'block':'none';});
  const {x,y,z} = focusAt(t,focusPoints);
  const zoom = Math.pow(Math.max(0,1-Math.abs(t-start.hook)/240),2.2);
  $('#cam').style.transform = 'scale('+(z+zoom*.58)+') translate('+(-x)+'px,'+(-y)+'px)';
  $('#cam').style.filter = zoom ? 'blur('+zoom*zoom*18+'px)' : 'none';
  paint(t);
  glitch(t);
  const stage = $('#stage');
  stage.style.translate = stage.style.rotate = stage.style.scale = '';
}
