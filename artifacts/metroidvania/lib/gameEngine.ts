export function buildGameHTML(protoConfig?: Record<string, unknown>): string {
  const config = protoConfig ?? {
    playerConfig: { speed: 200, jumpForce: 400, health: 100, color: "#4fc3f7" },
    startRoom: {
      width: 1600,
      height: 600,
      platforms: [
        { x: 0, y: 550, width: 1600, height: 50 },
        { x: 200, y: 420, width: 150, height: 20 },
        { x: 450, y: 360, width: 200, height: 20 },
        { x: 750, y: 300, width: 150, height: 20 },
        { x: 1000, y: 380, width: 200, height: 20 },
        { x: 1300, y: 450, width: 200, height: 20 },
      ],
      enemies: [
        { x: 620, y: 510, w: 28, h: 28, vx: -1.5, hp: 30, color: "#ef5350" },
        { x: 1100, y: 340, w: 28, h: 28, vx: 1.5, hp: 30, color: "#ef5350" },
      ],
      collectibles: [
        { x: 270, y: 395, type: "health" },
        { x: 820, y: 275, type: "coin" },
        { x: 1350, y: 425, type: "coin" },
      ],
    },
    physicsConfig: { gravity: 600, friction: 0.9 },
    colors: { background: "#0d0d2b", platform: "#4a4a8a", player: "#4fc3f7", enemy: "#ef5350" },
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
.btn{display:flex;align-items:center;justify-content:center;pointer-events:all;user-select:none;-webkit-user-select:none;color:#fff;font-weight:bold;border:2.5px solid;cursor:pointer;transition:transform 0.06s,opacity 0.06s;border-radius:16px;}
.btn:active,.btn.pressed{transform:scale(0.88);opacity:0.75;}
.btn-move{width:80px;height:80px;font-size:28px;background:rgba(124,58,237,0.55);border-color:rgba(124,58,237,1);border-radius:50%;}
.btn-jump{width:88px;height:88px;font-size:30px;background:rgba(6,214,208,0.55);border-color:rgba(6,214,208,1);border-radius:50%;}
.btn-atk{width:68px;height:68px;font-size:14px;background:rgba(239,68,68,0.55);border-color:rgba(239,68,68,1);border-radius:50%;}
#dpad{display:flex;gap:14px;align-items:flex-end;}
#acts{display:flex;flex-direction:row;gap:14px;align-items:flex-end;}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="ctrl">
  <div id="dpad">
    <div class="btn btn-move" id="bL">&#9664;</div>
    <div class="btn btn-move" id="bR">&#9654;</div>
  </div>
  <div id="acts">
    <div class="btn btn-jump" id="bJ">&#8679;</div>
    <div class="btn btn-atk" id="bA">ATK</div>
  </div>
</div>
<script>
const cfg = ${configJson};
const c = document.getElementById('c');
const cx = c.getContext('2d');
function resize(){c.width=window.innerWidth;c.height=window.innerHeight-150;}
resize();
window.addEventListener('resize',resize);

const keys={L:false,R:false,J:false,A:false};
const touchMap={};
function setKey(k,v){keys[k]=v;}
function addBtn(id,k){
  const el=document.getElementById(id);
  el.addEventListener('touchstart',e=>{
    e.preventDefault();
    for(const t of e.changedTouches)touchMap[t.identifier]=k;
    setKey(k,true);
    el.classList.add('pressed');
  },{passive:false});
  const release=e=>{
    e.preventDefault();
    for(const t of e.changedTouches){
      if(touchMap[t.identifier]===k)delete touchMap[t.identifier];
    }
    if(!Object.values(touchMap).includes(k)){setKey(k,false);el.classList.remove('pressed');}
  };
  el.addEventListener('touchend',release,{passive:false});
  el.addEventListener('touchcancel',release,{passive:false});
  el.addEventListener('mousedown',()=>{setKey(k,true);el.classList.add('pressed');});
  el.addEventListener('mouseup',()=>{setKey(k,false);el.classList.remove('pressed');});
  el.addEventListener('mouseleave',()=>{setKey(k,false);el.classList.remove('pressed');});
}
addBtn('bL','L');addBtn('bR','R');addBtn('bJ','J');addBtn('bA','A');

const room=cfg.startRoom||{width:1600,height:600,platforms:[{x:0,y:550,width:1600,height:50}],enemies:[],collectibles:[]};
const pcfg=cfg.playerConfig||{speed:200,jumpForce:400,health:100,color:'#4fc3f7'};
const clrs=cfg.colors||{background:'#0d0d2b',platform:'#4a4a8a'};

const p={x:80,y:400,vx:0,vy:0,w:24,h:36,hp:pcfg.health||100,maxHp:pcfg.health||100,onGround:false,canJ:true,atkT:0,facing:1,col:pcfg.color||'#4fc3f7'};
let enemies=(room.enemies||[]).map(e=>({...e,sx:e.x,maxHp:e.hp||30,dead:false,hitT:0}));
let cols=(room.collectibles||[]).map(c=>({...c,done:false}));
let parts=[];
let score=0;
let camX=0,camY=0;
let lastT=performance.now();
const G=(cfg.physicsConfig&&cfg.physicsConfig.gravity)||600;

function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function spark(x,y,col,n){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*7,vy:-Math.random()*6,life:1,col});}

function update(dt){
  const spd=pcfg.speed||200;
  const jf=-(pcfg.jumpForce||400);
  if(keys.L){p.vx=-spd;p.facing=-1;}
  else if(keys.R){p.vx=spd;p.facing=1;}
  else p.vx*=0.75;
  if(keys.J&&p.onGround&&p.canJ){p.vy=jf;p.onGround=false;p.canJ=false;}
  if(!keys.J)p.canJ=true;
  if(keys.A&&p.atkT<=0){
    p.atkT=0.3;
    const ab={x:p.x+(p.facing>0?p.w:-44),y:p.y+10,w:44,h:18};
    enemies.forEach(e=>{
      if(!e.dead&&overlap(ab,{x:e.x,y:e.y,w:e.w||28,h:e.h||28})){
        e.hp-=25;e.hitT=0.15;
        spark(e.x+(e.w||28)/2,e.y,'#ff6b6b',5);
        if(e.hp<=0){e.dead=true;score+=100;spark(e.x+(e.w||28)/2,e.y,'#ffd700',10);}
      }
    });
  }
  if(p.atkT>0)p.atkT-=dt;
  p.vy+=G*dt;
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
  p.onGround=false;
  const plats=room.platforms||[];
  for(const pl of plats){
    const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;
    const pr={x:pl.x,y:pl.y,w:pw,h:ph};
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},pr)){
      if(p.vy>0&&p.y+p.h-p.vy*dt<=pl.y+4){p.y=pl.y-p.h;p.vy=0;p.onGround=true;}
      else if(p.vy<0&&p.y-p.vy*dt>=pl.y+ph-4){p.y=pl.y+ph;p.vy=0;}
      else if(p.vx>0){p.x=pl.x-p.w;p.vx=0;}
      else{p.x=pl.x+pw;p.vx=0;}
    }
  }
  const rw=room.width||1600,rh=room.height||600;
  p.x=clamp(p.x,0,rw-p.w);
  if(p.y>rh){p.y=50;p.vy=0;p.hp-=10;spark(p.x+12,p.y,'#ef4444',8);}
  enemies.forEach(e=>{
    if(e.dead)return;
    if(e.hitT>0)e.hitT-=dt;
    e.x+=e.vx;
    const ew=e.w||28;
    if(e.x<(e.sx-120)||e.x>(e.sx+120))e.vx*=-1;
    e.x=clamp(e.x,0,rw-ew);
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:e.x,y:e.y,w:ew,h:e.h||28}))p.hp-=0.4;
  });
  cols.forEach(col=>{
    if(col.done)return;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:col.x-10,y:col.y-10,w:20,h:20})){
      col.done=true;
      if(col.type==='health'){p.hp=Math.min(p.maxHp,p.hp+20);spark(col.x,col.y,'#4caf50',8);}
      else{score+=50;spark(col.x,col.y,'#ffd700',8);}
    }
  });
  parts=parts.filter(pt=>pt.life>0);
  parts.forEach(pt=>{pt.x+=pt.vx;pt.y+=pt.vy;pt.vy+=10*dt;pt.life-=dt*2;});
  const tx=p.x-c.width/2,ty=p.y-c.height/2;
  camX+=(tx-camX)*0.12;
  camY+=(ty-camY)*0.12;
  camX=clamp(camX,0,Math.max(0,rw-c.width));
  camY=clamp(camY,0,Math.max(0,rh-c.height));
  p.hp=clamp(p.hp,0,p.maxHp);
}

