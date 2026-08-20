'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Ticket, Order, CampaignSettings, Draw } from '@/lib/types';
import {
  getTickets,
  getOrders,
  getCampaignSettings,
  getDraws,
} from '@/lib/api';
import { AdminAuth } from '@/components/admin/AdminAuth';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { Loader2 } from 'lucide-react';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<CampaignSettings | null>(null);
  const [draws, setDraws] = useState<Draw[]>([]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [t, o, s, d] = await Promise.all([
        getTickets(),
        getOrders(),
        getCampaignSettings(),
        getDraws(),
      ]);
      setTickets(t);
      setOrders(o);
      setSettings(s);
      setDraws(d);
    } catch (err) {
      console.error('Erro ao carregar dados do admin:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const localAuth = localStorage.getItem('rifa_admin_auth');
    const sessionAuth = sessionStorage.getItem('rifa_admin_auth');
    if (localAuth === 'true' || sessionAuth === 'true') {
      setIsAuthenticated(true);
      loadAdminData();
    } else {
      setLoading(false);
    }
  }, [loadAdminData]);

  const handleAuthenticated = () => {
    setIsAuthenticated(true);
    loadAdminData();
  };

  const handleLogout = () => {
    localStorage.removeItem('rifa_admin_auth');
    sessionStorage.removeItem('rifa_admin_auth');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AdminAuth onAuthenticated={handleAuthenticated} />;
  }

  if (loading || !settings) {
    return (
      <div className="min-h-screen bg-stone-950 flex flex-col items-center justify-center text-white space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
        <p className="text-sm font-semibold text-stone-300">Carregando painel de administração...</p>
      </div>
    );
  }

  return (
    <AdminDashboard
      initialTickets={tickets}
      initialOrders={orders}
      initialSettings={settings}
      initialDraws={draws}
      onLogout={handleLogout}
    />
  );
}
