'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import Matter from 'matter-js';
import { playRollSound, playPinHitSound, playStrikeSound, playGameOverSound } from '@/lib/audio';
import styles from './BowlingGame.module.css';

type PinStyle = 'classic' | 'golden' | 'neon' | 'crystal';

interface BowlingGameProps {
  ballColor: string;
  pinStyle: PinStyle;
  onVictory: () => void;
  onGameOver: (knockedCount: number) => void;
}

const PIN_COLORS: Record<PinStyle, { body: string; stripe: string; shine: string }> = {
  classic: { body: '#f5f5f5', stripe: '#e74c3c', shine: 'rgba(255,255,255,0.7)' },
  golden: { body: '#ffd700', stripe: '#b8860b', shine: 'rgba(255,255,200,0.7)' },
  neon: { body: '#00ff88', stripe: '#6c5ce7', shine: 'rgba(200,255,220,0.7)' },
  crystal: { body: '#74b9ff', stripe: '#a29bfe', shine: 'rgba(200,220,255,0.8)' },
};

const CANVAS_W = 400;
const CANVAS_H = 700;
const LANE_LEFT = 60;
const LANE_RIGHT = CANVAS_W - 60;
const LANE_WIDTH = LANE_RIGHT - LANE_LEFT;
const LANE_CENTER = CANVAS_W / 2;
const PIN_START_Y = 130;
const PIN_SPACING_X = 32;
const PIN_SPACING_Y = 30;
const PIN_RADIUS = 10;
const BALL_RADIUS = 16;
const BALL_START_Y = CANVAS_H - 80;
const MAX_THROW_SPEED = 18;
const MIN_THROW_SPEED = 8;
const AIM_WOBBLE = 0.08;

function createPinPositions(): { x: number; y: number }[] {
  const positions: { x: number; y: number }[] = [];
  // Row 0 is at y=130 (back of lane), Row 3 is at y=220 (front of pins, closest to ball)
  const rows = [4, 3, 2, 1];
  for (let row = 0; row < rows.length; row++) {
    const count = rows[row];
    const rowY = PIN_START_Y + row * PIN_SPACING_Y;
    const startX = LANE_CENTER - ((count - 1) * PIN_SPACING_X) / 2;
    for (let i = 0; i < count; i++) {
      positions.push({ x: startX + i * PIN_SPACING_X, y: rowY });
    }
  }
  return positions;
}

// All mutable game state in a single ref to avoid re-renders breaking the loop
interface GameState {
  engine: Matter.Engine | null;
  ball: Matter.Body | null;
  pins: Matter.Body[];
  pinIndices: Map<number, number>; // body.id -> pin index
  throwNum: number;
  totalKnocked: number;
  ballThrown: boolean;
  waitingForSettle: boolean;
  settleTimer: number;
  knockedPinIds: Set<number>;
  hitSoundsPlayed: Set<string>;
  isDragging: boolean;
  dragStart: { x: number; y: number } | null;
  dragCurrent: { x: number; y: number } | null;
  rollSound: { stop: () => void } | null;
  gameEnded: boolean;
  message: string;
}

