'use client';

import React from 'react';
import { CampaignSettings } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Heart, Gift, Sparkles, ShieldCheck, Search, Lock } from 'lucide-react';
import Link from 'next/link';

interface HeaderProps {
  settings: CampaignSettings;
  totalPaidAmount: number;
  totalPaidCount: number;
  totalAvailableCount: number;
  onOpenMyNumbers: () => void;
}

export function Header({
  settings,
  totalPaidAmount,
  totalPaidCount,
  totalAvailableCount,
  onOpenMyNumbers,
}: HeaderProps) {
  const targetAmount = settings.target_amount || 5000;
  const progressPercent = Math.min(100, Math.round((totalPaidAmount / targetAmount) * 100));

  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-amber-700 via-amber-800 to-stone-900 text-white pb-12 pt-8 shadow-2xl">
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Top bar with quick actions */}
        <div className="flex items-center justify-between pb-6 border-b border-white/10 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-medium text-amber-200">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            Campanha Ativa & Segura
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenMyNumbers}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 transition backdrop-blur-sm text-white font-medium border border-white/15"
            >
              <Search className="w-3.5 h-3.5 text-amber-300" />
              Ver Meus Números
            </button>
            <Link
              href="/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/30 hover:bg-black/50 transition text-amber-200/90 font-medium border border-amber-500/30"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin
            </Link>
          </div>
        </div>

        {/* Main Banner Info */}
        <div className="mt-8 text-center sm:text-left grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs sm:text-sm font-semibold tracking-wide uppercase">
              <Heart className="w-4 h-4 fill-amber-400 text-amber-400" />
              Rifa Solidária
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              {settings.title}
            </h1>

            <p className="text-base sm:text-lg text-amber-100/90 leading-relaxed max-w-2xl font-light whitespace-pre-line">
              {settings.story}
            </p>

            {/* Prize Highlight Box */}
            <div className="mt-4 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center shrink-0 shadow-lg font-bold">
                <Gift className="w-6 h-6" />
              </div>
              <div className="space-y-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 font-bold text-amber-300 text-sm uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" /> Prêmio da Rifa
                </div>
                <p className="text-sm sm:text-base text-white/95 font-medium">
                  {settings.prize_description}
                </p>
                <p className="text-xs text-amber-200/80">
                  Apenas <strong>{settings.total_numbers} números</strong> no total por apenas{' '}
                  <strong className="text-white bg-amber-600/40 px-1.5 py-0.5 rounded">
                    {formatCurrency(settings.ticket_price)} cada
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {/* Goal & Statistics Card */}
          <div className="lg:col-span-4 w-full">
            <div className="bg-stone-900/80 backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl text-center space-y-5">
              <div className="text-xs uppercase font-bold text-amber-400 tracking-wider">
                Objetivo da Máquina de Assar Frango
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white">
                  {formatCurrency(totalPaidAmount)}
                </div>
                <div className="text-xs text-stone-400 mt-1">
                  Meta para a compra: <strong>{formatCurrency(targetAmount)}</strong>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-2">
                <div className="w-full h-3.5 bg-stone-800 rounded-full overflow-hidden p-0.5 border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-yellow-400 rounded-full transition-all duration-1000 shadow-md"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center text-xs font-semibold text-stone-300">
                  <span>{progressPercent}% arrecadado</span>
                  <span>{totalPaidCount} / {settings.total_numbers} confirmados</span>
                </div>
              </div>

              {/* Quick stats mini-grid */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-left">
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <div className="text-xs text-stone-400">Disponíveis</div>
                  <div className="text-lg font-bold text-emerald-400">{totalAvailableCount} números</div>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <div className="text-xs text-stone-400">Valor Unitário</div>
                  <div className="text-lg font-bold text-amber-300">{formatCurrency(settings.ticket_price)}</div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-stone-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Auditoria e sorteio 100% transparente</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
