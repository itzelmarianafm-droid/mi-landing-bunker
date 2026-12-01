import { Montserrat } from 'next/font/google';
import './beca.css';

// Tipografía de marca de la landing de beca (demo: Montserrat 400–900 + itálicas).
const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
});

export default function BecaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${montserrat.variable} beca`}>{children}</div>;
}
