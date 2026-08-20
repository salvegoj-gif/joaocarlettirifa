'use client';

import React, { useState, useEffect } from 'react';
import { Ticket, TicketStatus } from '@/lib/types';
import { formatPhone } from '@/lib/utils';
import { X, Check, Trash2, Edit3 } from 'lucide-react';

interface EditTicketModalProps {
  ticket: Ticket | null;
  onClose: () => void;
  onSave: (number: number, status: TicketStatus, buyerName: string, buyerPhone: string) => void;
}

export function EditTicketModal({
  ticket,
  onClose,
  onSave,
}: EditTicketModalProps) {
  const [status, setStatus] = useState<TicketStatus>('available');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setBuyerName(ticket.buyer_name || '');
      setBuyerPhone(ticket.buyer_phone || '');
    }
  }, [ticket]);

  if (!ticket) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(ticket.number, status, buyerName, buyerPhone);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-2xl space-y-6 my-auto">
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center font-mono font-black text-lg">
              #{String(ticket.number).padStart(3, '0')}
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Editar Número Manualmente</h3>
              <p className="text-xs text-stone-400">Alterar status ou associar comprador direto</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-300">Status do Número</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('available')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border transition ${
                  status === 'available'
                    ? 'bg-emerald-600 border-emerald-500 text-white shadow'
                    : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-700'
                }`}
              >
                Livre
              </button>
              <button
                type="button"
                onClick={() => setStatus('pending')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border transition ${
                  status === 'pending'
                    ? 'bg-amber-600 border-amber-500 text-white shadow'
                    : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-700'
                }`}
              >
                Pendente
              </button>
              <button
                type="button"
                onClick={() => setStatus('paid')}
                className={`py-2 px-3 rounded-xl font-bold text-xs border transition ${
                  status === 'paid'
                    ? 'bg-rose-600 border-rose-500 text-white shadow'
                    : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-700'
                }`}
              >
                Pago
              </button>
            </div>
          </div>

          {status !== 'available' && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">Nome do Comprador</label>
                <input
                  type="text"
                  placeholder="Nome do apoiador"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">WhatsApp / Telefone</label>
                <input
                  type="text"
                  placeholder="(11) 99999-9999"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(formatPhone(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-stone-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-stone-400 hover:text-white text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow transition"
            >
              <Check className="w-4 h-4" />
              Salvar Alteração
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
