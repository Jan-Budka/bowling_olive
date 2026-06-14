'use client';

import { useState, useEffect } from 'react';
import { playButtonClick } from '@/lib/audio';
import styles from './BallSelector.module.css';

interface BallSelectorProps {
  onSelect: (color: string) => void;
}

const BALL_OPTIONS = [
  { name: 'Královská fialová', color: '#6c5ce7', glow: 'rgba(108, 92, 231, 0.6)' },
  { name: 'Ohnivá červená', color: '#e74c3c', glow: 'rgba(231, 76, 60, 0.6)' },
  { name: 'Oceánová modrá', color: '#0984e3', glow: 'rgba(9, 132, 227, 0.6)' },
  { name: 'Smaragdová', color: '#00b894', glow: 'rgba(0, 184, 148, 0.6)' },
  { name: 'Zlatá', color: '#fdcb6e', glow: 'rgba(253, 203, 110, 0.6)' },
  { name: 'Temná', color: '#2d3436', glow: 'rgba(45, 52, 54, 0.6)' },
  { name: 'Neonová růžová', color: '#fd79a8', glow: 'rgba(253, 121, 168, 0.6)' },
  { name: 'Elektrická', color: '#00cec9', glow: 'rgba(0, 206, 201, 0.6)' },
];

export default function BallSelector({ onSelect }: BallSelectorProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const handleSelect = (color: string) => {
    playButtonClick();
    onSelect(color);
  };

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <h2 className={styles.title}>Vyberte si kouli</h2>
      <p className={styles.subtitle}>Klikněte na barvu, která vám sedí</p>
      <div className={styles.grid}>
        {BALL_OPTIONS.map((ball, index) => (
          <button
            key={ball.color}
            id={`ball-option-${index}`}
            className={`${styles.ballOption} ${hoveredIndex === index ? styles.hovered : ''}`}
            onClick={() => handleSelect(ball.color)}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            style={{
              animationDelay: `${index * 0.08}s`,
            }}
          >
            <div
              className={styles.ball}
              style={{
                background: `radial-gradient(circle at 30% 30%, ${ball.color}dd, ${ball.color}88, ${ball.color})`,
                boxShadow: hoveredIndex === index
                  ? `0 0 30px ${ball.glow}, 0 0 60px ${ball.glow}, inset 0 -4px 8px rgba(0,0,0,0.3)`
                  : `0 4px 15px rgba(0,0,0,0.3), inset 0 -4px 8px rgba(0,0,0,0.3)`,
              }}
            >
              <div className={styles.ballShine} />
            </div>
            <span className={styles.ballName}>{ball.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
