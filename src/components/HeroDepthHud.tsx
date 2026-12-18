"use client";

import { useEffect, useId, useRef, useState } from "react";

const MAX_DEPTH = 113;
const MIN_DEPTH = 12;
const DESCEND_MS = 14000;
const TURN_MS = 2000;
const ASCEND_MS = 14000;
const TOTAL_MS = DESCEND_MS + TURN_MS + ASCEND_MS;

const MARKS = [0, 20, 40, 60, 80, 100, 120] as const;

type Phase = "descend" | "turn" | "ascend";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/** Premium hero depth tape + CWT diver with turnaround (desktop HUD). */
export function HeroDepthHud() {
  const [depth, setDepth] = useState(18);
  const [progress, setProgress] = useState(0.12);
  /** 0° = head-down (descent); 180° = head-up (ascent). */
  const [orientDeg, setOrientDeg] = useState(0);
  const [phase, setPhase] = useState<Phase>("descend");
  const reduceMotion = useRef(false);

  useEffect(() => {
    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion.current) {
      setDepth(MAX_DEPTH);
      setProgress(0.72);
      setOrientDeg(0);
      setPhase("descend");
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) % TOTAL_MS;

      if (elapsed < DESCEND_MS) {
        const local = elapsed / DESCEND_MS;
        const p = easeInOutCubic(local);
        setPhase("descend");
        setProgress(p);
        setOrientDeg(0);
        setDepth(Math.round(MIN_DEPTH + p * (MAX_DEPTH - MIN_DEPTH)));
      } else if (elapsed < DESCEND_MS + TURN_MS) {
        const local = (elapsed - DESCEND_MS) / TURN_MS;
        const turned = easeInOutQuad(local);
        setPhase("turn");
        setProgress(1);
        setOrientDeg(turned * 180);
        setDepth(MAX_DEPTH);
      } else {
        const local = (elapsed - DESCEND_MS - TURN_MS) / ASCEND_MS;
        const p = easeInOutCubic(1 - local);
        setPhase("ascend");
        setProgress(p);
        setOrientDeg(180);
        setDepth(Math.round(MIN_DEPTH + p * (MAX_DEPTH - MIN_DEPTH)));
      }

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
        <span
          className={`hero-hud__wake${phase === "ascend" ? " hero-hud__wake--up" : ""}`}
        />
        <span className="hero-hud__bubble hero-hud__bubble--a" />
        <span className="hero-hud__bubble hero-hud__bubble--b" />
        <span className="hero-hud__bubble hero-hud__bubble--c" />
        <div
          className={`hero-hud__diver-orient${phase === "turn" ? " is-turning" : ""}`}
          style={{ transform: `rotate(${orientDeg}deg)` }}
        >
          <HeroDiverSilhouette className="hero-hud__diver" />
        </div>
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

/**
 * Side-view CWT silhouette, drawn head-down along +Y (depth).
 * Monofin trails toward surface (top of viewBox); hooded head + mask at bottom.
 */
function HeroDiverSilhouette({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const gBody = `hd-body-${uid}`;
  const gFin = `hd-fin-${uid}`;
  const gSuit = `hd-suit-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 72 180"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gBody} x1="15%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="50%" stopColor="#d2ebf2" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#7eafbd" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id={gSuit} x1="40%" y1="0%" x2="60%" y2="100%">
          <stop offset="0%" stopColor="#eef7fa" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#8fb9c7" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={gFin} x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stopColor="#2bb7cc" stopOpacity="0.65" />
          <stop offset="40%" stopColor="#a8e0ea" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#f5fcfe" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Monofin — wide competition blade trailing to surface */}
      <path
        d="M36 2C18 10 8 28 10 48c8-5 16-9 26-11 10 2 18 6 26 11 2-20-8-38-26-46Z"
        fill={`url(#${gFin})`}
      />
      <path
        d="M36 10c-9 5-15 16-14 30 5-3 10-6 14-7 4 1 9 4 14 7 1-14-5-25-14-30Z"
        fill="#e7f5f9"
        opacity="0.5"
      />
      {/* Fin rail / spine */}
      <path
        d="M36 12v36"
        stroke="#9fd0dc"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Ankle pocket into monofin */}
      <path
        d="M30 44c1 10 1.4 18 1.6 24h9c.2-6 .6-14 1.6-24-2.4-1-8-1-12.2 0Z"
        fill={`url(#${gSuit})`}
      />

      {/* Legs (streamlined, together) */}
      <path
        d="M28.5 66c1.2 18 1.8 32 2.2 42h10.6c.4-10 1-24 2.2-42-2.6-1.4-12.4-1.4-15 0Z"
        fill={`url(#${gSuit})`}
      />

      {/* Hips + torso */}
      <path
        d="M24 104c1.8 16 2.8 28 3.2 38h17.6c.4-10 1.4-22 3.2-38-3.6-2.2-20.4-2.2-24 0Z"
        fill={`url(#${gSuit})`}
      />
      {/* Chest highlight */}
      <path
        d="M29 106c.9 12 1.4 22 1.7 30h10.6c.3-8 .8-18 1.7-30-2-1-12-1-14 0Z"
        fill="#ffffff"
        opacity="0.22"
      />

      {/* Arms glued in streamline along the flanks (not akimbo) */}
      <path
        d="M25.5 108v28"
        fill="none"
        stroke={`url(#${gBody})`}
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M46.5 108v28"
        fill="none"
        stroke={`url(#${gBody})`}
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity="0.95"
      />

      {/* Neck */}
      <path
        d="M32 140c.35 5 .5 8 .65 11h6.7c.15-3 .3-6 .65-11-1.4-.7-6.2-.7-8 0Z"
        fill={`url(#${gSuit})`}
      />

      {/* Hood */}
      <path
        d="M27 148c1.5-6 5.5-10 9-11 3.5 1 7.5 5 9 11-2.8 2.2-12.4 2.2-18 0Z"
        fill={`url(#${gBody})`}
      />
      {/* Head / face block pointing to depth */}
      <ellipse cx="36" cy="158" rx="9.5" ry="12" fill={`url(#${gBody})`} />
      {/* Low-volume mask */}
      <path
        d="M28.5 156.5c1.2 4.5 4.2 7.5 7.5 8.2 3.3-.7 6.3-3.7 7.5-8.2-2.4-1.8-10.2-1.8-15 0Z"
        fill="#08141c"
        opacity="0.62"
      />
      <ellipse cx="36" cy="157.5" rx="5.2" ry="3.6" fill="#8ec9d8" opacity="0.55" />
      <path
        d="M33.2 156.2h5.6"
        stroke="#f2fbfe"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Lanyard hint toward the line */}
      <path
        d="M27 128H18"
        stroke="#b7dce6"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}
