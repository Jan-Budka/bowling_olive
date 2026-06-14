'use client';

import { useEffect, useState } from 'react';
import { playButtonClick } from '@/lib/audio';
import styles from './StartScreen.module.css';

interface StartScreenProps {
  onStart: () => void;
}

export default function StartScreen({ onStart }: StartScreenProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleClick = () => {
    playButtonClick();
    onStart();
  };

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <div className={styles.bgOrbs}>
        <div className={styles.orb1} />
        <div className={styles.orb2} />
        <div className={styles.orb3} />
      </div>
      <div className={styles.content}>
        <div className={styles.iconRow}>
          <span className={styles.bowlingIcon}>🎳</span>
        </div>
        <h1 className={styles.title}>Bowling Challenge</h1>
        <p className={styles.subtitle}>
          Srazte všechny kuželky a získejte exkluzivní výhru!
        </p>
        <button
          id="start-button"
          className="btn-primary"
          onClick={handleClick}
        >
          <span>🎳</span> Hrát
        </button>
        <div className={styles.hint}>
          Ovládejte kouli myší – zamiřte a hoďte!
        </div>
      </div>
    </div>
  );
}
