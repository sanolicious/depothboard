"use client";

import { useEffect, useRef, useState } from "react";

const MAX_DEPTH = 113;
const MIN_DEPTH = 12;
const CYCLE_MS = 16000;

const MARKS = [0, 20, 40, 60, 80, 100, 120] as const;

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Premium hero depth tape + live readout (no diver graphic). */
export function HeroDepthHud() {
  const [depth, setDepth] = useState(18);
  const [progress, setProgress] = useState(0.12);
  const reduceMotion = useRef(false);

  useEffect(() => {
    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion.current) {
      setDepth(MAX_DEPTH);
      setProgress(0.72);
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) % (CYCLE_MS * 2);
      const half = CYCLE_MS;
      const goingDown = elapsed < half;
      const local = goingDown ? elapsed / half : (elapsed - half) / half;
      const p = goingDown ? easeInOutCubic(local) : easeInOutCubic(1 - local);
      setProgress(p);
      setDepth(Math.round(MIN_DEPTH + p * (MAX_DEPTH - MIN_DEPTH)));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const travelerTop = `calc(8% + ${progress * 68}%)`;

  return (
    <div className="hero-hud" aria-hidden="true">
      <div className="hero-hud__glow" />
      <div className="hero-hud__haze" />

      <div className="hero-hud__tape">
        <div className="hero-hud__cable" />
        <div className="hero-hud__cable-core" />
        <ul className="hero-hud__marks">
          {MARKS.map((m) => (
            <li
              key={m}
              className="hero-hud__mark"
              style={{ top: `${(m / 120) * 100}%` }}
            >
              <span className="hero-hud__tick hero-hud__tick--major" />
              <span className="hero-hud__label">{m}</span>
            </li>
          ))}
          {Array.from({ length: 24 }, (_, i) => {
            const m = (i + 1) * 5;
            if (m % 20 === 0 || m > 120) return null;
            return (
              <li
                key={`m-${m}`}
                className="hero-hud__mark hero-hud__mark--minor"
                style={{ top: `${(m / 120) * 100}%` }}
              >
                <span className="hero-hud__tick" />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="hero-hud__traveler" style={{ top: travelerTop }}>
        <span className="hero-hud__marker" />
        <div className="hero-hud__readout">
          <div className="hero-hud__readout-depth">
            <b className="num">{depth}</b>
            <span>m</span>
          </div>
          <div className="hero-hud__readout-meta">
            <span className="hero-hud__pill">CWT</span>
            <span>Roatan · Diveye</span>
          </div>
          <span className="hero-hud__needle" />
        </div>
      </div>

      <div className="hero-hud__caption">
        <span>Depth</span>
        <span>0 — 120 m</span>
      </div>
    </div>
  );
}
