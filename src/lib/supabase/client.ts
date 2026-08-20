import { createClient } from '@supabase/supabase-js';
import { Ticket, Order, CampaignSettings, Draw } from '../types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('seu-projeto')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const DEFAULT_CAMPAIGN: CampaignSettings = {
  id: 'joao_recomecar',
  title: 'Rifa Solidária — Ajude o João Carletti a Recomeçar! 🙏',
  story: 'Estamos realizando uma RIFA SOLIDÁRIA para ajudar o João Carletti a dar um novo passo depois do acidente.\n\nNosso objetivo é arrecadar o valor necessário para comprarmos uma máquina para assar frango, possibilitando que ele possa voltar a trabalhar e reconstruir sua rotina com dignidade e esperança. ❤️',
  prize_description: '🎁 Um lindo kit com produtos de cuidados pessoais, café e chocolates — tudo preparado com muito carinho!',
  ticket_price: 25.0,
  total_numbers: 200,
  pix_key: process.env.NEXT_PUBLIC_PIX_KEY || '51838078000110',
  pix_key_type: process.env.NEXT_PUBLIC_PIX_KEY_TYPE || 'CNPJ',
  pix_receiver_name: process.env.NEXT_PUBLIC_PIX_NAME || 'Leandro Castanheiro',
  pix_qr_image_url: process.env.NEXT_PUBLIC_PIX_QR_URL || '/pix_qr.png',
  target_amount: 5000.0,
  is_active: true,
};

// Fallback in-memory / local-storage store for demo / development without Supabase
const LOCAL_STORAGE_TICKETS_KEY = 'rifa_joao_tickets';
const LOCAL_STORAGE_ORDERS_KEY = 'rifa_joao_orders';
const LOCAL_STORAGE_SETTINGS_KEY = 'rifa_joao_settings';
const LOCAL_STORAGE_DRAWS_KEY = 'rifa_joao_draws';

export function getInitialLocalTickets(): Ticket[] {
  if (typeof window === 'undefined') {
    return Array.from({ length: 200 }, (_, i) => ({
      number: i + 1,
      status: 'available',
    }));
  }
  const saved = localStorage.getItem(LOCAL_STORAGE_TICKETS_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // fallback
    }
  }
  const initial = Array.from({ length: 200 }, (_, i) => ({
    number: i + 1,
    status: 'available' as const,
  }));
  localStorage.setItem(LOCAL_STORAGE_TICKETS_KEY, JSON.stringify(initial));
  return initial;
}

export function saveLocalTickets(tickets: Ticket[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_TICKETS_KEY, JSON.stringify(tickets));
    window.dispatchEvent(new CustomEvent('rifa_tickets_updated', { detail: tickets }));
  }
}

export function getLocalOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  }
  return [];
}

export function saveLocalOrders(orders: Order[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent('rifa_orders_updated', { detail: orders }));
  }
}

export function getLocalCampaignSettings(): CampaignSettings {
  if (typeof window === 'undefined') return DEFAULT_CAMPAIGN;
  const saved = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
  if (saved) {
    try {
      return { ...DEFAULT_CAMPAIGN, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_CAMPAIGN;
    }
  }
  return DEFAULT_CAMPAIGN;
}

export function saveLocalCampaignSettings(settings: CampaignSettings) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('rifa_settings_updated', { detail: settings }));
  }
}

export function getLocalDraws(): Draw[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem(LOCAL_STORAGE_DRAWS_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  }
  return [];
}

export function saveLocalDraws(draws: Draw[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_DRAWS_KEY, JSON.stringify(draws));
    window.dispatchEvent(new CustomEvent('rifa_draws_updated', { detail: draws }));
  }
}
