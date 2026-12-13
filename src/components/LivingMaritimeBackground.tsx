import React, { useEffect, useRef } from 'react';

interface LivingMaritimeBackgroundProps {
  isDark?: boolean;
  isPaused?: boolean;
}

export const LivingMaritimeBackground: React.FC<LivingMaritimeBackgroundProps> = ({
  isDark = true,
  isPaused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let time = 0;

    // Parallax state with smooth damping
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let scrollY = window.scrollY;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isTabHidden = document.hidden;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / width - 0.5) * 24;
      targetMouseY = (e.clientY / height - 0.5) * 24;
    };

    const handleScroll = () => {
      scrollY = window.scrollY;
    };

    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Ambient ocean telemetry particles
    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197) % 1000 / 1000,
      y: (i * 313) % 1000 / 1000,
      radius: 1 + (i % 3) * 0.6,
      speedX: (0.00012 + (i % 5) * 0.00004) * (i % 2 === 0 ? 1 : -1),
      speedY: -0.00008 - (i % 4) * 0.00003,
      alpha: 0.25 + (i % 5) * 0.1,
    }));

    // Sea lanes converging toward Aden Port hub
    const getHub = () => ({
      x: width * 0.52 + currentMouseX * 0.6,
      y: height * 0.44 + currentMouseY * 0.6 - scrollY * 0.04,
    });

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth lag-damped parallax
      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      // 1. Deep Ocean / Coastal Base Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        bgGrad.addColorStop(0, '#040D1A');
        bgGrad.addColorStop(0.5, '#0A192F');
        bgGrad.addColorStop(1, '#0F294A');
      } else {
        bgGrad.addColorStop(0, '#EEF5FB');
        bgGrad.addColorStop(0.5, '#E2EEF8');
        bgGrad.addColorStop(1, '#D4E6F5');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Volumetric Ambient Light Orbs
      const orb1X = width * 0.25 + Math.sin(time * 0.008) * 60 + currentMouseX;
      const orb1Y = height * 0.3 + Math.cos(time * 0.006) * 40 + currentMouseY;
      const glow1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, width * 0.42);
      glow1.addColorStop(0, isDark ? 'rgba(14, 165, 233, 0.14)' : 'rgba(14, 165, 233, 0.12)');
      glow1.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      const orb2X = width * 0.78 + Math.cos(time * 0.007) * 50 - currentMouseX * 0.8;
      const orb2Y = height * 0.68 + Math.sin(time * 0.009) * 45 - currentMouseY * 0.8;
      const glow2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, width * 0.38);
      glow2.addColorStop(0, isDark ? 'rgba(212, 175, 55, 0.10)' : 'rgba(2, 132, 199, 0.09)');
      glow2.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      // 3. Nautical Coordinate Grid & Intersections
      const gridSize = 90;
      const offsetX = (currentMouseX * 0.4) % gridSize;
      const offsetY = (currentMouseY * 0.4 - scrollY * 0.08) % gridSize;

      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.055)' : 'rgba(15, 41, 74, 0.06)';
      ctx.lineWidth = 1;

      for (let x = offsetX; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = offsetY; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Crosshair ticks on grid intersections
      ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(15, 41, 74, 0.14)';
      for (let x = offsetX; x < width; x += gridSize) {
        for (let y = offsetY; y < height; y += gridSize) {
          ctx.fillRect(x - 1.5, y - 0.5, 3, 1);
          ctx.fillRect(x - 0.5, y - 1.5, 1, 3);
        }
      }

      // 4. Bathymetric Contours & Radar Rings around Aden Hub
      const hub = getHub();
      for (let r = 1; r <= 4; r++) {
        const radius = r * 135 + Math.sin(time * 0.01 + r) * 4;
        ctx.beginPath();
        ctx.arc(hub.x, hub.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(56, 189, 248, ${0.09 - r * 0.015})`
          : `rgba(14, 116, 144, ${0.09 - r * 0.015})`;
        ctx.setLineDash(r % 2 === 0 ? [6, 10] : []);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Expanding Radar Pulse Ring
      const pulseProgress = (time * 0.0045) % 1;
      const pulseRadius = 30 + pulseProgress * 460;
      const pulseAlpha = (1 - pulseProgress) * (isDark ? 0.24 : 0.18);
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? `rgba(212, 175, 55, ${pulseAlpha})`
        : `rgba(2, 132, 199, ${pulseAlpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 5. Shipping Lane Arcs (Bab al-Mandab, Gulf of Aden, Arabian Sea -> Aden)
      const lanes = [
        { startX: -40, startY: height * 0.22, cpX: width * 0.24, cpY: height * 0.38 },
        { startX: width + 40, startY: height * 0.28, cpX: width * 0.76, cpY: height * 0.36 },
        { startX: width * 0.15, startY: height + 30, cpX: width * 0.34, cpY: height * 0.72 },
        { startX: width * 0.88, startY: height + 30, cpX: width * 0.72, cpY: height * 0.68 },
      ];

      lanes.forEach((lane, idx) => {
        ctx.beginPath();
        ctx.moveTo(lane.startX, lane.startY);
        ctx.quadraticCurveTo(lane.cpX, lane.cpY, hub.x, hub.y);
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 116, 144, 0.15)';
        ctx.setLineDash([5, 9]);
        ctx.lineDashOffset = -time * 0.35;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Moving vessel telemetry blip along quadratic curve
        const t = ((time * 0.0022) + idx * 0.27) % 1;
        const invT = 1 - t;
        const bx = invT * invT * lane.startX + 2 * invT * t * lane.cpX + t * t * hub.x;
        const by = invT * invT * lane.startY + 2 * invT * t * lane.cpY + t * t * hub.y;

        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? '#D4AF37' : '#38BDF8';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(212, 175, 55, 0.22)' : 'rgba(56, 189, 248, 0.22)';
        ctx.fill();
      });

      // Aden Port Central Beacon
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#D4AF37';
      ctx.fill();

      // 6. Subtle Ambient Current Particles
      particles.forEach((p) => {
        if (!isPaused && !prefersReducedMotion && !isTabHidden) {
          p.x = (p.x + p.speedX + 1) % 1;
          p.y = (p.y + p.speedY + 1) % 1;
        }
        const px = p.x * width + currentMouseX * 0.25;
        const py = p.y * height + currentMouseY * 0.25;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(125, 211, 252, ${p.alpha})`
          : `rgba(14, 116, 144, ${p.alpha * 0.7})`;
        ctx.fill();
      });

      if (!isPaused && !prefersReducedMotion && !isTabHidden) {
        time += 1;
      }
      animationFrameId = requestAnimationFrame(drawFrame);
    };

    animationFrameId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isDark, isPaused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none select-none"
    />
  );
};

export default LivingMaritimeBackground;