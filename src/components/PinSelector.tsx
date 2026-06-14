'use client';

import { useState, useEffect } from 'react';
import { playButtonClick } from '@/lib/audio';
import styles from './PinSelector.module.css';

type PinStyle = 'classic' | 'golden' | 'neon' | 'crystal';

interface PinSelectorProps {
  onSelect: (style: PinStyle) => void;
}

const PIN_OPTIONS: { style: PinStyle; name: string; emoji: string; description: string; colors: string[] }[] = [
  {
    style: 'classic',
    name: 'Klasické',
    emoji: '🎳',
    description: 'Tradiční bílé kuželky s červeným proužkem',
    colors: ['#f5f5f5', '#e74c3c'],
  },
  {
    style: 'golden',
    name: 'Zlaté',
    emoji: '✨',
    description: 'Luxusní zlaté kuželky pro šampiony',
    colors: ['#ffd700', '#b8860b'],
  },
  {
    style: 'neon',
    name: 'Neonové',
    emoji: '💜',
    description: 'Svítící neonové kuželky pro noční hru',
    colors: ['#00ff88', '#6c5ce7'],
  },
  {
    style: 'crystal',
    name: 'Křišťálové',
    emoji: '💎',
    description: 'Průhledné křišťálové kuželky',
    colors: ['#74b9ff', '#a29bfe'],
  },
];

export default function PinSelector({ onSelect }: PinSelectorProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const handleSelect = (style: PinStyle) => {
    playButtonClick();
    onSelect(style);
  };

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <h2 className={styles.title}>Vyberte styl kuželek</h2>
      <p className={styles.subtitle}>Každý styl má svůj jedinečný vzhled</p>
      <div className={styles.grid}>
        {PIN_OPTIONS.map((pin, index) => (
          <button
            key={pin.style}
            id={`pin-option-${pin.style}`}
            className={`${styles.pinOption} ${hoveredIndex === index ? styles.hovered : ''}`}
            onClick={() => handleSelect(pin.style)}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className={styles.pinPreview}>
              <svg viewBox="0 0 60 100" className={styles.pinSvg}>
                <defs>
                  <linearGradient id={`pinGrad-${pin.style}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={pin.colors[0]} />
                    <stop offset="100%" stopColor={pin.colors[1]} />
                  </linearGradient>
                </defs>
                {/* Pin body */}
                <ellipse cx="30" cy="85" rx="18" ry="12" fill={`url(#pinGrad-${pin.style})`} opacity="0.8" />
                <path
                  d="M 18 82 Q 14 60 22 40 Q 25 30 24 22 Q 24 10 30 8 Q 36 10 36 22 Q 35 30 38 40 Q 46 60 42 82 Z"
                  fill={`url(#pinGrad-${pin.style})`}
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="0.5"
                />
                {/* Red stripe for classic */}
                {pin.style === 'classic' && (
                  <>
                    <path
                      d="M 22 40 Q 25 38 30 37 Q 35 38 38 40 Q 35 42 30 43 Q 25 42 22 40"
                      fill="#e74c3c"
                      opacity="0.9"
                    />
                    <path
                      d="M 22 47 Q 25 45 30 44 Q 35 45 38 47 Q 35 49 30 50 Q 25 49 22 47"
                      fill="#e74c3c"
                      opacity="0.9"
                    />
                  </>
                )}
                {/* Shine */}
                <ellipse cx="26" cy="25" rx="3" ry="6" fill="rgba(255,255,255,0.3)" transform="rotate(-10 26 25)" />
              </svg>
            </div>
            <span className={styles.pinEmoji}>{pin.emoji}</span>
            <span className={styles.pinName}>{pin.name}</span>
            <span className={styles.pinDesc}>{pin.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
