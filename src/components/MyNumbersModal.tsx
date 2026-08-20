'use client';

import React, { useState, useMemo } from 'react';
import { Ticket, Order } from '@/lib/types';
import { formatPhone, cleanPhone, formatCurrency, formatDateTime } from '@/lib/utils';
import { X, Search, Ticket as TicketIcon, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface MyNumbersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  tickets: Ticket[];
}

export function MyNumbersModal({
  isOpen,
  onClose,
  orders,
  tickets,
}: MyNumbersModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  if (!isOpen) return null;

  const foundOrders = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const termCleaned = cleanPhone(searchTerm);
    const termLower = searchTerm.toLowerCase().trim();

    return orders.filter((order) => {
      const orderPhoneCleaned = cleanPhone(order.buyer_phone);
      const nameMatch = order.buyer_name.toLowerCase().includes(termLower);
      const phoneMatch = termCleaned.length >= 4 && orderPhoneCleaned.includes(termCleaned);
      return nameMatch || phoneMatch;
    });
  }, [orders, searchTerm]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      setHasSearched(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 bg-gradient-to-r from-stone-800 to-stone-900 text-white border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg">Consultar Meus Números</h3>
              <p className="text-xs text-stone-400">
                Digite seu telefone ou nome para ver os números comprados
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Search Box */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              placeholder="Digite seu WhatsApp ou Nome..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setHasSearched(true);
              }}
              className="flex-1 px-4 py-2.5 rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow transition"
            >
              Buscar
            </button>
          </form>

          {/* Results */}
          {hasSearched && (
            <div className="space-y-4">
              {foundOrders.length === 0 ? (
                <div className="text-center py-8 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-200 dark:border-stone-800 p-4">
                  <AlertCircle className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                  <div className="text-sm font-bold text-stone-800 dark:text-stone-200">
                    Nenhum pedido encontrado
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    Verifique se digitou o mesmo número de WhatsApp ou nome usado na compra.
                  </div>
                </div>
              ) : (
                foundOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-black text-stone-900 dark:text-white">
                          {order.buyer_name}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          {formatPhone(order.buyer_phone)} • {formatDateTime(order.created_at)}
                        </div>
                      </div>

                      {/* Status Badge */}
                      {order.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirmado
                        </span>
                      ) : order.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300">
                          <Clock className="w-3.5 h-3.5" />
                          Em Análise
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-300">
                          Recusado
                        </span>
                      )}
                    </div>

                    {/* Numbers List */}
                    <div>
                      <div className="text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
                        Números Escolhidos:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {order.selected_numbers.map((num) => (
                          <span
                            key={num}
                            className={`px-2.5 py-1 rounded-xl font-mono text-xs font-bold border ${
                              order.status === 'approved'
                                ? 'bg-emerald-500 text-white border-emerald-600'
                                : 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400'
                            }`}
                          >
                            #{String(num).padStart(3, '0')}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-xs text-stone-500 dark:text-stone-400 pt-1 border-t border-stone-200 dark:border-stone-700 flex justify-between">
                      <span>Total: {formatCurrency(order.total_amount)}</span>
                      <span>{order.selected_numbers.length} {order.selected_numbers.length === 1 ? 'número' : 'números'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
