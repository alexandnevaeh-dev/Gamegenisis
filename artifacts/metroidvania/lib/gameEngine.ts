export function buildGameHTML(protoConfig?: Record<string, unknown>): string {
  const config = protoConfig ?? {
    playerConfig: { speed: 210, jumpForce: 440, health: 100, color: "#4fc3f7", startAbilities: [] },
    startRoom: {
      name: "The Breach",
      width: 1800,
      height: 600,
      bgColors: ["#0d0d2b", "#1a0a3a", "#0a1a2b"],
      platforms: [
        { x: 0,    y: 550, width: 1800, height: 50 },
        { x: 180,  y: 430, width: 130,  height: 18 },
        { x: 380,  y: 370, width: 140,  height: 18 },
        { x: 580,  y: 460, width: 80,   height: 18 },
        { x: 720,  y: 330, width: 160,  height: 18 },
        { x: 960,  y: 390, width: 120,  height: 18 },
        { x: 1130, y: 310, width: 150,  height: 18 },
        { x: 1340, y: 430, width: 120,  height: 18 },
        { x: 1530, y: 350, width: 160,  height: 18 },
        { x: 0,    y: 200, width: 120,  height: 18 },
        { x: 1680, y: 200, width: 120,  height: 18 },
      ],
      enemies: [
        { x: 430, y: 342, type: "patrol", hp: 30, color: "#ef5350" },
        { x: 900, y: 300, type: "flying", hp: 20, color: "#ab47bc" },
        { x: 1200, y: 282, type: "patrol", hp: 30, color: "#ef5350" },
        { x: 1550, y: 300, type: "flying", hp: 20, color: "#ab47bc" },
      ],
      abilityPickups: [
        { x: 210, y: 400, type: "double_jump" },
        { x: 790, y: 300, type: "wall_jump" },
        { x: 1170, y: 280, type: "dash" },
      ],
      hazards: [
        { x: 560, y: 538, w: 70, h: 12, type: "spikes" },
        { x: 1300, y: 538, w: 60, h: 12, type: "spikes" },
      ],
      savePoints: [
        { x: 100, y: 522 },
        { x: 1000, y: 362 },
      ],
      collectibles: [
        { x: 400, y: 345, type: "coin" },
        { x: 740, y: 305, type: "health" },
        { x: 1380, y: 405, type: "coin" },
      ],
    },
    physicsConfig: { gravity: 620, friction: 0.88 },
    colors: { background: "#0d0d2b", platform: "#2d1a6e", player: "#4fc3f7", enemy: "#ef5350", accent: "#7c3aed" },
  };

  const configJson = JSON.stringify(config);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<style>
*{margin:0;padding:0;box-sizing:border-box;}
body{background:#0d0d2b;overflow:hidden;touch-action:none;font-family:monospace;}
canvas{display:block;}
#ctrl{position:fixed;bottom:0;left:0;right:0;height:150px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 12px 16px;background:linear-gradient(transparent,rgba(0,0,0,0.85));pointer-events:none;}
.btn{display:flex;align-items:center;justify-content:center;pointer-events:all;user-select:none;-webkit-user-select:none;color:#fff;font-weight:bold;border:2.5px solid;cursor:pointer;transition:transform 0.06s,opacity 0.06s;}
.btn:active,.btn.pressed{transform:scale(0.88);opacity:0.75;}
.btn-move{width:80px;height:80px;font-size:28px;background:rgba(124,58,237,0.55);border-color:rgba(124,58,237,1);border-radius:50%;}
.btn-jump{width:88px;height:88px;font-size:30px;background:rgba(6,214,208,0.55);border-color:rgba(6,214,208,1);border-radius:50%;}
.btn-atk{width:68px;height:68px;font-size:14px;background:rgba(239,68,68,0.55);border-color:rgba(239,68,68,1);border-radius:50%;}
.btn-sys{width:54px;height:54px;font-size:18px;background:rgba(30,30,60,0.75);border-color:rgba(180,180,255,0.5);border-radius:14px;}
#dpad{display:flex;gap:14px;align-items:flex-end;}
#sys{display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:flex-end;}
#acts{display:flex;flex-direction:row;gap:14px;align-items:flex-end;}
#overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:10;flex-direction:column;align-items:center;justify-content:center;gap:18px;}
#overlay.show{display:flex;}
.ov-title{color:#7c3aed;font-size:22px;font-weight:900;letter-spacing:3px;text-transform:uppercase;text-shadow:0 0 12px #7c3aed;}
.ov-card{background:rgba(20,10,50,0.95);border:1.5px solid rgba(124,58,237,0.6);border-radius:18px;padding:20px 28px;min-width:260px;max-width:340px;width:88%;}
.ov-btn{display:block;width:100%;padding:14px 0;margin:8px 0;border-radius:12px;border:2px solid;font-size:15px;font-weight:700;letter-spacing:1px;cursor:pointer;text-align:center;transition:opacity 0.1s;}
.ov-btn:active{opacity:0.7;}
.ov-resume{background:rgba(6,214,208,0.2);border-color:#06d6d0;color:#06d6d0;}
.ov-inv{background:rgba(124,58,237,0.2);border-color:#7c3aed;color:#c4b5fd;}
.ov-restart{background:rgba(239,68,68,0.15);border-color:#ef4444;color:#f87171;}
.inv-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(124,58,237,0.25);font-size:14px;color:#c4b5fd;}
.inv-row:last-child{border-bottom:none;}
.inv-val{color:#fff;font-weight:700;}
.inv-icon{font-size:18px;margin-right:8px;}
.inv-ability{display:inline-block;padding:3px 10px;border-radius:8px;margin:2px;font-size:12px;background:rgba(124,58,237,0.3);border:1px solid #7c3aed;color:#c4b5fd;}
#startscr{display:flex;position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:20;flex-direction:column;align-items:center;justify-content:center;gap:16px;}
.start-title{color:#06d6d0;font-size:28px;font-weight:900;letter-spacing:5px;text-shadow:0 0 24px #06d6d0;}
.start-sub{color:#7c3aed;font-size:12px;letter-spacing:2px;text-align:center;}
.start-btn{background:linear-gradient(135deg,#7c3aed,#06d6d0);border:none;border-radius:50px;color:#fff;font-size:20px;font-weight:900;letter-spacing:3px;padding:18px 60px;cursor:pointer;box-shadow:0 0 30px rgba(124,58,237,0.6);}
.start-btn:active{opacity:0.8;}
.start-hint{color:#444;font-size:11px;text-align:center;line-height:1.8;}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="startscr">
  <div class="start-title">METROIDFORGE</div>
  <div class="start-sub">PROTOTYPE BUILD</div>
  <button class="start-btn" id="btnStart">&#9654; START</button>
  <div class="start-hint">
    &#9664; &#9654; move &nbsp;|&nbsp; &#8679; jump &nbsp;|&nbsp; ATK attack<br>
    Collect orbs to unlock abilities &nbsp;|&nbsp; &#128684; save crystals restore HP
  </div>
</div>
<div id="overlay">
  <div class="ov-title" id="ovTitle">PAUSED</div>
  <div class="ov-card" id="ovContent"></div>
</div>
<div id="ctrl">
  <div id="dpad">
    <div class="btn btn-move" id="bL">&#9664;</div>
    <div class="btn btn-move" id="bR">&#9654;</div>
  </div>
  <div id="sys">
    <div class="btn btn-sys" id="bInv">&#127921;</div>
    <div class="btn btn-sys" id="bPause">&#9646;&#9646;</div>
  </div>
  <div id="acts">
    <div class="btn btn-jump" id="bJ">&#8679;</div>
    <div class="btn btn-atk" id="bA">ATK</div>
  </div>
</div>
<script>
const cfg=${configJson};
const c=document.getElementById('c');
const cx=c.getContext('2d',{alpha:false});
// offscreen background cache — re-rendered only on resize
const bgCanvas=document.createElement('canvas');
const bgCx=bgCanvas.getContext('2d',{alpha:false});
function resize(){
  c.width=window.innerWidth;c.height=window.innerHeight-150;
  bgCanvas.width=c.width;bgCanvas.height=c.height;
  renderBgCache();
}
window.addEventListener('resize',resize);

// ── state ──
let gameState='start';

// ── input ──
const keys={L:false,R:false,J:false,A:false};
const touchMap={};
let jPressed=false; // edge detect for jump
function setKey(k,v){if(k==='J'&&v&&!keys.J)jPressed=true;keys[k]=v;}
function addBtn(id,k){
  const el=document.getElementById(id);if(!el)return;
  el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touchMap[t.identifier]=k;setKey(k,true);el.classList.add('pressed');},{passive:false});
  const rel=e=>{e.preventDefault();for(const t of e.changedTouches){if(touchMap[t.identifier]===k)delete touchMap[t.identifier];}if(!Object.values(touchMap).includes(k)){setKey(k,false);el.classList.remove('pressed');}};
  el.addEventListener('touchend',rel,{passive:false});el.addEventListener('touchcancel',rel,{passive:false});
  el.addEventListener('mousedown',()=>{setKey(k,true);el.classList.add('pressed');});
  el.addEventListener('mouseup',()=>{setKey(k,false);el.classList.remove('pressed');});
  el.addEventListener('mouseleave',()=>{setKey(k,false);el.classList.remove('pressed');});
}
addBtn('bL','L');addBtn('bR','R');addBtn('bJ','J');addBtn('bA','A');

// ── overlay ──
const overlay=document.getElementById('overlay');
const ovTitle=document.getElementById('ovTitle');
const ovContent=document.getElementById('ovContent');
function tap(id,fn){const el=document.getElementById(id);if(!el)return;el.addEventListener('touchend',e=>{e.preventDefault();fn();},{passive:false});el.addEventListener('click',fn);}
tap('btnStart',()=>{document.getElementById('startscr').style.display='none';gameState='playing';});
tap('bPause',()=>{if(gameState==='playing'){gameState='paused';showPauseMenu();}else if(gameState==='paused'||gameState==='inventory')closeOverlay();});
tap('bInv',()=>{if(gameState==='playing'){gameState='inventory';showInventory();}else if(gameState==='inventory')closeOverlay();});
function closeOverlay(){overlay.classList.remove('show');gameState='playing';Object.keys(keys).forEach(k=>keys[k]=false);}
function showPauseMenu(){
  ovTitle.textContent='PAUSED';
  ovContent.innerHTML=\`<div class="ov-btn ov-resume" id="ovR">&#9654; RESUME</div><div class="ov-btn ov-inv" id="ovI">&#127921; INVENTORY</div><div class="ov-btn ov-restart" id="ovRs">&#8635; RESTART</div>\`;
  overlay.classList.add('show');
  tap('ovR',closeOverlay);tap('ovI',()=>showInventory());tap('ovRs',restartGame);
}
function showInventory(){
  gameState='inventory';
  const ablNames={double_jump:'Double Jump',wall_jump:'Wall Jump',dash:'Dash'};
  const ablHtml=(['double_jump','wall_jump','dash']).map(a=>\`<span class="inv-ability" style="opacity:\${p.abilities[a]?1:0.3}">\${ablNames[a]}\${p.abilities[a]?' ✓':' ✗'}</span>\`).join('');
  const kills=initEnemies-enemies.filter(e=>!e.dead).length;
  const saves=savePoints.filter(s=>s.used).length;
  ovTitle.textContent='INVENTORY';
  ovContent.innerHTML=\`
    <div class="inv-row"><span><span class="inv-icon">&#10084;</span>Health</span><span class="inv-val">\${Math.ceil(p.hp)}/\${p.maxHp}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#11088;</span>Score</span><span class="inv-val">\${score}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#128481;</span>Enemies</span><span class="inv-val">\${kills}/\${initEnemies}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#128684;</span>Save Points Used</span><span class="inv-val">\${saves}</span></div>
    <div class="inv-row" style="flex-direction:column;align-items:flex-start;gap:6px"><span style="color:#c4b5fd">&#9889; Abilities</span><div>\${ablHtml}</div></div>
    <div class="ov-btn ov-resume" id="ovClose" style="margin-top:14px">&#10006; CLOSE</div>
  \`;
  overlay.classList.add('show');
  tap('ovClose',closeOverlay);
}

// ── world setup ──
const room=cfg.startRoom||{name:'Unknown',width:1800,height:600,bgColors:['#0d0d2b','#1a0a3a','#0a1a2b'],platforms:[{x:0,y:550,width:1800,height:50}],enemies:[],abilityPickups:[],hazards:[],savePoints:[],collectibles:[]};
const pcfg=cfg.playerConfig||{speed:210,jumpForce:440,health:100,color:'#4fc3f7',startAbilities:[]};
const clrs=cfg.colors||{background:'#0d0d2b',platform:'#2d1a6e',player:'#4fc3f7',enemy:'#ef5350',accent:'#7c3aed'};
const G=(cfg.physicsConfig&&cfg.physicsConfig.gravity)||620;
const bgColors=room.bgColors||['#0d0d2b','#1a0a3a','#0a1a2b'];

// ── player ──
const startAbls=(pcfg.startAbilities||[]);
const p={
  x:80,y:460,vx:0,vy:0,w:22,h:34,
  hp:pcfg.health||100,maxHp:pcfg.health||100,
  onGround:false,onWallL:false,onWallR:false,
  canJ:true,djUsed:false,
  wallSliding:false,
  dashing:false,dashDir:1,dashTimer:0,dashCooldown:0,
  atkT:0,facing:1,
  iFrames:0,
  legPhase:0,
  col:pcfg.color||'#4fc3f7',
  abilities:{double_jump:startAbls.includes('double_jump'),wall_jump:startAbls.includes('wall_jump'),dash:startAbls.includes('dash')},
  dashTrail:[],
};

let enemies=(room.enemies||[]).map(e=>({
  ...e,sx:e.x,sy:e.y,
  maxHp:e.hp||30,dead:false,hitT:0,
  vx:e.type==='flying'?1.2:1.8,vy:0,waveT:0,
  atkCooldown:0,
  type:e.type||'patrol',
}));
const initEnemies=enemies.length;
let abilityPickups=(room.abilityPickups||[]).map(a=>({...a,collected:false,pulse:0}));
let hazards=room.hazards||[];
let savePoints=(room.savePoints||[]).map(s=>({...s,used:false,pulse:0}));
let cols=(room.collectibles||[]).map(c=>({...c,done:false}));
let parts=[];
let score=0;
let camX=0,camY=0;
let mapFlash=0; // flash on ability pickup

function restartGame(){
  p.x=80;p.y=460;p.vx=0;p.vy=0;p.hp=p.maxHp;
  p.onGround=false;p.onWallL=false;p.onWallR=false;
  p.canJ=true;p.djUsed=false;p.wallSliding=false;
  p.dashing=false;p.dashTimer=0;p.dashCooldown=0;
  p.atkT=0;p.facing=1;p.iFrames=0;p.legPhase=0;p.dashTrail=[];
  p.abilities={double_jump:false,wall_jump:false,dash:false};
  enemies=(room.enemies||[]).map(e=>({...e,sx:e.x,sy:e.y,maxHp:e.hp||30,dead:false,hitT:0,vx:e.type==='flying'?1.2:1.8,vy:0,waveT:0,atkCooldown:0,type:e.type||'patrol'}));
  abilityPickups=(room.abilityPickups||[]).map(a=>({...a,collected:false,pulse:0}));
  savePoints=(room.savePoints||[]).map(s=>({...s,used:false,pulse:0}));
  cols=(room.collectibles||[]).map(c=>({...c,done:false}));
  parts=[];score=0;camX=0;camY=0;mapFlash=0;
  closeOverlay();
}

// ── physics helpers ──
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function spark(x,y,col,n,spd){spd=spd||6;for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*spd,vy:-Math.random()*spd,life:1,col,size:Math.random()*4+2});}

// ── update ──
function update(dt){
  if(gameState!=='playing')return;

  const spd=pcfg.speed||210;
  const jf=-(pcfg.jumpForce||440);
  const plats=room.platforms||[];
  const rw=room.width||1800,rh=room.height||600;

  // dash
  if(p.dashCooldown>0)p.dashCooldown-=dt;
  if(p.dashing){
    p.dashTimer-=dt;
    p.vx=p.dashDir*580;p.vy=0;
    p.iFrames=0.12;
    p.dashTrail.push({x:p.x+p.w/2,y:p.y+p.h/2,alpha:0.7});
    if(p.dashTimer<=0){p.dashing=false;p.vx=p.dashDir*180;}
  } else {
    // horizontal movement
    if(keys.L){p.vx=-spd;p.facing=-1;}
    else if(keys.R){p.vx=spd;p.facing=1;}
    else p.vx*=0.8;

    // dash trigger
    if(keys.A&&p.abilities.dash&&p.dashCooldown<=0&&!p.dashing){
      p.dashing=true;p.dashDir=p.facing;p.dashTimer=0.14;p.dashCooldown=0.7;
      spark(p.x+p.w/2,p.y+p.h/2,'#06d6d0',8,10);
    }
  }

  // wall slide check (before gravity)
  p.wallSliding=false;
  if(!p.onGround&&p.abilities.wall_jump){
    if((p.onWallL&&keys.L)||(p.onWallR&&keys.R)){
      p.wallSliding=true;
      if(p.vy>60)p.vy=60; // slow slide
      if(Math.random()<0.3)spark(p.onWallR?p.x+p.w:p.x,p.y+p.h*0.6,'#7c3aed',1,3);
    }
  }

  // gravity
  if(!p.dashing){
    p.vy+=G*dt;
    if(p.wallSliding&&p.vy>80)p.vy=80;
  }

  // jump
  if(jPressed){
    jPressed=false;
    if(p.wallSliding&&p.abilities.wall_jump){
      // wall jump
      p.vy=jf*0.9;
      p.vx=(p.onWallR?-1:1)*spd*1.2;
      p.wallSliding=false;p.djUsed=false;
      spark(p.x+p.w/2,p.y,'#7c3aed',6,8);
    } else if(p.onGround&&p.canJ){
      p.vy=jf;p.onGround=false;p.canJ=false;p.djUsed=false;
      spark(p.x+p.w/2,p.y+p.h,'#4fc3f7',4,4);
    } else if(p.abilities.double_jump&&!p.djUsed&&!p.onGround){
      p.vy=jf*0.85;p.djUsed=true;
      spark(p.x+p.w/2,p.y+p.h/2,'#06d6d0',8,7);
    }
  }
  if(!keys.J)p.canJ=true;

  // move
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
  p.onGround=false;p.onWallL=false;p.onWallR=false;

  // platform collisions
  for(const pl of plats){
    const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:pl.x,y:pl.y,w:pw,h:ph})){
      const fromTop=p.vy>=0&&(p.y+p.h-p.vy*dt)<=pl.y+6;
      const fromBot=p.vy<0&&(p.y-p.vy*dt)>=(pl.y+ph-6);
      if(fromTop){p.y=pl.y-p.h;p.vy=0;p.onGround=true;p.djUsed=false;}
      else if(fromBot){p.y=pl.y+ph;p.vy=0;}
      else if(p.vx>0){p.x=pl.x-p.w;p.vx=0;p.onWallR=true;}
      else if(p.vx<0){p.x=pl.x+pw;p.vx=0;p.onWallL=true;}
    }
  }

  p.x=clamp(p.x,0,rw-p.w);
  if(p.y>rh+50){p.y=60;p.vy=0;if(p.iFrames<=0){p.hp-=15;p.iFrames=1;spark(p.x+11,p.y,'#ef4444',8,8);}}
  if(p.iFrames>0)p.iFrames-=dt;
  if(p.atkT>0)p.atkT-=dt;

  // leg animation
  if(p.onGround&&(keys.L||keys.R))p.legPhase+=dt*12;

  // dash trail fade
  p.dashTrail=p.dashTrail.filter(t=>t.alpha>0.05);
  p.dashTrail.forEach(t=>t.alpha-=dt*5);

  // ── enemies ──
  enemies.forEach(e=>{
    if(e.dead)return;
    if(e.hitT>0)e.hitT-=dt;
    if(e.atkCooldown>0)e.atkCooldown-=dt;
    if(e.type==='flying'){
      e.waveT+=dt*1.8;
      e.x+=e.vx;e.y=e.sy+Math.sin(e.waveT)*55;
      if(e.x<e.sx-180||e.x>e.sx+180)e.vx*=-1;
    } else {
      // patrol
      e.x+=e.vx;
      if(e.x<e.sx-130||e.x>e.sx+130)e.vx*=-1;
      for(const pl of plats){const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;if(overlap({x:e.x,y:e.y,w:e.w||26,h:e.h||26},{x:pl.x,y:pl.y,w:pw,h:ph})){e.y=pl.y-(e.h||26);}}
    }
    e.x=clamp(e.x,0,rw-(e.w||26));
    // damage player
    if(p.iFrames<=0&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:e.x,y:e.y,w:e.w||26,h:e.h||26})){
      p.hp-=0.5;
      if(p.hp<=Math.ceil(p.hp)){p.iFrames=0.04;}
    }
  });

  // ── attack ──
  if(keys.A&&p.atkT<=0&&!p.abilities.dash){
    p.atkT=0.28;
    const aw=50,ah=20;
    const ax=p.x+(p.facing>0?p.w:-aw);
    const ab={x:ax,y:p.y+8,w:aw,h:ah};
    enemies.forEach(e=>{
      if(!e.dead&&overlap(ab,{x:e.x,y:e.y,w:e.w||26,h:e.h||26})){
        e.hp-=28;e.hitT=0.15;
        spark(e.x+(e.w||26)/2,e.y+13,'#ff6b6b',5,6);
        if(e.hp<=0){e.dead=true;score+=100;spark(e.x+(e.w||26)/2,e.y,'#ffd700',10,8);}
      }
    });
  }
  // dashing also damages
  if(p.dashing){
    enemies.forEach(e=>{
      if(!e.dead&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:e.x,y:e.y,w:e.w||26,h:e.h||26})){
        e.hp-=20;e.hitT=0.2;
        spark(e.x+(e.w||26)/2,e.y+13,'#06d6d0',4,5);
        if(e.hp<=0){e.dead=true;score+=100;}
      }
    });
  }

  // ── hazards ──
  hazards.forEach(h=>{
    if(p.iFrames<=0&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:h.x,y:h.y,w:h.w,h:h.h})){
      p.hp-=0.8;spark(p.x+11,p.y+p.h,'#ef4444',3,4);
    }
  });

  // ── ability pickups ──
  abilityPickups.forEach(a=>{
    if(a.collected)return;
    a.pulse+=dt*3;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:a.x-16,y:a.y-16,w:32,h:32})){
      a.collected=true;p.abilities[a.type]=true;
      mapFlash=1.5;
      spark(a.x,a.y,'#06d6d0',15,10);spark(a.x,a.y,'#ffd700',10,8);
    }
  });

  // ── save points ──
  savePoints.forEach(s=>{
    s.pulse+=dt*2;
    if(!s.used&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:s.x-10,y:s.y-18,w:20,h:28})){
      s.used=true;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*0.5);
      spark(s.x,s.y,'#4caf50',12,6);score+=25;
    }
  });

  // ── collectibles ──
  cols.forEach(col=>{
    if(col.done)return;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:col.x-10,y:col.y-10,w:20,h:20})){
      col.done=true;
      if(col.type==='health'){p.hp=Math.min(p.maxHp,p.hp+20);spark(col.x,col.y,'#4caf50',8,5);}
      else{score+=50;spark(col.x,col.y,'#ffd700',8,5);}
    }
  });

  // ── particles ──
  parts=parts.filter(pt=>pt.life>0);
  parts.forEach(pt=>{pt.x+=pt.vx;pt.y+=pt.vy;pt.vy+=14*dt;pt.life-=dt*1.8;});

  // ── camera ──
  const tx=p.x-c.width/2,ty=p.y-c.height/2;
  camX+=(tx-camX)*0.1;camY+=(ty-camY)*0.1;
  camX=clamp(camX,0,Math.max(0,rw-c.width));
  camY=clamp(camY,0,Math.max(0,rh-c.height));

  p.hp=clamp(p.hp,0,p.maxHp);
  if(p.hp<=0)gameState='gameover';
  if(mapFlash>0)mapFlash-=dt;
}

// ── draw helpers ──
function drawPlayer(){
  const px=p.x-camX,py=p.y-camY;
  // dash trail
  p.dashTrail.forEach(t=>{
    cx.globalAlpha=t.alpha*0.4;
    cx.fillStyle='#06d6d0';
    cx.fillRect(t.x-camX-p.w/2,t.y-camY-p.h/2,p.w,p.h);
  });
  cx.globalAlpha=1;

  // flicker on I-frames
  if(p.iFrames>0&&Math.floor(p.iFrames*12)%2===0)return;

  const pc=p.dashing?'#06d6d0':(p.atkT>0?'#ffd700':p.col);

  // body glow — kept low cost; shadowBlur is expensive on mobile
  cx.shadowColor=pc;cx.shadowBlur=6;

  // body
  cx.fillStyle=pc;cx.fillRect(px,py+10,p.w,p.h-10);

  // helmet
  cx.fillStyle=pc;cx.fillRect(px+2,py,p.w-4,12);

  // visor (glowing horizontal strip)
  cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(px+3,py+3,p.w-6,6);
  const visorGrad=cx.createLinearGradient(px+3,0,px+p.w-3,0);
  visorGrad.addColorStop(0,'rgba(6,214,208,0)');
  visorGrad.addColorStop(0.5,'rgba(6,214,208,0.95)');
  visorGrad.addColorStop(1,'rgba(6,214,208,0)');
  cx.fillStyle=visorGrad;cx.fillRect(px+3,py+3,p.w-6,6);

  // shoulder pads
  cx.fillStyle=pc;cx.fillRect(px-3,py+10,6,8);cx.fillRect(px+p.w-3,py+10,6,8);

  // legs (animated when running)
  const lp=Math.sin(p.legPhase)*6;
  cx.fillStyle=pc;
  cx.fillRect(px+2,py+p.h-12,8,12+lp);
  cx.fillRect(px+p.w-10,py+p.h-12,8,12-lp);

  // attack flash
  if(p.atkT>0&&!p.abilities.dash){
    cx.shadowBlur=15;cx.shadowColor='#ffd700';
    cx.fillStyle='rgba(255,215,0,0.25)';
    const ax=px+(p.facing>0?p.w:-50);
    cx.fillRect(ax,py+8,50,20);
    // weapon slash visual
    cx.strokeStyle='#ffd700';cx.lineWidth=3;cx.globalAlpha=p.atkT/0.28;
    cx.beginPath();
    if(p.facing>0){cx.moveTo(px+p.w,py+10);cx.lineTo(px+p.w+40,py+25);}
    else{cx.moveTo(px,py+10);cx.lineTo(px-40,py+25);}
    cx.stroke();cx.globalAlpha=1;
  }

  // wall slide sparks indicator
  if(p.wallSliding){
    cx.fillStyle='rgba(124,58,237,0.6)';
    const wx=p.onWallR?px+p.w:px-4;
    cx.fillRect(wx,py+p.h*0.3,4,p.h*0.5);
  }

  cx.shadowBlur=0;
}

function drawEnemy(e){
  if(e.dead)return;
  const ex=e.x-camX,ey=e.y-camY;
  const ew=e.w||26,eh=e.h||26;
  const col=e.hitT>0?'#ffffff':(e.col||clrs.enemy||'#ef5350');
  // skip if offscreen
  if(ex+ew<0||ex>c.width||ey+eh<0||ey>c.height)return;

  if(e.type==='flying'){
    // flying: rounded organic shape
    cx.fillStyle=col;
    cx.beginPath();cx.ellipse(ex+ew/2,ey+eh/2,ew/2,eh/2,0,0,Math.PI*2);cx.fill();
    // wings
    cx.globalAlpha=0.5;
    cx.beginPath();cx.ellipse(ex+ew/2-12,ey+4,14,6,Math.sin(Date.now()/200)*0.5,0,Math.PI*2);cx.fill();
    cx.beginPath();cx.ellipse(ex+ew/2+12,ey+4,14,6,-Math.sin(Date.now()/200)*0.5,0,Math.PI*2);cx.fill();
    cx.globalAlpha=1;
    // eye
    cx.fillStyle='#ff0';cx.beginPath();cx.arc(ex+ew/2,ey+eh/2,4,0,Math.PI*2);cx.fill();
    cx.fillStyle='#111';cx.beginPath();cx.arc(ex+ew/2,ey+eh/2,2,0,Math.PI*2);cx.fill();
  } else {
    // patrol: armored ground enemy
    // body
    cx.fillStyle=col;cx.fillRect(ex,ey+8,ew,eh-8);
    // head
    cx.fillRect(ex+3,ey,ew-6,10);
    // eye slit
    cx.fillStyle='rgba(0,0,0,0.8)';cx.fillRect(ex+5,ey+2,ew-10,4);
    cx.fillStyle='#ff4';cx.fillRect(ex+6,ey+3,ew-12,2);
    // armor plates
    cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(ex+2,ey+12,ew-4,3);cx.fillRect(ex+2,ey+18,ew-4,3);
    // legs
    cx.fillStyle=col;cx.fillRect(ex+3,ey+eh-6,8,6);cx.fillRect(ex+ew-11,ey+eh-6,8,6);
  }

  // HP bar above
  cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(ex,ey-9,ew,5);
  cx.fillStyle=col;cx.fillRect(ex,ey-9,ew*(e.hp/e.maxHp),5);
}

// Pre-bake the static parts of the background (base color, star field, nebula glow)
// into an offscreen canvas. Only the moving mid-layer is drawn per-frame.
function renderBgCache(){
  if(!bgCanvas.width||!bgCanvas.height)return;
  bgCx.fillStyle=bgColors[0]||'#0d0d2b';
  bgCx.fillRect(0,0,bgCanvas.width,bgCanvas.height);
  // stars
  bgCx.fillStyle='rgba(255,255,255,0.18)';
  for(let i=0;i<100;i++){
    const sx=(i*137+17)%bgCanvas.width;
    const sy=(i*71+23)%bgCanvas.height;
    const sz=1+(i%3)*0.5;
    bgCx.fillRect(sx,sy,sz,sz);
  }
  // nebula glow blobs (single bake — much cheaper than per-frame radial gradients)
  for(let i=0;i<3;i++){
    const nx=(i*500+300)%bgCanvas.width;
    const ny=(i*180+100)%bgCanvas.height;
    const gr=bgCx.createRadialGradient(nx,ny,0,nx,ny,220);
    gr.addColorStop(0,i%2?'rgba(6,214,208,0.09)':'rgba(124,58,237,0.10)');
    gr.addColorStop(1,'rgba(0,0,0,0)');
    bgCx.fillStyle=gr;bgCx.fillRect(0,0,bgCanvas.width,bgCanvas.height);
  }
}

function drawBackground(){
  cx.drawImage(bgCanvas,0,0);
  // only the closer parallax structures move with the camera
  const ox2=(camX*0.25)%320;
  cx.fillStyle='rgba(40,20,80,0.4)';
  for(let i=-1;i<7;i++){
    const sx=i*320+60-ox2;
    cx.fillRect(sx,c.height*0.2,30+((i+1)%6)*8,c.height*0.8);
    cx.fillRect(sx+10,c.height*0.05,12,c.height*0.25);
  }
}

// Pre-render each platform once to its own offscreen canvas, then blit per-frame.
const platCache=new WeakMap();
function getPlatformSprite(pl){
  let s=platCache.get(pl);
  if(s)return s;
  const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;
  const cv=document.createElement('canvas');cv.width=pw;cv.height=ph;
  const ccx=cv.getContext('2d');
  const platCol=clrs.platform||'#2d1a6e';
  const grad=ccx.createLinearGradient(0,0,0,ph);
  grad.addColorStop(0,platCol);grad.addColorStop(1,'rgba(20,10,50,0.6)');
  ccx.fillStyle=grad;ccx.fillRect(0,0,pw,ph);
  ccx.fillStyle='rgba(124,58,237,0.7)';ccx.fillRect(0,0,pw,2);
  ccx.fillStyle='rgba(0,0,0,0.25)';
  for(let i=16;i<pw;i+=16)ccx.fillRect(i,3,1,ph-4);
  ccx.fillStyle='rgba(0,0,0,0.3)';ccx.fillRect(0,ph-3,pw,3);
  s={cv,pw,ph};platCache.set(pl,s);return s;
}
function drawPlatform(pl){
  const s=getPlatformSprite(pl);
  const px=pl.x-camX,py=pl.y-camY;
  // skip if fully offscreen
  if(px+s.pw<0||px>c.width||py+s.ph<0||py>c.height)return;
  cx.drawImage(s.cv,px,py);
}

function drawHazard(h){
  const hx=h.x-camX,hy=h.y-camY;
  // spike row
  cx.fillStyle='#888';
  const count=Math.floor(h.w/10);
  for(let i=0;i<count;i++){
    cx.beginPath();cx.moveTo(hx+i*10,hy+h.h);cx.lineTo(hx+i*10+5,hy);cx.lineTo(hx+i*10+10,hy+h.h);cx.fill();
  }
  cx.fillStyle='rgba(239,68,68,0.15)';cx.fillRect(hx,hy,h.w,h.h);
}

function drawAbilityPickup(a){
  if(a.collected)return;
  const ax=a.x-camX,ay=a.y-camY;
  const t=a.pulse;
  const ablColors={double_jump:'#06d6d0',wall_jump:'#7c3aed',dash:'#f59e0b'};
  const ablIcons={double_jump:'DJ',wall_jump:'WJ',dash:'DASH'};
  const col=ablColors[a.type]||'#06d6d0';

  // soft glow via low-cost shadowBlur (few orbs, so still affordable)
  cx.shadowColor=col;cx.shadowBlur=10;
  // outer ring
  cx.strokeStyle=col;cx.lineWidth=2;
  cx.beginPath();cx.arc(ax,ay,16+Math.sin(t)*2,0,Math.PI*2);cx.stroke();
  // inner orb
  const orbGrad=cx.createRadialGradient(ax,ay,0,ax,ay,12);
  orbGrad.addColorStop(0,'rgba(255,255,255,0.9)');orbGrad.addColorStop(0.4,col);orbGrad.addColorStop(1,'rgba(0,0,0,0)');
  cx.fillStyle=orbGrad;
  cx.beginPath();cx.arc(ax,ay,12,0,Math.PI*2);cx.fill();
  // label
  cx.fillStyle='#fff';cx.font='bold 8px monospace';cx.textAlign='center';
  cx.fillText(ablIcons[a.type]||'?',ax,ay+3);cx.textAlign='left';
  cx.shadowBlur=0;
}

function drawSavePoint(s){
  const sx=s.x-camX,sy=s.y-camY;
  const t=s.pulse;
  const col=s.used?'rgba(74,222,128,0.4)':'#4caf50';

  cx.shadowColor=col;cx.shadowBlur=s.used?0:8;
  // crystal shape
  cx.fillStyle=col;
  cx.beginPath();
  cx.moveTo(sx,sy-16);cx.lineTo(sx+8,sy-4);cx.lineTo(sx+8,sy+8);
  cx.lineTo(sx,sy+12);cx.lineTo(sx-8,sy+8);cx.lineTo(sx-8,sy-4);cx.closePath();cx.fill();
  // inner shine
  cx.fillStyle='rgba(255,255,255,0.4)';
  cx.beginPath();cx.moveTo(sx,sy-12);cx.lineTo(sx+4,sy-4);cx.lineTo(sx,sy+4);cx.lineTo(sx-4,sy-4);cx.closePath();cx.fill();
  // SAVE text
  if(!s.used){
    cx.fillStyle='rgba(74,222,128,0.9)';cx.font='bold 8px monospace';cx.textAlign='center';
    cx.fillText('SAVE',sx,sy+24);cx.textAlign='left';
  }
  cx.shadowBlur=0;
}

function drawMinimap(){
  const mw=110,mh=65,mx=c.width-mw-8,my=8,scale=mw/(room.width||1800);
  cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(mx-2,my-2,mw+4,mh+4);
  cx.strokeStyle=mapFlash>0?'#06d6d0':'rgba(124,58,237,0.6)';cx.lineWidth=1.5;cx.strokeRect(mx-2,my-2,mw+4,mh+4);

  const vscale=mh/(room.height||600);
  // platforms
  cx.fillStyle='rgba(124,58,237,0.5)';
  (room.platforms||[]).forEach(pl=>{
    const pw=pl.width||pl.w||100,ph=Math.min(pl.height||pl.h||20,8);
    cx.fillRect(mx+pl.x*scale,my+pl.y*vscale,pw*scale,ph*vscale);
  });
  // enemies
  enemies.forEach(e=>{if(!e.dead){cx.fillStyle='#ef4444';cx.fillRect(mx+e.x*scale-1,my+e.y*vscale-1,3,3);}});
  // ability pickups
  abilityPickups.forEach(a=>{if(!a.collected){cx.fillStyle='#06d6d0';cx.fillRect(mx+a.x*scale-2,my+a.y*vscale-2,4,4);}});
  // save points
  savePoints.forEach(s=>{cx.fillStyle='#4caf50';cx.fillRect(mx+s.x*scale-2,my+s.y*vscale-2,4,4);});
  // player (no shadowBlur — cheaper, contrast already strong)
  cx.fillStyle='#4fc3f7';cx.fillRect(mx+p.x*scale-2,my+p.y*vscale-2,5,5);
  // label
  cx.fillStyle='rgba(124,58,237,0.8)';cx.font='7px monospace';cx.fillText('MAP',mx,my-4);
}

function drawHUD(){
  // HP bar
  cx.fillStyle='rgba(0,0,0,0.65)';cx.fillRect(10,10,170,22);
  const hpR=p.hp/p.maxHp;
  const hpG=cx.createLinearGradient(10,0,180,0);
  hpG.addColorStop(0,'#dc2626');hpG.addColorStop(0.5,'#ef4444');hpG.addColorStop(1,'#f87171');
  cx.fillStyle=hpG;cx.fillRect(10,10,170*hpR,22);
  cx.strokeStyle='rgba(124,58,237,0.8)';cx.lineWidth=1.5;cx.strokeRect(10,10,170,22);
  cx.fillStyle='#fff';cx.font='bold 10px monospace';cx.fillText('HP '+Math.ceil(p.hp)+'/'+p.maxHp,16,25);

  // Score
  cx.fillStyle='#ffd700';cx.font='bold 12px monospace';
  cx.textAlign='center';cx.fillText('SCORE '+score,c.width/2,24);cx.textAlign='left';

  // room name
  cx.fillStyle='rgba(124,58,237,0.85)';cx.font='9px monospace';
  cx.textAlign='center';cx.fillText((room.name||'').toUpperCase(),c.width/2,36);cx.textAlign='left';

  // ability icons row
  const abls=[['DJ','double_jump'],['WJ','wall_jump'],['⚡','dash']];
  abls.forEach(([label,key],i)=>{
    const ox=10+i*46,oy=36;
    const has=p.abilities[key];
    cx.fillStyle=has?'rgba(6,214,208,0.25)':'rgba(0,0,0,0.4)';
    cx.strokeStyle=has?'#06d6d0':'rgba(100,100,100,0.5)';cx.lineWidth=1;
    cx.fillRect(ox,oy,38,16);cx.strokeRect(ox,oy,38,16);
    cx.fillStyle=has?'#06d6d0':'#444';cx.font='bold 9px monospace';
    cx.fillText(label,ox+4,oy+11);
  });
}

// ── main draw ──
function draw(){
  drawBackground();
  cx.save();cx.translate(-camX,-camY);

  // platforms
  (room.platforms||[]).forEach(pl=>drawPlatform(pl));
  // hazards
  hazards.forEach(h=>drawHazard(h));
  // save points
  savePoints.forEach(s=>drawSavePoint(s));
  // ability pickups
  abilityPickups.forEach(a=>drawAbilityPickup(a));

  // collectibles
  const colT=Date.now()/500;
  const colBob=Math.sin(colT)*3;
  cols.forEach(col=>{
    if(col.done)return;
    const cx_=col.x-camX,cy_=col.y-camY+colBob;
    if(cx_<-20||cx_>c.width+20||cy_<-20||cy_>c.height+20)return;
    const cc=col.type==='health'?'#4caf50':'#ffd700';
    cx.fillStyle=cc;cx.beginPath();cx.arc(col.x,col.y+colBob,7,0,Math.PI*2);cx.fill();
    // cheap inner highlight instead of shadowBlur
    cx.fillStyle='rgba(255,255,255,0.5)';cx.beginPath();cx.arc(col.x-2,col.y-2+colBob,2.5,0,Math.PI*2);cx.fill();
  });

  // enemies
  enemies.forEach(e=>drawEnemy(e));

  // particles
  parts.forEach(pt=>{
    cx.globalAlpha=clamp(pt.life,0,1);cx.fillStyle=pt.col;
    cx.fillRect(pt.x-pt.size/2,pt.y-pt.size/2,pt.size,pt.size);
  });
  cx.globalAlpha=1;

  // player
  drawPlayer();
  cx.restore();

  // HUD elements
  drawHUD();
  drawMinimap();

  // pause dim
  if(gameState==='paused'||gameState==='inventory'){
    cx.fillStyle='rgba(0,0,0,0.4)';cx.fillRect(0,0,c.width,c.height);
  }

  // game over
  if(gameState==='gameover'){
    cx.fillStyle='rgba(0,0,0,0.78)';cx.fillRect(0,0,c.width,c.height);
    cx.shadowColor='#ef4444';cx.shadowBlur=20;
    cx.fillStyle='#ef4444';cx.font='bold 38px monospace';
    cx.textAlign='center';cx.fillText('GAME OVER',c.width/2,c.height/2-20);
    cx.shadowBlur=0;
    cx.fillStyle='#aaa';cx.font='14px monospace';cx.fillText('Final Score: '+score,c.width/2,c.height/2+18);
    cx.fillStyle='#7c3aed';cx.font='11px monospace';cx.fillText('Tap ⏸ then Restart',c.width/2,c.height/2+44);
    cx.textAlign='left';
  }
}

// Initial size + bake the background cache now that renderBgCache is defined.
resize();

let lastT=performance.now();
function loop(ts){const dt=Math.min((ts-lastT)/1000,0.05);lastT=ts;update(dt);draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}
