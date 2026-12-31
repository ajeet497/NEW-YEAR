
const $=id=>document.getElementById(id), c=$('sky'), x=c.getContext('2d');
const d=new Date(), year=d.getMonth()===11?d.getFullYear()+1:d.getFullYear();
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lit=false,drag=false,parts=[],rk=null,timers=[],audio,gift=false,made='';
const size=()=>{c.width=innerWidth;c.height=innerHeight};
size();addEventListener('resize',size); 
const later=(f,t)=>timers.push(setTimeout(f,t));
const move=(px,py,r=0)=>$('match').setAttribute('transform',`translate(${px} ${py}) rotate(${r})`);
const toSvg=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform($('scene').getScreenCTM().inverse());

function ready(){
  if($('name').value.trim())return true;
  $('hint').textContent='Type your friend’s name first.';
  $('name').focus();return false;
}
function wake(){try{audio=audio||new AudioContext();audio.resume()}catch(e){}}
function noise(at,len,vol,freq,type){
  if(!audio)return;
  const n=Math.floor(audio.sampleRate*len),b=audio.createBuffer(1,n,audio.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
  s.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol;
  s.connect(f).connect(g).connect(audio.destination);s.start(audio.currentTime+at);
}
function tone(from,to,len,vol){
  if(!audio)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
}
function boom(){
  if(!audio)return;
  noise(0,.08,.9,1500,'highpass');noise(0,1.2,.9,500,'lowpass');tone(130,35,.6,.8);
  for(let i=0;i<35;i++)noise(.25+Math.random()*1.1,.03,.1+Math.random()*.3,2500,'highpass');
}


// REAL MP3 SOUNDTRACK — no synthesized male/female speech and no repeated
// generated melody. Put the three MP3 files in the music/ folder.
const partyMusic = $('partyMusic');
const crowdCheering = $('crowdCheering');
const childGreeting = $('childGreeting');

let musicPlaying = false;
let celebrationAudioStarted = false;

function playAudioFromStart(player, volume=1) {
  if (!player) return;
  player.pause();
  player.currentTime = 0;
  player.volume = volume;
  const result = player.play();
  if (result && typeof result.catch === 'function') {
    result.catch(err => console.warn('Audio playback was blocked or file is missing:', err));
  }
}

function startMusic() {
  if (musicPlaying) return;
  musicPlaying = true;
  playAudioFromStart(partyMusic, 0.38);
}

function stopMusic() {
  musicPlaying = false;
  [partyMusic, crowdCheering, childGreeting].forEach(player => {
    if (player) player.pause();
  });
}

function playCelebrationAudio() {
  if (celebrationAudioStarted) return;
  celebrationAudioStarted = true;

  // Real recorded crowd cheering and clapping.
  playAudioFromStart(crowdCheering, 0.9);

  // A child-voice MP3 can say a recipient-specific greeting.
  // Generate the clip as: "Happy New Year, [recipient name]!"
  // For a chain greeting, create a new clip for each recipient.
  playAudioFromStart(childGreeting, 1);
}

// Browsers block autoplay. Start the background track after the visitor's
// first interaction, without adding visible audio controls.
function unlockCelebrationAudio() {
  startMusic();
  window.removeEventListener('pointerdown', unlockCelebrationAudio);
  window.removeEventListener('touchstart', unlockCelebrationAudio);
  window.removeEventListener('keydown', unlockCelebrationAudio);
}
window.addEventListener('pointerdown', unlockCelebrationAudio, {passive:true});
window.addEventListener('touchstart', unlockCelebrationAudio, {passive:true});
window.addEventListener('keydown', unlockCelebrationAudio);
// Manual sound control
$('soundButton').addEventListener('click', async () => {
  const button = $('soundButton');

  if (!partyMusic) {
    button.textContent = 'Audio file not found';
    return;
  }

  if (!partyMusic.paused) {
    partyMusic.pause();
    musicPlaying = false;
    button.textContent = '🔊 Turn sound on';
    return;
  }

  try {
    partyMusic.volume = 0.5;
    await partyMusic.play();

    musicPlaying = true;
    button.textContent = '🔇 Turn sound off';
  } catch (error) {
    console.error('Music playback error:', error);
    button.textContent = 'Unable to play music';
  }
});

function light(){
  if(lit||!ready())return;
  lit=true;drag=false;$('form').hidden=true;$('forward').style.display='none';
  wake();if(audio)noise(0,1.4,.15,4000,'highpass');
  move(202,160,35);$('flame').removeAttribute('hidden');$('spark').removeAttribute('hidden');
  const start=performance.now(),f=$('fuse');
  (function burn(t){
    if(!lit)return;
    const k=Math.min((t-start)/1400,1),p=f.getPointAtLength(f.getTotalLength()*(1-k));
    f.style.strokeDasharray=`${1-k} 1`;
    $('spark').setAttribute('cx',p.x);$('spark').setAttribute('cy',p.y);
    $('spark').setAttribute('r',4+Math.random()*4);
    if(k<1)requestAnimationFrame(burn);else launch();
  })(start);
}
function launch(){
  const r=$('rocket').getBoundingClientRect();
  rk={x:r.left+r.width/2,y:r.top,v:4};
  $('rocket').style.visibility='hidden';
  if(audio)tone(500,1900,.9,.12);
  $('spark').setAttribute('hidden','');$('flame').setAttribute('hidden','');
}
function burst(px,py){
  const h=Math.random()*360;
  for(let i=0;i<(calm?30:110);i++){
    const a=Math.random()*7,s=Math.sqrt(Math.random())*6;
    parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,c:`hsl(${h+Math.random()*40},100%,65%)`});
  }
  boom();
}
function celebrate(){
  const px=rk.x,py=rk.y;rk=null;burst(px,py);
  playCelebrationAudio();
  for(let i=1;i<(calm?3:9);i++)later(()=>burst(c.width*(.15+Math.random()*.7),c.height*(.1+Math.random()*.4)),i*550);
  later(()=>{
    $('title').textContent=`Happy New Year ${year}, ${$('name').value.trim()}!`;
    $('text').textContent=$('wish').value.trim()||'May your year be full of good health, joy and success.';
    $('msg').style.display='block';
  },600);
}
(function draw(){
  x.clearRect(0,0,c.width,c.height);
  if(rk){
    rk.v+=.25;rk.y-=rk.v;
    // Glowing exhaust trail behind the rising rocket.
    const trail=x.createLinearGradient(rk.x,rk.y+8,rk.x,rk.y+92);
    trail.addColorStop(0,'rgba(255,238,166,.95)');
    trail.addColorStop(.28,'rgba(255,174,65,.58)');
    trail.addColorStop(1,'rgba(255,105,55,0)');
    x.fillStyle=trail;
    x.beginPath();x.moveTo(rk.x-5,rk.y+12);x.lineTo(rk.x+5,rk.y+12);
    x.lineTo(rk.x+16,rk.y+92);x.lineTo(rk.x-16,rk.y+92);x.closePath();x.fill();

    // Rocket body, nose, fins and bright window.
    x.save();x.translate(rk.x,rk.y);
    x.shadowColor='#ffbd55';x.shadowBlur=20;
    x.fillStyle='#e83f59';x.beginPath();x.moveTo(0,-25);x.quadraticCurveTo(13,-12,11,10);
    x.lineTo(11,22);x.lineTo(-11,22);x.lineTo(-11,10);x.quadraticCurveTo(-13,-12,0,-25);x.fill();
    x.shadowBlur=0;
    x.fillStyle='#ffd36b';x.fillRect(-10,-2,20,6);x.fillRect(-10,10,20,5);
    x.fillStyle='#39c4c1';x.beginPath();x.moveTo(-9,14);x.lineTo(-19,28);x.lineTo(-9,24);x.fill();
    x.beginPath();x.moveTo(9,14);x.lineTo(19,28);x.lineTo(9,24);x.fill();
    x.fillStyle='#9ee8ff';x.beginPath();x.arc(0,-9,4,0,Math.PI*2);x.fill();
    x.restore();

    // Flickering embers stream from the exhaust.
    for(let i=0;i<3;i++)parts.push({x:rk.x+(Math.random()-.5)*9,y:rk.y+27,
      vx:(Math.random()-.5)*1.8,vy:2+Math.random()*2,life:.65,c:Math.random()>.5?'#ffc43d':'#ff8054'});
    if(rk.y<c.height*.22)celebrate();
  }
  parts=parts.filter(p=>p.life>0);
  for(const p of parts){
    p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.98;p.life-=.012;
    x.globalAlpha=Math.max(p.life,0);x.fillStyle=p.c;
    x.beginPath();x.arc(p.x,p.y,2.5,0,7);x.fill();
  }
  x.globalAlpha=1;requestAnimationFrame(draw);
})();

