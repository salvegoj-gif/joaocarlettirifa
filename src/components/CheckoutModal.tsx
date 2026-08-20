'use client';

import React, { useState, useRef } from 'react';
import { CampaignSettings } from '@/lib/types';
import { formatCurrency, formatPhone, cleanPhone, getWhatsAppLink } from '@/lib/utils';
import { submitOrder } from '@/lib/api';
import {
  X,
  Copy,
  Check,
  UploadCloud,
  FileCheck,
  AlertCircle,
  Loader2,
  Heart,
  Share2,
  QrCode,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedNumbers: number[];
  ticketPrice: number;
  settings: CampaignSettings;
  onOrderSuccess: (reservedNumbers: number[]) => void;
}

export function CheckoutModal({
  isOpen,
  onClose,
  selectedNumbers,
  ticketPrice,
  settings,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const [copiedPix, setCopiedPix] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderComplete, setOrderComplete] = useState(false);
  const [completedOrderNumbers, setCompletedOrderNumbers] = useState<number[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const totalAmount = selectedNumbers.length * ticketPrice;
  const sortedNumbers = [...selectedNumbers].sort((a, b) => a - b);
  const pixKey = settings.pix_key || 'joao.recomecar.rifa@gmail.com';

  // Dynamic QR Code API fallback if custom image is not provided
  const qrCodeUrl = settings.pix_qr_image_url
    ? settings.pix_qr_image_url
    : `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(pixKey)}`;

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 3000);
    } catch {
      // Fallback
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setReceiptFile(file);

      if (file.type.startsWith('image/')) {
        const previewUrl = URL.createObjectURL(file);
        setReceiptPreview(previewUrl);
      } else {
        setReceiptPreview(null);
      }
      setErrorMsg(null);
    }
  };

  const handleRemoveFile = () => {
    setReceiptFile(null);
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
      setReceiptPreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!buyerName.trim()) {
      setErrorMsg('Por favor, informe seu nome completo.');
      return;
    }

    const cleaned = cleanPhone(buyerPhone);
    if (cleaned.length < 10) {
      setErrorMsg('Por favor, informe um número de WhatsApp válido com DDD.');
      return;
    }

    if (!receiptFile) {
      setErrorMsg('É obrigatório anexar a foto ou arquivo do comprovante PIX.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitOrder({
        buyerName,
        buyerPhone,
        buyerEmail,
        selectedNumbers,
        totalAmount,
        receiptFile,
      });

      if (!result.success) {
        throw new Error(result.error || 'Erro ao enviar pedido.');
      }

      // Success
      setCompletedOrderNumbers([...selectedNumbers]);
      setOrderComplete(true);
      onOrderSuccess(selectedNumbers);

      // Trigger Celebration Confetti
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar envio';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShareWhatsApp = () => {
    const numbersList = completedOrderNumbers.map((n) => `#${String(n).padStart(3, '0')}`).join(', ');
    const shareText = `Acabei de participar da Rifa Solidária para ajudar o João Carletti a recomeçar e comprar a máquina de assar frango! ❤️ Meus números são: ${numbersList}. Venha ajudar também!`;
    const shareUrl = window.location.origin;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n\nParticipe aqui: ${shareUrl}`)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 bg-gradient-to-r from-amber-600 to-amber-700 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg sm:text-xl">
                {orderComplete ? 'Muito Obrigado pelo Apoio! ❤️' : 'Garantir Seus Números'}
              </h3>
              <p className="text-xs text-amber-100 font-medium">
                {orderComplete
                  ? 'Seu comprovante foi enviado para validação'
                  : 'Siga os passos abaixo para efetuar o PIX e enviar o comprovante'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {orderComplete ? (
            /* Success View */
            <div className="text-center py-6 space-y-6">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg border border-emerald-300">
                <Heart className="w-10 h-10 fill-emerald-500 text-emerald-500 animate-bounce" />
              </div>

              <div className="space-y-2">
                <h4 className="text-2xl font-black text-stone-900 dark:text-white">
                  Pedido Registrado com Sucesso!
                </h4>
                <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
                  Recebemos os seus dados e o comprovante de pagamento. Os seus números foram reservados no estado{' '}
                  <span className="font-bold text-amber-600 dark:text-amber-400">Pendente</span> e serão confirmados assim que o organizador conferir o PIX.
                </p>
              </div>

              {/* Reserved Numbers Badges */}
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider mb-2">
                  Seus Números Reservados
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {completedOrderNumbers.map((num) => (
                    <span
                      key={num}
                      className="px-3 py-1 rounded-xl bg-amber-500 text-white font-mono font-black text-sm shadow-sm"
                    >
                      #{String(num).padStart(3, '0')}
                    </span>
                  ))}
                </div>
              </div>

              {/* WhatsApp Share CTA */}
              <div className="space-y-3 pt-2">
                <button
                  onClick={handleShareWhatsApp}
                  className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition hover:scale-[1.01]"
                >
                  <Share2 className="w-5 h-5" />
                  Compartilhar Campanha no WhatsApp
                </button>

                <button
                  onClick={onClose}
                  className="w-full py-3 px-6 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-semibold text-sm transition"
                >
                  Fechar e Voltar à Rifa
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form & Instructions */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Summary Pill */}
              <div className="p-4 rounded-2xl bg-stone-100 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 font-semibold uppercase">
                    Números Selecionados ({selectedNumbers.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {sortedNumbers.map((num) => (
                      <span
                        key={num}
                        className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-mono text-xs font-bold"
                      >
                        #{String(num).padStart(3, '0')}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">Total a Pagar</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(totalAmount)}
                  </div>
                </div>
              </div>

              {/* PIX Payment Card */}
              <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/20 border-2 border-amber-300 dark:border-amber-700/50 space-y-4">
                <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300 text-sm uppercase tracking-wide">
                  <QrCode className="w-4 h-4" /> Passo 1: Realize o Pagamento PIX
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {/* QR Code */}
                  <div className="w-36 h-36 bg-white p-2 rounded-2xl shadow-md border border-amber-200 flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrCodeUrl}
                      alt="QR Code PIX"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>

                  {/* PIX Key Details */}
                  <div className="space-y-3 flex-1 w-full text-left">
                    <div>
                      <div className="text-xs font-semibold text-amber-800/80 dark:text-amber-400">
                        Titular / Recebedor:
                      </div>
                      <div className="text-sm font-bold text-stone-900 dark:text-white">
                        {settings.pix_receiver_name || 'Leandro Castanheiro'}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-amber-800/80 dark:text-amber-400">
                        Chave PIX ({settings.pix_key_type || 'Chave'}):
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          readOnly
                          value={pixKey}
                          className="w-full text-xs font-mono font-bold bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-700 px-3 py-2 rounded-xl text-stone-900 dark:text-white select-all focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition active:scale-95 shadow"
                        >
                          {copiedPix ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-white" />
                              Copiado!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copiar
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Fields: Name and Phone */}
              <div className="space-y-4">
                <div className="font-bold text-stone-900 dark:text-white text-sm uppercase tracking-wide">
                  Passo 2: Seus Dados para Contato
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                      Nome Completo <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Maria da Silva"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                      WhatsApp com DDD <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="(11) 99999-9999"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(formatPhone(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Step 3: Comprovante Upload */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-stone-900 dark:text-white text-sm uppercase tracking-wide flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-500" />
                    <span>Passo 3: Anexar Comprovante do PIX</span>
                    <span className="text-rose-500">*</span>
                  </div>
                  <span className="text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200">
                    Obrigatório
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!receiptFile ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-amber-500 dark:hover:border-amber-500 bg-stone-50/50 dark:bg-stone-800/30 hover:bg-amber-50/30 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 text-center transition cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-stone-800 dark:text-stone-200">
                      Clique para selecionar ou tirar foto do comprovante
                    </div>
                    <div className="text-xs text-stone-400">
                      Formatos aceitos: PNG, JPG, JPEG ou PDF (máx. 10MB)
                    </div>
                  </button>
                ) : (
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      {receiptPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={receiptPreview}
                          alt="Prévia do comprovante"
                          className="w-12 h-12 object-cover rounded-xl border border-emerald-300 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          PDF
                        </div>
                      )}
                      <div className="overflow-hidden">
                        <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate">
                          {receiptFile.name}
                        </div>
                        <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400">
                          {(receiptFile.size / 1024).toFixed(1)} KB • Pronto para envio
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-white dark:bg-stone-800 text-rose-600 hover:bg-rose-50 border border-rose-200 transition"
                    >
                      Trocar
                    </button>
                  </div>
                )}
              </div>

              {/* Error Message Alert */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-semibold text-xs transition"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !receiptFile}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition hover:scale-[1.02] active:scale-95"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Enviando Comprovante...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      <span>Confirmar e Enviar Pedido</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
