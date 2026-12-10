import { useEffect, useRef } from 'react';
import { useGameLoop } from '../game/useGameLoop';

const W = 800;
const H = 500;
const PLAYER_R = 14;
const COIN_R = 8;
const ENEMY_R = 16;
const SPEED = 340;

type Vec = { x: number; y: number };
type Enemy = { pos: Vec; vel: Vec };
type Phase = 'playing' | 'over';

type World = {
  player: Vec;
  coins: Vec[];
  enemies: Enemy[];
  score: number;
  lives: number;
  invuln: number;   // seconds of mercy invulnerability remaining
  phase: Phase;
  keys: Set<string>;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function spawnAway(from: Vec, minDist = 120): Vec {
  for (let i = 0; i < 50; i++) {
    const p = {
      x: COIN_R + Math.random() * (W - COIN_R * 2),
      y: COIN_R + Math.random() * (H - COIN_R * 2),
    };
    if (Math.hypot(p.x - from.x, p.y - from.y) > minDist) return p;
  }
  return { x: W / 2, y: H / 2 };
}

function randomEnemy(from: Vec): Enemy {
  const a = Math.random() * Math.PI * 2;
  return { pos: spawnAway(from, 160), vel: { x: Math.cos(a) * 140, y: Math.sin(a) * 140 } };
}

function createWorld(): World {
  const player = { x: W / 2, y: H / 2 };
  return {
    player,
    coins: [spawnAway(player)],
    enemies: Array.from({ length: 3 }, () => randomEnemy(player)),
    score: 0,
    lives: 3,
    invuln: 0,
    phase: 'playing',
    keys: new Set(),
  };
}

function update(w: World, dt: number) {
  if (w.phase === 'over') return;

  // --- Movement (diagonals normalised so they aren't faster) ---
  const k = w.keys;
  const has = (...names: string[]) => names.some(n => k.has(n));
  let dx = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0);
  let dy = (has('arrowdown', 's') ? 1 : 0) - (has('arrowup', 'w') ? 1 : 0);
  if (dx || dy) {
    const m = Math.hypot(dx, dy);
    dx /= m;
    dy /= m;
  }
  w.player.x = clamp(w.player.x + dx * SPEED * dt, PLAYER_R, W - PLAYER_R);
  w.player.y = clamp(w.player.y + dy * SPEED * dt, PLAYER_R, H - PLAYER_R);

  if (w.invuln > 0) w.invuln -= dt;

  // --- Coins ---
  w.coins.forEach((c, i) => {
    if (Math.hypot(c.x - w.player.x, c.y - w.player.y) < COIN_R + PLAYER_R) {
      w.score += 1;
      w.coins[i] = spawnAway(w.player);
      if (w.score % 5 === 0) w.enemies.push(randomEnemy(w.player)); // difficulty ramp
    }
  });

  // --- Enemies: bounce off walls, hurt on contact ---
  for (const e of w.enemies) {
    e.pos.x += e.vel.x * dt;
    e.pos.y += e.vel.y * dt;

    if (e.pos.x < ENEMY_R)          { e.pos.x = ENEMY_R;          e.vel.x =  Math.abs(e.vel.x); }
    if (e.pos.x > W - ENEMY_R)      { e.pos.x = W - ENEMY_R;      e.vel.x = -Math.abs(e.vel.x); }
    if (e.pos.y < ENEMY_R)          { e.pos.y = ENEMY_R;          e.vel.y =  Math.abs(e.vel.y); }
    if (e.pos.y > H - ENEMY_R)      { e.pos.y = H - ENEMY_R;      e.vel.y = -Math.abs(e.vel.y); }

    if (w.invuln <= 0 && Math.hypot(e.pos.x - w.player.x, e.pos.y - w.player.y) < ENEMY_R + PLAYER_R) {
      w.lives -= 1;
      w.invuln = 1.5;
      if (w.lives <= 0) { w.lives = 0; w.phase = 'over'; }
    }
  }
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const FONT = 'ui-sans-serif, system-ui, sans-serif';

function draw(ctx: CanvasRenderingContext2D, w: World) {
  ctx.fillStyle = '#12121c';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ffd54a';
  for (const c of w.coins) circle(ctx, c.x, c.y, COIN_R);

  ctx.fillStyle = '#e8453c';
  for (const e of w.enemies) circle(ctx, e.pos.x, e.pos.y, ENEMY_R);

  const flicker = w.invuln > 0 && Math.floor(w.invuln * 10) % 2 === 0;
  if (!flicker) {
    ctx.fillStyle = '#4fc3f7';
    circle(ctx, w.player.x, w.player.y, PLAYER_R);
  }

  ctx.fillStyle = '#fff';
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`Score ${w.score}`, 16, 28);
  ctx.fillText('♥'.repeat(w.lives) || '—', 16, 52);

  if (w.phase === 'over') {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('Game over', W / 2, H / 2 - 8);
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Press R to play again', W / 2, H / 2 + 30);
    ctx.textAlign = 'left';
  }
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<World>(createWorld());

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key.startsWith('arrow') || key === ' ') e.preventDefault();
      const w = worldRef.current;
      w.keys.add(key);
      if (key === 'r' && w.phase === 'over') worldRef.current = createWorld();
    };
    const up = (e: KeyboardEvent) => worldRef.current.keys.delete(e.key.toLowerCase());
    const blur = () => worldRef.current.keys.clear(); // stop keys sticking when you tab away

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useGameLoop(dt => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    update(worldRef.current, dt);
    draw(ctx, worldRef.current);
  });

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ display: 'block', margin: '24px auto', borderRadius: 8, maxWidth: '100%' }}
    />
  );
}