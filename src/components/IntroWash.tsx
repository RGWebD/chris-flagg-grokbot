import { useEffect, useRef, useState } from "react";

const SESSION_KEY = "flagg-intro-seen";

type Props = {
  onDone: () => void;
};

export function IntroWash({ onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sessionStorage.setItem(SESSION_KEY, "1");
    setLeaving(true);
    window.setTimeout(onDone, 420);
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      const t = window.setTimeout(finish, 700);
      return () => window.clearTimeout(t);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const pigments = ["#9C5A3C", "#C9A24D", "#5E8FB4", "#6E7F4F", "#A8483A", "#5A4634"];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const blooms = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.08 + Math.random() * 0.22,
      color: pigments[i % pigments.length],
      delay: i * 70,
    }));

    const draw = (now: number) => {
      const t = now - start;
      ctx.fillStyle = "#F4EDE0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const bloom of blooms) {
        const local = Math.max(0, t - bloom.delay);
        const p = Math.min(1, local / 1400);
        const radius = bloom.r * Math.min(canvas.width, canvas.height) * (0.2 + p);
        const g = ctx.createRadialGradient(
          bloom.x * canvas.width,
          bloom.y * canvas.height,
          0,
          bloom.x * canvas.width,
          bloom.y * canvas.height,
          radius,
        );
        g.addColorStop(0, bloom.color + "99");
        g.addColorStop(0.55, bloom.color + "33");
        g.addColorStop(1, bloom.color + "00");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bloom.x * canvas.width, bloom.y * canvas.height, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (t < 2600) raf = requestAnimationFrame(draw);
      else finish();
    };
    raf = requestAnimationFrame(draw);

    const onKey = () => finish();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onKey);
    };
  }, []);

  return (
    <div className={`intro ${leaving ? "intro-leave" : ""}`} role="dialog" aria-label="Studio opening">
      <canvas ref={canvasRef} className="intro-canvas" />
      <div className="intro-copy">
        <p className="eyebrow">A living sketchbook</p>
        <h1>Flagg Studio</h1>
        <p className="intro-sub">The Living Archive of Christopher D. Flagg</p>
        <button type="button" className="text-btn" onClick={finish}>
          Enter the studio
        </button>
      </div>
    </div>
  );
}

export function shouldShowIntro(): boolean {
  return sessionStorage.getItem(SESSION_KEY) !== "1";
}
