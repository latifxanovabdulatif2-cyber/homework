 
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 48;
const COLS = 15;
const ROWS = 11;

let map = [];
let player;
let enemies = [];
let bombs = [];
let explosions = [];

let score = 0;
let lives = 3;
let level = 1;

let running = false;
let paused = false;
let gameOverState = false;
let lastTime = 0;
let moveTimer = 0;
let enemyTimer = 0;

const keys = {};

const screen = document.getElementById("screen");
const startButton = document.getElementById("startButton");

function stats() {
  document.getElementById("lives").textContent = lives;
  document.getElementById("score").textContent = score;
  document.getElementById("level").textContent = level;
  document.getElementById("robots").textContent = enemies.length;
}

function createMap() {
  map = [];

  for (let y = 0; y < ROWS; y++) {
    map[y] = [];

    for (let x = 0; x < COLS; x++) {
      if (
        x === 0 || y === 0 ||
        x === COLS - 1 || y === ROWS - 1 ||
        (x % 2 === 0 && y % 2 === 0)
      ) {
        map[y][x] = 1;
      } else {
        map[y][x] = 0;
      }
    }
  }

  const safeZones = [
    [1,1], [2,1], [1,2],
    [13,9], [12,9], [13,8],
    [13,1], [12,1], [13,2],
    [7,9], [6,9], [7,8],
    [11,5], [10,5], [11,4]
  ];

  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (map[y][x] === 0) {
        const safe = safeZones.some(
          p => p[0] === x && p[1] === y
        );

        if (!safe && Math.random() < 0.48) {
          map[y][x] = 2;
        }
      }
    }
  }
}

function free(x, y) {
  if (x < 1 || y < 1 || x >= COLS-1 || y >= ROWS-1) {
    return false;
  }

  if (map[y][x] !== 0) return false;

  if (bombs.some(b => b.x === x && b.y === y)) return false;

  if (explosions.some(e =>
    e.cells.some(c => c.x === x && c.y === y)
  )) return false;

  return true;
}

function startLevel() {
  createMap();

  player = {
    x: 1,
    y: 1,
    invulnerable: 0
  };

  bombs = [];
  explosions = [];

  const positions = [
    [13,9], [13,1], [7,9], [11,5], [3,9]
  ];

  enemies = [];

  const count = Math.min(2 + level, positions.length);

  for (let i = 0; i < count; i++) {
    enemies.push({
      x: positions[i][0],
      y: positions[i][1],
      color: ["#ff3864","#ff9d35","#bd58ff","#ffdc45","#ed4b4b"][i]
    });
  }

  stats();
}

function drawFloor(x,y) {
  const px = x*TILE;
  const py = y*TILE;

  ctx.fillStyle = (x+y)%2 ? "#1b3839" : "#213f3e";
  ctx.fillRect(px,py,TILE,TILE);

  ctx.strokeStyle = "#365452";
  ctx.strokeRect(px,py,TILE,TILE);

  ctx.fillStyle = "#ffffff12";
  ctx.fillRect(px+5,py+5,2,2);
}

function drawWall(x,y) {
  const px=x*TILE, py=y*TILE;

  ctx.fillStyle="#111d2a";
  ctx.fillRect(px,py,TILE,TILE);

  ctx.fillStyle="#304d65";
  ctx.fillRect(px+3,py+3,42,42);

  ctx.fillStyle="#64849c";
  ctx.fillRect(px+4,py+4,40,9);

  ctx.fillStyle="#294156";
  ctx.fillRect(px+4,py+14,40,25);

  ctx.fillStyle="#172b3e";
  ctx.fillRect(px+4,py+39,40,5);

  ctx.strokeStyle="#0a1621";
  ctx.lineWidth=2;
  ctx.strokeRect(px+3,py+3,42,42);
}

