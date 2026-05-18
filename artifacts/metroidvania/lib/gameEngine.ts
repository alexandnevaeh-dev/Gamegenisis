export function buildGameHTML(protoConfig?: Record<string, unknown>): string {
  const config = protoConfig ?? defaultConfig();
  const normalized = normalizeConfig(config);
  const configJson = JSON.stringify(normalized);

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
.btn-atk{width:60px;height:60px;font-size:12px;background:rgba(239,68,68,0.55);border-color:rgba(239,68,68,1);border-radius:50%;}
.btn-shoot{width:60px;height:60px;font-size:11px;background:rgba(245,158,11,0.5);border-color:rgba(245,158,11,1);border-radius:50%;}
.btn-sys{width:48px;height:48px;font-size:16px;background:rgba(30,30,60,0.75);border-color:rgba(180,180,255,0.5);border-radius:12px;}
#dpad{display:flex;gap:14px;align-items:flex-end;}
#sys{display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:flex-end;}
#acts{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto;gap:8px;align-items:end;}
#acts .btn-jump{grid-column:2;grid-row:1/3;align-self:end;}
#acts .btn-atk{grid-column:1;grid-row:1;}
#acts .btn-shoot{grid-column:1;grid-row:2;}
#overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:10;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:14px;}
#overlay.show{display:flex;}
.ov-title{color:#7c3aed;font-size:22px;font-weight:900;letter-spacing:3px;text-transform:uppercase;text-shadow:0 0 12px #7c3aed;}
.ov-card{background:rgba(20,10,50,0.96);border:1.5px solid rgba(124,58,237,0.6);border-radius:18px;padding:18px 22px;min-width:260px;max-width:380px;width:92%;max-height:75vh;overflow-y:auto;}
.ov-btn{display:block;width:100%;padding:12px 0;margin:6px 0;border-radius:12px;border:2px solid;font-size:14px;font-weight:700;letter-spacing:1px;cursor:pointer;text-align:center;transition:opacity 0.1s;}
.ov-btn:active{opacity:0.7;}
.ov-resume{background:rgba(6,214,208,0.2);border-color:#06d6d0;color:#06d6d0;}
.ov-inv{background:rgba(124,58,237,0.2);border-color:#7c3aed;color:#c4b5fd;}
.ov-map{background:rgba(245,158,11,0.18);border-color:#f59e0b;color:#fcd34d;}
.ov-restart{background:rgba(239,68,68,0.15);border-color:#ef4444;color:#f87171;}
.ov-tp{background:rgba(6,214,208,0.15);border-color:#06d6d0;color:#06d6d0;font-size:12px;padding:10px;text-align:left;}
.ov-tp.locked{opacity:0.4;cursor:not-allowed;}
.inv-row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(124,58,237,0.25);font-size:13px;color:#c4b5fd;}
.inv-row:last-child{border-bottom:none;}
.inv-val{color:#fff;font-weight:700;}
.inv-icon{font-size:16px;margin-right:6px;}
.inv-ability{display:inline-block;padding:3px 8px;border-radius:8px;margin:2px;font-size:11px;background:rgba(124,58,237,0.3);border:1px solid #7c3aed;color:#c4b5fd;}
.lore-item{padding:8px 10px;margin:6px 0;background:rgba(124,58,237,0.12);border-left:3px solid #7c3aed;border-radius:4px;font-size:11px;color:#c4b5fd;font-style:italic;line-height:1.5;}
#startscr{display:flex;position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:20;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;}
.start-title{color:#06d6d0;font-size:28px;font-weight:900;letter-spacing:5px;text-shadow:0 0 24px #06d6d0;text-align:center;}
.start-sub{color:#7c3aed;font-size:12px;letter-spacing:2px;text-align:center;}
.start-btn{background:linear-gradient(135deg,#7c3aed,#06d6d0);border:none;border-radius:50px;color:#fff;font-size:20px;font-weight:900;letter-spacing:3px;padding:18px 60px;cursor:pointer;box-shadow:0 0 30px rgba(124,58,237,0.6);}
.start-btn:active{opacity:0.8;}
.start-hint{color:#666;font-size:10px;text-align:center;line-height:1.8;max-width:300px;}
#toast{position:fixed;top:90px;left:50%;transform:translateX(-50%);background:rgba(10,5,30,0.92);border:1.5px solid #06d6d0;color:#06d6d0;padding:10px 18px;border-radius:8px;font-size:12px;font-weight:700;letter-spacing:1px;z-index:5;opacity:0;transition:opacity 0.3s;pointer-events:none;text-align:center;max-width:80%;}
#toast.show{opacity:1;}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="startscr">
  <div class="start-title">METROIDFORGE</div>
  <div class="start-sub">PROTOTYPE BUILD</div>
  <button class="start-btn" id="btnStart">&#9654; START</button>
  <div class="start-hint">
    &#9664; &#9654; move &nbsp;|&nbsp; &#8679; jump &nbsp;|&nbsp; ATK melee &nbsp;|&nbsp; SHOOT projectile<br>
    Explore rooms, defeat bosses, find every secret to unlock the true ending.
  </div>
</div>
<div id="overlay">
  <div class="ov-title" id="ovTitle">PAUSED</div>
  <div class="ov-card" id="ovContent"></div>
</div>
<div id="toast"></div>
<div id="ctrl">
  <div id="dpad">
    <div class="btn btn-move" id="bL">&#9664;</div>
    <div class="btn btn-move" id="bR">&#9654;</div>
  </div>
  <div id="sys">
    <div class="btn btn-sys" id="bMap">&#128506;</div>
    <div class="btn btn-sys" id="bInv">&#127921;</div>
    <div class="btn btn-sys" id="bPause">&#9646;&#9646;</div>
  </div>
  <div id="acts">
    <div class="btn btn-atk" id="bA">ATK</div>
    <div class="btn btn-shoot" id="bS">SHOOT</div>
    <div class="btn btn-jump" id="bJ">&#8679;</div>
  </div>
</div>
<script>
const cfg=${configJson};
const c=document.getElementById('c');
const cx=c.getContext('2d',{alpha:false});
const bgCanvas=document.createElement('canvas');
const bgCx=bgCanvas.getContext('2d',{alpha:false});

// ── state ──
let gameState='start';
let transition=null; // {alpha, toRoomId, toX, toY, dir}
let toastTimer=0;
let endingShown=false;

// ── world ──
const world={
  rooms:{},
  startRoomId:cfg.startRoomId,
  endRoomId:cfg.endRoomId,
  endings:cfg.endings||{},
  current:null,
};
(cfg.rooms||[]).forEach(r=>{ world.rooms[r.id]=cloneRoom(r); });
function cloneRoom(r){
  return {
    id:r.id,name:r.name||'Unknown',biome:r.biome||'unknown',
    width:r.width||1800,height:r.height||600,
    bgColors:r.bgColors||['#0d0d2b','#1a0a3a','#0a1a2b'],
    platforms:r.platforms||[],
    enemies:(r.enemies||[]).map(e=>({
      ...e,sx:e.x,sy:e.y,maxHp:e.hp||30,dead:false,hitT:0,
      vx:e.type==='flying'?1.2:1.8,vy:0,waveT:0,atkCooldown:0,
      type:e.type||'patrol',w:e.w||26,h:e.h||26,
    })),
    hazards:r.hazards||[],
    savePoints:(r.savePoints||[]).map(s=>({...s,used:false,pulse:0})),
    collectibles:(r.collectibles||[]).map(c=>({...c,done:false})),
    abilityPickups:(r.abilityPickups||[]).map(a=>({...a,collected:false,pulse:0})),
    breakables:(r.breakables||[]).map(b=>({...b,broken:false,hit:0})),
    doors:r.doors||[],
    teleporters:(r.teleporters||[]).map(t=>({...t,pulse:0})),
    boss:r.boss?{
      ...r.boss,sx:r.boss.x,sy:r.boss.y,
      w:r.boss.w||80,h:r.boss.h||90,
      hp:r.boss.hp||300,maxHp:r.boss.hp||300,
      dead:false,phase:1,phaseChange:0,hitT:0,
      attackTimer:1.5,attackPattern:0,vx:0,vy:0,
      grantsAbility:r.boss.grantsAbility||null,
    }:null,
  };
}
world.current=world.rooms[world.startRoomId];
if(!world.current){
  // fallback to first room
  const ids=Object.keys(world.rooms);
  world.current=world.rooms[ids[0]];
  world.startRoomId=ids[0];
}

// ── input ──
const keys={L:false,R:false,J:false,A:false,S:false};
const touchMap={};
let jPressed=false,sPressed=false;
function setKey(k,v){
  if(k==='J'&&v&&!keys.J)jPressed=true;
  if(k==='S'&&v&&!keys.S)sPressed=true;
  keys[k]=v;
}
function addBtn(id,k){
  const el=document.getElementById(id);if(!el)return;
  el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touchMap[t.identifier]=k;setKey(k,true);el.classList.add('pressed');},{passive:false});
  const rel=e=>{e.preventDefault();for(const t of e.changedTouches){if(touchMap[t.identifier]===k)delete touchMap[t.identifier];}if(!Object.values(touchMap).includes(k)){setKey(k,false);el.classList.remove('pressed');}};
  el.addEventListener('touchend',rel,{passive:false});el.addEventListener('touchcancel',rel,{passive:false});
  el.addEventListener('mousedown',()=>{setKey(k,true);el.classList.add('pressed');});
  el.addEventListener('mouseup',()=>{setKey(k,false);el.classList.remove('pressed');});
  el.addEventListener('mouseleave',()=>{setKey(k,false);el.classList.remove('pressed');});
}
addBtn('bL','L');addBtn('bR','R');addBtn('bJ','J');addBtn('bA','A');addBtn('bS','S');

// ── overlay UI ──
const overlay=document.getElementById('overlay');
const ovTitle=document.getElementById('ovTitle');
const ovContent=document.getElementById('ovContent');
const toastEl=document.getElementById('toast');
function tap(id,fn){const el=document.getElementById(id);if(!el)return;el.addEventListener('touchend',e=>{e.preventDefault();fn();},{passive:false});el.addEventListener('click',fn);}
function showToast(msg){toastEl.textContent=msg;toastEl.classList.add('show');toastTimer=2.4;}
tap('btnStart',()=>{
  if(!world.current||!Object.keys(world.rooms).length){
    showToast('No rooms defined in this prototype.');return;
  }
  document.getElementById('startscr').style.display='none';gameState='playing';markExplored(world.current.id);
});
tap('bPause',()=>{
  if(gameState==='playing'){gameState='paused';showPauseMenu();}
  else if(gameState==='gameover'){showGameOverMenu();}
  else if(gameState==='paused'||gameState==='inventory'||gameState==='worldmap'||gameState==='teleport')closeOverlay();
});
function showGameOverMenu(){
  ovTitle.textContent='GAME OVER';
  ovTitle.style.color='#ef4444';ovTitle.style.textShadow='0 0 12px #ef4444';
  ovContent.innerHTML='<div style="text-align:center;color:#aaa;font-size:13px;margin:8px 0 14px 0">Final Score: '+score+'</div><div class="ov-btn ov-restart" id="ovRs">&#8635; RESTART</div>';
  overlay.classList.add('show');
  tap('ovRs',restartGame);
}
tap('bInv',()=>{if(gameState==='playing'){showInventory();}else if(gameState==='inventory')closeOverlay();});
tap('bMap',()=>{if(gameState==='playing'){showWorldMap();}else if(gameState==='worldmap')closeOverlay();});

function closeOverlay(){overlay.classList.remove('show');if(gameState!=='gameover'&&gameState!=='ending'){gameState='playing';}Object.keys(keys).forEach(k=>keys[k]=false);}

function showPauseMenu(){
  ovTitle.textContent='PAUSED';
  ovContent.innerHTML=\`<div class="ov-btn ov-resume" id="ovR">&#9654; RESUME</div><div class="ov-btn ov-map" id="ovM">&#128506; WORLD MAP</div><div class="ov-btn ov-inv" id="ovI">&#127921; INVENTORY</div><div class="ov-btn ov-restart" id="ovRs">&#8635; RESTART</div>\`;
  overlay.classList.add('show');
  tap('ovR',closeOverlay);tap('ovM',showWorldMap);tap('ovI',showInventory);tap('ovRs',restartGame);
}

function showInventory(){
  gameState='inventory';
  const ablNames={double_jump:'Double Jump',wall_jump:'Wall Jump',dash:'Dash',shoot:'Shoot',missile:'Missile'};
  const ablHtml=Object.keys(ablNames).map(a=>\`<span class="inv-ability" style="opacity:\${p.abilities[a]?1:0.3}">\${ablNames[a]}\${p.abilities[a]?' ✓':' ✗'}</span>\`).join('');
  const collected=p.collectibleCount;
  const totalC=world.totalCollectibles;
  const bossesK=p.bossesKilled.size;
  const totalB=world.totalBosses;
  const pct=Math.floor(completionPct()*100);
  const loreHtml=p.loreLog.length?p.loreLog.map(l=>\`<div class="lore-item">\${l}</div>\`).join(''):'<div style="color:#555;font-size:11px;font-style:italic">No fragments discovered yet.</div>';
  ovTitle.textContent='INVENTORY';
  ovContent.innerHTML=\`
    <div class="inv-row"><span><span class="inv-icon">&#10084;</span>Health</span><span class="inv-val">\${Math.ceil(p.hp)}/\${p.maxHp}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#127919;</span>Missiles</span><span class="inv-val">\${p.missiles}/\${p.maxMissiles}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#11088;</span>Score</span><span class="inv-val">\${score}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#128064;</span>Completion</span><span class="inv-val">\${pct}%</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#128190;</span>Items</span><span class="inv-val">\${collected}/\${totalC}</span></div>
    <div class="inv-row"><span><span class="inv-icon">&#128128;</span>Bosses</span><span class="inv-val">\${bossesK}/\${totalB}</span></div>
    <div class="inv-row" style="flex-direction:column;align-items:flex-start;gap:6px"><span style="color:#c4b5fd">&#9889; Abilities</span><div>\${ablHtml}</div></div>
    <div class="inv-row" style="flex-direction:column;align-items:flex-start;gap:6px"><span style="color:#c4b5fd">&#128218; Lore Fragments</span><div style="width:100%">\${loreHtml}</div></div>
    <div class="ov-btn ov-resume" id="ovClose" style="margin-top:14px">&#10006; CLOSE</div>
  \`;
  overlay.classList.add('show');
  tap('ovClose',closeOverlay);
}

function showWorldMap(){
  gameState='worldmap';
  ovTitle.textContent='WORLD MAP';
  const sz=240,pad=10;
  // build mini-graph of rooms
  const ids=Object.keys(world.rooms);
  const positions=computeMapLayout(ids);
  let svg=\`<svg width="\${sz}" height="\${sz}" style="display:block;margin:0 auto;background:rgba(0,0,0,0.5);border-radius:8px">\`;
  // edges via doors
  ids.forEach(id=>{
    const r=world.rooms[id];if(!p.exploredRooms.has(id))return;
    (r.doors||[]).forEach(d=>{
      if(!world.rooms[d.toRoom])return;
      const a=positions[id],b=positions[d.toRoom];if(!a||!b)return;
      svg+=\`<line x1="\${a.x}" y1="\${a.y}" x2="\${b.x}" y2="\${b.y}" stroke="rgba(124,58,237,0.5)" stroke-width="1.5" />\`;
    });
  });
  // nodes
  ids.forEach(id=>{
    const pos=positions[id];if(!pos)return;
    const explored=p.exploredRooms.has(id);
    const current=id===world.current.id;
    const r=world.rooms[id];
    const isBoss=!!r.boss;
    const isEnd=id===world.endRoomId;
    let fill='rgba(40,30,80,0.6)',stroke='rgba(124,58,237,0.4)';
    if(explored){fill='rgba(124,58,237,0.5)';stroke='#7c3aed';}
    if(isBoss&&explored)fill=r.boss.dead?'rgba(74,222,128,0.4)':'rgba(239,68,68,0.5)';
    if(isEnd)stroke='#fcd34d';
    if(current){stroke='#06d6d0';fill='rgba(6,214,208,0.6)';}
    if(!explored){fill='rgba(20,15,40,0.4)';stroke='rgba(80,80,120,0.3)';}
    svg+=\`<circle cx="\${pos.x}" cy="\${pos.y}" r="14" fill="\${fill}" stroke="\${stroke}" stroke-width="2" />\`;
    if(explored){
      const label=isBoss?'B':(isEnd?'E':id.toUpperCase().slice(0,2));
      svg+=\`<text x="\${pos.x}" y="\${pos.y+4}" fill="#fff" font-size="10" font-family="monospace" font-weight="bold" text-anchor="middle">\${label}</text>\`;
    }
  });
  svg+='</svg>';
  const pct=Math.floor(completionPct()*100);
  ovContent.innerHTML=\`
    \${svg}
    <div style="text-align:center;margin-top:10px;color:#06d6d0;font-size:12px;font-weight:bold">\${world.current.name.toUpperCase()}</div>
    <div style="text-align:center;color:#888;font-size:10px;margin-top:4px">Explored \${p.exploredRooms.size}/\${ids.length} rooms · \${pct}% complete</div>
    <div style="display:flex;justify-content:center;gap:10px;margin-top:8px;font-size:9px;color:#888">
      <span style="color:#06d6d0">● HERE</span>
      <span style="color:#7c3aed">● VISITED</span>
      <span style="color:#ef4444">● BOSS</span>
      <span style="color:#fcd34d">● END</span>
    </div>
    <div class="ov-btn ov-resume" id="ovClose" style="margin-top:12px">&#10006; CLOSE</div>
  \`;
  overlay.classList.add('show');
  tap('ovClose',closeOverlay);
}

function showTeleportMenu(){
  gameState='teleport';
  ovTitle.textContent='FAST TRAVEL';
  const tps=[];
  Object.values(world.rooms).forEach(r=>{
    (r.teleporters||[]).forEach(t=>{
      if(p.unlockedTeleporters.has(t.id)){
        tps.push({id:t.id,roomId:r.id,roomName:r.name,x:t.x,y:t.y});
      }
    });
  });
  if(tps.length===0){
    ovContent.innerHTML='<div style="color:#888;font-size:13px;text-align:center;padding:20px">No teleporters unlocked yet. Find and activate them to fast travel.</div><div class="ov-btn ov-resume" id="ovClose">CLOSE</div>';
  }else{
    ovContent.innerHTML=tps.map(t=>{
      const here=t.roomId===world.current.id;
      return \`<div class="ov-btn ov-tp \${here?'locked':''}" data-tp="\${t.id}" data-room="\${t.roomId}" data-x="\${t.x}" data-y="\${t.y}"><b>\${here?'(HERE) ':''}\${t.roomName}</b><br><span style="font-size:10px;color:#888">Teleporter #\${t.id}</span></div>\`;
    }).join('')+'<div class="ov-btn ov-resume" id="ovClose" style="margin-top:8px">CANCEL</div>';
    document.querySelectorAll('.ov-tp:not(.locked)').forEach(el=>{
      const fn=()=>{
        const roomId=el.getAttribute('data-room');
        const tx=parseFloat(el.getAttribute('data-x'));
        const ty=parseFloat(el.getAttribute('data-y'));
        beginTransition(roomId,tx,ty-30,'teleport');
        closeOverlay();
      };
      el.addEventListener('click',fn);
      el.addEventListener('touchend',e=>{e.preventDefault();fn();},{passive:false});
    });
  }
  overlay.classList.add('show');
  tap('ovClose',closeOverlay);
}

function showEnding(){
  gameState='ending';endingShown=true;
  const pct=completionPct();
  let key='bad',title='THE FORSAKEN PATH',color='#ef4444';
  if(pct>=0.8){key='good';title='THE TRUE PATH';color='#06d6d0';}
  else if(pct>=0.5){key='neutral';title='THE UNCERTAIN PATH';color='#fcd34d';}
  const text=world.endings[key]||'You finish what you started, leaving the world to its own devices.';
  ovTitle.textContent=title;
  ovTitle.style.color=color;ovTitle.style.textShadow='0 0 12px '+color;
  ovContent.innerHTML=\`
    <div style="color:#c4b5fd;font-size:13px;line-height:1.7;margin:8px 0 14px 0;text-align:center">\${text}</div>
    <div class="inv-row"><span>Completion</span><span class="inv-val">\${Math.floor(pct*100)}%</span></div>
    <div class="inv-row"><span>Rooms Explored</span><span class="inv-val">\${p.exploredRooms.size}/\${Object.keys(world.rooms).length}</span></div>
    <div class="inv-row"><span>Bosses Defeated</span><span class="inv-val">\${p.bossesKilled.size}/\${world.totalBosses}</span></div>
    <div class="inv-row"><span>Items Found</span><span class="inv-val">\${p.collectibleCount}/\${world.totalCollectibles}</span></div>
    <div class="inv-row"><span>Final Score</span><span class="inv-val">\${score}</span></div>
    <div class="ov-btn ov-restart" id="ovRs" style="margin-top:14px">&#8635; PLAY AGAIN</div>
  \`;
  overlay.classList.add('show');
  tap('ovRs',restartGame);
}

// ── totals ──
world.totalCollectibles=0;world.totalBosses=0;world.totalAbilityPickups=0;
Object.values(world.rooms).forEach(r=>{
  world.totalCollectibles+=(r.collectibles||[]).length;
  world.totalAbilityPickups+=(r.abilityPickups||[]).length;
  if(r.boss)world.totalBosses++;
});

// ── player ──
const pcfg=cfg.playerConfig||{speed:210,jumpForce:440,health:100,color:'#4fc3f7',startAbilities:[]};
const clrs=cfg.colors||{background:'#0d0d2b',platform:'#2d1a6e',player:'#4fc3f7',enemy:'#ef5350',accent:'#7c3aed'};
const G=(cfg.physicsConfig&&cfg.physicsConfig.gravity)||620;

const startAbls=(pcfg.startAbilities||[]);
const p={
  x:80,y:460,vx:0,vy:0,w:22,h:34,
  hp:pcfg.health||100,maxHp:pcfg.health||100,
  missiles:5,maxMissiles:5,
  onGround:false,onWallL:false,onWallR:false,
  canJ:true,djUsed:false,wallSliding:false,
  dashing:false,dashDir:1,dashTimer:0,dashCooldown:0,
  atkT:0,shootCD:0,facing:1,iFrames:0,legPhase:0,
  col:pcfg.color||'#4fc3f7',
  abilities:{
    double_jump:startAbls.includes('double_jump'),
    wall_jump:startAbls.includes('wall_jump'),
    dash:startAbls.includes('dash'),
    shoot:startAbls.includes('shoot'),
    missile:startAbls.includes('missile'),
  },
  projectiles:[],
  dashTrail:[],
  exploredRooms:new Set(),
  adjacentRooms:new Set(),
  unlockedTeleporters:new Set(),
  bossesKilled:new Set(),
  collectibleCount:0,
  loreLog:[],
};
// place at start room's spawn (find a save point or door spawn or x=80)
function spawnInRoom(roomId,sx,sy){
  world.current=world.rooms[roomId];
  if(!world.current){const ids=Object.keys(world.rooms);world.current=world.rooms[ids[0]];}
  p.x=sx;p.y=sy;p.vx=0;p.vy=0;p.dashing=false;p.dashTimer=0;p.djUsed=false;
  markExplored(world.current.id);
  // reveal connected room adjacency (tracked separately so it does not inflate explored count)
  (world.current.doors||[]).forEach(d=>{if(world.rooms[d.toRoom])p.adjacentRooms.add(d.toRoom);});
}
function markExplored(id){
  if(!p.exploredRooms.has(id)){
    p.exploredRooms.add(id);
    const r=world.rooms[id];
    if(r)showToast('Entered: '+r.name.toUpperCase());
  }
}

spawnInRoom(world.startRoomId,80,460);

let parts=[];
let score=0;
let camX=0,camY=0;
let mapFlash=0;

function recomputeTotals(){
  world.totalCollectibles=0;world.totalBosses=0;world.totalAbilityPickups=0;
  Object.values(world.rooms).forEach(r=>{
    world.totalCollectibles+=(r.collectibles||[]).length;
    world.totalAbilityPickups+=(r.abilityPickups||[]).length;
    if(r.boss)world.totalBosses++;
  });
}

function restartGame(){
  // reset all room state from the original cfg
  Object.keys(world.rooms).forEach(id=>{
    const src=(cfg.rooms||[]).find(rr=>rr.id===id);
    if(src)world.rooms[id]=cloneRoom(src);
  });
  recomputeTotals();
  p.hp=p.maxHp;p.missiles=p.maxMissiles=5;
  p.onGround=false;p.onWallL=false;p.onWallR=false;
  p.canJ=true;p.djUsed=false;p.wallSliding=false;
  p.dashing=false;p.dashTimer=0;p.dashCooldown=0;
  p.atkT=0;p.shootCD=0;p.facing=1;p.iFrames=0;p.legPhase=0;p.dashTrail=[];
  p.projectiles=[];
  p.abilities={double_jump:startAbls.includes('double_jump'),wall_jump:startAbls.includes('wall_jump'),dash:startAbls.includes('dash'),shoot:startAbls.includes('shoot'),missile:startAbls.includes('missile')};
  p.exploredRooms=new Set();p.adjacentRooms=new Set();p.unlockedTeleporters=new Set();p.bossesKilled=new Set();
  p.collectibleCount=0;p.loreLog=[];
  parts=[];score=0;camX=0;camY=0;mapFlash=0;
  endingShown=false;transition=null;
  spawnInRoom(world.startRoomId,80,460);
  ovTitle.style.color='';ovTitle.style.textShadow='';
  closeOverlay();
}

function completionPct(){
  const aP=world.totalAbilityPickups;
  const bP=world.totalBosses;
  const cP=world.totalCollectibles;
  const total=aP+bP+cP;
  if(total===0)return 0;
  let got=p.bossesKilled.size+p.collectibleCount;
  Object.values(world.rooms).forEach(r=>{got+=(r.abilityPickups||[]).filter(a=>a.collected).length;});
  return Math.min(1,got/total);
}

function computeMapLayout(ids){
  // Layout connected rooms via simple BFS placement; assumes most rooms are reachable from start.
  const out={};
  const visited=new Set();
  const queue=[{id:world.startRoomId,x:120,y:120}];
  if(!world.rooms[world.startRoomId]&&ids[0])queue[0].id=ids[0];
  const step=42;
  while(queue.length){
    const n=queue.shift();
    if(visited.has(n.id))continue;
    visited.add(n.id);
    out[n.id]={x:n.x,y:n.y};
    const r=world.rooms[n.id];if(!r)continue;
    const doors=r.doors||[];
    let dx=0,dy=0;
    doors.forEach((d,i)=>{
      if(!world.rooms[d.toRoom]||visited.has(d.toRoom))return;
      // place neighbours in a spread pattern around current
      const angle=(i/Math.max(doors.length,1))*Math.PI*2;
      const nx=n.x+Math.cos(angle)*step;
      const ny=n.y+Math.sin(angle)*step;
      queue.push({id:d.toRoom,x:nx,y:ny});
    });
  }
  // place any unconnected rooms in a row at the bottom
  let unc=0;
  ids.forEach(id=>{if(!out[id]){out[id]={x:30+unc*36,y:220};unc++;}});
  // clamp to 0..240
  Object.values(out).forEach(p=>{p.x=Math.max(20,Math.min(220,p.x));p.y=Math.max(20,Math.min(220,p.y));});
  return out;
}

// ── transition helper ──
function beginTransition(toRoomId,toX,toY,dir){
  if(!world.rooms[toRoomId])return;
  transition={alpha:0,toRoomId,toX,toY,dir:dir||'door',phase:'out'};
}

// ── physics helpers ──
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function spark(x,y,col,n,spd){spd=spd||6;for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*spd,vy:-Math.random()*spd,life:1,col,size:Math.random()*4+2});}

// ── resize / bg ──
function resize(){
  c.width=window.innerWidth;c.height=window.innerHeight-150;
  bgCanvas.width=c.width;bgCanvas.height=c.height;
  renderBgCache();
}
window.addEventListener('resize',resize);

let bgCacheRoomId=null;
function renderBgCache(){
  if(!bgCanvas.width||!bgCanvas.height)return;
  const bg=(world.current&&world.current.bgColors)||['#0d0d2b','#1a0a3a','#0a1a2b'];
  bgCx.fillStyle=bg[0]||'#0d0d2b';
  bgCx.fillRect(0,0,bgCanvas.width,bgCanvas.height);
  bgCx.fillStyle='rgba(255,255,255,0.18)';
  for(let i=0;i<100;i++){
    const sx=(i*137+17)%bgCanvas.width;
    const sy=(i*71+23)%bgCanvas.height;
    const sz=1+(i%3)*0.5;
    bgCx.fillRect(sx,sy,sz,sz);
  }
  for(let i=0;i<3;i++){
    const nx=(i*500+300)%bgCanvas.width;
    const ny=(i*180+100)%bgCanvas.height;
    const gr=bgCx.createRadialGradient(nx,ny,0,nx,ny,220);
    const col=bg[1+(i%(bg.length-1))]||bg[1]||'rgba(124,58,237,0.10)';
    gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');
    bgCx.fillStyle=gr;
    bgCx.globalAlpha=0.4;
    bgCx.fillRect(0,0,bgCanvas.width,bgCanvas.height);
    bgCx.globalAlpha=1;
  }
  bgCacheRoomId=world.current?world.current.id:null;
}

// platform sprite cache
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

// ── update ──
function update(dt){
  if(gameState!=='playing'){
    // still tick transition fade even if paused? no — only when playing
    if(transition&&gameState==='playing'){}
    return;
  }
  const r=world.current;
  if(!r)return;

  // transition fade
  if(transition){
    if(transition.phase==='out'){
      transition.alpha+=dt*4;
      if(transition.alpha>=1){
        spawnInRoom(transition.toRoomId,transition.toX,transition.toY);
        // rebake bg for new room
        if(bgCacheRoomId!==world.current.id)renderBgCache();
        transition.phase='in';
      }
    }else{
      transition.alpha-=dt*4;
      if(transition.alpha<=0)transition=null;
    }
    if(transition&&transition.phase==='out')return; // freeze player while fading out
  }

  const spd=pcfg.speed||210;
  const jf=-(pcfg.jumpForce||440);
  const plats=getActivePlatforms(r);
  const rw=r.width||1800,rh=r.height||600;

  // dash
  if(p.dashCooldown>0)p.dashCooldown-=dt;
  if(p.shootCD>0)p.shootCD-=dt;
  if(p.dashing){
    p.dashTimer-=dt;
    p.vx=p.dashDir*580;p.vy=0;
    p.iFrames=0.12;
    p.dashTrail.push({x:p.x+p.w/2,y:p.y+p.h/2,alpha:0.7});
    if(p.dashTimer<=0){p.dashing=false;p.vx=p.dashDir*180;}
  } else {
    if(keys.L){p.vx=-spd;p.facing=-1;}
    else if(keys.R){p.vx=spd;p.facing=1;}
    else p.vx*=0.8;
    if(keys.A&&p.abilities.dash&&p.dashCooldown<=0&&!p.dashing){
      p.dashing=true;p.dashDir=p.facing;p.dashTimer=0.14;p.dashCooldown=0.7;
      spark(p.x+p.w/2,p.y+p.h/2,'#06d6d0',8,10);
    }
  }

  // wall slide
  p.wallSliding=false;
  if(!p.onGround&&p.abilities.wall_jump){
    if((p.onWallL&&keys.L)||(p.onWallR&&keys.R)){
      p.wallSliding=true;
      if(p.vy>60)p.vy=60;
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
      p.vy=jf*0.9;p.vx=(p.onWallR?-1:1)*spd*1.2;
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

  // shoot
  if(sPressed){
    sPressed=false;
    if(p.abilities.shoot&&p.shootCD<=0){
      const useMissile=p.abilities.missile&&p.missiles>0&&keys.L===false&&keys.R===false?false:false;
      // simple: if missile unlocked and ammo, alternate by holding down? Keep simple: shoot = bolt, hold S+J = missile? Too complex.
      // Use missile if held with no other input AND ammo. Otherwise bolt.
      const wantMissile=p.abilities.missile&&p.missiles>0&&(keys.J||keys.A);
      if(wantMissile){
        p.missiles--;
        p.projectiles.push({x:p.x+p.w/2,y:p.y+p.h/2,vx:p.facing*420,vy:0,life:1.4,type:'missile',dmg:60,r:6});
        p.shootCD=0.5;
        spark(p.x+p.w/2,p.y+p.h/2,'#f59e0b',4,4);
      }else{
        p.projectiles.push({x:p.x+p.w/2,y:p.y+p.h/2,vx:p.facing*520,vy:0,life:0.9,type:'bolt',dmg:18,r:4});
        p.shootCD=0.22;
        spark(p.x+p.w/2,p.y+p.h/2,'#06d6d0',2,3);
      }
    }
  }

  // move
  p.x+=p.vx*dt;p.y+=p.vy*dt;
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
  if(p.onGround&&(keys.L||keys.R))p.legPhase+=dt*12;

  // dash trail fade
  p.dashTrail=p.dashTrail.filter(t=>t.alpha>0.05);
  p.dashTrail.forEach(t=>t.alpha-=dt*5);

  // ── enemies ──
  r.enemies.forEach(e=>{
    if(e.dead)return;
    if(e.hitT>0)e.hitT-=dt;
    if(e.atkCooldown>0)e.atkCooldown-=dt;
    if(e.type==='flying'){
      e.waveT+=dt*1.8;
      e.x+=e.vx;e.y=e.sy+Math.sin(e.waveT)*55;
      if(e.x<e.sx-180||e.x>e.sx+180)e.vx*=-1;
    } else {
      e.x+=e.vx;
      if(e.x<e.sx-130||e.x>e.sx+130)e.vx*=-1;
      for(const pl of plats){const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;if(overlap({x:e.x,y:e.y,w:e.w,h:e.h},{x:pl.x,y:pl.y,w:pw,h:ph})){e.y=pl.y-e.h;}}
    }
    e.x=clamp(e.x,0,rw-e.w);
    if(p.iFrames<=0&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:e.x,y:e.y,w:e.w,h:e.h})){
      p.hp-=0.5;
      if(p.hp<=Math.ceil(p.hp)){p.iFrames=0.04;}
    }
  });

  // ── melee attack ──
  if(keys.A&&p.atkT<=0&&!p.abilities.dash){
    p.atkT=0.28;
    const aw=50,ah=20;
    const ax=p.x+(p.facing>0?p.w:-aw);
    const ab={x:ax,y:p.y+8,w:aw,h:ah};
    damageEntities(ab,28,'#ff6b6b');
    hitBreakables(ab,'sword');
  }
  if(p.dashing){
    damageEntities({x:p.x,y:p.y,w:p.w,h:p.h},20,'#06d6d0');
    hitBreakables({x:p.x,y:p.y,w:p.w,h:p.h},'dash');
  }

  // ── projectiles ──
  p.projectiles=p.projectiles.filter(pr=>pr.life>0);
  p.projectiles.forEach(pr=>{
    pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;
    pr.life-=dt;
    // hit platforms
    for(const pl of plats){
      const pw=pl.width||pl.w||100,ph=pl.height||pl.h||20;
      if(pr.x>pl.x&&pr.x<pl.x+pw&&pr.y>pl.y&&pr.y<pl.y+ph){pr.life=0;spark(pr.x,pr.y,pr.type==='missile'?'#f59e0b':'#06d6d0',6,4);break;}
    }
    if(pr.life<=0)return;
    // hit enemies
    const pb={x:pr.x-pr.r,y:pr.y-pr.r,w:pr.r*2,h:pr.r*2};
    let consumed=false;
    r.enemies.forEach(e=>{
      if(e.dead||consumed)return;
      if(overlap(pb,{x:e.x,y:e.y,w:e.w,h:e.h})){
        e.hp-=pr.dmg;e.hitT=0.15;
        spark(e.x+e.w/2,e.y+13,pr.type==='missile'?'#f59e0b':'#06d6d0',4,5);
        if(e.hp<=0){e.dead=true;score+=100;spark(e.x+e.w/2,e.y,'#ffd700',10,8);}
        if(pr.type!=='missile')consumed=true; // bolt single-hit; missile AoE
      }
    });
    if(consumed){pr.life=0;return;}
    // hit boss
    if(r.boss&&!r.boss.dead&&overlap(pb,{x:r.boss.x,y:r.boss.y,w:r.boss.w,h:r.boss.h})){
      r.boss.hp-=pr.dmg;r.boss.hitT=0.18;
      spark(r.boss.x+r.boss.w/2,r.boss.y+r.boss.h/2,'#fff',6,6);
      pr.life=0;
    }
    // hit breakables
    hitBreakables(pb,pr.type==='missile'?'missile':'bolt');
  });

  // ── boss ──
  if(r.boss&&!r.boss.dead){
    const b=r.boss;
    if(b.hitT>0)b.hitT-=dt;
    b.attackTimer-=dt;
    // phase change
    const phaseThresh=b.maxHp*(1-b.phase/(b.phases||2));
    if(b.hp<=phaseThresh&&b.phase<(b.phases||2)){
      b.phase++;b.phaseChange=0.6;
      showToast('BOSS PHASE '+b.phase+'!');
      spark(b.x+b.w/2,b.y+b.h/2,'#fcd34d',24,12);
    }
    if(b.phaseChange>0)b.phaseChange-=dt;
    // simple attack patterns
    const dxToP=(p.x+p.w/2)-(b.x+b.w/2);
    const facingP=dxToP>0?1:-1;
    if(b.attackTimer<=0){
      const pat=(b.attackPattern++)%3;
      if(pat===0){
        // projectile
        for(let i=-1;i<=1;i++){
          const ang=Math.atan2((p.y-b.y),dxToP)+i*0.3;
          p.projectiles.push({x:b.x+b.w/2,y:b.y+b.h/2,vx:Math.cos(ang)*260*facingP,vy:Math.sin(ang)*260,life:2.2,type:'boss',dmg:0,r:7,bossProj:true});
        }
      }else if(pat===1){
        // charge
        b.vx=facingP*220;
      }else{
        // leap
        b.vy=-380;b.vx=facingP*150;
      }
      b.attackTimer=1.6+(b.phase===1?0.6:0);
    }
    // gravity
    b.vy+=G*dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    // floor collide
    const floor=findFloorY(plats,b.x,b.x+b.w,b.y,b.h);
    if(b.y+b.h>floor){b.y=floor-b.h;b.vy=0;b.vx*=0.6;}
    b.x=clamp(b.x,40,rw-b.w-40);
    // contact damage
    if(p.iFrames<=0&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:b.x,y:b.y,w:b.w,h:b.h})){
      p.hp-=12;p.iFrames=0.9;p.vx=(p.x<b.x?-1:1)*300;p.vy=-220;
      spark(p.x+11,p.y+p.h/2,'#ef4444',10,10);
    }
    if(b.hp<=0){
      b.dead=true;p.bossesKilled.add(r.id+':'+(b.name||'boss'));
      score+=500;
      spark(b.x+b.w/2,b.y+b.h/2,'#ffd700',40,16);
      spark(b.x+b.w/2,b.y+b.h/2,'#06d6d0',30,12);
      showToast(((b.name||'BOSS')+' DEFEATED').toUpperCase());
      // drop ability orb if grants
      if(b.grantsAbility){
        r.abilityPickups.push({x:b.x+b.w/2,y:b.y+b.h/2,type:b.grantsAbility,collected:false,pulse:0});
        world.totalAbilityPickups++;
      }
    }
  }

  // ── boss projectile damage to player ──
  p.projectiles.forEach(pr=>{
    if(!pr.bossProj)return;
    if(p.iFrames<=0&&pr.x>p.x&&pr.x<p.x+p.w&&pr.y>p.y&&pr.y<p.y+p.h){
      p.hp-=10;p.iFrames=0.6;pr.life=0;
      spark(pr.x,pr.y,'#ef4444',6,6);
    }
  });

  // ── hazards ──
  r.hazards.forEach(h=>{
    if(p.iFrames<=0&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:h.x,y:h.y,w:h.w,h:h.h})){
      p.hp-=0.8;spark(p.x+11,p.y+p.h,'#ef4444',3,4);
    }
  });

  // ── ability pickups ──
  r.abilityPickups.forEach(a=>{
    if(a.collected)return;
    a.pulse+=dt*3;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:a.x-16,y:a.y-16,w:32,h:32})){
      a.collected=true;p.abilities[a.type]=true;
      mapFlash=1.5;
      const names={double_jump:'DOUBLE JUMP',wall_jump:'WALL JUMP',dash:'DASH',shoot:'SHOOT',missile:'MISSILE'};
      showToast('ABILITY: '+(names[a.type]||a.type.toUpperCase()));
      spark(a.x,a.y,'#06d6d0',15,10);spark(a.x,a.y,'#ffd700',10,8);
    }
  });

  // ── save points ──
  r.savePoints.forEach(s=>{
    s.pulse+=dt*2;
    if(!s.used&&overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:s.x-10,y:s.y-18,w:20,h:28})){
      s.used=true;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*0.5);
      p.missiles=Math.min(p.maxMissiles,p.missiles+2);
      spark(s.x,s.y,'#4caf50',12,6);score+=25;
      showToast('SAVED');
    }
  });

  // ── collectibles ──
  r.collectibles.forEach(col=>{
    if(col.done)return;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:col.x-10,y:col.y-10,w:24,h:24})){
      col.done=true;p.collectibleCount++;
      switch(col.type){
        case 'health':p.hp=Math.min(p.maxHp,p.hp+20);spark(col.x,col.y,'#4caf50',8,5);break;
        case 'health_tank':p.maxHp+=20;p.hp+=20;spark(col.x,col.y,'#4caf50',16,8);showToast('HEALTH TANK +20 MAX HP');break;
        case 'missile_expansion':p.maxMissiles+=2;p.missiles+=2;spark(col.x,col.y,'#f59e0b',16,8);showToast('MISSILE EXPANSION +2');break;
        case 'map_piece':spark(col.x,col.y,'#7c3aed',16,8);showToast('MAP FRAGMENT');mapFlash=2;
          // reveal connected rooms one extra layer deep
          (r.doors||[]).forEach(d=>{const nr=world.rooms[d.toRoom];if(nr){p.exploredRooms.add(nr.id);(nr.doors||[]).forEach(d2=>{if(world.rooms[d2.toRoom])p.exploredRooms.add(d2.toRoom);});}});
          break;
        case 'lore':
          if(col.text)p.loreLog.push(col.text);
          else p.loreLog.push('A weathered fragment of forgotten lore.');
          spark(col.x,col.y,'#c4b5fd',12,6);showToast('LORE FRAGMENT');break;
        default:score+=50;spark(col.x,col.y,'#ffd700',8,5);
      }
    }
  });

  // ── teleporters ──
  r.teleporters.forEach(t=>{
    t.pulse+=dt*2.5;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:t.x-14,y:t.y-30,w:28,h:36})){
      if(!p.unlockedTeleporters.has(t.id)){
        p.unlockedTeleporters.add(t.id);
        showToast('TELEPORTER UNLOCKED');
        spark(t.x,t.y,'#06d6d0',20,10);
      }
      if(jPressed||(keys.J&&!p._tpHeld)){
        p._tpHeld=true;
        showTeleportMenu();
      }
    }
  });
  if(!keys.J)p._tpHeld=false;

  // ── doors ──
  r.doors.forEach(d=>{
    if(d.lockedBy&&!p.abilities[d.lockedBy])return;
    if(overlap({x:p.x,y:p.y,w:p.w,h:p.h},{x:d.x,y:d.y,w:d.w||20,h:d.h||50})){
      // enter only if not already transitioning, and player has moved into door
      if(!transition&&world.rooms[d.toRoom]){
        beginTransition(d.toRoom,d.toX!=null?d.toX:80,d.toY!=null?d.toY:p.y,'door');
      }
    }
  });

  // ── ending trigger ──
  if(!endingShown&&world.endRoomId===r.id){
    // ending when boss dead in end room (if any), or when player reaches a specific door marker, or when collected end pickup
    const endBoss=r.boss;
    if(endBoss&&endBoss.dead){
      showEnding();
    }else if(!endBoss){
      // no boss in end room — ending triggers on reaching x past 80% of room width
      if(p.x>r.width*0.85)showEnding();
    }
  }

  // ── particles ──
  parts=parts.filter(pt=>pt.life>0);
  parts.forEach(pt=>{pt.x+=pt.vx;pt.y+=pt.vy;pt.vy+=14*dt;pt.life-=dt*1.8;});

  // ── camera ──
  const tx=p.x-c.width/2,ty=p.y-c.height/2;
  camX+=(tx-camX)*0.1;camY+=(ty-camY)*0.1;
  camX=clamp(camX,0,Math.max(0,rw-c.width));
  camY=clamp(camY,0,Math.max(0,rh-c.height));

  p.hp=clamp(p.hp,0,p.maxHp);
  if(p.hp<=0){gameState='gameover';showToast('YOU FELL');}
  if(mapFlash>0)mapFlash-=dt;
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastEl.classList.remove('show');}
}

function findFloorY(plats,xL,xR,fromY,h){
  let best=Infinity;
  for(const pl of plats){
    const pw=pl.width||pl.w||100;
    if(pl.x>xR||pl.x+pw<xL)continue;
    if(pl.y>=fromY+h-5&&pl.y<best)best=pl.y;
  }
  if(best===Infinity)best=(world.current.height||600)+200;
  return best;
}

function getActivePlatforms(r){
  const out=r.platforms.slice();
  (r.breakables||[]).forEach(b=>{if(!b.broken)out.push({x:b.x,y:b.y,width:b.w||40,height:b.h||40});});
  return out;
}

function damageEntities(box,dmg,col){
  const r=world.current;
  r.enemies.forEach(e=>{
    if(!e.dead&&overlap(box,{x:e.x,y:e.y,w:e.w,h:e.h})){
      e.hp-=dmg;e.hitT=0.15;
      spark(e.x+e.w/2,e.y+13,col,5,6);
      if(e.hp<=0){e.dead=true;score+=100;spark(e.x+e.w/2,e.y,'#ffd700',10,8);}
    }
  });
  if(r.boss&&!r.boss.dead&&overlap(box,{x:r.boss.x,y:r.boss.y,w:r.boss.w,h:r.boss.h})){
    r.boss.hp-=dmg;r.boss.hitT=0.18;
    spark(r.boss.x+r.boss.w/2,r.boss.y+r.boss.h/2,'#fff',6,6);
  }
}

function hitBreakables(box,by){
  const r=world.current;
  (r.breakables||[]).forEach(b=>{
    if(b.broken)return;
    const bw=b.w||40,bh=b.h||40;
    if(!overlap(box,{x:b.x,y:b.y,w:bw,h:bh}))return;
    const can=(b.brokenBy==='any')||(b.brokenBy===by)||(by==='missile'&&b.brokenBy!=='sword');
    if(can){
      b.broken=true;
      spark(b.x+bw/2,b.y+bh/2,'#a78bfa',16,8);
      showToast('PASSAGE REVEALED');
    }else{
      b.hit=0.3;
      spark(b.x+bw/2,b.y+bh/2,'#666',3,4);
    }
  });
}

// ── draw helpers ──
function drawBackground(){
  if(bgCacheRoomId!==(world.current&&world.current.id))renderBgCache();
  cx.drawImage(bgCanvas,0,0);
  const ox2=(camX*0.25)%320;
  cx.fillStyle='rgba(40,20,80,0.4)';
  for(let i=-1;i<7;i++){
    const sx=i*320+60-ox2;
    cx.fillRect(sx,c.height*0.2,30+((i+1)%6)*8,c.height*0.8);
    cx.fillRect(sx+10,c.height*0.05,12,c.height*0.25);
  }
}

function drawPlatform(pl){
  const s=getPlatformSprite(pl);
  const px=pl.x-camX,py=pl.y-camY;
  if(px+s.pw<0||px>c.width||py+s.ph<0||py>c.height)return;
  cx.drawImage(s.cv,px,py);
}

function drawBreakable(b){
  if(b.broken)return;
  const bx=b.x-camX,by=b.y-camY;
  const bw=b.w||40,bh=b.h||40;
  if(bx+bw<0||bx>c.width||by+bh<0||by>c.height)return;
  // cracked block visual
  cx.fillStyle=b.hit>0?'#aaa':'#5a4a8a';
  cx.fillRect(bx,by,bw,bh);
  cx.strokeStyle='rgba(0,0,0,0.6)';cx.lineWidth=1;
  cx.strokeRect(bx,by,bw,bh);
  // crack lines hint
  cx.strokeStyle='rgba(0,0,0,0.5)';
  cx.beginPath();cx.moveTo(bx+bw*0.2,by);cx.lineTo(bx+bw*0.4,by+bh*0.5);cx.lineTo(bx+bw*0.3,by+bh);cx.stroke();
  cx.beginPath();cx.moveTo(bx+bw*0.7,by);cx.lineTo(bx+bw*0.6,by+bh*0.5);cx.lineTo(bx+bw*0.85,by+bh);cx.stroke();
  // tiny icon hinting what breaks it
  const iconCol=b.brokenBy==='missile'?'#f59e0b':(b.brokenBy==='dash'?'#06d6d0':'#fff');
  cx.fillStyle=iconCol;cx.font='bold 8px monospace';cx.textAlign='center';
  cx.fillText('!',bx+bw/2,by+bh/2+3);cx.textAlign='left';
  if(b.hit>0)b.hit-=1/60;
}

function drawDoor(d){
  const dx=d.x-camX,dy=d.y-camY;
  const dw=d.w||20,dh=d.h||50;
  const locked=d.lockedBy&&!p.abilities[d.lockedBy];
  const col=locked?'#ef4444':'#06d6d0';
  cx.fillStyle='rgba(0,0,0,0.4)';cx.fillRect(dx,dy,dw,dh);
  // frame
  cx.strokeStyle=col;cx.lineWidth=2;cx.strokeRect(dx,dy,dw,dh);
  // interior glow
  const g=cx.createLinearGradient(0,dy,0,dy+dh);
  g.addColorStop(0,col+'33');g.addColorStop(0.5,col+'66');g.addColorStop(1,col+'33');
  cx.fillStyle=g;cx.fillRect(dx+2,dy+2,dw-4,dh-4);
  if(locked){
    cx.fillStyle='#ef4444';cx.font='bold 10px monospace';cx.textAlign='center';
    cx.fillText('🔒',dx+dw/2,dy+dh/2+4);cx.textAlign='left';
  }
}

function drawTeleporter(t){
  const tx=t.x-camX,ty=t.y-camY;
  const unlocked=p.unlockedTeleporters.has(t.id);
  const col=unlocked?'#06d6d0':'#7c3aed';
  cx.shadowColor=col;cx.shadowBlur=10;
  // base
  cx.fillStyle='rgba(0,0,0,0.5)';
  cx.beginPath();cx.ellipse(tx,ty,18,4,0,0,Math.PI*2);cx.fill();
  // pillar
  cx.fillStyle=col;cx.fillRect(tx-2,ty-30,4,30);
  // ring
  cx.strokeStyle=col;cx.lineWidth=2;
  const ringR=10+Math.sin(t.pulse)*3;
  cx.beginPath();cx.arc(tx,ty-20,ringR,0,Math.PI*2);cx.stroke();
  // inner orb
  const og=cx.createRadialGradient(tx,ty-20,0,tx,ty-20,8);
  og.addColorStop(0,'rgba(255,255,255,0.9)');og.addColorStop(1,col);
  cx.fillStyle=og;
  cx.beginPath();cx.arc(tx,ty-20,7,0,Math.PI*2);cx.fill();
  cx.shadowBlur=0;
  if(unlocked){
    cx.fillStyle=col;cx.font='8px monospace';cx.textAlign='center';
    cx.fillText('JUMP=TRAVEL',tx,ty+14);cx.textAlign='left';
  }else{
    cx.fillStyle='#888';cx.font='8px monospace';cx.textAlign='center';
    cx.fillText('TOUCH TO ARM',tx,ty+14);cx.textAlign='left';
  }
}

function drawHazard(h){
  const hx=h.x-camX,hy=h.y-camY;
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
  const ablColors={double_jump:'#06d6d0',wall_jump:'#7c3aed',dash:'#f59e0b',shoot:'#22d3ee',missile:'#f97316'};
  const ablIcons={double_jump:'DJ',wall_jump:'WJ',dash:'DSH',shoot:'SHT',missile:'MIS'};
  const col=ablColors[a.type]||'#06d6d0';
  cx.shadowColor=col;cx.shadowBlur=10;
  cx.strokeStyle=col;cx.lineWidth=2;
  cx.beginPath();cx.arc(ax,ay,16+Math.sin(t)*2,0,Math.PI*2);cx.stroke();
  const orbGrad=cx.createRadialGradient(ax,ay,0,ax,ay,12);
  orbGrad.addColorStop(0,'rgba(255,255,255,0.9)');orbGrad.addColorStop(0.4,col);orbGrad.addColorStop(1,'rgba(0,0,0,0)');
  cx.fillStyle=orbGrad;
  cx.beginPath();cx.arc(ax,ay,12,0,Math.PI*2);cx.fill();
  cx.fillStyle='#fff';cx.font='bold 7px monospace';cx.textAlign='center';
  cx.fillText(ablIcons[a.type]||'?',ax,ay+3);cx.textAlign='left';
  cx.shadowBlur=0;
}

function drawSavePoint(s){
  const sx=s.x-camX,sy=s.y-camY;
  const col=s.used?'rgba(74,222,128,0.4)':'#4caf50';
  cx.shadowColor=col;cx.shadowBlur=s.used?0:8;
  cx.fillStyle=col;
  cx.beginPath();
  cx.moveTo(sx,sy-16);cx.lineTo(sx+8,sy-4);cx.lineTo(sx+8,sy+8);
  cx.lineTo(sx,sy+12);cx.lineTo(sx-8,sy+8);cx.lineTo(sx-8,sy-4);cx.closePath();cx.fill();
  cx.fillStyle='rgba(255,255,255,0.4)';
  cx.beginPath();cx.moveTo(sx,sy-12);cx.lineTo(sx+4,sy-4);cx.lineTo(sx,sy+4);cx.lineTo(sx-4,sy-4);cx.closePath();cx.fill();
  if(!s.used){
    cx.fillStyle='rgba(74,222,128,0.9)';cx.font='bold 8px monospace';cx.textAlign='center';
    cx.fillText('SAVE',sx,sy+24);cx.textAlign='left';
  }
  cx.shadowBlur=0;
}

function drawCollectible(col){
  if(col.done)return;
  const t=Date.now()/500;
  const bob=Math.sin(t+col.x*0.01)*3;
  const cx_=col.x-camX,cy_=col.y-camY+bob;
  if(cx_<-20||cx_>c.width+20||cy_<-20||cy_>c.height+20)return;
  const palette={
    coin:'#ffd700',health:'#4caf50',
    health_tank:'#22c55e',missile_expansion:'#f59e0b',
    map_piece:'#7c3aed',lore:'#c4b5fd',
  };
  const cc=palette[col.type]||'#ffd700';
  // outer ring for special items
  if(col.type==='health_tank'||col.type==='missile_expansion'||col.type==='map_piece'||col.type==='lore'){
    cx.strokeStyle=cc;cx.lineWidth=1.5;
    cx.beginPath();cx.arc(cx_,cy_,11,0,Math.PI*2);cx.stroke();
  }
  cx.fillStyle=cc;cx.beginPath();cx.arc(cx_,cy_,7,0,Math.PI*2);cx.fill();
  cx.fillStyle='rgba(255,255,255,0.5)';cx.beginPath();cx.arc(cx_-2,cy_-2,2.5,0,Math.PI*2);cx.fill();
  // tiny letter
  if(col.type!=='coin'&&col.type!=='health'){
    cx.fillStyle='#000';cx.font='bold 7px monospace';cx.textAlign='center';
    const letters={health_tank:'H',missile_expansion:'M',map_piece:'?',lore:'L'};
    cx.fillText(letters[col.type]||'',cx_,cy_+2);cx.textAlign='left';
  }
}

function drawEnemy(e){
  if(e.dead)return;
  const ex=e.x-camX,ey=e.y-camY;
  const ew=e.w,eh=e.h;
  const col=e.hitT>0?'#ffffff':(e.col||clrs.enemy||'#ef5350');
  if(ex+ew<0||ex>c.width||ey+eh<0||ey>c.height)return;
  if(e.type==='flying'){
    cx.fillStyle=col;
    cx.beginPath();cx.ellipse(ex+ew/2,ey+eh/2,ew/2,eh/2,0,0,Math.PI*2);cx.fill();
    cx.globalAlpha=0.5;
    cx.beginPath();cx.ellipse(ex+ew/2-12,ey+4,14,6,Math.sin(Date.now()/200)*0.5,0,Math.PI*2);cx.fill();
    cx.beginPath();cx.ellipse(ex+ew/2+12,ey+4,14,6,-Math.sin(Date.now()/200)*0.5,0,Math.PI*2);cx.fill();
    cx.globalAlpha=1;
    cx.fillStyle='#ff0';cx.beginPath();cx.arc(ex+ew/2,ey+eh/2,4,0,Math.PI*2);cx.fill();
    cx.fillStyle='#111';cx.beginPath();cx.arc(ex+ew/2,ey+eh/2,2,0,Math.PI*2);cx.fill();
  } else {
    cx.fillStyle=col;cx.fillRect(ex,ey+8,ew,eh-8);
    cx.fillRect(ex+3,ey,ew-6,10);
    cx.fillStyle='rgba(0,0,0,0.8)';cx.fillRect(ex+5,ey+2,ew-10,4);
    cx.fillStyle='#ff4';cx.fillRect(ex+6,ey+3,ew-12,2);
    cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(ex+2,ey+12,ew-4,3);cx.fillRect(ex+2,ey+18,ew-4,3);
    cx.fillStyle=col;cx.fillRect(ex+3,ey+eh-6,8,6);cx.fillRect(ex+ew-11,ey+eh-6,8,6);
  }
  cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(ex,ey-9,ew,5);
  cx.fillStyle=col;cx.fillRect(ex,ey-9,ew*(e.hp/e.maxHp),5);
}

function drawBoss(b){
  if(!b||b.dead)return;
  const bx=b.x-camX,by=b.y-camY;
  const bw=b.w,bh=b.h;
  const baseCol=b.col||'#ef4444';
  const col=b.hitT>0?'#fff':baseCol;
  // glow
  cx.shadowColor=baseCol;cx.shadowBlur=14;
  // body
  cx.fillStyle=col;
  cx.fillRect(bx,by+bh*0.2,bw,bh*0.8);
  // head/crown
  cx.beginPath();cx.moveTo(bx,by+bh*0.2);cx.lineTo(bx+bw/2,by);cx.lineTo(bx+bw,by+bh*0.2);cx.closePath();cx.fill();
  // eyes
  cx.fillStyle='#fcd34d';
  cx.fillRect(bx+bw*0.25,by+bh*0.3,bw*0.15,bh*0.1);
  cx.fillRect(bx+bw*0.6,by+bh*0.3,bw*0.15,bh*0.1);
  // phase indicator
  if(b.phaseChange>0){
    cx.globalAlpha=b.phaseChange/0.6;
    cx.fillStyle='#fcd34d';cx.fillRect(bx-4,by-4,bw+8,bh+8);
    cx.globalAlpha=1;
  }
  // arms (phase 2+)
  if(b.phase>=2){
    cx.fillStyle=col;
    cx.fillRect(bx-10,by+bh*0.35,12,bh*0.4);
    cx.fillRect(bx+bw-2,by+bh*0.35,12,bh*0.4);
  }
  cx.shadowBlur=0;
  // big HP bar over boss
  const barW=bw+20;
  cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(bx-10,by-22,barW,8);
  cx.fillStyle=baseCol;cx.fillRect(bx-10,by-22,barW*(b.hp/b.maxHp),8);
  cx.strokeStyle='#fff';cx.lineWidth=1;cx.strokeRect(bx-10,by-22,barW,8);
  cx.fillStyle='#fff';cx.font='bold 9px monospace';cx.textAlign='center';
  cx.fillText((b.name||'BOSS').toUpperCase()+' ['+b.phase+'/'+(b.phases||2)+']',bx+bw/2,by-26);cx.textAlign='left';
}

function drawProjectiles(){
  p.projectiles.forEach(pr=>{
    const px=pr.x-camX,py=pr.y-camY;
    if(pr.type==='missile'){
      cx.shadowColor='#f59e0b';cx.shadowBlur=8;
      cx.fillStyle='#f59e0b';cx.beginPath();cx.arc(px,py,pr.r,0,Math.PI*2);cx.fill();
      cx.fillStyle='#fff';cx.beginPath();cx.arc(px-pr.vx*0.005,py,pr.r*0.6,0,Math.PI*2);cx.fill();
    }else if(pr.bossProj){
      cx.shadowColor='#ef4444';cx.shadowBlur=8;
      cx.fillStyle='#ef4444';cx.beginPath();cx.arc(px,py,pr.r,0,Math.PI*2);cx.fill();
    }else{
      cx.shadowColor='#06d6d0';cx.shadowBlur=6;
      cx.fillStyle='#06d6d0';cx.fillRect(px-pr.r,py-2,pr.r*2,4);
    }
    cx.shadowBlur=0;
  });
}

function drawMinimap(){
  const mw=110,mh=65,mx=c.width-mw-8,my=8;
  const r=world.current;if(!r)return;
  const scale=mw/(r.width||1800),vscale=mh/(r.height||600);
  cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(mx-2,my-2,mw+4,mh+4);
  cx.strokeStyle=mapFlash>0?'#06d6d0':'rgba(124,58,237,0.6)';cx.lineWidth=1.5;cx.strokeRect(mx-2,my-2,mw+4,mh+4);
  cx.fillStyle='rgba(124,58,237,0.5)';
  r.platforms.forEach(pl=>{
    const pw=pl.width||pl.w||100,ph=Math.min(pl.height||pl.h||20,8);
    cx.fillRect(mx+pl.x*scale,my+pl.y*vscale,pw*scale,ph*vscale);
  });
  r.enemies.forEach(e=>{if(!e.dead){cx.fillStyle='#ef4444';cx.fillRect(mx+e.x*scale-1,my+e.y*vscale-1,3,3);}});
  r.abilityPickups.forEach(a=>{if(!a.collected){cx.fillStyle='#06d6d0';cx.fillRect(mx+a.x*scale-2,my+a.y*vscale-2,4,4);}});
  r.savePoints.forEach(s=>{cx.fillStyle='#4caf50';cx.fillRect(mx+s.x*scale-2,my+s.y*vscale-2,4,4);});
  r.teleporters.forEach(t=>{cx.fillStyle='#22d3ee';cx.fillRect(mx+t.x*scale-2,my+t.y*vscale-2,4,4);});
  r.doors.forEach(d=>{cx.fillStyle='#fcd34d';cx.fillRect(mx+d.x*scale-1,my+d.y*vscale-1,3,3);});
  if(r.boss&&!r.boss.dead){cx.fillStyle='#ef4444';cx.fillRect(mx+r.boss.x*scale-3,my+r.boss.y*vscale-3,7,7);}
  cx.fillStyle='#4fc3f7';cx.fillRect(mx+p.x*scale-2,my+p.y*vscale-2,5,5);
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

  // Missiles
  if(p.abilities.missile||p.maxMissiles>0){
    cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(10,56,100,16);
    cx.fillStyle='#f59e0b';cx.font='bold 9px monospace';cx.fillText('MISS '+p.missiles+'/'+p.maxMissiles,14,68);
  }

  cx.fillStyle='#ffd700';cx.font='bold 12px monospace';
  cx.textAlign='center';cx.fillText('SCORE '+score,c.width/2,24);cx.textAlign='left';
  cx.fillStyle='rgba(124,58,237,0.85)';cx.font='9px monospace';
  cx.textAlign='center';cx.fillText(((world.current&&world.current.name)||'').toUpperCase(),c.width/2,36);cx.textAlign='left';

  // ability icons row
  const abls=[['DJ','double_jump'],['WJ','wall_jump'],['DSH','dash'],['SHT','shoot'],['MIS','missile']];
  abls.forEach(([label,key],i)=>{
    const ox=10+i*38,oy=36;
    const has=p.abilities[key];
    cx.fillStyle=has?'rgba(6,214,208,0.25)':'rgba(0,0,0,0.4)';
    cx.strokeStyle=has?'#06d6d0':'rgba(100,100,100,0.5)';cx.lineWidth=1;
    cx.fillRect(ox,oy,32,16);cx.strokeRect(ox,oy,32,16);
    cx.fillStyle=has?'#06d6d0':'#444';cx.font='bold 8px monospace';
    cx.fillText(label,ox+3,oy+11);
  });

  // completion %
  const pct=Math.floor(completionPct()*100);
  cx.fillStyle='rgba(252,211,77,0.85)';cx.font='bold 9px monospace';
  cx.textAlign='right';cx.fillText(pct+'% EXPLORED',c.width-130,30);cx.textAlign='left';
}

// ── player draw (kept similar to before, with shoot pose) ──
function drawPlayer(){
  const px=p.x-camX,py=p.y-camY;
  p.dashTrail.forEach(t=>{
    cx.globalAlpha=t.alpha*0.4;cx.fillStyle='#06d6d0';
    cx.fillRect(t.x-camX-p.w/2,t.y-camY-p.h/2,p.w,p.h);
  });
  cx.globalAlpha=1;
  if(p.iFrames>0&&Math.floor(p.iFrames*12)%2===0)return;
  const pc=p.dashing?'#06d6d0':(p.atkT>0?'#ffd700':p.col);
  cx.shadowColor=pc;cx.shadowBlur=6;
  cx.fillStyle=pc;cx.fillRect(px,py+10,p.w,p.h-10);
  cx.fillStyle=pc;cx.fillRect(px+2,py,p.w-4,12);
  cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(px+3,py+3,p.w-6,6);
  const visorGrad=cx.createLinearGradient(px+3,0,px+p.w-3,0);
  visorGrad.addColorStop(0,'rgba(6,214,208,0)');
  visorGrad.addColorStop(0.5,'rgba(6,214,208,0.95)');
  visorGrad.addColorStop(1,'rgba(6,214,208,0)');
  cx.fillStyle=visorGrad;cx.fillRect(px+3,py+3,p.w-6,6);
  cx.fillStyle=pc;cx.fillRect(px-3,py+10,6,8);cx.fillRect(px+p.w-3,py+10,6,8);
  const lp=Math.sin(p.legPhase)*6;
  cx.fillStyle=pc;
  cx.fillRect(px+2,py+p.h-12,8,12+lp);
  cx.fillRect(px+p.w-10,py+p.h-12,8,12-lp);
  if(p.atkT>0&&!p.abilities.dash){
    cx.shadowBlur=15;cx.shadowColor='#ffd700';
    cx.fillStyle='rgba(255,215,0,0.25)';
    const ax=px+(p.facing>0?p.w:-50);
    cx.fillRect(ax,py+8,50,20);
    cx.strokeStyle='#ffd700';cx.lineWidth=3;cx.globalAlpha=p.atkT/0.28;
    cx.beginPath();
    if(p.facing>0){cx.moveTo(px+p.w,py+10);cx.lineTo(px+p.w+40,py+25);}
    else{cx.moveTo(px,py+10);cx.lineTo(px-40,py+25);}
    cx.stroke();cx.globalAlpha=1;
  }
  // gun barrel when shoot ability owned
  if(p.abilities.shoot){
    cx.fillStyle='#222';
    if(p.facing>0)cx.fillRect(px+p.w,py+15,7,4);
    else cx.fillRect(px-7,py+15,7,4);
  }
  if(p.wallSliding){
    cx.fillStyle='rgba(124,58,237,0.6)';
    const wx=p.onWallR?px+p.w:px-4;
    cx.fillRect(wx,py+p.h*0.3,4,p.h*0.5);
  }
  cx.shadowBlur=0;
}

// ── main draw ──
function draw(){
  drawBackground();
  cx.save();cx.translate(-camX,-camY);
  const r=world.current;
  if(r){
    r.platforms.forEach(pl=>drawPlatform(pl));
    (r.breakables||[]).forEach(drawBreakable);
    (r.doors||[]).forEach(drawDoor);
    (r.teleporters||[]).forEach(drawTeleporter);
    r.hazards.forEach(h=>drawHazard(h));
    r.savePoints.forEach(s=>drawSavePoint(s));
    r.abilityPickups.forEach(a=>drawAbilityPickup(a));
    r.collectibles.forEach(drawCollectible);
    r.enemies.forEach(e=>drawEnemy(e));
    if(r.boss)drawBoss(r.boss);
    parts.forEach(pt=>{
      cx.globalAlpha=clamp(pt.life,0,1);cx.fillStyle=pt.col;
      cx.fillRect(pt.x-pt.size/2,pt.y-pt.size/2,pt.size,pt.size);
    });
    cx.globalAlpha=1;
    drawProjectiles();
    drawPlayer();
  }
  cx.restore();
  drawHUD();drawMinimap();

  if(gameState==='paused'||gameState==='inventory'||gameState==='worldmap'||gameState==='teleport'){
    cx.fillStyle='rgba(0,0,0,0.4)';cx.fillRect(0,0,c.width,c.height);
  }

  if(transition){
    cx.fillStyle='rgba(0,0,0,'+clamp(transition.alpha,0,1)+')';
    cx.fillRect(0,0,c.width,c.height);
    if(transition.phase==='in'&&world.rooms[transition.toRoomId]){
      cx.fillStyle='rgba(255,255,255,'+clamp(transition.alpha*0.6,0,0.6)+')';
      cx.font='bold 16px monospace';cx.textAlign='center';
      cx.fillText(world.current.name.toUpperCase(),c.width/2,c.height/2);cx.textAlign='left';
    }
  }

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

resize();
let lastT=performance.now();
function loop(ts){const dt=Math.min((ts-lastT)/1000,0.05);lastT=ts;update(dt);draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

// ── normalization / defaults (compile-time TS only; doesn't affect runtime template) ──
function normalizeConfig(raw: Record<string, unknown>): Record<string, unknown> {
  const cfg = { ...raw };
  if (!cfg.rooms && cfg.startRoom) {
    const sr = cfg.startRoom as Record<string, unknown>;
    cfg.rooms = [{ id: "start", ...sr }];
    cfg.startRoomId = cfg.startRoomId ?? "start";
    cfg.endRoomId = cfg.endRoomId ?? "start";
  }
  if (!Array.isArray(cfg.rooms)) cfg.rooms = [];
  const rooms = cfg.rooms as Record<string, unknown>[];
  if (!cfg.startRoomId && rooms[0]) cfg.startRoomId = rooms[0].id;
  if (!cfg.endRoomId && rooms.length) cfg.endRoomId = rooms[rooms.length - 1].id;
  if (!cfg.endings) {
    cfg.endings = {
      good: "Against all odds, you uncovered every secret this world had buried. The ruins remember you not as an intruder, but as a witness — and that is enough to begin again.",
      neutral: "You escaped, scarred but alive. Whether what you left behind was salvation or epitaph, only time will tell.",
      bad: "You fled before the truth could be known. The world closes its mouth around its secrets, and history forgets your name.",
    };
  }
  if (!cfg.colors) {
    cfg.colors = { background: "#0d0d2b", platform: "#2d1a6e", player: "#4fc3f7", enemy: "#ef5350", accent: "#7c3aed" };
  }
  if (!cfg.physicsConfig) cfg.physicsConfig = { gravity: 620, friction: 0.88 };
  if (!cfg.playerConfig) {
    cfg.playerConfig = { speed: 210, jumpForce: 440, health: 100, color: "#4fc3f7", startAbilities: [] };
  }
  return cfg;
}

function defaultConfig(): Record<string, unknown> {
  return {
    playerConfig: { speed: 210, jumpForce: 440, health: 100, color: "#4fc3f7", startAbilities: [] },
    startRoomId: "r1",
    endRoomId: "r3",
    endings: {
      good: "Against all odds, you uncovered every secret this world had buried. The ruins remember you not as an intruder, but as a witness — and that is enough to begin again.",
      neutral: "You escaped, scarred but alive. Whether what you left behind was salvation or epitaph, only time will tell.",
      bad: "You fled before the truth could be known. The world closes its mouth around its secrets, and history forgets your name.",
    },
    rooms: [
      {
        id: "r1",
        name: "The Breach",
        biome: "ruins",
        width: 1800,
        height: 600,
        bgColors: ["#0d0d2b", "#1a0a3a", "#0a1a2b"],
        platforms: [
          { x: 0, y: 550, width: 1800, height: 50 },
          { x: 180, y: 430, width: 130, height: 18 },
          { x: 380, y: 370, width: 140, height: 18 },
          { x: 580, y: 460, width: 80, height: 18 },
          { x: 720, y: 330, width: 160, height: 18 },
          { x: 960, y: 390, width: 120, height: 18 },
          { x: 1130, y: 310, width: 150, height: 18 },
          { x: 1340, y: 430, width: 120, height: 18 },
          { x: 1530, y: 350, width: 160, height: 18 },
        ],
        enemies: [
          { x: 430, y: 342, type: "patrol", hp: 30, color: "#ef5350" },
          { x: 900, y: 300, type: "flying", hp: 20, color: "#ab47bc" },
          { x: 1200, y: 282, type: "patrol", hp: 30, color: "#ef5350" },
        ],
        abilityPickups: [{ x: 210, y: 400, type: "double_jump" }],
        hazards: [{ x: 560, y: 538, w: 70, h: 12, type: "spikes" }],
        savePoints: [{ x: 100, y: 522 }],
        collectibles: [
          { x: 400, y: 345, type: "coin" },
          { x: 740, y: 305, type: "health_tank" },
          { x: 1380, y: 405, type: "map_piece" },
        ],
        breakables: [{ x: 1700, y: 510, w: 40, h: 40, brokenBy: "dash" }],
        doors: [{ x: 1750, y: 500, w: 24, h: 50, toRoom: "r2", toX: 80, toY: 460 }],
        teleporters: [{ x: 150, y: 550, id: 1 }],
      },
      {
        id: "r2",
        name: "Sunken Corridor",
        biome: "swamp",
        width: 1800,
        height: 600,
        bgColors: ["#0a1a14", "#1a3322", "#0a221c"],
        platforms: [
          { x: 0, y: 550, width: 1800, height: 50 },
          { x: 200, y: 440, width: 120, height: 18 },
          { x: 420, y: 380, width: 140, height: 18 },
          { x: 660, y: 320, width: 150, height: 18 },
          { x: 900, y: 280, width: 140, height: 18 },
          { x: 1140, y: 350, width: 160, height: 18 },
          { x: 1400, y: 430, width: 130, height: 18 },
        ],
        enemies: [
          { x: 500, y: 352, type: "patrol", hp: 40, color: "#10b981" },
          { x: 800, y: 240, type: "flying", hp: 28, color: "#34d399" },
          { x: 1450, y: 402, type: "patrol", hp: 40, color: "#10b981" },
        ],
        abilityPickups: [{ x: 940, y: 240, type: "shoot" }],
        hazards: [
          { x: 320, y: 538, w: 80, h: 12, type: "spikes" },
          { x: 1240, y: 538, w: 60, h: 12, type: "spikes" },
        ],
        savePoints: [{ x: 1750, y: 522 }],
        collectibles: [
          { x: 660, y: 290, type: "missile_expansion" },
          { x: 1170, y: 320, type: "lore", text: "The first wardens descended here, believing the gate could be shut. None returned." },
        ],
        breakables: [{ x: 1600, y: 510, w: 40, h: 40, brokenBy: "missile" }],
        doors: [
          { x: 20, y: 500, w: 24, h: 50, toRoom: "r1", toX: 1700, toY: 460 },
          { x: 1750, y: 500, w: 24, h: 50, toRoom: "r3", toX: 80, toY: 460 },
        ],
        teleporters: [],
      },
      {
        id: "r3",
        name: "The Heart",
        biome: "cathedral",
        width: 1800,
        height: 600,
        bgColors: ["#1a0a0a", "#3a0a1a", "#1a0a22"],
        platforms: [
          { x: 0, y: 550, width: 1800, height: 50 },
          { x: 200, y: 430, width: 200, height: 18 },
          { x: 600, y: 380, width: 200, height: 18 },
          { x: 1000, y: 380, width: 200, height: 18 },
          { x: 1400, y: 430, width: 200, height: 18 },
        ],
        enemies: [{ x: 350, y: 402, type: "flying", hp: 35, color: "#f43f5e" }],
        abilityPickups: [],
        hazards: [{ x: 500, y: 538, w: 100, h: 12, type: "spikes" }],
        savePoints: [{ x: 100, y: 522 }],
        collectibles: [{ x: 900, y: 350, type: "coin" }],
        breakables: [],
        doors: [{ x: 20, y: 500, w: 24, h: 50, toRoom: "r2", toX: 1700, toY: 460 }],
        teleporters: [{ x: 1700, y: 550, id: 2 }],
        boss: {
          x: 880, y: 460, w: 80, h: 90, hp: 320, color: "#dc2626",
          name: "The Forsaken Heart", phases: 3, grantsAbility: "missile",
        },
      },
    ],
    colors: { background: "#0d0d2b", platform: "#2d1a6e", player: "#4fc3f7", enemy: "#ef5350", accent: "#7c3aed" },
  };
}
