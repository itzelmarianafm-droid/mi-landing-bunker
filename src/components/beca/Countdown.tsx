'use client';

import { useEffect, useState } from 'react';

// Contador regresivo hasta beca_config.sesion_inicio (se actualiza cada segundo).
// Al llegar a 0 avisa a la landing (onEnd) para ocultar el CTA.

const pad = (n: number) => String(n).padStart(2, '0');

function parts(ms: number) {
  let s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  return { d, h, m, s: s - m * 60 };
}

export default function Countdown({
  target,
  registroAbierto,
  onEnd,
}: {
  target: string;
  registroAbierto: boolean;
  onEnd: () => void;
}) {
  // null hasta montar en el navegador (evita desajustes de hidratación).
  const [left, setLeft] = useState<number | null>(null);
  const targetMs = Date.parse(target);

  useEffect(() => {
    if (Number.isNaN(targetMs)) return;
    const tick = () => {
      const diff = targetMs - Date.now();
      setLeft(Math.max(0, diff));
      return diff;
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(() => {
      if (tick() <= 0) window.clearInterval(id);
    }, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [targetMs]);

  const ended = left === 0;
  useEffect(() => {
    if (ended) onEnd();
  }, [ended, onEnd]);

  if (ended || !registroAbierto) {
    return (
      <div className="countdown-wrap">
        <div className="panel cd-done" role="status">
          <span className="rivb l" aria-hidden />
          <span className="rivb r" aria-hidden />
          {ended ? 'El taller está por comenzar' : 'Registro cerrado'}
        </div>
      </div>
    );
  }

  const { d, h, m, s } = parts(left ?? 0);
  const cells: [number, string][] = [
    [d, 'Días'],
    [h, 'Horas'],
    [m, 'Min'],
    [s, 'Seg'],
  ];

  return (
    <div className="countdown-wrap">
      <div className="cd-label">⏳ El taller en vivo empieza en</div>
      <div className="countdown" role="timer" aria-live="off">
        {cells.map(([v, u]) => (
          <div className="panel cd" key={u}>
            <span className="rivb l" aria-hidden />
            <span className="rivb r" aria-hidden />
            <div className="num">{left === null ? '00' : pad(v)}</div>
            <div className="u">{u}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
