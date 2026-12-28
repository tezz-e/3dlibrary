import React, { useCallback, useEffect, useRef } from 'react';

/**
 * React Bits ClickSpark pattern: crisp radial spark bursts on clicks across the app.
 */
export default function ClickSpark({ children, sparkColor = '#FFBE7A', sparkCount = 8 }) {
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const duration = 380;
      sparksRef.current = sparksRef.current.filter((spark) => {
        const elapsed = now - spark.startTime;
        if (elapsed >= duration) return false;
        const progress = elapsed / duration;
        const eased = 1 - (1 - progress) * (1 - progress);
        const dist = eased * 32;
        const len = 9 * (1 - progress);

        const x1 = spark.x + dist * Math.cos(spark.angle);
        const y1 = spark.y + dist * Math.sin(spark.angle);
        const x2 = spark.x + (dist + len) * Math.cos(spark.angle);
        const y2 = spark.y + (dist + len) * Math.sin(spark.angle);

        ctx.strokeStyle = spark.color;
        ctx.globalAlpha = 1 - progress;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        return true;
      });
      ctx.globalAlpha = 1;
      rafRef.current = window.requestAnimationFrame(draw);
    };

    rafRef.current = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleClick = useCallback(
    (e) => {
      // Trigger on interactive elements so ambient canvas drags stay calm
      if (!e.target.closest('button, [role="button"], .book-card, .featured-card, .chip')) return;
      const now = performance.now();
      const palette = [sparkColor, '#FFF4DF', '#7FD2FF'];
      for (let i = 0; i < sparkCount; i++) {
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle: (2 * Math.PI * i) / sparkCount + (Math.random() - 0.5) * 0.25,
          startTime: now,
          color: i % 3 === 0 ? palette[2] : i % 2 === 0 ? palette[0] : palette[1],
        });
      }
    },
    [sparkColor, sparkCount]
  );

  return (
    <div onPointerDown={handleClick} style={{ width: '100%', height: '100%' }}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 60,
        }}
      />
      {children}
    </div>
  );
}
