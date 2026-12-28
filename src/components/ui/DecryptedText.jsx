import React, { useEffect, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#+-';

/**
 * React Bits DecryptedText pattern: subtle monospace cipher scramble reveal.
 */
export default function DecryptedText({ text, triggerKey, className = '', speed = 26 }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    let frame = 0;
    const target = String(text || '');
    const id = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor(frame / 1.4);
      const next = target
        .split('')
        .map((ch, idx) => {
          if (ch === ' ' || ch === '·' || ch === '°' || idx < revealed) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(next);
      if (revealed >= target.length) {
        setDisplay(target);
        window.clearInterval(id);
      }
    }, speed);
    return () => window.clearInterval(id);
  }, [text, triggerKey, speed]);

  return <span className={className}>{display}</span>;
}
