'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Ticket, Order, CampaignSettings } from '@/lib/types';
import {
  getTickets,
  getOrders,
  getCampaignSettings,
} from '@/lib/api';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { Header } from '@/components/Header';
import { TicketGrid } from '@/components/TicketGrid';
import { FloatingSelectionBar } from '@/components/FloatingSelectionBar';
import { CheckoutModal } from '@/components/CheckoutModal';
import { MyNumbersModal } from '@/components/MyNumbersModal';
import { Heart, Loader2, RefreshCw } from 'lucide-react';

export default function PublicRafflePage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<CampaignSettings | null>(null);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMyNumbersOpen, setIsMyNumbersOpen] = useState(false);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      const [fetchedSettings, fetchedTickets, fetchedOrders] = await Promise.all([
        getCampaignSettings(),
        getTickets(),
        getOrders(),
      ]);

      setSettings(fetchedSettings);
      setTickets(fetchedTickets);
      setOrders(fetchedOrders);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Supabase Realtime Listener if configured
    const client = supabase;
    if (isSupabaseConfigured && client) {
      const channel = client
        .channel('public:tickets_and_orders')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tickets' },
          (payload) => {
            if (payload.new && typeof payload.new === 'object' && 'number' in payload.new) {
              const updatedTicket = payload.new as Ticket;
              setTickets((prev) =>
                prev.map((t) => (t.number === updatedTicket.number ? updatedTicket : t))
              );
            } else {
              loadData();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            getOrders().then(setOrders);
          }
        )
        .subscribe();

      return () => {
        client.removeChannel(channel);
      };
    } else {
      // Local event listeners for demo / development sync
      const handleLocalTicketsUpdated = (e: Event) => {
        const customEvent = e as CustomEvent<Ticket[]>;
        if (customEvent.detail) setTickets(customEvent.detail);
      };
      const handleLocalOrdersUpdated = (e: Event) => {
        const customEvent = e as CustomEvent<Order[]>;
        if (customEvent.detail) setOrders(customEvent.detail);
      };
      window.addEventListener('rifa_tickets_updated', handleLocalTicketsUpdated);
      window.addEventListener('rifa_orders_updated', handleLocalOrdersUpdated);

      return () => {
        window.removeEventListener('rifa_tickets_updated', handleLocalTicketsUpdated);
        window.removeEventListener('rifa_orders_updated', handleLocalOrdersUpdated);
      };
    }
  }, [loadData]);

  // Toggle single number selection
  const handleToggleNumber = (num: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      return [...prev, num];
    });
  };

  // Quick select random available numbers
  const handleSelectRandom = (count: number) => {
    const availableNumbers = tickets
      .filter((t) => t.status === 'available' && !selectedNumbers.includes(t.number))
      .map((t) => t.number);

    if (availableNumbers.length === 0) return;

    // Shuffle and pick
    const shuffled = [...availableNumbers].sort(() => 0.5 - Math.random());
    const picked = shuffled.slice(0, count);

    setSelectedNumbers((prev) => [...prev, ...picked]);
  };

  // Clear selection
  const handleClearSelection = () => {
    setSelectedNumbers([]);
  };

  // Order success callback
  const handleOrderSuccess = (reservedNumbers: number[]) => {
    // Deselect reserved numbers
    setSelectedNumbers((prev) => prev.filter((n) => !reservedNumbers.includes(n)));
    // Refresh tickets
    loadData();
  };

  // Computed totals for header
  const { totalPaidAmount, totalPaidCount, totalAvailableCount } = useMemo(() => {
    let paidAmount = 0;
    let paidCount = 0;
    let availableCount = 0;
    const price = settings?.ticket_price || 25;

    tickets.forEach((t) => {
      if (t.status === 'paid') {
        paidAmount += price;
        paidCount++;
      } else if (t.status === 'available') {
        availableCount++;
      }
    });

    return {
      totalPaidAmount: paidAmount,
      totalPaidCount: paidCount,
      totalAvailableCount: availableCount,
    };
  }, [tickets, settings]);

  if (loading || !settings) {
    return (
      <div className="min-h-screen bg-stone-950 flex flex-col items-center justify-center text-white space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
        <p className="text-sm font-semibold text-stone-300">Carregando Rifa Solidária...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-stone-950 text-stone-900 dark:text-stone-100 pb-32">
      {/* Header with campaign info & progress */}
      <Header
        settings={settings}
        totalPaidAmount={totalPaidAmount}
        totalPaidCount={totalPaidCount}
        totalAvailableCount={totalAvailableCount}
        onOpenMyNumbers={() => setIsMyNumbersOpen(true)}
      />

      {/* Main Grid */}
      <main>
        <TicketGrid
          tickets={tickets}
          selectedNumbers={selectedNumbers}
          onToggleNumber={handleToggleNumber}
          onSelectRandom={handleSelectRandom}
          onClearSelection={handleClearSelection}
        />
      </main>

      {/* Floating Bottom Bar (appears when numbers are selected) */}
      <FloatingSelectionBar
        selectedNumbers={selectedNumbers}
        ticketPrice={settings.ticket_price}
        onProceed={() => setIsCheckoutOpen(true)}
        onClear={handleClearSelection}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        selectedNumbers={selectedNumbers}
        ticketPrice={settings.ticket_price}
        settings={settings}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* My Numbers Modal */}
      <MyNumbersModal
        isOpen={isMyNumbersOpen}
        onClose={() => setIsMyNumbersOpen(false)}
        orders={orders}
        tickets={tickets}
      />

      {/* Footer */}
      <footer className="mt-20 py-8 text-center text-xs text-stone-400 border-t border-stone-200 dark:border-stone-800/60 max-w-5xl mx-auto px-4 space-y-2">
        <div className="flex items-center justify-center gap-1 text-stone-500 dark:text-stone-400">
          Feito com <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> em prol do João Carletti
        </div>
        <div>
          Campanha transparente • Sorteio realizado ao vivo após a confirmação dos números
        </div>
      </footer>
    </div>
  );
}
