import Image from 'next/image';
import CtaButton from './CtaButton';
import { EXCHANGE_NOTE } from '@/config/offer';

export default function Hero() {
  return (
    <header className="hero">
      <div className="wrap">
        <div className="grid">
          <div>
            <div className="eyebrow">El Búnker del Vendedor · Membresía</div>
            <h1 className="disp">
              Deja de vender a <span className="o">ciegas</span>. Entrena cada
              semana y vuélvete un experto en generar prospectos y cerrar
              ventas.
            </h1>
            <p className="sub">
              Aprende a atraer a tu cliente ideal, presentar tu oferta con
              claridad, resolver objeciones y cerrar ventas con confianza.
            </p>
            <p className="sub">
              Además, fortalece tu mentalidad y liderazgo, y aprende a usar la
              inteligencia artificial para optimizar tu proceso comercial,
              ahorrar horas de trabajo y realizar tareas por las que antes
              necesitabas pagar a alguien más.
            </p>
            <CtaButton action="scroll" className="lg">
              Quiero entrar a la membresía
            </CtaButton>
            <p className="fx">{EXCHANGE_NOTE}</p>
            <div className="trust">
              <span>
                🎯 Mentores: <b>Paco Anguiano</b> y <b>Mariana Franco</b>
              </span>
              <span>
                📅 <b>Clases en vivo cada semana</b>
              </span>
              <span>🔒 Precio de fundador de por vida</span>
            </div>
          </div>
          <div className="photo">
            <Image
              src="/membresia/mariana-paco.png"
              alt="Paco Anguiano y Mariana Franco"
              width={620}
              height={754}
              priority
              sizes="(max-width: 820px) 360px, 468px"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