function draw(){
  cx.fillStyle=clrs.background||'#0d0d2b';
  cx.fillRect(0,0,c.width,c.height);
  cx.save();
  cx.translate(-camX,-camY);
  // Stars
  cx.fillStyle='rgba(255,255,255,0.25)';
  for(let i=0;i<100;i++){const sx=((i*137+50)%(room.width||1600)),sy=((i*71+30)%(room.height||600));cx.fillRect(sx,sy,2,2);}
  // Platforms
  (room.platforms||[]).forEach(pl=>{
    const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;
    const grad=cx.createLinearGradient(pl.x,pl.y,pl.x,pl.y+ph);
    grad.addColorStop(0,clrs.platform||'#4a4a8a');
    grad.addColorStop(1,'rgba(74,74,138,0.5)');
    cx.fillStyle=grad;
    cx.fillRect(pl.x,pl.y,pw,ph);
    cx.fillStyle='rgba(124,58,237,0.6)';
    cx.fillRect(pl.x,pl.y,pw,3);
  });
  // Collectibles
  cols.forEach(col=>{
    if(col.done)return;
    const t=Date.now()/500;
    cx.fillStyle=col.type==='health'?'#4caf50':'#ffd700';
    cx.shadowColor=col.type==='health'?'#4caf50':'#ffd700';
    cx.shadowBlur=8+Math.sin(t)*4;
    cx.beginPath();cx.arc(col.x,col.y+Math.sin(t)*3,7,0,Math.PI*2);cx.fill();
    cx.shadowBlur=0;
  });
  // Enemies
  enemies.forEach(e=>{
    if(e.dead)return;
    const ew=e.w||28,eh=e.h||28;
    cx.fillStyle=e.hitT>0?'#fff':e.col||clrs.enemy||'#ef5350';
    cx.fillRect(e.x,e.y,ew,eh);
    cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(e.x,e.y-8,ew,5);
    cx.fillStyle='#ef4444';cx.fillRect(e.x,e.y-8,ew*(e.hp/e.maxHp),5);
    cx.fillStyle='#fff';cx.fillRect(e.x+5,e.y+7,5,5);cx.fillRect(e.x+ew-10,e.y+7,5,5);
    cx.fillStyle='#111';cx.fillRect(e.x+7,e.y+9,2,2);cx.fillRect(e.x+ew-8,e.y+9,2,2);
  });
  // Player
  const pc=p.atkT>0?'#ffd700':p.col;
  cx.fillStyle=pc;
  cx.shadowColor=pc;cx.shadowBlur=6;
  cx.fillRect(p.x,p.y,p.w,p.h);
  cx.shadowBlur=0;
  cx.fillStyle='rgba(255,255,255,0.7)';cx.fillRect(p.x+6,p.y+8,12,6);
  // Attack flash
  if(p.atkT>0){
    const ax=p.x+(p.facing>0?p.w:-44);
    cx.fillStyle='rgba(255,215,0,0.3)';
    cx.fillRect(ax,p.y+10,44,18);
  }
  // Particles
  parts.forEach(pt=>{
    cx.globalAlpha=pt.life;cx.fillStyle=pt.col;
    cx.fillRect(pt.x-3,pt.y-3,6,6);
  });
  cx.globalAlpha=1;
  cx.restore();
  // HUD
  cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(10,10,160,22);
  const hpRatio=p.hp/p.maxHp;
  const hpGrad=cx.createLinearGradient(10,10,170,10);
  hpGrad.addColorStop(0,'#ef4444');hpGrad.addColorStop(1,'#f87171');
  cx.fillStyle=hpGrad;cx.fillRect(10,10,160*hpRatio,22);
  cx.strokeStyle='rgba(124,58,237,0.8)';cx.lineWidth=1.5;cx.strokeRect(10,10,160,22);
  cx.fillStyle='#fff';cx.font='bold 11px monospace';cx.fillText('HP '+Math.ceil(p.hp)+'/'+p.maxHp,18,26);
  cx.fillStyle='#ffd700';cx.font='bold 13px monospace';
  cx.textAlign='right';cx.fillText('SCORE '+score,c.width-12,26);cx.textAlign='left';
  cx.fillStyle='rgba(124,58,237,0.9)';cx.font='bold 10px monospace';
  cx.textAlign='center';cx.fillText('METROIDFORGE AI  -  PROTOTYPE',c.width/2,22);cx.textAlign='left';
  if(p.hp<=0){
    cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(0,0,c.width,c.height);
    cx.fillStyle='#ef4444';cx.font='bold 36px monospace';
    cx.textAlign='center';cx.fillText('GAME OVER',c.width/2,c.height/2);
    cx.fillStyle='#aaa';cx.font='14px monospace';
    cx.fillText('Regenerate prototype for new config',c.width/2,c.height/2+40);
    cx.textAlign='left';
  }
}

let lastT2=performance.now();
function loop(ts){const dt=Math.min((ts-lastT2)/1000,0.05);lastT2=ts;if(p.hp>0)update(dt);draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}
