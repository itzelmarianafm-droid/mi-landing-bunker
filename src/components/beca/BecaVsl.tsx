'use client';

// VSL configurable desde el panel (beca_config.vsl_url):
// YouTube / Vimeo → iframe (sin autoplay) · .mp4/.webm → <video>.
// Sin URL → placeholder del demo; el botón play baja al CTA.

type Src = { kind: 'iframe' | 'video'; src: string } | null;

export function parseVideo(raw: string): Src {
  const url = raw.trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (/\.(mp4|webm|mov)(\?|#|$)/i.test(url)) return { kind: 'video', src: url };

  let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i);
  if (m) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0` };

  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/i);
  if (m) return { kind: 'iframe', src: `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ''}` };

  return { kind: 'iframe', src: url };
}

export default function BecaVsl({ url }: { url: string }) {
  const v = parseVideo(url);

  if (v?.kind === 'video') {
    return (
      <div className="vsl">
        <video src={v.src} controls playsInline preload="metadata" />
      </div>
    );
  }

  if (v?.kind === 'iframe') {
    return (
      <div className="vsl">
        <iframe
          src={v.src}
          title="Video · Prospecta sin Rogar"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className="vsl">
      <span className="badge">Video · Prospecta sin Rogar</span>
      <div className="frame">
        <button
          type="button"
          className="play"
          aria-label="Ir al registro de la beca"
          onClick={() => document.getElementById('cta')?.scrollIntoView({ behavior: 'smooth' })}
        />
        <div className="ph">Aquí va tu VSL (video de ventas)</div>
      </div>
    </div>
  );
}
