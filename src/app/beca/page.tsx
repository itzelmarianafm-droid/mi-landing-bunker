import type { Metadata } from 'next';
import { getBecaConfig } from '@/lib/beca/db';
import { diaSemana, fechaTexto, fechaTextoMinuscula, horaInicio } from '@/lib/beca/config';
import BecaLanding from '@/components/beca/BecaLanding';

// Siempre fresco: los cambios del panel admin se ven de inmediato.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Beca Prospecta sin Rogar',
  description: 'Registro de beca para el workshop en vivo Prospecta sin Rogar de El Búnker del Vendedor.',
};

export default async function BecaPage() {
  const cfg = await getBecaConfig();
  return (
    <BecaLanding
      becasTotal={cfg.becasTotal}
      becasDisponibles={cfg.becasDisponibles}
      mostrarBarra={cfg.mostrarBarra}
      registroAbierto={cfg.registroAbierto}
      vslUrl={cfg.vslUrl}
      sesionInicio={cfg.sesionInicio}
      fecha={fechaTexto(cfg)}
      fechaMinuscula={fechaTextoMinuscula(cfg)}
      dia={diaSemana(cfg)}
      hora={horaInicio(cfg)}
      horario={cfg.sesionHoraTexto}
      zona={cfg.sesionZona}
    />
  );
}
