import { useEffect, useRef } from "react";

interface Props {
  isActive: boolean;
}

export default function LiveWaveform({ isActive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const barsRef = useRef<number[]>(Array(40).fill(0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const barCount = 40;
      const barWidth = width / barCount - 2;

      for (let i = 0; i < barCount; i++) {
        if (isActive) {
          // Simulate audio waveform with smooth random values
          const target = Math.random() * 0.8 + 0.1;
          barsRef.current[i] += (target - barsRef.current[i]) * 0.15;
        } else {
          barsRef.current[i] *= 0.95;
        }

        const barHeight = barsRef.current[i] * height * 0.8;
        const x = i * (barWidth + 2);
        const y = (height - barHeight) / 2;

        // Gradient from accent to accent-light
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, isActive ? "#8b5cf6" : "#333");
        gradient.addColorStop(1, isActive ? "#7c3aed" : "#222");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={80}
      className="w-full max-w-lg h-20 opacity-80"
    />
  );
}
