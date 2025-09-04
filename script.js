(function(){
	'use strict';

	// DOM
	const canvas = document.getElementById('board');
	const ctx = canvas.getContext('2d');
	const scoreEl = document.getElementById('score');
	const bestEl = document.getElementById('best');
	const levelEl = document.getElementById('level');
	const overlay = document.getElementById('overlay');
	const overlayTitle = document.getElementById('overlay-title');
	const overlaySub = document.getElementById('overlay-sub');
	const btnStart = document.getElementById('btnStart');
	const btnPause = document.getElementById('btnPause');
	const btnRestart = document.getElementById('btnRestart');
	const speedSel = document.getElementById('speed');
	const btnUp = document.getElementById('btnUp');
	const btnDown = document.getElementById('btnDown');
	const btnLeft = document.getElementById('btnLeft');
	const btnRight = document.getElementById('btnRight');

	// 单元格与网格
	const gridSize = 20; // 每格像素
	const cols = Math.floor(canvas.width / gridSize);
	const rows = Math.floor(canvas.height / gridSize);

	// 游戏状态
	let snake = [];
	let direction = {x:1, y:0};
	let nextDirection = {x:1, y:0};
	let food = {x:10, y:10};
	let score = 0;
	let best = Number(localStorage.getItem('neon_snake_best')||0);
	let level = 1;
	let running = false;
	let paused = false;
	let timer = null;
	let tickMs = Number(speedSel.value);
	let showEntities = false; // 开始前隐藏蛇与食物

	// 可选：蛇头图片
	const headImg = new Image();
	let useHeadImage = false; // 默认关闭图片头
	headImg.src = 'snake-head.png';
	headImg.onload = ()=>{};

	bestEl.textContent = String(best);

	function resetGame(){
		const cx = Math.floor(cols/2);
		const cy = Math.floor(rows/2);
		snake = [
			{x:cx, y:cy},
			{x:cx-1, y:cy},
			{x:cx-2, y:cy}
		];
		direction = {x:1, y:0};
		nextDirection = {x:1, y:0};
		score = 0; level = 1; tickMs = Number(speedSel.value);
		scoreEl.textContent = '0';
		levelEl.textContent = '1';
		spawnFood();
		showEntities = false;
		drawScene();
	}

	function startGame(){
		if(running){return}
		resetGame();
		running = true;
		paused = false;
		showEntities = true;
		setOverlay(false);
		runLoop();
	}

	function setOverlay(show, title='', sub=''){
		if(show){
			overlayTitle.textContent = title;
			overlaySub.textContent = sub;
			overlay.classList.remove('hidden');
		}else{
			overlay.classList.add('hidden');
		}
	}

	function pauseGame(){
		if(!running) return;
		paused = !paused;
		if(paused){
			clearInterval(timer); timer=null;
			btnPause.textContent = '继续';
			setOverlay(true, '已暂停', '按空格或点击继续');
		}else{
			btnPause.textContent = '暂停';
			setOverlay(false);
			runLoop();
		}
	}

	function gameOver(){
		running = false; paused = false;
		clearInterval(timer); timer=null;
		btnPause.textContent = '暂停';
		best = Math.max(best, score);
		localStorage.setItem('neon_snake_best', String(best));
		bestEl.textContent = String(best);
		setOverlay(true, 'Game Over', '按空格或点击重新开始');
	}

	function runLoop(){
		clearInterval(timer);
		timer = setInterval(step, tickMs);
	}

	function spawnFood(){
		while(true){
			food = {x:randInt(0, cols-1), y:randInt(0, rows-1)};
			if(!snake.some(p=>p.x===food.x && p.y===food.y)) break;
		}
	}

	function step(){
		direction = nextDirection;
		const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
		if(head.x<0 || head.x>=cols || head.y<0 || head.y>=rows){ return gameOver(); }
		if(snake.some((s,i)=> i>0 && s.x===head.x && s.y===head.y)){ return gameOver(); }
		snake.unshift(head);
		if(head.x===food.x && head.y===food.y){
			score += 10; scoreEl.textContent = String(score);
			if(score % 50 === 0){
				level += 1; levelEl.textContent = String(level);
				// 更慢的提速：更小的减少量和更高的最小值
				tickMs = Math.max(90, tickMs - 4);
				runLoop();
			}
			spawnFood();
		}else{
			snake.pop();
		}
		drawScene();
	}

	function drawScene(){
		ctx.fillStyle = '#111';
		ctx.fillRect(0,0,canvas.width,canvas.height);
		ctx.strokeStyle = 'rgba(255,255,255,0.04)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for(let x=gridSize; x<canvas.width; x+=gridSize){ ctx.moveTo(x+0.5,0); ctx.lineTo(x+0.5,canvas.height); }
		for(let y=gridSize; y<canvas.height; y+=gridSize){ ctx.moveTo(0,y+0.5); ctx.lineTo(canvas.width,y+0.5); }
		ctx.stroke();
		if(!showEntities){ return; }
		drawCell(food.x, food.y, '#e05a5a');
		snake.forEach((p,i)=>{ if(i===0){ drawHead(p, direction); } else { drawCell(p.x, p.y, '#5fbf5f'); } });
	}

	function drawCell(x,y,color){
		const px = x*gridSize; const py = y*gridSize;
		ctx.fillStyle = color;
		ctx.fillRect(px+1, py+1, gridSize-2, gridSize-2);
	}

	function drawHead(p, dir){
		const px = p.x*gridSize; const py = p.y*gridSize;
		if(useHeadImage && headImg.complete){
			ctx.save();
			ctx.translate(px + gridSize/2, py + gridSize/2);
			let rot = 0;
			if(dir.x===1) rot = 0; else if(dir.x===-1) rot = Math.PI; else if(dir.y===-1) rot = -Math.PI/2; else if(dir.y===1) rot = Math.PI/2;
			ctx.rotate(rot);
			ctx.drawImage(headImg, -gridSize/2, -gridSize/2, gridSize, gridSize);
			ctx.restore();
			return;
		}
		ctx.fillStyle = '#6fdc6f';
		ctx.fillRect(px+1, py+1, gridSize-2, gridSize-2);
		ctx.fillStyle = '#111';
		const eye = Math.max(2, Math.floor(gridSize/6));
		if(dir.x===1){ ctx.fillRect(px+gridSize-1-eye-2, py+3, eye, eye); ctx.fillRect(px+gridSize-1-eye-2, py+gridSize-3-eye, eye, eye); }
		else if(dir.x===-1){ ctx.fillRect(px+3, py+3, eye, eye); ctx.fillRect(px+3, py+gridSize-3-eye, eye, eye); }
		else if(dir.y===-1){ ctx.fillRect(px+3, py+3, eye, eye); ctx.fillRect(px+gridSize-3-eye, py+3, eye, eye); }
		else{ ctx.fillRect(px+3, py+gridSize-3-eye, eye, eye); ctx.fillRect(px+gridSize-3-eye, py+gridSize-3-eye, eye, eye); }
	}

	function randInt(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

	// 键盘
	window.addEventListener('keydown', (e)=>{
		const k = e.key.toLowerCase();
		if(k===' '){ if(!running){ startGame(); } else { pauseGame(); } return; }
		if(['arrowup','w'].includes(k) && direction.y!==1){ nextDirection={x:0,y:-1}; }
		else if(['arrowdown','s'].includes(k) && direction.y!==-1){ nextDirection={x:0,y:1}; }
		else if(['arrowleft','a'].includes(k) && direction.x!==1){ nextDirection={x:-1,y:0}; }
		else if(['arrowright','d'].includes(k) && direction.x!==-1){ nextDirection={x:1,y:0}; }
	});

	// 触摸
	let touchStart=null;
	canvas.addEventListener('touchstart', (e)=>{ const t = e.touches[0]; touchStart = {x:t.clientX, y:t.clientY}; });
	canvas.addEventListener('touchmove', (e)=>{ e.preventDefault(); }, {passive:false});
	canvas.addEventListener('touchend', (e)=>{
		if(!touchStart) return; const t = e.changedTouches[0]; const dx=t.clientX-touchStart.x; const dy=t.clientY-touchStart.y;
		if(Math.abs(dx)+Math.abs(dy)<12){ if(!running){ startGame(); } else { pauseGame(); } return; }
		if(Math.abs(dx)>Math.abs(dy)){ if(dx>0 && direction.x!==-1) nextDirection={x:1,y:0}; else if(dx<0 && direction.x!==1) nextDirection={x:-1,y:0}; }
		else{ if(dy>0 && direction.y!==-1) nextDirection={x:0,y:1}; else if(dy<0 && direction.y!==1) nextDirection={x:0,y:-1}; }
		touchStart=null;
	});

	// D-Pad
	function bindBtn(el, cb){ if(el) el.addEventListener('click', cb); }
	bindBtn(btnUp, ()=>{ if(direction.y!==1) nextDirection={x:0,y:-1}; });
	bindBtn(btnDown, ()=>{ if(direction.y!==-1) nextDirection={x:0,y:1}; });
	bindBtn(btnLeft, ()=>{ if(direction.x!==1) nextDirection={x:-1,y:0}; });
	bindBtn(btnRight, ()=>{ if(direction.x!==-1) nextDirection={x:1,y:0}; });

	// 其他按钮
	btnStart.addEventListener('click', ()=> startGame());
	btnPause.addEventListener('click', ()=> pauseGame());
	btnRestart.addEventListener('click', ()=>{ resetGame(); running=true; paused=false; showEntities=true; setOverlay(false); runLoop(); });
	speedSel.addEventListener('change', ()=>{ tickMs = Number(speedSel.value); if(running && !paused){ runLoop(); } });

	// 初始
	resetGame();
	setOverlay(true, '准备开始', '按空格键或点击按钮开始游戏');
})(); 