'use client';

import React, { useState, useMemo } from 'react';
import { Ticket, Order, CampaignSettings, Draw, TicketStatus } from '@/lib/types';
import { formatCurrency, formatPhone, formatDateTime, getWhatsAppLink } from '@/lib/utils';
import {
  updateOrderStatus,
  updateSingleTicket,
  updateCampaignSettings,
} from '@/lib/api';
import { ReceiptViewerModal } from './ReceiptViewerModal';
import { EditTicketModal } from './EditTicketModal';
import { RaffleDraw } from './RaffleDraw';
import {
  LayoutDashboard,
  ClipboardList,
  Grid,
  Trophy,
  Settings,
  DollarSign,
  Clock,
  CheckCircle2,
  Users,
  Search,
  ExternalLink,
  MessageSquare,
  Check,
  X,
  FileSpreadsheet,
  LogOut,
  Save,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface AdminDashboardProps {
  initialTickets: Ticket[];
  initialOrders: Order[];
  initialSettings: CampaignSettings;
  initialDraws: Draw[];
  onLogout: () => void;
}

type TabType = 'orders' | 'tickets' | 'draw' | 'settings';

export function AdminDashboard({
  initialTickets,
  initialOrders,
  initialSettings,
  initialDraws,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('orders');
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [settings, setSettings] = useState<CampaignSettings>(initialSettings);
  const [draws, setDraws] = useState<Draw[]>(initialDraws);

  // Filter & Search states
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [viewingReceiptOrder, setViewingReceiptOrder] = useState<Order | null>(null);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<CampaignSettings>(initialSettings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSavedSuccess, setSettingsSavedSuccess] = useState(false);

  // Computed metrics
  const metrics = useMemo(() => {
    let paidAmount = 0;
    let pendingAmount = 0;
    let paidTicketsCount = 0;
    let pendingTicketsCount = 0;
    let availableTicketsCount = 0;

    tickets.forEach((t) => {
      if (t.status === 'paid') {
        paidAmount += settings.ticket_price;
        paidTicketsCount++;
      } else if (t.status === 'pending') {
        pendingAmount += settings.ticket_price;
        pendingTicketsCount++;
      } else {
        availableTicketsCount++;
      }
    });

    const uniqueBuyers = new Set(
      orders.filter((o) => o.status === 'approved').map((o) => o.buyer_phone)
    ).size;

    return {
      paidAmount,
      pendingAmount,
      paidTicketsCount,
      pendingTicketsCount,
      availableTicketsCount,
      uniqueBuyers,
      totalOrders: orders.length,
      pendingOrdersCount: orders.filter((o) => o.status === 'pending').length,
    };
  }, [tickets, orders, settings.ticket_price]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderFilter !== 'all' && order.status !== orderFilter) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchesName = order.buyer_name.toLowerCase().includes(q);
        const matchesPhone = order.buyer_phone.includes(q);
        const matchesNumber = order.selected_numbers.some((n) => n.toString() === q);
        return matchesName || matchesPhone || matchesNumber;
      }
      return true;
    });
  }, [orders, orderFilter, searchQuery]);

  // Handler: Approve Order
  const handleApproveOrder = async (orderId: string) => {
    const res = await updateOrderStatus(orderId, 'approved');
    if (res.success) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'approved' as const } : o))
      );
      const targetOrder = orders.find((o) => o.id === orderId);
      if (targetOrder) {
        setTickets((prev) =>
          prev.map((t) =>
            targetOrder.selected_numbers.includes(t.number)
              ? { ...t, status: 'paid' as const, buyer_name: targetOrder.buyer_name, buyer_phone: targetOrder.buyer_phone }
              : t
          )
        );
      }
    }
  };

  // Handler: Reject / Revoke Order
  const handleRejectOrder = async (orderId: string) => {
    const res = await updateOrderStatus(orderId, 'rejected');
    if (res.success) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'rejected' as const } : o))
      );
      const targetOrder = orders.find((o) => o.id === orderId);
      if (targetOrder) {
        setTickets((prev) =>
          prev.map((t) =>
            targetOrder.selected_numbers.includes(t.number)
              ? { ...t, status: 'available' as const, order_id: null, buyer_name: null, buyer_phone: null }
              : t
          )
        );
      }
    }
  };

  // Handler: Save manual ticket change
  const handleSaveTicket = async (
    number: number,
    status: TicketStatus,
    buyerName: string,
    buyerPhone: string
  ) => {
    const res = await updateSingleTicket(number, status, buyerName, buyerPhone);
    if (res.success) {
      setTickets((prev) =>
        prev.map((t) =>
          t.number === number
            ? {
                ...t,
                status,
                buyer_name: status === 'available' ? null : buyerName,
                buyer_phone: status === 'available' ? null : buyerPhone,
              }
            : t
        )
      );
    }
  };

  // Handler: Save Campaign Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const updated = await updateCampaignSettings(settingsForm);
      setSettings(updated);
      setSettingsSavedSuccess(true);
      setTimeout(() => setSettingsSavedSuccess(false), 3000);
    } catch {
      alert('Erro ao salvar configurações');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Numero', 'Status', 'Comprador', 'Telefone', 'Valor'];
    const rows = tickets.map((t) => [
      t.number,
      t.status === 'paid' ? 'Pago' : t.status === 'pending' ? 'Pendente' : 'Livre',
      t.buyer_name || '',
      t.buyer_phone || '',
      t.status === 'paid' ? settings.ticket_price : '0',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map(item => `"${item}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `relatorio_rifa_joao_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 pb-20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-stone-900/90 backdrop-blur-xl border-b border-stone-800 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-full transition"
            >
              ← Ir para a Página Pública
            </Link>
            <span className="text-stone-700 hidden sm:inline">|</span>
            <span className="text-sm font-black text-white tracking-tight hidden sm:inline">
              Painel de Controle • Rifa do João Carletti
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition border border-stone-700"
              title="Baixar planilha CSV de participantes"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>

            <button
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Total Arrecadado Confirmado */}
          <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-5 shadow-lg relative overflow-hidden">
            <div className="flex items-center justify-between text-stone-400 text-xs font-bold uppercase tracking-wider">
              <span>Confirmado</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 mt-2">
              {formatCurrency(metrics.paidAmount)}
            </div>
            <div className="text-xs text-stone-400 mt-1">
              {metrics.paidTicketsCount} de {settings.total_numbers} números confirmados
            </div>
          </div>

          {/* Card 2: Em Conferência / Pendente */}
          <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-5 shadow-lg relative overflow-hidden">
            <div className="flex items-center justify-between text-stone-400 text-xs font-bold uppercase tracking-wider">
              <span>Em Análise</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-400 mt-2">
              {formatCurrency(metrics.pendingAmount)}
            </div>
            <div className="text-xs text-stone-400 mt-1">
              {metrics.pendingOrdersCount} pedidos aguardando validação
            </div>
          </div>

          {/* Card 3: Números Livres */}
          <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-5 shadow-lg relative overflow-hidden">
            <div className="flex items-center justify-between text-stone-400 text-xs font-bold uppercase tracking-wider">
              <span>Disponíveis</span>
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-2">
              {metrics.availableTicketsCount}
            </div>
            <div className="text-xs text-stone-400 mt-1">
              números ainda livres para compra
            </div>
          </div>

          {/* Card 4: Apoiadores */}
          <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-5 shadow-lg relative overflow-hidden">
            <div className="flex items-center justify-between text-stone-400 text-xs font-bold uppercase tracking-wider">
              <span>Apoiadores</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-2">
              {metrics.uniqueBuyers}
            </div>
            <div className="text-xs text-stone-400 mt-1">
              participantes confirmados
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-stone-800 pb-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 ${
              activeTab === 'orders'
                ? 'bg-amber-500 text-stone-950 shadow-lg'
                : 'bg-stone-900 text-stone-400 hover:text-white hover:bg-stone-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Pedidos & Comprovantes</span>
            {metrics.pendingOrdersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">
                {metrics.pendingOrdersCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 ${
              activeTab === 'tickets'
                ? 'bg-amber-500 text-stone-950 shadow-lg'
                : 'bg-stone-900 text-stone-400 hover:text-white hover:bg-stone-800'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Mapa de Números (200)</span>
          </button>

          <button
            onClick={() => setActiveTab('draw')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 ${
              activeTab === 'draw'
                ? 'bg-amber-500 text-stone-950 shadow-lg'
                : 'bg-stone-900 text-stone-400 hover:text-white hover:bg-stone-800'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Sorteador Ao Vivo</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 ${
              activeTab === 'settings'
                ? 'bg-amber-500 text-stone-950 shadow-lg'
                : 'bg-stone-900 text-stone-400 hover:text-white hover:bg-stone-800'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Configurações & PIX</span>
          </button>
        </div>

        {/* TAB 1: PEDIDOS & COMPROVANTES */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* Filters and Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto text-xs font-semibold">
                <button
                  onClick={() => setOrderFilter('pending')}
                  className={`px-3.5 py-2 rounded-xl transition ${
                    orderFilter === 'pending'
                      ? 'bg-amber-500 text-stone-950 font-bold'
                      : 'bg-stone-900 text-stone-400 hover:bg-stone-800'
                  }`}
                >
                  Pendentes ({orders.filter((o) => o.status === 'pending').length})
                </button>
                <button
                  onClick={() => setOrderFilter('approved')}
                  className={`px-3.5 py-2 rounded-xl transition ${
                    orderFilter === 'approved'
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-stone-900 text-stone-400 hover:bg-stone-800'
                  }`}
                >
                  Aprovados ({orders.filter((o) => o.status === 'approved').length})
                </button>
                <button
                  onClick={() => setOrderFilter('rejected')}
                  className={`px-3.5 py-2 rounded-xl transition ${
                    orderFilter === 'rejected'
                      ? 'bg-rose-600 text-white font-bold'
                      : 'bg-stone-900 text-stone-400 hover:bg-stone-800'
                  }`}
                >
                  Recusados ({orders.filter((o) => o.status === 'rejected').length})
                </button>
                <button
                  onClick={() => setOrderFilter('all')}
                  className={`px-3.5 py-2 rounded-xl transition ${
                    orderFilter === 'all'
                      ? 'bg-white text-stone-950 font-bold'
                      : 'bg-stone-900 text-stone-400 hover:bg-stone-800'
                  }`}
                >
                  Todos ({orders.length})
                </button>
              </div>

              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por nome, fone ou número..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white text-xs placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div className="text-center py-16 bg-stone-900/40 rounded-3xl border border-stone-800 space-y-2">
                <ClipboardList className="w-10 h-10 text-stone-600 mx-auto" />
                <div className="text-sm font-bold text-stone-300">
                  Nenhum pedido encontrado
                </div>
                <p className="text-xs text-stone-500">
                  Nenhum pedido cadastrado corresponde aos filtros ativos.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const waMsg = `Olá ${order.buyer_name}! Confirmamos o seu pagamento da Rifa do João Carletti. Seus números (${order.selected_numbers.join(', ')}) estão 100% garantidos! Muito obrigado por ajudar o João Carletti a recomeçar! ❤️`;
                  const waUrl = getWhatsAppLink(order.buyer_phone, waMsg);

                  return (
                    <div
                      key={order.id}
                      className="p-5 rounded-3xl bg-stone-900 border border-stone-800 hover:border-stone-700 transition space-y-4 shadow-xl"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Buyer Details */}
                        <div className="flex items-start gap-4">
                          {/* Receipt Thumbnail (Click opens modal) */}
                          <button
                            type="button"
                            onClick={() => setViewingReceiptOrder(order)}
                            className="relative w-16 h-16 rounded-2xl bg-black/60 border border-amber-500/30 overflow-hidden shrink-0 group hover:scale-105 transition"
                            title="Clique para ver o comprovante ampliado"
                          >
                            {order.receipt_url.includes('.pdf') ? (
                              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-rose-400 bg-rose-950/40">
                                PDF
                              </div>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={order.receipt_url}
                                alt="Miniatura do comprovante"
                                className="w-full h-full object-cover group-hover:opacity-80 transition"
                              />
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition text-[10px] font-bold text-white">
                              Ver
                            </div>
                          </button>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-extrabold text-base text-white">
                                {order.buyer_name}
                              </h4>
                              {order.status === 'pending' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  Pendente
                                </span>
                              )}
                              {order.status === 'approved' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  Aprovado
                                </span>
                              )}
                              {order.status === 'rejected' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                  Recusado
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-stone-400">
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                {formatPhone(order.buyer_phone)}
                              </a>
                              <span>•</span>
                              <span>{formatDateTime(order.created_at)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Order Total & Quick Actions */}
                        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-stone-800">
                          <div className="text-right">
                            <div className="text-xs text-stone-400">Valor Pago</div>
                            <div className="text-xl font-black text-emerald-400">
                              {formatCurrency(order.total_amount)}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Ver Comprovante */}
                            <button
                              onClick={() => setViewingReceiptOrder(order)}
                              className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                              Comprovante
                            </button>

                            {order.status === 'pending' ? (
                              <>
                                <button
                                  onClick={() => handleApproveOrder(order.id)}
                                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition active:scale-95"
                                >
                                  <Check className="w-4 h-4" />
                                  Aprovar
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm('Deseja recusar este pedido e liberar os números?')) {
                                      handleRejectOrder(order.id);
                                    }
                                  }}
                                  className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-rose-950/60 text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1 transition"
                                >
                                  <X className="w-4 h-4" />
                                  Recusar
                                </button>
                              </>
                            ) : order.status === 'approved' ? (
                              <button
                                onClick={() => {
                                  if (confirm('Deseja revogar e liberar estes números?')) {
                                    handleRejectOrder(order.id);
                                  }
                                }}
                                className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-rose-950/60 text-stone-400 hover:text-rose-300 text-xs font-medium transition"
                              >
                                Revogar
                              </button>
                            ) : (
                              <button
                                onClick={() => handleApproveOrder(order.id)}
                                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                              >
                                Reaprovar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Numbers Badges */}
                      <div className="pt-2 border-t border-stone-800/60 flex items-center gap-2">
                        <span className="text-xs text-stone-400 font-semibold">
                          Números:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {order.selected_numbers.map((n) => (
                            <span
                              key={n}
                              className={`px-2 py-0.5 rounded-lg font-mono text-xs font-bold border ${
                                order.status === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              }`}
                            >
                              #{String(n).padStart(3, '0')}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MAPA DE NÚMEROS */}
        {activeTab === 'tickets' && (
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <h3 className="text-lg font-black text-white">Mapa de Todos os 200 Números</h3>
                <p className="text-xs text-stone-400">
                  Clique em qualquer número para editar o status ou preencher dados de comprador manual
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Livre
                </span>
                <span className="flex items-center gap-1.5 text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pendente
                </span>
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Pago
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
              {tickets.map((t) => {
                let badgeClass = '';
                if (t.status === 'available') {
                  badgeClass = 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/60';
                } else if (t.status === 'pending') {
                  badgeClass = 'bg-amber-950/50 text-amber-300 border-amber-800/60 hover:bg-amber-900/60';
                } else {
                  badgeClass = 'bg-rose-950/50 text-rose-300 border-rose-800/60 hover:bg-rose-900/60';
                }

                return (
                  <button
                    key={t.number}
                    onClick={() => setEditingTicket(t)}
                    className={`h-14 rounded-2xl border p-1 flex flex-col items-center justify-center transition hover:scale-105 active:scale-95 cursor-pointer ${badgeClass}`}
                    title={`Número #${t.number} - ${t.status} ${t.buyer_name ? `(${t.buyer_name})` : ''}`}
                  >
                    <span className="text-sm font-bold font-mono">
                      #{String(t.number).padStart(3, '0')}
                    </span>
                    <span className="text-[9px] uppercase font-bold truncate max-w-[90%]">
                      {t.buyer_name || t.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SORTEADOR AO VIVO */}
        {activeTab === 'draw' && (
          <RaffleDraw
            tickets={tickets}
            draws={draws}
            onDrawsUpdated={(updated) => setDraws(updated)}
          />
        )}

        {/* TAB 4: CONFIGURAÇÕES DA CAMPANHA */}
        {activeTab === 'settings' && (
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 max-w-3xl mx-auto">
            <div>
              <h3 className="text-xl font-black text-white">Configurações da Campanha & PIX</h3>
              <p className="text-xs text-stone-400">
                Altere a chave PIX, o titular, os textos da campanha ou o valor de cada número
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">Chave PIX</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.pix_key}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pix_key: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">Tipo de Chave PIX</label>
                  <input
                    type="text"
                    placeholder="Ex: CPF, E-mail, Celular, Aleatória"
                    value={settingsForm.pix_key_type}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pix_key_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">Nome do Titular do PIX</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.pix_receiver_name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pix_receiver_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">Valor por Número (R$)</label>
                  <input
                    type="number"
                    step="0.50"
                    required
                    value={settingsForm.ticket_price}
                    onChange={(e) => setSettingsForm({ ...settingsForm, ticket_price: parseFloat(e.target.value) || 25 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">Meta Total Arrecadação (R$)</label>
                  <input
                    type="number"
                    step="50"
                    required
                    value={settingsForm.target_amount}
                    onChange={(e) => setSettingsForm({ ...settingsForm, target_amount: parseFloat(e.target.value) || 5000 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-300">URL do QR Code Personalizado (Opcional)</label>
                  <input
                    type="text"
                    placeholder="https://... (ou deixe vazio para gerar automático)"
                    value={settingsForm.pix_qr_image_url || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, pix_qr_image_url: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">Título da Campanha</label>
                <input
                  type="text"
                  required
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">História e Descrição</label>
                <textarea
                  rows={4}
                  value={settingsForm.story}
                  onChange={(e) => setSettingsForm({ ...settingsForm, story: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">Descrição do Prêmio</label>
                <input
                  type="text"
                  value={settingsForm.prize_description}
                  onChange={(e) => setSettingsForm({ ...settingsForm, prize_description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {settingsSavedSuccess && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Configurações salvas com sucesso!
                </div>
              )}

              <div className="pt-4 border-t border-stone-800 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-sm flex items-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-50"
                >
                  {isSavingSettings ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Salvar Alterações
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Lightbox / Modal for full receipt view */}
      <ReceiptViewerModal
        order={viewingReceiptOrder}
        onClose={() => setViewingReceiptOrder(null)}
        onApprove={handleApproveOrder}
        onReject={handleRejectOrder}
      />

      {/* Modal for editing a single ticket */}
      <EditTicketModal
        ticket={editingTicket}
        onClose={() => setEditingTicket(null)}
        onSave={handleSaveTicket}
      />
    </div>
  );
}
