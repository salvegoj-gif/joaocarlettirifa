'use client';

import React from 'react';
import { formatCurrency } from '@/lib/utils';
import { ArrowRight, Ticket as TicketIcon, X } from 'lucide-react';

interface FloatingSelectionBarProps {
  selectedNumbers: number[];
  ticketPrice: number;
  onProceed: () => void;
  onClear: () => void;
}

export function FloatingSelectionBar({
  selectedNumbers,
  ticketPrice,
  onProceed,
  onClear,
}: FloatingSelectionBarProps) {
  if (selectedNumbers.length === 0) return null;

  const total = selectedNumbers.length * ticketPrice;
  const sortedNumbers = [...selectedNumbers].sort((a, b) => a - b);

  return (
    <aside
      aria-label="Barra de seleção de números"
      className="fixed bottom-0 left-0 right-0 z-40 p-3 sm:p-4 bg-stone-950/95 backdrop-blur-xl border-t border-amber-500/30 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transition-all animate-in slide-in-from-bottom duration-300"
    >
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
        {/* Left: Selected numbers & preview */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center font-black shadow-lg">
              <TicketIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-stone-400 font-medium">
                {selectedNumbers.length} {selectedNumbers.length === 1 ? 'número selecionado' : 'números selecionados'}
              </div>
              <div className="text-xl sm:text-2xl font-black text-amber-400">
                {formatCurrency(total)}
              </div>
            </div>
          </div>

          {/* Badges preview */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[200px] sm:max-w-[320px] py-1">
            {sortedNumbers.map((num) => (
              <span
                key={num}
                className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold shrink-0"
              >
                #{String(num).padStart(3, '0')}
              </span>
            ))}
          </div>

          <button
            onClick={onClear}
            className="text-stone-400 hover:text-white p-1 rounded-lg hover:bg-white/10 sm:hidden"
            title="Limpar seleção"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Right: CTA Button */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={onClear}
            className="hidden sm:flex items-center gap-1 px-3 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white text-xs font-semibold transition"
          >
            <X className="w-4 h-4" />
            Limpar
          </button>

          <button
            onClick={onProceed}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition hover:scale-[1.02] active:scale-95"
          >
            <span>Avançar para Pagamento</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
