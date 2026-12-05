'use client';

import { useEffect, useState } from 'react';
import CtaButton from './CtaButton';
import { PLANS, mxn } from '@/config/offer';

const mensual = PLANS.find((p) => p.key === 'mensual')!;
const anual = PLANS.find((p) => p.key === 'anual')!;

/** Barra fija superior: siempre visible, lleva a la sección de planes. */
export function TopBar() {
  return (
    <div className="mbar mbar-top">
      <div className="st">
        <span className="hide-sm">
          <span className="live">Membresía El Búnker</span> ·{' '}
        </span>
        Precio de fundador <b>de por vida</b>
      </div>
      <CtaButton action="scroll">Quiero ingresar</CtaButton>
    </div>
  );
}

/**
 * Barra fija inferior con los precios de ambos planes; lleva a la sección de
 * planes. Aparece cuando el botón del hero sale de pantalla, para nunca
 * taparlo en celulares chicos.
 */
export function BottomBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const heroBtn = document.querySelector('.membresia .hero .btn');
    if (!heroBtn) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      setShow(!entry.isIntersecting);
    });
    io.observe(heroBtn);
    return () => io.disconnect();
  }, []);

  return (
    <div className={show ? 'mbar mbar-bottom show' : 'mbar mbar-bottom'}>
      <div className="st">
        Mensual <b>{mxn(mensual.priceMXN)}</b>
        <span className="hide-sm"> MXN</span> · Anual{' '}
        <b>{mxn(anual.priceMXN)}</b>
        <span className="hide-sm"> MXN · 2 meses gratis + bonos</span>
      </div>
      <CtaButton action="scroll">Quiero ingresar</CtaButton>
    </div>
  );
}
