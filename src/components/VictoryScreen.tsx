'use client';

import { useEffect, useState, useMemo } from 'react';
import { playVictoryMusic } from '@/lib/audio';
import styles from './VictoryScreen.module.css';

interface VictoryScreenProps {
  onRestart: () => void;
}

interface ConfettiPiece {
  id: number;
  left: string;
  color: string;
  delay: string;
  duration: string;
  size: string;
  shape: 'square' | 'circle' | 'triangle';
}

export default function VictoryScreen({ onRestart }: VictoryScreenProps) {
  const [visible, setVisible] = useState(false);

  const confetti = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      color: ['#ffd700', '#e74c3c', '#6c5ce7', '#00d4ff', '#00ff88', '#fd79a8', '#a29bfe'][Math.floor(Math.random() * 7)],
      delay: `${Math.random() * 3}s`,
      duration: `${2 + Math.random() * 3}s`,
      size: `${6 + Math.random() * 8}px`,
      shape: (['square', 'circle', 'triangle'] as const)[Math.floor(Math.random() * 3)],
    }));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    const music = playVictoryMusic();
    return () => {
      clearTimeout(timer);
      music.stop();
    };
  }, []);

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      {/* Confetti */}
      <div className="confetti-container">
        {confetti.map(piece => (
          <div
            key={piece.id}
            className="confetti-piece"
            style={{
              left: piece.left,
              backgroundColor: piece.color,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              width: piece.size,
              height: piece.size,
              borderRadius: piece.shape === 'circle' ? '50%' : piece.shape === 'triangle' ? '0' : '2px',
              clipPath: piece.shape === 'triangle' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : undefined,
            }}
          />
        ))}
      </div>

      {/* Background glow */}
      <div className={styles.bgGlow} />

      <div className={styles.content}>
        <div className={styles.trophy}>🏆</div>
        <h1 className={styles.title}>GRATULUJEME!</h1>
        <p className={styles.subtitle} style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-gold)', marginBottom: '10px' }}>
          Všechno nejlepší k svátku Mirulí! ❤️
        </p>

        {/* Voucher ticket */}
        <div className={styles.voucher}>
          <div className={styles.voucherInner}>
            <div className={styles.voucherDecor}>
              <span>🎳</span>
              <span>⭐</span>
              <span>🎳</span>
            </div>
            <div className={styles.voucherLabel}>VÝHERNÍ POUKAZ</div>
            <div className={styles.voucherDivider} />
            <h2 className={styles.voucherTitle}>
              Vyhráváte poukaz na bowling
            </h2>
            <p className={styles.voucherPlace}>
              do Central Bowling v České Lípě
            </p>
            <div className={styles.voucherDivider} />
            <div className={styles.voucherDecor}>
              <span>⭐</span>
              <span>🎳</span>
              <span>⭐</span>
            </div>
            <div className={styles.voucherFooter}>
              Pro uplatnění poukazu kontaktujte prosím Jana Budku<br />
              <a href="https://www.bowlingcentral.cz/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-gold)', textDecoration: 'underline', marginTop: '4px', display: 'inline-block' }}>
                www.bowlingcentral.cz
              </a>
            </div>
          </div>
          {/* Ticket notches */}
          <div className={styles.notchLeft} />
          <div className={styles.notchRight} />
        </div>

        <button
          id="restart-button"
          className="btn-secondary"
          onClick={onRestart}
          style={{ marginTop: '20px' }}
        >
          🔄 Hrát znovu
        </button>
      </div>
    </div>
  );
}
