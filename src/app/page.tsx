'use client';

import { useState, useCallback } from 'react';
import StartScreen from '@/components/StartScreen';
import BallSelector from '@/components/BallSelector';
import PinSelector from '@/components/PinSelector';
import BowlingGame from '@/components/BowlingGame';
import VictoryScreen from '@/components/VictoryScreen';
import GameOverScreen from '@/components/GameOverScreen';

type GamePhase = 'start' | 'selectBall' | 'selectPins' | 'playing' | 'victory' | 'gameOver';

type PinStyle = 'classic' | 'golden' | 'neon' | 'crystal';

export default function Home() {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [ballColor, setBallColor] = useState<string>('#6c5ce7');
  const [pinStyle, setPinStyle] = useState<PinStyle>('classic');
  const [knockedCount, setKnockedCount] = useState(0);

  const handleStart = useCallback(() => {
    setPhase('selectBall');
  }, []);

  const handleBallSelect = useCallback((color: string) => {
    setBallColor(color);
    setPhase('selectPins');
  }, []);

  const handlePinSelect = useCallback((style: PinStyle) => {
    setPinStyle(style);
    setPhase('playing');
  }, []);

  const handleVictory = useCallback(() => {
    setPhase('victory');
  }, []);

  const handleGameOver = useCallback((knocked: number) => {
    setKnockedCount(knocked);
    setPhase('gameOver');
  }, []);

  const handleRestart = useCallback(() => {
    setPhase('start');
    setKnockedCount(0);
  }, []);

  return (
    <div className="game-wrapper">
      {phase === 'start' && (
        <StartScreen onStart={handleStart} />
      )}
      {phase === 'selectBall' && (
        <BallSelector onSelect={handleBallSelect} />
      )}
      {phase === 'selectPins' && (
        <PinSelector onSelect={handlePinSelect} />
      )}
      {phase === 'playing' && (
        <BowlingGame
          ballColor={ballColor}
          pinStyle={pinStyle}
          onVictory={handleVictory}
          onGameOver={handleGameOver}
        />
      )}
      {phase === 'victory' && (
        <VictoryScreen onRestart={handleRestart} />
      )}
      {phase === 'gameOver' && (
        <GameOverScreen
          knockedCount={knockedCount}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
