'use client';

import { useEffect, useState } from 'react';
import { playGameOverSound } from '@/lib/audio';
import styles from './GameOverScreen.module.css';

interface GameOverScreenProps {
  knockedCount: number;
  onRestart: () => void;
}

export default function GameOverScreen({ knockedCount, onRestart }: GameOverScreenProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    playGameOverSound();
    return () => clearTimeout(timer);
  }, []);

  const getMessage = () => {
    if (knockedCount === 0) return 'To nevadí, zkuste to znovu!';
    if (knockedCount <= 3) return 'Dobrý začátek, ale zkuste to znovu!';
    if (knockedCount <= 6) return 'Slušné! Příště to bude lepší!';
    if (knockedCount <= 8) return 'Skoro! Ještě jeden pokus!';
    return 'Tak blízko! Jen o kousek!';
  };

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <div className={styles.content}>
        <div className={styles.icon}>😔</div>
        <h1 className={styles.title}>Tentokrát ne...</h1>
        <div className={styles.score}>
          <span className={styles.scoreNum}>{knockedCount}</span>
          <span className={styles.scoreSep}>/</span>
          <span className={styles.scoreTotal}>10</span>
        </div>
        <p className={styles.subtitle}>kuželek sraženo</p>
        <p className={styles.message}>{getMessage()}</p>

        <button
          id="play-again-button"
          className="btn-primary"
          onClick={onRestart}
        >
          🔄 Zkusit znovu
        </button>
      </div>
    </div>
  );
}
