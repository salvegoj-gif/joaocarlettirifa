'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Ticket, Draw } from '@/lib/types';
import { formatPhone, formatDateTime, getWhatsAppLink } from '@/lib/utils';
import { saveDraw, clearDraws } from '@/lib/api';
import {
  Trophy,
  Sparkles,
  RotateCcw,
  Play,
  CheckCircle,
  MessageSquare,
  History,
  AlertCircle,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface RaffleDrawProps {
  tickets: Ticket[];
  draws: Draw[];
  onDrawsUpdated: (updatedDraws: Draw[]) => void;
}

// Função de geração de números verdadeiramente aleatória e criptograficamente segura (CSPRNG)
function getSecureRandomIndex(max: number): number {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function RaffleDraw({
  tickets,
  draws,
  onDrawsUpdated,
}: RaffleDrawProps) {
  const [prizeTitle, setPrizeTitle] = useState('Kit de Cuidados Pessoais, Café & Chocolates');
  const [onlyPaidTickets, setOnlyPaidTickets] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [displayNumber, setDisplayNumber] = useState<number | null>(null);
  const [currentWinner, setCurrentWinner] = useState<{
    number: number;
    name: string;
    phone: string;
  } | null>(null);

  const animationRef = useRef<NodeJS.Timeout | null>(null);

  // Eligible tickets pool
  const eligibleTickets = tickets.filter((t) => {
    if (onlyPaidTickets) {
      return t.status === 'paid' && t.buyer_name;
    }
    return (t.status === 'paid' || t.status === 'pending') && t.buyer_name;
  });

  const handleStartDraw = () => {
    if (eligibleTickets.length === 0) {
      alert('Não há números confirmados suficientes para realizar o sorteio!');
      return;
    }

    setIsDrawing(true);
    setCurrentWinner(null);

    // Seleciona o ganhador oficial com gerador criptograficamente seguro
    const winnerIndex = getSecureRandomIndex(eligibleTickets.length);
    const chosenTicket = eligibleTickets[winnerIndex];

    let speed = 50; // ms
    let iterations = 0;
    const maxIterations = 45;

    const runAnimation = () => {
      // Pick a random ticket from eligible to display on slot
      const tempIndex = Math.floor(Math.random() * eligibleTickets.length);
      setDisplayNumber(eligibleTickets[tempIndex].number);
      iterations++;

      if (iterations < maxIterations) {
        speed += 8; // deceleration
        animationRef.current = setTimeout(runAnimation, speed);
      } else {
        // Finish on winner
        setDisplayNumber(chosenTicket.number);
        setIsDrawing(false);

        const winnerData = {
          number: chosenTicket.number,
          name: chosenTicket.buyer_name || 'Apoiador da Rifa',
          phone: chosenTicket.buyer_phone || '',
        };
        setCurrentWinner(winnerData);

        // Save draw to history
        saveDraw({
          winner_number: winnerData.number,
          winner_name: winnerData.name,
          winner_phone: winnerData.phone,
          prize_title: prizeTitle,
          order_id: chosenTicket.order_id,
        }).then((saved) => {
          onDrawsUpdated([saved, ...draws]);
        });

        // Trigger Huge Fireworks Confetti
        try {
          const duration = 4 * 1000;
          const end = Date.now() + duration;

          const frame = () => {
            confetti({
              particleCount: 5,
              angle: 60,
              spread: 55,
              origin: { x: 0 },
            });
            confetti({
              particleCount: 5,
              angle: 120,
              spread: 55,
              origin: { x: 1 },
            });

            if (Date.now() < end) {
              requestAnimationFrame(frame);
            }
          };
          frame();
        } catch {
          // ignore
        }
      }
    };

    runAnimation();
  };

  const handleResetDraw = () => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    setIsDrawing(false);
    setDisplayNumber(null);
    setCurrentWinner(null);
  };

  const handleClearHistory = async () => {
    if (confirm('Deseja limpar todo o histórico de sorteios gravados?')) {
      await clearDraws();
      onDrawsUpdated([]);
    }
  };

  useEffect(() => {
    return () => {
      if (animationRef.current) clearTimeout(animationRef.current);
    };
  }, []);

  return (
    <div className="space-y-8">
      {/* Sorteador Machine Box */}
      <div className="relative overflow-hidden bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-500/30 rounded-3xl p-6 sm:p-10 shadow-2xl text-center space-y-8">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-500/30">
            <Trophy className="w-3.5 h-3.5" />
            Sorteador Oficial da Rifa
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Realizar Sorteio do Prêmio
          </h2>
          <p className="text-xs sm:text-sm text-stone-400">
            O sorteio seleciona aleatoriamente entre os participantes com números pagos e confirmados.
          </p>
        </div>

        {/* Prize Selector */}
        <div className="max-w-md mx-auto space-y-2 text-left">
          <label className="text-xs font-bold text-stone-400">
            Descrição do Prêmio a Sortear:
          </label>
          <input
            type="text"
            value={prizeTitle}
            disabled={isDrawing}
            onChange={(e) => setPrizeTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-stone-800 border border-stone-700 text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Big Slot Display */}
        <div className="py-4">
          <div className="inline-flex flex-col items-center justify-center p-8 sm:p-12 rounded-3xl bg-stone-950 border-4 border-amber-500/50 shadow-[0_0_50px_rgba(245,158,11,0.2)] min-w-[260px] sm:min-w-[340px]">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">
              {isDrawing ? 'Sorteando...' : currentWinner ? '🎉 NÚMERO VENCEDOR 🎉' : 'NÚMERO DA SORTE'}
            </span>

            <div className="text-6xl sm:text-8xl font-black font-mono tracking-tighter text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]">
              {displayNumber !== null
                ? `#${String(displayNumber).padStart(3, '0')}`
                : '---'}
            </div>

            <div className="mt-4 text-xs text-stone-400 font-medium">
              {eligibleTickets.length} números concorrendo neste momento
            </div>
          </div>
        </div>

        {/* Winner Announcement Card */}
        {currentWinner && (
          <div className="max-w-lg mx-auto p-6 rounded-3xl bg-gradient-to-br from-amber-500/20 via-emerald-500/20 to-stone-900 border-2 border-amber-400 shadow-2xl animate-in zoom-in-95 duration-300 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-400 text-stone-950 mx-auto flex items-center justify-center font-black shadow-lg">
              <Award className="w-8 h-8" />
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider font-extrabold text-amber-300">
                Parabéns ao Grande Ganhador!
              </div>
              <h3 className="text-2xl font-black text-white mt-1">
                {currentWinner.name}
              </h3>
              <div className="text-sm font-semibold text-emerald-400 mt-0.5">
                Número #{String(currentWinner.number).padStart(3, '0')} • {formatPhone(currentWinner.phone)}
              </div>
              <div className="text-xs text-stone-300 mt-2 font-medium">
                Prêmio: <strong>{prizeTitle}</strong>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              {currentWinner.phone && (
                <a
                  href={getWhatsAppLink(
                    currentWinner.phone,
                    `🎉 Olá ${currentWinner.name}! Parabéns!! Seu número #${String(currentWinner.number).padStart(3, '0')} acaba de ser sorteado como o GANHADOR da Rifa do João Carletti (${prizeTitle})! ❤️ Entre em contato conosco para combinar a entrega do prêmio.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  Notificar Ganhador no WhatsApp
                </a>
              )}
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {!isDrawing && !currentWinner ? (
            <button
              onClick={handleStartDraw}
              disabled={eligibleTickets.length === 0}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-black text-base sm:text-lg flex items-center gap-2.5 shadow-xl shadow-amber-950/60 transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-6 h-6 fill-stone-950" />
              Girar e Sortear Vencedor!
            </button>
          ) : isDrawing ? (
            <div className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-stone-800 text-amber-300 font-bold text-sm">
              <Sparkles className="w-5 h-5 animate-spin" />
              Sorteando número da sorte...
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={handleResetDraw}
                className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm flex items-center gap-2 shadow transition hover:scale-105 active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                Rearmar / Novo Sorteio
              </button>
            </div>
          )}
        </div>

        {/* Eligibility Checkbox */}
        <div className="pt-4 border-t border-stone-800 flex items-center justify-center gap-2 text-xs text-stone-400">
          <input
            type="checkbox"
            id="onlyPaid"
            checked={onlyPaidTickets}
            disabled={isDrawing}
            onChange={(e) => setOnlyPaidTickets(e.target.checked)}
            className="rounded border-stone-700 text-amber-500 focus:ring-amber-500"
          />
          <label htmlFor="onlyPaid" className="cursor-pointer select-none">
            Sortear exclusivamente entre números com pagamento <strong>CONFIRMADO</strong> ({tickets.filter(t => t.status === 'paid').length} números)
          </label>
        </div>
      </div>

      {/* History of Draws */}
      <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <History className="w-5 h-5 text-amber-400" />
            Histórico de Sorteios Realizados
          </div>
          {draws.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="text-xs text-stone-400 hover:text-rose-400 font-medium transition"
            >
              Limpar Histórico
            </button>
          )}
        </div>

        {draws.length === 0 ? (
          <div className="text-center py-8 text-stone-500 text-xs">
            Nenhum sorteio foi gravado até o momento.
          </div>
        ) : (
          <div className="space-y-3">
            {draws.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-2xl bg-stone-950 border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-mono font-black text-lg">
                    #{String(d.winner_number).padStart(3, '0')}
                  </div>
                  <div>
                    <div className="text-sm font-black text-white">{d.winner_name}</div>
                    <div className="text-xs text-stone-400">
                      {d.winner_phone ? formatPhone(d.winner_phone) : 'Telefone não informado'} • Prêmio: {d.prize_title}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-stone-500 flex sm:flex-col items-center sm:items-end justify-between">
                  <span>Sorteado em:</span>
                  <span className="font-semibold text-stone-400">
                    {formatDateTime(d.drawn_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