export default function BowlingGame({ ballColor, pinStyle, onVictory, onGameOver }: BowlingGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState | null>(null);
  const animFrameRef = useRef<number>(0);
  const [visible, setVisible] = useState(false);

  // These are for UI display only - updated from game loop
  const [displayThrow, setDisplayThrow] = useState(1);
  const [displayKnocked, setDisplayKnocked] = useState(0);
  const [displayMessage, setDisplayMessage] = useState('Zamiřte a přetáhněte kouli!');

  // Stable refs for callbacks
  const onVictoryRef = useRef(onVictory);
  const onGameOverRef = useRef(onGameOver);
  onVictoryRef.current = onVictory;
  onGameOverRef.current = onGameOver;

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Single useEffect for the entire game lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas resolution
    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;

    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    if (!ctx) return;

    // Create engine
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0, scale: 1 },
    });

    // Walls
    const wallT = 20;
    const walls = [
      Matter.Bodies.rectangle(LANE_LEFT - wallT / 2, CANVAS_H / 2, wallT, CANVAS_H, { isStatic: true, restitution: 0.5, friction: 0.1 }),
      Matter.Bodies.rectangle(LANE_RIGHT + wallT / 2, CANVAS_H / 2, wallT, CANVAS_H, { isStatic: true, restitution: 0.5, friction: 0.1 }),
      Matter.Bodies.rectangle(CANVAS_W / 2, -10, CANVAS_W, 20, { isStatic: true, restitution: 0.3 }),
      Matter.Bodies.rectangle(CANVAS_W / 2, CANVAS_H + 10, CANVAS_W, 20, { isStatic: true }),
    ];
    Matter.Composite.add(engine.world, walls);

    // Pins
    const pinPositions = createPinPositions();
    const pins: Matter.Body[] = [];
    const pinIndices = new Map<number, number>();
    pinPositions.forEach((pos, index) => {
      const pin = Matter.Bodies.circle(pos.x, pos.y, PIN_RADIUS, {
        friction: 0.05,
        restitution: 0.4,
        density: 0.003,
        frictionAir: 0.04,
        label: `pin-${index}`,
      });
      pinIndices.set(pin.id, index);
      pins.push(pin);
    });
    Matter.Composite.add(engine.world, pins);

    // Ball
    const ball = Matter.Bodies.circle(LANE_CENTER, BALL_START_Y, BALL_RADIUS, {
      friction: 0.001,
      restitution: 0.3,
      density: 0.008,
      frictionAir: 0.008,
      label: 'ball',
    });
    Matter.Body.setStatic(ball, true);
    Matter.Composite.add(engine.world, [ball]);

    // Game state
    const gs: GameState = {
      engine,
      ball,
      pins,
      pinIndices,
      throwNum: 1,
      totalKnocked: 0,
      ballThrown: false,
      waitingForSettle: false,
      settleTimer: 0,
      knockedPinIds: new Set(),
      hitSoundsPlayed: new Set(),
      isDragging: false,
      dragStart: null,
      dragCurrent: null,
      rollSound: null,
      gameEnded: false,
      message: 'Zamiřte a přetáhněte kouli!',
    };
    gameRef.current = gs;

    // Collision sounds
    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const aIsPin = pinIndices.has(pair.bodyA.id);
        const bIsPin = pinIndices.has(pair.bodyB.id);
        const aIsBall = pair.bodyA.id === ball.id;
        const bIsBall = pair.bodyB.id === ball.id;

        if ((aIsBall && bIsPin) || (bIsBall && aIsPin)) {
          const pinBody = aIsPin ? pair.bodyA : pair.bodyB;
          const key = `ball-${pinBody.id}`;
          if (!gs.hitSoundsPlayed.has(key)) {
            gs.hitSoundsPlayed.add(key);
            playPinHitSound(0.8);
          }
        } else if (aIsPin && bIsPin) {
          const key = `pp-${Math.min(pair.bodyA.id, pair.bodyB.id)}-${Math.max(pair.bodyA.id, pair.bodyB.id)}`;
          if (!gs.hitSoundsPlayed.has(key)) {
            gs.hitSoundsPlayed.add(key);
            playPinHitSound(0.35);
          }
        }
      }
    });

    // Helper: count knocked pins
    function countKnocked(): number {
      let count = 0;
      pins.forEach((pin, i) => {
        if (gs.knockedPinIds.has(i)) { count++; return; }
        const orig = pinPositions[i];
        const dx = pin.position.x - orig.x;
        const dy = pin.position.y - orig.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.abs(pin.angle % (Math.PI * 2));
        if (dist > PIN_RADIUS * 1.5 || (angle > 0.4 && angle < Math.PI * 2 - 0.4)) {
          count++;
        }
      });
      return count;
    }

    // Helper: check if physics settled
    function isSettled(): boolean {
      const bSpeed = Math.sqrt(ball.velocity.x ** 2 + ball.velocity.y ** 2);
      if (ball.position.y > -50 && bSpeed > 0.4) return false;
      for (const pin of pins) {
        if (gs.knockedPinIds.has(pinIndices.get(pin.id) ?? -1)) continue;
        const pSpeed = Math.sqrt(pin.velocity.x ** 2 + pin.velocity.y ** 2);
        if (pSpeed > 0.25) return false;
      }
      return true;
    }

    // Helper: reset ball
    function resetBall() {
      Matter.Body.setStatic(ball, true);
      Matter.Body.setPosition(ball, { x: LANE_CENTER, y: BALL_START_Y });
      Matter.Body.setVelocity(ball, { x: 0, y: 0 });
      Matter.Body.setAngle(ball, 0);
      Matter.Body.setAngularVelocity(ball, 0);
    }

    // Helper: handle throw result
    function handleThrowResult() {
      if (gs.gameEnded) return;

      const knocked = countKnocked();
      gs.totalKnocked = knocked;
      setDisplayKnocked(knocked);

      if (knocked >= 10) {
        gs.gameEnded = true;
        playStrikeSound();
        gs.message = '🎉 STRIKE! Všechny kuželky sraženy!';
        setDisplayMessage(gs.message);
        setTimeout(() => onVictoryRef.current(), 2000);
        return;
      }

      if (gs.throwNum >= 2) {
        gs.gameEnded = true;
        gs.message = `Srazili jste ${knocked} z 10 kuželek`;
        setDisplayMessage(gs.message);
        playGameOverSound();
        setTimeout(() => onGameOverRef.current(knocked), 2000);
        return;
      }

      // Prepare second throw
      gs.throwNum = 2;
      setDisplayThrow(2);
      gs.message = `Sraženo: ${knocked}/10 – Druhý pokus!`;
      setDisplayMessage(gs.message);

      // Mark and remove knocked pins
      pins.forEach((pin, i) => {
        const orig = pinPositions[i];
        const dx = pin.position.x - orig.x;
        const dy = pin.position.y - orig.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.abs(pin.angle % (Math.PI * 2));
        if (dist > PIN_RADIUS * 1.5 || (angle > 0.4 && angle < Math.PI * 2 - 0.4)) {
          gs.knockedPinIds.add(i);
          Matter.Composite.remove(engine.world, pin);
        }
      });

      resetBall();
      gs.ballThrown = false;
      gs.waitingForSettle = false;
      gs.settleTimer = 0;
      gs.hitSoundsPlayed.clear();
    }

    // Game loop
    function loop() {
      Matter.Engine.update(engine, 1000 / 60);

      // Stop roll sound if ball is off screen
      if (ball.position.y < -50 && gs.rollSound) {
        gs.rollSound.stop();
        gs.rollSound = null;
      }

      // Settle checking
      if (gs.waitingForSettle && !gs.gameEnded) {
        gs.settleTimer++;
        if (gs.settleTimer > 90) { // 1.5s minimum wait
          if (isSettled() || gs.settleTimer > 240) {
            gs.waitingForSettle = false;
            handleThrowResult();
          }
        }
      }

      // Render
      draw(ctx, dpr);
      animFrameRef.current = requestAnimationFrame(loop);
    }

    // Drawing
    function draw(c: CanvasRenderingContext2D, devicePixelRatio: number) {
      c.save();
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

      // Background
      c.fillStyle = '#0a0a12';
      c.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Lane
      drawLane(c);

      // Pins
      const colors = PIN_COLORS[pinStyle];
      pins.forEach((pin, i) => {
        if (gs.knockedPinIds.has(i)) return;
        drawPin(c, pin.position.x, pin.position.y, pin.angle, colors);
      });

      // Ball
      drawBall(c, ball.position.x, ball.position.y, ball.angle, ballColor);

      // Aim line
      if (gs.isDragging && gs.dragStart && gs.dragCurrent) {
        drawAimLine(c, ball.position.x, ball.position.y, gs.dragStart, gs.dragCurrent);
      }

      c.restore();
    }

    function drawLane(c: CanvasRenderingContext2D) {
      // Lane
      const lg = c.createLinearGradient(LANE_LEFT, 0, LANE_RIGHT, 0);
      lg.addColorStop(0, '#2a1f0e');
      lg.addColorStop(0.15, '#3d2e18');
      lg.addColorStop(0.5, '#4a3520');
      lg.addColorStop(0.85, '#3d2e18');
      lg.addColorStop(1, '#2a1f0e');
      c.fillStyle = lg;
      c.fillRect(LANE_LEFT, 0, LANE_WIDTH, CANVAS_H);

      // Board lines
      c.strokeStyle = 'rgba(0,0,0,0.15)';
      c.lineWidth = 1;
      const bw = LANE_WIDTH / 12;
      for (let i = 1; i < 12; i++) {
        c.beginPath();
        c.moveTo(LANE_LEFT + i * bw, 0);
        c.lineTo(LANE_LEFT + i * bw, CANVAS_H);
        c.stroke();
      }

      // Dots
      const dotY = CANVAS_H - 150;
      c.fillStyle = 'rgba(255,255,255,0.15)';
      [LANE_CENTER - 40, LANE_CENTER - 20, LANE_CENTER, LANE_CENTER + 20, LANE_CENTER + 40].forEach(x => {
        c.beginPath();
        c.arc(x, dotY, 3, 0, Math.PI * 2);
        c.fill();
      });

      // Arrows
      const ay = CANVAS_H - 300;
      c.fillStyle = 'rgba(255,255,255,0.1)';
      [LANE_CENTER - 45, LANE_CENTER - 22, LANE_CENTER, LANE_CENTER + 22, LANE_CENTER + 45].forEach(x => {
        c.beginPath();
        c.moveTo(x, ay);
        c.lineTo(x - 5, ay + 12);
        c.lineTo(x + 5, ay + 12);
        c.closePath();
        c.fill();
      });

      // Foul line
      c.strokeStyle = 'rgba(255,50,50,0.4)';
      c.lineWidth = 2;
      c.setLineDash([8, 4]);
      c.beginPath();
      c.moveTo(LANE_LEFT, CANVAS_H - 120);
      c.lineTo(LANE_RIGHT, CANVAS_H - 120);
      c.stroke();
      c.setLineDash([]);

      // Gutters
      const gl = c.createLinearGradient(0, 0, LANE_LEFT, 0);
      gl.addColorStop(0, '#0a0a12');
      gl.addColorStop(1, '#1a1a2e');
      c.fillStyle = gl;
      c.fillRect(0, 0, LANE_LEFT, CANVAS_H);

      const gr = c.createLinearGradient(LANE_RIGHT, 0, CANVAS_W, 0);
      gr.addColorStop(0, '#1a1a2e');
      gr.addColorStop(1, '#0a0a12');
      c.fillStyle = gr;
      c.fillRect(LANE_RIGHT, 0, CANVAS_W - LANE_RIGHT, CANVAS_H);

      // Gutter edges
      c.strokeStyle = 'rgba(255,255,255,0.08)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(LANE_LEFT, 0); c.lineTo(LANE_LEFT, CANVAS_H);
      c.stroke();
      c.beginPath();
      c.moveTo(LANE_RIGHT, 0); c.lineTo(LANE_RIGHT, CANVAS_H);
      c.stroke();
    }

    function drawPin(c: CanvasRenderingContext2D, x: number, y: number, angle: number, colors: { body: string; stripe: string; shine: string }) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);

      // Shadow
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.beginPath();
      c.ellipse(2, 2, PIN_RADIUS * 0.9, PIN_RADIUS * 0.6, 0, 0, Math.PI * 2);
      c.fill();

      // Body
      const g = c.createRadialGradient(-3, -3, 1, 0, 0, PIN_RADIUS);
      g.addColorStop(0, colors.shine);
      g.addColorStop(0.6, colors.body);
      g.addColorStop(1, colors.stripe);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, PIN_RADIUS, 0, Math.PI * 2);
      c.fill();

      // Ring
      c.strokeStyle = colors.stripe;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, PIN_RADIUS - 1, 0, Math.PI * 2);
      c.stroke();

      // Highlight
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.ellipse(-3, -4, 4, 3, -0.5, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    function drawBall(c: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);

      // Shadow
      c.fillStyle = 'rgba(0,0,0,0.4)';
      c.beginPath();
      c.ellipse(3, 3, BALL_RADIUS, BALL_RADIUS * 0.7, 0, 0, Math.PI * 2);
      c.fill();

      // Body
      const g = c.createRadialGradient(-5, -5, 2, 0, 0, BALL_RADIUS);
      g.addColorStop(0, lightenColor(color, 40));
      g.addColorStop(0.5, color);
      g.addColorStop(1, darkenColor(color, 40));
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
      c.fill();

      // Holes
      c.fillStyle = darkenColor(color, 60);
      [{ x: -3, y: -5, r: 3 }, { x: 4, y: -5, r: 3 }, { x: 0, y: -10, r: 2.5 }].forEach(h => {
        c.beginPath();
        c.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        c.fill();
      });

      // Specular
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.beginPath();
      c.ellipse(-5, -7, 5, 3, -0.4, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    function drawAimLine(c: CanvasRenderingContext2D, bx: number, by: number, start: { x: number; y: number }, current: { x: number; y: number }) {
      const dx = start.x - current.x;
      const dy = start.y - current.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const maxLen = 150;
      const cl = Math.min(length, maxLen);
      const nx = dx / (length || 1);
      const ny = dy / (length || 1);
      const power = cl / maxLen;

      c.save();
      c.strokeStyle = power > 0.8 ? 'rgba(231,76,60,0.6)' : 'rgba(162,155,254,0.5)';
      c.lineWidth = 2;
      c.setLineDash([6, 6]);
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx + nx * cl * 2, by + ny * cl * 2);
      c.stroke();
      c.setLineDash([]);

      // Power bar
      const barW = 60, barH = 6;
      const barX = bx - barW / 2;
      const barY = by + BALL_RADIUS + 15;
      c.fillStyle = 'rgba(0,0,0,0.4)';
      c.fillRect(barX, barY, barW, barH);
      const pg = c.createLinearGradient(barX, barY, barX + barW, barY);
      pg.addColorStop(0, '#00ff88');
      pg.addColorStop(0.6, '#ffd700');
      pg.addColorStop(1, '#e74c3c');
      c.fillStyle = pg;
      c.fillRect(barX, barY, barW * power, barH);
      c.strokeStyle = 'rgba(255,255,255,0.2)';
      c.strokeRect(barX, barY, barW, barH);
      c.restore();
    }

    // Mouse & Pointer events
    function getCanvasPos(e: MouseEvent | PointerEvent | TouchEvent): { x: number; y: number } {
      const rect = canvas!.getBoundingClientRect();
      let clientX, clientY;
      
      if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = (e as MouseEvent).clientX;
        clientY = (e as MouseEvent).clientY;
      }

      return {
        x: (clientX - rect.left) * (CANVAS_W / rect.width),
        y: (clientY - rect.top) * (CANVAS_H / rect.height),
      };
    }

    function onPointerDown(e: Event) {
      e.preventDefault();
      if (gs.ballThrown || gs.waitingForSettle || gs.gameEnded) return;
      const pos = getCanvasPos(e as MouseEvent | PointerEvent | TouchEvent);
      
      // Allow grabbing if clicking anywhere in the bottom 250px of the canvas
      // This is much more forgiving than requiring an exact click on the ball
      if (pos.y > CANVAS_H - 250) {
        gs.isDragging = true;
        gs.dragStart = pos;
        gs.dragCurrent = pos;
      }
    }

    function onPointerMove(e: Event) {
      e.preventDefault();
      if (!gs.isDragging) return;
      gs.dragCurrent = getCanvasPos(e as MouseEvent | PointerEvent | TouchEvent);
    }

    function onPointerUp(e: Event) {
      e.preventDefault();
      if (!gs.isDragging || !gs.dragStart || !gs.dragCurrent) return;
      gs.isDragging = false;

      const dx = gs.dragStart.x - gs.dragCurrent.x;
      const dy = gs.dragStart.y - gs.dragCurrent.y;
      const length = Math.sqrt(dx * dx + dy * dy);

      gs.dragStart = null;
      gs.dragCurrent = null;

      if (length < 15) return;

      const maxLen = 150;
      const power = Math.min(length / maxLen, 1);
      const speed = MIN_THROW_SPEED + (MAX_THROW_SPEED - MIN_THROW_SPEED) * power;
      const baseAngle = Math.atan2(dy, dx);
      const wobble = (Math.random() - 0.5) * AIM_WOBBLE * (1 + power * 0.5);
      const finalAngle = baseAngle + wobble;

      Matter.Body.setStatic(ball, false);
      Matter.Body.setVelocity(ball, {
        x: Math.cos(finalAngle) * speed,
        y: Math.sin(finalAngle) * speed,
      });

      gs.ballThrown = true;
      gs.hitSoundsPlayed.clear();
      gs.rollSound = playRollSound();

      setTimeout(() => {
        if (gs.rollSound) {
          gs.rollSound.stop();
          gs.rollSound = null;
        }
        gs.waitingForSettle = true;
      }, 1500);
    }

    canvas.addEventListener('mousedown', onPointerDown, { passive: false });
    canvas.addEventListener('mousemove', onPointerMove, { passive: false });
    window.addEventListener('mouseup', onPointerUp, { passive: false });
    
    // Add touch support
    canvas.addEventListener('touchstart', onPointerDown, { passive: false });
    canvas.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp, { passive: false });

    // Start loop
    animFrameRef.current = requestAnimationFrame(loop);

    // Cleanup
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      if (canvas) {
        canvas.removeEventListener('mousedown', onPointerDown);
        canvas.removeEventListener('mousemove', onPointerMove);
        canvas.removeEventListener('touchstart', onPointerDown);
        canvas.removeEventListener('touchmove', onPointerMove);
      }
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchend', onPointerUp);
      
      if (gs.rollSound) gs.rollSound.stop();
      Matter.Engine.clear(engine);
    };
  }, [ballColor, pinStyle]); // Only re-init if these change (they won't during gameplay)

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <div className={styles.hud}>
        <div className={styles.hudItem}>
          <span className={styles.hudLabel}>Pokus</span>
          <span className={styles.hudValue}>{displayThrow}/2</span>
        </div>
        <div className={styles.hudItem}>
          <span className={styles.hudLabel}>Sraženo</span>
          <span className={styles.hudValue}>{displayKnocked}/10</span>
        </div>
      </div>
      <div className={styles.message}>{displayMessage}</div>
      <div className={styles.canvasWrapper}>
        <canvas
          ref={canvasRef}
          id="bowling-canvas"
          className={styles.canvas}
        />
      </div>
    </div>
  );
}

function lightenColor(hex: string, amount: number): string {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
  return `rgb(${r},${g},${b})`;
}

function darkenColor(hex: string, amount: number): string {
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount);
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount);
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount);
  return `rgb(${r},${g},${b})`;
}