$('form').onsubmit=e=>{e.preventDefault();light()};
$('match').onpointerdown=e=>{if(!lit){wake();drag=true;$('match').setPointerCapture(e.pointerId)}};
$('match').onpointermove=e=>{
  if(!drag)return;
  const p=toSvg(e);move(p.x,p.y,20);
  if(Math.hypot(p.x-202,p.y-158)<24){light();if(!lit){drag=false;move(262,244,70)}}
};
$('match').onpointerup=$('match').onpointercancel=()=>{if(drag){drag=false;move(262,244,70)}};
$('box').onclick=light;
$('box').onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();light();}
};

const hex=s=>[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,'0')).join('');
const unhex=h=>new TextDecoder().decode(new Uint8Array((h.match(/../g)||[]).map(v=>parseInt(v,16))));
function makeUrl(name,wish){
  const hash=`#w-${hex(name.trim())}-${hex(wish.trim())}`;
  return location.href.split('#')[0]+hash;
}
function copyText(inputId,hintId){
  const field=$(inputId);
  field.focus();field.select();field.setSelectionRange(0,field.value.length);
  const target=$(hintId);
  if(navigator.clipboard&&window.isSecureContext){
    navigator.clipboard.writeText(field.value)
      .then(()=>target.textContent='✓ Link copied! Send it to your friend.')
      .catch(()=>target.textContent='Link selected. Copy it and send it to your friend.');
  }else target.textContent='Link selected. Copy it and send it to your friend.';
}
$('make').onclick=()=>{
  if(!ready())return;
  $('link').value=makeUrl($('name').value,$('wish').value);
  $('link').hidden=false;$('copyLink').hidden=false;
  $('hint').textContent = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'Link created for preview. To send it to friends, first publish this page online (for example, with GitHub Pages or Netlify).'
    : 'Your friend’s personal link is ready. Copy it and send it!';
};
$('copyLink').onclick=()=>copyText('link','hint');

