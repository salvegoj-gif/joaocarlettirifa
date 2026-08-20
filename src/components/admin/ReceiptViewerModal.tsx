'use client';

import React from 'react';
import { Order } from '@/lib/types';
import { formatCurrency, formatPhone, formatDateTime, getWhatsAppLink } from '@/lib/utils';
import { X, Check, Trash2, ExternalLink, Download, MessageSquare } from 'lucide-react';

interface ReceiptViewerModalProps {
  order: Order | null;
  onClose: () => void;
  onApprove: (orderId: string) => void;
  onReject: (orderId: string) => void;
}

export function ReceiptViewerModal({
  order,
  onClose,
  onApprove,
  onReject,
}: ReceiptViewerModalProps) {
  if (!order) return null;

  const isPdf = order.receipt_url.includes('.pdf') || order.receipt_url.startsWith('data:application/pdf');

  const waApprovedMsg = `Olá ${order.buyer_name}! Confirmamos o seu pagamento da Rifa do João Carletti. Seus números (${order.selected_numbers.join(', ')}) estão 100% garantidos! Muito obrigado por ajudar o João Carletti a recomeçar! ❤️`;
  const waLink = getWhatsAppLink(order.buyer_phone, waApprovedMsg);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-stone-900 border border-stone-800 rounded-3xl overflow-hidden shadow-2xl my-auto flex flex-col md:flex-row max-h-[90vh]">
        {/* Left / Top: Receipt Image / Document Preview */}
        <div className="md:w-3/5 bg-black/60 p-4 flex flex-col items-center justify-center min-h-[300px] max-h-[50vh] md:max-h-full overflow-hidden border-b md:border-b-0 md:border-r border-stone-800 relative">
          {isPdf ? (
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center font-bold text-lg border border-rose-500/30">
                PDF
              </div>
              <div className="text-sm font-bold text-stone-300">
                Comprovante em Formato PDF
              </div>
              <a
                href={order.receipt_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs shadow transition"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir PDF em nova aba
              </a>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={order.receipt_url}
              alt="Comprovante de pagamento"
              className="max-w-full max-h-[450px] object-contain rounded-xl shadow-lg"
            />
          )}

          <a
            href={order.receipt_url}
            download={`comprovante_${order.buyer_name.replace(/\s+/g, '_')}`}
            target="_blank"
            rel="noreferrer"
            className="absolute top-4 left-4 p-2 rounded-xl bg-black/70 hover:bg-black text-white text-xs flex items-center gap-1 backdrop-blur border border-white/10"
            title="Baixar arquivo original"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>

        {/* Right / Bottom: Order Info & Actions */}
        <div className="md:w-2/5 p-6 flex flex-col justify-between space-y-6 overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Detalhes do Pedido
              </span>
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-xs text-stone-400 font-semibold">Comprador</div>
                <div className="text-lg font-black text-white">{order.buyer_name}</div>
              </div>

              <div>
                <div className="text-xs text-stone-400 font-semibold">WhatsApp</div>
                <div className="text-sm font-bold text-stone-200">
                  {formatPhone(order.buyer_phone)}
                </div>
              </div>

              <div>
                <div className="text-xs text-stone-400 font-semibold">Data / Hora</div>
                <div className="text-xs text-stone-300">
                  {formatDateTime(order.created_at)}
                </div>
              </div>

              <div>
                <div className="text-xs text-stone-400 font-semibold mb-1">
                  Números Escolhidos ({order.selected_numbers.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {order.selected_numbers.map((n) => (
                    <span
                      key={n}
                      className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold"
                    >
                      #{String(n).padStart(3, '0')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-stone-800/80 border border-stone-700/60 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-400">Valor Total:</span>
                <span className="text-xl font-black text-emerald-400">
                  {formatCurrency(order.total_amount)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-4 border-t border-stone-800">
            {order.status === 'pending' ? (
              <>
                <button
                  onClick={() => {
                    onApprove(order.id);
                    onClose();
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition active:scale-95"
                >
                  <Check className="w-5 h-5" />
                  Aprovar e Confirmar Números
                </button>

                <button
                  onClick={() => {
                    if (confirm('Deseja realmente recusar este pedido? Os números voltarão a ficar livres.')) {
                      onReject(order.id);
                      onClose();
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-2xl bg-stone-800 hover:bg-rose-950/50 text-rose-400 hover:text-rose-300 font-semibold text-xs flex items-center justify-center gap-1.5 border border-rose-900/30 transition"
                >
                  <Trash2 className="w-4 h-4" />
                  Recusar / Liberar Números
                </button>
              </>
            ) : order.status === 'approved' ? (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs font-bold text-center">
                  ✓ Pedido Aprovado e Confirmado
                </div>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  Avisar no WhatsApp
                </a>
                <button
                  onClick={() => {
                    if (confirm('Deseja revogar a aprovação deste pedido? Os números voltarão a ficar livres.')) {
                      onReject(order.id);
                      onClose();
                    }
                  }}
                  className="w-full py-2 px-3 text-stone-400 hover:text-rose-400 text-xs font-medium transition"
                >
                  Revogar Pedido (Tornar Livre)
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs font-bold text-center">
                  ✕ Pedido Recusado (Números Liberados)
                </div>
                <button
                  onClick={() => {
                    onApprove(order.id);
                    onClose();
                  }}
                  className="w-full py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Check className="w-4 h-4" />
                  Reaprovar Pedido
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
