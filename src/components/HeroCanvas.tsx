import { useEffect, useRef } from "react";

export function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let running = true;
    const colors = ["#9C5A3C33", "#C9A24D33", "#5E8FB433", "#6E7F4F2e", "#A8483A2a"];

    const resize = () => {
      const parent = canvas.parentElement;
      canvas.width = parent?.clientWidth || window.innerWidth;
      canvas.height = parent?.clientHeight || 520;
    };
    resize();

    const spots = Array.from({ length: 9 }, (_, i) => ({
      x: 0.1 + (i % 5) * 0.18,
      y: 0.2 + (i % 3) * 0.22,
      r: 80 + i * 18,
      c: colors[i % colors.length],
      p: i * 0.7,
    }));

    const paint = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#F4EDE0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const s of spots) {
        const dx = reduce ? 0 : Math.sin(t / 2400 + s.p) * 18;
        const dy = reduce ? 0 : Math.cos(t / 2800 + s.p) * 12;
        const g = ctx.createRadialGradient(
          s.x * canvas.width + dx,
          s.y * canvas.height + dy,
          10,
          s.x * canvas.width + dx,
          s.y * canvas.height + dy,
          s.r,
        );
        g.addColorStop(0, s.c);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x * canvas.width + dx, s.y * canvas.height + dy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      if (!running) return;
      paint(t);
      if (!reduce) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        running = entry.isIntersecting;
        if (running && !reduce) raf = requestAnimationFrame(loop);
        else cancelAnimationFrame(raf);
        if (running && reduce) paint(0);
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);
    paint(0);
    if (!reduce) raf = requestAnimationFrame(loop);

    const onResize = () => {
      resize();
      paint(performance.now());
    };
    window.addEventListener("resize", onResize);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
