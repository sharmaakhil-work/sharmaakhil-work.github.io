"use client";

import { useEffect, useRef } from "react";

/**
 * A live token bucket: two services share one budget of 3,000 requests per minute.
 * The simulation runs in a canvas loop and writes counters straight to the DOM,
 * so nothing here re-renders React on each frame.
 */

const CAP_RPM = 3000;
const REQ_PER_DOT = 10; // each dot stands for 10 requests
const REFILL = CAP_RPM / 60 / REQ_PER_DOT; // dots per second (5)
const CAPACITY = 4; // burst size in dots (40 requests)
const WINDOW = 20; // seconds of history used for the admitted-rate readout
const TRAVEL = 0.9; // seconds from source to bucket, and bucket to vendor

type Dot = {
  from: 0 | 1;
  t: number; // seconds since phase start
  phase: "in" | "out" | "drop";
  y0: number;
};

type Colors = { fg: string; muted: string; line: string; accent: string; surface: string; mono: string };

function readColors(el: HTMLElement): Colors {
  const s = getComputedStyle(el);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return { fg: v("--fg"), muted: v("--muted"), line: v("--line"), accent: v("--accent"), surface: v("--surface"), mono: v("--font-geist-mono") || "ui-monospace" };
}

export function TokenBucket() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offeredRef = useRef(13897);
  const offeredOut = useRef<HTMLSpanElement>(null);
  const admittedOut = useRef<HTMLSpanElement>(null);
  const shedOut = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors = readColors(canvas);
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => (colors = readColors(canvas));
    mq.addEventListener("change", onScheme);

    let tokens = 0;
    let dots: Dot[] = [];
    const admits: number[] = [];
    const drops: number[] = [];
    let clock = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;

    const layout = () => {
      const srcX = 64;
      const bucketX = w * 0.5;
      const vendorX = w - 70;
      const ys = [h * 0.3, h * 0.7] as const;
      return { srcX, bucketX, vendorX, ys, midY: h * 0.5 };
    };

    const ease = (x: number) => 1 - Math.pow(1 - x, 2);

    const draw = () => {
      const { srcX, bucketX, vendorX, ys, midY } = layout();
      ctx.clearRect(0, 0, w, h);
      ctx.font = `11px ${colors.mono}, ui-monospace, monospace`;
      ctx.textBaseline = "middle";

      // wires
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const y of ys) {
        ctx.moveTo(srcX, y);
        ctx.bezierCurveTo(bucketX - 60, y, bucketX - 80, midY, bucketX - 26, midY);
      }
      ctx.moveTo(bucketX + 26, midY);
      ctx.lineTo(vendorX - 8, midY);
      ctx.stroke();

      // sources
      ctx.fillStyle = colors.muted;
      ctx.textAlign = "left";
      ys.forEach((y, i) => {
        ctx.beginPath();
        ctx.arc(srcX, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(i === 0 ? "service A" : "service B", srcX - 52, y - 18);
      });

      // bucket with token cells
      const bw = 44;
      const bh = 120;
      const bx = bucketX - bw / 2;
      const by = midY - bh / 2;
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by);
      ctx.stroke();
      const cell = (bh - 8) / CAPACITY;
      for (let i = 0; i < CAPACITY; i++) {
        const fill = Math.min(1, Math.max(0, tokens - i));
        if (fill <= 0) continue;
        ctx.globalAlpha = 0.25 + 0.75 * fill;
        ctx.fillStyle = colors.accent;
        ctx.fillRect(bx + 5, by + bh - 4 - (i + 1) * cell + 1.5, bw - 10, cell - 3);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.muted;
      ctx.textAlign = "center";
      ctx.fillText("shared bucket", bucketX, by - 14);

      // vendor
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(vendorX - 8, midY - 22, 56, 44);
      ctx.fillStyle = colors.muted;
      ctx.fillText("vendor", vendorX + 20, midY - 36);

      // dots
      for (const d of dots) {
        const y = ys[d.from];
        let x = 0;
        let yy = 0;
        let alpha = 1;
        let color = colors.fg;
        if (d.phase === "in") {
          const p = ease(Math.min(1, d.t / TRAVEL));
          // follow the bezier wire
          const t = p;
          const x0 = srcX, x1 = bucketX - 60, x2 = bucketX - 80, x3 = bucketX - 26;
          const y0 = y, y1 = y, y2 = midY, y3 = midY;
          const u = 1 - t;
          x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
          yy = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
        } else if (d.phase === "out") {
          const p = Math.min(1, d.t / TRAVEL);
          x = bucketX + 26 + (vendorX - 8 - bucketX - 26) * p;
          yy = midY;
          color = colors.accent;
        } else {
          x = bucketX - 30 - d.t * 30;
          yy = midY + 0.5 * 700 * d.t * d.t;
          alpha = Math.max(0, 1 - d.t / 0.7);
          color = colors.muted;
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, yy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

    const writeCounters = (admittedRpm: number, shed: number) => {
      if (offeredOut.current) offeredOut.current.textContent = fmt(offeredRef.current);
      if (admittedOut.current) admittedOut.current.textContent = fmt(admittedRpm);
      if (shedOut.current) shedOut.current.textContent = `${Math.round(shed * 100)}%`;
    };
    const analytic = () => {
      const o = offeredRef.current;
      writeCounters(Math.min(CAP_RPM, o), Math.max(0, 1 - CAP_RPM / o));
    };

    const simulate = (dt: number) => {
      clock += dt;

      tokens = Math.min(CAPACITY, tokens + REFILL * dt);

      // Poisson arrivals, split evenly across the two services
      const rate = offeredRef.current / 60 / REQ_PER_DOT;
      for (const from of [0, 1] as const) {
        if (Math.random() < (rate / 2) * dt) dots.push({ from, t: 0, phase: "in", y0: 0 });
      }

      for (const d of dots) {
        d.t += dt;
        if (d.phase === "in" && d.t >= TRAVEL) {
          if (tokens >= 1) {
            tokens -= 1;
            d.phase = "out";
            admits.push(clock);
          } else {
            d.phase = "drop";
            drops.push(clock);
          }
          d.t = 0;
        }
      }
      dots = dots.filter((d) => !((d.phase === "out" && d.t >= TRAVEL) || (d.phase === "drop" && d.t >= 0.7)));
      while (admits.length && admits[0] < clock - WINDOW) admits.shift();
      while (drops.length && drops[0] < clock - WINDOW) drops.shift();
    };

    const step = (now: number) => {
      simulate(Math.min(0.05, (now - last) / 1000));
      last = now;
      const total = admits.length + drops.length;
      writeCounters((admits.length * REQ_PER_DOT * 60) / WINDOW, total ? drops.length / total : 0);
      draw();
      if (visible) raf = requestAnimationFrame(step);
    };

    // Warm up off-screen so the readout opens in steady state, not mid-startup.
    for (let i = 0; i < 60 * (WINDOW + 5); i++) simulate(1 / 60);

    if (reduce) {
      tokens = CAPACITY / 2;
      draw();
      analytic();
    } else {
      raf = requestAnimationFrame(step);
    }

    // pause when off-screen
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was && !reduce) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(canvas);

    const slider = document.getElementById("offered-rpm") as HTMLInputElement | null;
    const onInput = () => {
      if (!slider) return;
      offeredRef.current = Number(slider.value);
      if (reduce) {
        draw();
        analytic();
      }
    };
    slider?.addEventListener("input", onInput);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", onScheme);
      slider?.removeEventListener("input", onInput);
    };
  }, []);

  return (
    <figure className="w-full rounded-[10px] border border-line bg-surface p-5 md:p-6">
      <canvas
        ref={canvasRef}
        className="block h-[240px] w-full md:h-[280px]"
        role="img"
        aria-label="Animation: two services send requests into one shared token bucket. Requests within the 3,000 per minute budget pass to the vendor; the rest are shed."
      />
      <div className="mt-4 grid grid-cols-3 gap-4 font-mono text-xs sm:text-sm">
        <div>
          <div className="text-muted">offered rpm</div>
          <span ref={offeredOut} className="text-lg tabular-nums text-fg">13,897</span>
        </div>
        <div>
          <div className="text-muted">admitted rpm</div>
          <span ref={admittedOut} className="text-lg tabular-nums text-accent">3,000</span>
        </div>
        <div>
          <div className="text-muted">shed</div>
          <span ref={shedOut} className="text-lg tabular-nums text-fg">78%</span>
        </div>
      </div>
      <label htmlFor="offered-rpm" className="mt-5 block text-sm text-muted">
        Drag to change incoming load
      </label>
      <input
        id="offered-rpm"
        type="range"
        min={1000}
        max={15000}
        step={1}
        defaultValue={13897}
        className="mt-2 w-full accent-[var(--accent)]"
      />
      <figcaption className="mt-4 text-sm leading-relaxed text-muted">
        A simulation of the token-bucket algorithm from my rate-limiting case study: two services, one shared 3,000 RPM budget.
      </figcaption>
    </figure>
  );
}