function load(){
  const m=location.hash.match(/^#w-([0-9a-f]+)-([0-9a-f]*)$/i);
  if(!m||lit||location.hash===made)return;
  gift=true;$('name').value=unhex(m[1]);$('wish').value=unhex(m[2]);
  $('name').hidden=$('wish').hidden=$('make').hidden=$('link').hidden=$('copyLink').hidden=true;
  $('form').querySelector('h1').textContent=`A New Year rocket for you, ${$('name').value}!`;
  $('introText').textContent=`Please light the rocket, ${$('name').value}, to see your surprise!`;
  $('launchButton').hidden=true;
  $('hint').textContent='Touch the MATCHES box below to light your rocket.';
}
$('again').onclick=()=>{
  timers.forEach(clearTimeout);timers=[];parts=[];lit=false;rk=null;celebrationAudioStarted=false;
  $('msg').style.display='none';$('forward').style.display='none';
  $('rocket').style.visibility='';$('fuse').style.strokeDasharray='1';
  $('spark').setAttribute('hidden','');$('flame').setAttribute('hidden','');
  move(262,244,70);
  if(gift){
    $('name').value='';$('wish').value='';$('name').hidden=$('wish').hidden=false;
    $('make').hidden=false;$('link').hidden=$('copyLink').hidden=true;
    $('form').hidden=false;$('form').querySelector('h1').textContent='Light up their 2027';
    $('introText').textContent='A little spark, a big wish, and a celebration made just for someone special.';
    $('launchButton').hidden=false;
    $('hint').textContent='Enter another friend’s name to make a new greeting.';
    gift=false;history.replaceState(null,'',location.href.split('#')[0]);
  }else{
    $('name').value=$('wish').value='';$('form').hidden=false;$('link').hidden=$('copyLink').hidden=true;
    $('hint').textContent='Enter your friend’s name, then create a personal link.';
    $('name').focus();
  }
};
$('showForward').onclick=()=>{
  $('forward').style.display='grid';
  $('nextName').focus();
};
$('closeForward').onclick=()=>$('forward').style.display='none';
$('createForward').onclick=()=>{
  const name=$('nextName').value.trim();
  if(!name){$('nextName').focus();$('nextName').placeholder='Please enter a friend’s name';return;}
  $('forwardLink').value=makeUrl(name,$('nextWish').value);
  $('forwardLink').hidden=false;$('copyForward').hidden=false;
  $("forwardHint").textContent="Your next friend's greeting link is ready.";
};
$('copyForward').onclick=()=>copyText('forwardLink','forwardHint');
addEventListener('hashchange',load);load();

// city skyline behind the rocket
let city='';
for(let i=0,px=-400;px<760;i++){
  const w=34+(i*17)%23,h=60+(i*53)%110,y=292-h;
  city+=`<rect x="${px}" y="${y}" width="${w}" height="${h}" fill="${i%2?'#252c66':'#303878'}"/>`;
  for(let wy=y+9;wy<280;wy+=17)for(let wx=px+6;wx<px+w-8;wx+=12)
    if((wx*7+wy*3+i)%5<2)city+=`<rect x="${wx}" y="${wy}" width="5" height="8" fill="#ffd97a"/>`;
  px+=w+3;
}
$('scene').insertAdjacentHTML('afterbegin',city);
