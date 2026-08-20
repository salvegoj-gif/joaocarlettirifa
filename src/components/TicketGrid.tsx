'use client';

import React, { useState, useMemo } from 'react';
import { Ticket } from '@/lib/types';
import { Check, Clock, Sparkles, Filter, Search, RotateCcw, Shield } from 'lucide-react';

interface TicketGridProps {
  tickets: Ticket[];
  selectedNumbers: number[];
  onToggleNumber: (num: number) => void;
  onSelectRandom: (count: number) => void;
  onClearSelection: () => void;
}

type FilterType = 'all' | 'available' | 'pending' | 'paid' | 'selected';

export function TicketGrid({
  tickets,
  selectedNumbers,
  onToggleNumber,
  onSelectRandom,
  onClearSelection,
}: TicketGridProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const counts = useMemo(() => {
    let available = 0;
    let pending = 0;
    let paid = 0;
    tickets.forEach((t) => {
      if (t.status === 'available') available++;
      else if (t.status === 'pending') pending++;
      else if (t.status === 'paid') paid++;
    });
    return { available, pending, paid, total: tickets.length };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Search filter
      if (searchTerm.trim() !== '') {
        const numStr = ticket.number.toString();
        if (!numStr.includes(searchTerm.trim())) {
          return false;
        }
      }

      // Status filter
      if (activeFilter === 'available') return ticket.status === 'available';
      if (activeFilter === 'pending') return ticket.status === 'pending';
      if (activeFilter === 'paid') return ticket.status === 'paid';
      if (activeFilter === 'selected') return selectedNumbers.includes(ticket.number);
      return true;
    });
  }, [tickets, activeFilter, searchTerm, selectedNumbers]);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Legend & Instructions */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 dark:border-stone-800 pb-6">
          <div>
            <h2 className="text-2xl font-black text-stone-900 dark:text-white flex items-center gap-2">
              <span>Escolha seus números da sorte</span>
              <Sparkles className="w-5 h-5 text-amber-500" />
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
              Toque nos números livres para selecionar. Você pode escolher quantos quiser!
            </p>
          </div>

          {/* Quick random pick buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone-400 mr-1 hidden sm:inline">
              Sugestão rápida:
            </span>
            <button
              onClick={() => onSelectRandom(1)}
              className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold text-xs border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition shadow-sm"
            >
              +1 Aleatório
            </button>
            <button
              onClick={() => onSelectRandom(3)}
              className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold text-xs border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition shadow-sm"
            >
              +3 Números
            </button>
            <button
              onClick={() => onSelectRandom(5)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-semibold text-xs hover:bg-amber-600 transition shadow-sm"
            >
              +5 Números ✨
            </button>
            {selectedNumbers.length > 0 && (
              <button
                onClick={onClearSelection}
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-medium text-xs hover:bg-stone-200 transition flex items-center gap-1"
                title="Limpar seleção"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Status Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40">
            <div className="w-5 h-5 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              ✓
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                Disponível
              </div>
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400">
                {counts.available} números livres
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40">
            <div className="w-5 h-5 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <Clock className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                Pendente
              </div>
              <div className="text-[11px] text-amber-700/80 dark:text-amber-400">
                {counts.pending} em conferência
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40">
            <div className="w-5 h-5 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <Shield className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-900 dark:text-rose-300">
                Confirmado
              </div>
              <div className="text-[11px] text-rose-700/80 dark:text-rose-400">
                {counts.paid} já pagos
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40">
            <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              ★
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                Sua Escolha
              </div>
              <div className="text-[11px] text-indigo-700/80 dark:text-indigo-400">
                {selectedNumbers.length} selecionados
              </div>
            </div>
          </div>
        </div>

        {/* Filter bar and search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs font-semibold">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeFilter === 'all'
                  ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-stone-200'
              }`}
            >
              Todos ({counts.total})
            </button>
            <button
              onClick={() => setActiveFilter('available')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeFilter === 'available'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-stone-200'
              }`}
            >
              Livres ({counts.available})
            </button>
            <button
              onClick={() => setActiveFilter('pending')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeFilter === 'pending'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-stone-200'
              }`}
            >
              Pendentes ({counts.pending})
            </button>
            <button
              onClick={() => setActiveFilter('paid')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeFilter === 'paid'
                  ? 'bg-rose-600 text-white'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-stone-200'
              }`}
            >
              Confirmados ({counts.paid})
            </button>
            {selectedNumbers.length > 0 && (
              <button
                onClick={() => setActiveFilter('selected')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  activeFilter === 'selected'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-stone-200'
                }`}
              >
                Selecionados ({selectedNumbers.length})
              </button>
            )}
          </div>

          {/* Search box */}
          <div className="relative min-w-[180px]">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              min={1}
              max={200}
              placeholder="Buscar número..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* 200 Numbers Grid */}
        <div className="pt-2">
          {filteredTickets.length === 0 ? (
            <div className="text-center py-12 text-stone-400 text-sm">
              Nenhum número encontrado para o filtro aplicado.
            </div>
          ) : (
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 sm:gap-2.5">
              {filteredTickets.map((ticket) => {
                const isSelected = selectedNumbers.includes(ticket.number);
                const isAvailable = ticket.status === 'available';
                const isPending = ticket.status === 'pending';
                const isPaid = ticket.status === 'paid';

                // Formatting number with 3 digits, e.g. 001, 042, 200
                const formattedNum = String(ticket.number).padStart(3, '0');

                let buttonStyle = '';
                if (isSelected) {
                  buttonStyle =
                    'bg-indigo-600 text-white ring-4 ring-indigo-300 dark:ring-indigo-800/60 font-black shadow-lg scale-105 z-10';
                } else if (isAvailable) {
                  buttonStyle =
                    'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800/60 hover:bg-emerald-100 hover:border-emerald-400 dark:hover:bg-emerald-900/60 hover:scale-105 active:scale-95 shadow-sm cursor-pointer';
                } else if (isPending) {
                  buttonStyle =
                    'bg-amber-100/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-800/40 opacity-70 cursor-not-allowed';
                } else if (isPaid) {
                  buttonStyle =
                    'bg-rose-100/60 dark:bg-rose-950/20 text-rose-800 dark:text-rose-400 border border-rose-300/50 dark:border-rose-900/40 opacity-50 cursor-not-allowed line-through';
                }

                return (
                  <button
                    key={ticket.number}
                    disabled={!isAvailable && !isSelected}
                    onClick={() => onToggleNumber(ticket.number)}
                    aria-label={`Número ${ticket.number} - ${ticket.status}`}
                    title={
                      isSelected
                        ? `Número ${ticket.number} (Selecionado por você)`
                        : isAvailable
                        ? `Número ${ticket.number} (Disponível - clique para escolher)`
                        : isPending
                        ? `Número ${ticket.number} (Pendente - comprovante em análise)`
                        : `Número ${ticket.number} (Confirmado / Pago)`
                    }
                    className={`relative flex flex-col items-center justify-center h-14 sm:h-16 rounded-2xl transition-all duration-200 select-none ${buttonStyle}`}
                  >
                    {/* Badge / Status Icon */}
                    {isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-yellow-400 text-stone-900 rounded-full flex items-center justify-center text-[10px] font-bold shadow">
                        ★
                      </span>
                    )}

                    {isPending && (
                      <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 absolute top-1.5 right-1.5" />
                    )}

                    <span className="text-sm sm:text-base font-bold tracking-tight">
                      {formattedNum}
                    </span>

                    <span className="text-[9px] uppercase font-semibold tracking-wider opacity-75">
                      {isSelected
                        ? 'ESCOLHIDO'
                        : isAvailable
                        ? 'LIVRE'
                        : isPending
                        ? 'EM ANÁLISE'
                        : 'PAGO'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