function drawBrick(x,y) {
  const px=x*TILE, py=y*TILE;

  ctx.fillStyle="#542718";
  ctx.fillRect(px,py,TILE,TILE);

  ctx.fillStyle="#a34c2a";
  ctx.fillRect(px+3,py+3,42,42);

  ctx.fillStyle="#d17843";
  ctx.fillRect(px+4,py+4,40,9);

  ctx.fillStyle="#8c3f24";
  ctx.fillRect(px+4,py+15,40,24);

  ctx.fillStyle="#57291b";
  ctx.fillRect(px+4,py+39,40,5);

  ctx.fillStyle="#e69b60";
  ctx.fillRect(px+6,py+6,13,3);

  ctx.strokeStyle="#482015";
  ctx.lineWidth=2;
  ctx.strokeRect(px+3,py+3,42,42);
}

function drawCharacter(x,y,color,isPlayer=false) {
  const px=x*TILE, py=y*TILE;

  ctx.save();

  ctx.fillStyle="#00000088";
  ctx.beginPath();
  ctx.ellipse(px+24,py+42,17,5,0,0,Math.PI*2);
  ctx.fill();

  ctx.shadowBlur=14;
  ctx.shadowColor=color;

  ctx.fillStyle=color;
  ctx.fillRect(px+8,py+15,32,22);

  ctx.fillStyle="#d7eaf5";
  ctx.fillRect(px+11,py+4,26,19);

  ctx.shadowBlur=0;

  ctx.fillStyle="#122335";
  ctx.fillRect(px+13,py+10,22,8);

  ctx.fillStyle=isPlayer?"#37eeff":"#ff4242";
  ctx.fillRect(px+16,py+12,5,4);
  ctx.fillRect(px+27,py+12,5,4);

  ctx.fillStyle="#17202d";
  ctx.fillRect(px+12,py+35,9,8);
  ctx.fillRect(px+28,py+35,9,8);

  if(isPlayer) {
    ctx.fillStyle="#fff";
    ctx.font="bold 9px Arial";
    ctx.fillText("YOU",px+13,py);
  }

  ctx.restore();
}

function drawBombs() {
  for(const b of bombs) {
    const px=b.x*TILE, py=b.y*TILE;

    ctx.save();
    ctx.shadowBlur=15;
    ctx.shadowColor="#ff6500";

    ctx.fillStyle="#080c13";
    ctx.beginPath();
    ctx.arc(px+24,py+27,16,0,Math.PI*2);
    ctx.fill();

    ctx.shadowBlur=0;
    ctx.fillStyle="#728493";
    ctx.beginPath();
    ctx.arc(px+18,py+20,5,0,Math.PI*2);
    ctx.fill();

    ctx.strokeStyle="#ff9e31";
    ctx.lineWidth=4;
    ctx.beginPath();
    ctx.moveTo(px+24,py+12);
    ctx.lineTo(px+30,py+4);
    ctx.stroke();

    ctx.fillStyle="#fff4a0";
    ctx.beginPath();
    ctx.arc(px+31,py+3,4,0,Math.PI*2);
    ctx.fill();

    ctx.restore();
  }
}

function drawExplosions() {
  for(const e of explosions) {
    for(const c of e.cells) {
      const px=c.x*TILE, py=c.y*TILE;

      ctx.save();
      ctx.globalAlpha=Math.min(1,e.timer*3);

      ctx.shadowBlur=25;
      ctx.shadowColor="#ff5a00";

      ctx.fillStyle="#ff4b00";
      ctx.fillRect(px+3,py+3,42,42);

      ctx.fillStyle="#ffb12e";
      ctx.fillRect(px+9,py+9,30,30);

      ctx.fillStyle="#fff2a0";
      ctx.fillRect(px+17,py+17,14,14);

      ctx.restore();
    }
  }
}

