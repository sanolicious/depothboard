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
 * Single continuous CWT silhouette (head-down along +Y).
 * One filled outline: monofin → legs → torso/arms → hood/mask tip.
 */
function HeroDiverSilhouette({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const fill = `hd-fill-${uid}`;
  const sheen = `hd-sheen-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 80 200"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={fill} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor="#f7fcfe" stopOpacity="0.42" />
          <stop offset="28%" stopColor="#dff1f6" stopOpacity="0.92" />
          <stop offset="62%" stopColor="#c5e4ee" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#8eb9c8" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={sheen} x1="35%" y1="8%" x2="68%" y2="92%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/*
        One continuous organic outline — monofin flares into a single tapering
        body and hood tip (no stacked segments / forked appendages).
      */}
      <path
        fill={`url(#${fill})`}
        d="
          M40 3
          C24 6 11 18 8 34
          C6 44 12 52 22 54
          C27 56 30 62 31 74
          C32 96 32.5 120 33 140
          C33.5 152 34.5 164 36 174
          C37 182 38.5 190 40 196
          C41.5 190 43 182 44 174
          C45.5 164 46.5 152 47 140
          C47.5 120 48 96 49 74
          C50 62 53 56 58 54
          C68 52 74 44 72 34
          C69 18 56 6 40 3
          Z
        "
      />
      <path
        fill={`url(#${sheen})`}
        d="
          M40 16
          C35.5 22 34 40 33.5 66
          C33 100 33.5 132 35 158
          C36 172 38 184 40 192
          C42 184 44 172 45 158
          C46.5 132 47 100 46.5 66
          C46 40 44.5 22 40 16
          Z
        "
        opacity="0.4"
      />
      {/* Integrated mask glint on leading tip */}
      <ellipse cx="40" cy="184" rx="3.6" ry="2.8" fill="#071018" opacity="0.45" />
      <ellipse cx="40" cy="183.5" rx="2.1" ry="1.3" fill="#c5eaf3" opacity="0.55" />
    </svg>
  );
}
