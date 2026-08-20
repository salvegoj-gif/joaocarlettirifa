import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Rifa Solidária — Ajude o João Carletti a Recomeçar! 🙏',
  description:
    'Participe da nossa Rifa Solidária e ajude o João Carletti a comprar a máquina de assar frango para recomeçar o trabalho com dignidade. Concorra a um lindo kit especial!',
  openGraph: {
    title: 'Rifa Solidária — Ajude o João Carletti a Recomeçar! 🙏',
    description:
      'Participe e concorra a um kit especial! R$ 25,00 cada número. Apenas 200 números disponíveis.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-stone-950 text-stone-100">
        {children}
      </body>
    </html>
  );
}