function drawGame() {
  ctx.clearRect(0,0,canvas.width,canvas.height);

  for(let y=0;y<ROWS;y++) {
    for(let x=0;x<COLS;x++) {
      drawFloor(x,y);

      if(map[y][x]===1) drawWall(x,y);
      if(map[y][x]===2) drawBrick(x,y);
    }
  }

  drawBombs();
  drawExplosions();

  enemies.forEach(e=>drawCharacter(e.x,e.y,e.color));

  if(player) {
    if(player.invulnerable<=0 || Math.floor(Date.now()/100)%2===0) {
      drawCharacter(player.x,player.y,"#35eaff",true);
    }
  }

  const shade=ctx.createRadialGradient(360,264,90,360,264,470);
  shade.addColorStop(0,"transparent");
  shade.addColorStop(1,"#00000055");

  ctx.fillStyle=shade;
  ctx.fillRect(0,0,720,528);
}

function movePlayer(dx,dy) {
  if(!running || paused || !player) return;

  const nx=player.x+dx;
  const ny=player.y+dy;

  if(!free(nx,ny)) return;

  player.x=nx;
  player.y=ny;

  checkDamage();
}

function placeBomb() {
  if(!running || paused || !player) return;

  if(bombs.some(b=>b.x===player.x && b.y===player.y)) return;

  if(bombs.length>=3) return;

  bombs.push({
    x:player.x,
    y:player.y,
    timer:2,
    range:2
  });
}

function explode(bomb) {
  if(!bombs.includes(bomb)) return;

  bombs=bombs.filter(b=>b!==bomb);

  const cells=[{x:bomb.x,y:bomb.y}];
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];

  for(const [dx,dy] of dirs) {
    for(let i=1;i<=bomb.range;i++) {
      const x=bomb.x+dx*i;
      const y=bomb.y+dy*i;

      if(map[y][x]===1) break;

      cells.push({x,y});

      if(map[y][x]===2) {
        map[y][x]=0;
        score+=10;
        break;
      }
    }
  }

  const chained=bombs.filter(b=>
    cells.some(c=>c.x===b.x && c.y===b.y)
  );

  explosions.push({cells,timer:0.55});

  for(const e of enemies) {
    if(cells.some(c=>c.x===e.x && c.y===e.y)) {
      e.dead=true;
      score+=100;
    }
  }

  enemies=enemies.filter(e=>!e.dead);

  for(const b of chained) {
    b.timer=0;
  }

  checkDamage();
  stats();
}

function checkDamage() {
  if(!player || player.invulnerable>0) return;

  const hit=explosions.some(e=>
    e.cells.some(c=>c.x===player.x && c.y===player.y)
  );

  const robot=enemies.some(e=>
    e.x===player.x && e.y===player.y
  );

  if(hit || robot) {
    lives--;
    player.x=1;
    player.y=1;
    player.invulnerable=1.8;

    stats();

    if(lives<=0) endGame("O'YIN TUGADI","BALL: "+score);
  }
}

function moveEnemies() {
  for(const e of enemies) {
    const dx=player.x-e.x;
    const dy=player.y-e.y;

    let dirs=[];

    if(Math.abs(dx)>Math.abs(dy)) {
      dirs=[[Math.sign(dx),0],[0,Math.sign(dy)]];
    } else {
      dirs=[[0,Math.sign(dy)],[Math.sign(dx),0]];
    }

    if(Math.random()<0.3) dirs.reverse();

    for(const [mx,my] of dirs) {
      if(mx===0 && my===0) continue;

      const nx=e.x+mx;
      const ny=e.y+my;

      if(
        free(nx,ny) &&
        !enemies.some(o=>o!==e && o.x===nx && o.y===ny)
      ) {
        e.x=nx;
        e.y=ny;
        break;
      }
    }
  }

  checkDamage();
}

function endGame(title,description) {
  running=false;
  paused=false;
  gameOverState=true;

  document.getElementById("screenTitle").textContent=title;
  document.getElementById("screenText").textContent=description;
  startButton.textContent="QAYTA O'YNASH ↻";

  screen.style.display="flex";
}

function nextLevel() {
  level++;

  if(level>10) {
    endGame("G'ALABA! 🏆","SIZ 10 BOSQICHNI TUGATDINGIZ!");
    return;
  }

  startLevel();
}

function newGame() {
  score=0;
  lives=3;
  level=1;
  paused=false;
  gameOverState=false;

  Object.keys(keys).forEach(k=>delete keys[k]);

  startLevel();

  running=true;
  screen.style.display="none";
  lastTime=0;
  moveTimer=0;
  enemyTimer=0;

  requestAnimationFrame(loop);
}

function loop(time) {
  if(!running) return;

  if(!lastTime) lastTime=time;

  const dt=Math.min((time-lastTime)/1000,0.05);
  lastTime=time;

  if(!paused) {
    moveTimer+=dt;
    enemyTimer+=dt;

    if(player.invulnerable>0) {
      player.invulnerable=Math.max(0,player.invulnerable-dt);
    }

    // Bombalar
    for(const b of [...bombs]) {
      b.timer-=dt;
      if(b.timer<=0) explode(b);
    }

    // Portlashlar
    for(const e of explosions) e.timer-=dt;
    explosions=explosions.filter(e=>e.timer>0);

    // Boshqaruv
    if(moveTimer>=0.13) {
      let dx=0,dy=0;

      if(keys.ArrowUp || keys.w) dy=-1;
      else if(keys.ArrowDown || keys.s) dy=1;
      else if(keys.ArrowLeft || keys.a) dx=-1;
      else if(keys.ArrowRight || keys.d) dx=1;

      if(dx!==0 || dy!==0) movePlayer(dx,dy);

      moveTimer=0;
    }

    // Robotlar
    if(enemyTimer>=Math.max(0.3,0.85-level*0.04)) {
      moveEnemies();
      enemyTimer=0;
    }

    if(enemies.length===0 && running) {
      nextLevel();
    }

    stats();
  }

  drawGame();

  requestAnimationFrame(loop);
}

// Klaviatura
window.addEventListener("keydown",e=>{
  const k=e.key.length===1 ? e.key.toLowerCase() : e.key;

  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) {
    e.preventDefault();
  }

  if(e.key===" " && !e.repeat) {
    placeBomb();
    return;
  }

  if(k==="Escape" && running) {
    togglePause();
    return;
  }

  keys[k]=true;
});

window.addEventListener("keyup",e=>{
  const k=e.key.length===1 ? e.key.toLowerCase() : e.key;
  keys[k]=false;
});

function togglePause() {
  if(!running) return;

  paused=!paused;

  if(paused) {
    document.getElementById("screenTitle").textContent="PAUZA";
    document.getElementById("screenText").textContent="O'YIN TO'XTATILDI";
    startButton.textContent="DAVOM ETISH ▶";
    screen.style.display="flex";
  } else {
    screen.style.display="none";
  }
}

startButton.addEventListener("click",()=>{
  if(paused) {
    paused=false;
    screen.style.display="none";
  } else {
    newGame();
  }
});

document.getElementById("pauseButton").addEventListener("click",togglePause);

// Telefon boshqaruvi
const directionMap={
  up:"ArrowUp",
  down:"ArrowDown",
  left:"ArrowLeft",
  right:"ArrowRight"
};

document.querySelectorAll("[data-dir]").forEach(btn=>{
  const key=directionMap[btn.dataset.dir];

  btn.addEventListener("pointerdown",e=>{
    e.preventDefault();
    keys[key]=true;
  });

  ["pointerup","pointerleave","pointercancel"].forEach(event=>{
    btn.addEventListener(event,()=>{
      keys[key]=false;
    });
  });
});

document.getElementById("mobileBomb").addEventListener("pointerdown",e=>{
  e.preventDefault();
  placeBomb();
});

// Boshlang‘ich ekran
createMap();
player={x:1,y:1,invulnerable:0};
drawGame();
stats();
 