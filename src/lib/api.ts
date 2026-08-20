import {
  supabase,
  isSupabaseConfigured,
  DEFAULT_CAMPAIGN,
  getInitialLocalTickets,
  saveLocalTickets,
  getLocalOrders,
  saveLocalOrders,
  getLocalCampaignSettings,
  saveLocalCampaignSettings,
  getLocalDraws,
  saveLocalDraws,
} from './supabase/client';
import { Ticket, Order, CampaignSettings, Draw, OrderStatus } from './types';

// Convert File to base64
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}

// 1. CARREGAR CONFIGURAÇÕES
export async function getCampaignSettings(): Promise<CampaignSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('campaign_settings')
      .select('*')
      .eq('id', 'joao_recomecar')
      .single();

    if (!error && data) {
      return data as CampaignSettings;
    }
  }
  return getLocalCampaignSettings();
}

// 2. SALVAR CONFIGURAÇÕES (ADMIN)
export async function updateCampaignSettings(settings: Partial<CampaignSettings>): Promise<CampaignSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('campaign_settings')
      .update({ ...settings, updated_at: new Date().toISOString() })
      .eq('id', 'joao_recomecar')
      .select()
      .single();

    if (!error && data) {
      return data as CampaignSettings;
    }
  }
  const current = getLocalCampaignSettings();
  const updated = { ...current, ...settings };
  saveLocalCampaignSettings(updated);
  return updated;
}

// 3. CARREGAR NÚMEROS DA RIFA
export async function getTickets(): Promise<Ticket[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .order('number', { ascending: true });

    if (!error && data && data.length > 0) {
      return data as Ticket[];
    }
  }
  return getInitialLocalTickets();
}

// 4. CARREGAR PEDIDOS (ADMIN / CONSULTA)
export async function getOrders(): Promise<Order[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data as Order[];
    }
  }
  return getLocalOrders();
}

// 5. UPLOAD DE COMPROVANTE
export async function uploadReceiptFile(file: File): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `receipt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `orders/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (!uploadError) {
        const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch (e) {
      console.warn('Erro ao subir para bucket Supabase, usando Base64 fallback', e);
    }
  }

  // Fallback seguro em Base64 para garantir que o usuário nunca seja bloqueado
  return await fileToBase64(file);
}

// 6. ENVIAR NOVO PEDIDO (CHECKOUT PÚBLICO)
export async function submitOrder(params: {
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  selectedNumbers: number[];
  totalAmount: number;
  receiptFile: File;
}): Promise<{ success: boolean; orderId?: string; error?: string }> {
  try {
    const receiptUrl = await uploadReceiptFile(params.receiptFile);

    if (isSupabaseConfigured && supabase) {
      // 1. Criar pedido
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          buyer_name: params.buyerName.trim(),
          buyer_phone: params.buyerPhone.trim(),
          buyer_email: params.buyerEmail?.trim() || null,
          selected_numbers: params.selectedNumbers,
          total_amount: params.totalAmount,
          receipt_url: receiptUrl,
          status: 'pending',
        })
        .select()
        .single();

      if (orderError || !orderData) {
        throw new Error(orderError?.message || 'Erro ao criar pedido no Supabase');
      }

      // 2. Atualizar status dos números para pending
      const { error: ticketsError } = await supabase
        .from('tickets')
        .update({
          status: 'pending',
          order_id: orderData.id,
          buyer_name: params.buyerName.trim(),
          buyer_phone: params.buyerPhone.trim(),
          updated_at: new Date().toISOString(),
        })
        .in('number', params.selectedNumbers);

      if (ticketsError) {
        console.error('Erro ao atualizar tickets:', ticketsError);
      }

      return { success: true, orderId: orderData.id };
    }

    // Modo Local / Fallback
    const newOrder: Order = {
      id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      buyer_name: params.buyerName.trim(),
      buyer_phone: params.buyerPhone.trim(),
      buyer_email: params.buyerEmail?.trim() || null,
      selected_numbers: params.selectedNumbers,
      total_amount: params.totalAmount,
      receipt_url: receiptUrl,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const currentOrders = getLocalOrders();
    saveLocalOrders([newOrder, ...currentOrders]);

    const currentTickets = getInitialLocalTickets();
    const updatedTickets = currentTickets.map((t) => {
      if (params.selectedNumbers.includes(t.number)) {
        return {
          ...t,
          status: 'pending' as const,
          order_id: newOrder.id,
          buyer_name: newOrder.buyer_name,
          buyer_phone: newOrder.buyer_phone,
        };
      }
      return t;
    });
    saveLocalTickets(updatedTickets);

    return { success: true, orderId: newOrder.id };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Falha ao processar pedido';
    return { success: false, error: errorMsg };
  }
}

// 7. ATUALIZAR STATUS DO PEDIDO (ADMIN: APROVAR OU RECUSAR/REVOGAR)
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  adminNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (isSupabaseConfigured && supabase) {
      // 1. Obter pedido
      const { data: order, error: orderFetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (orderFetchError || !order) {
        throw new Error('Pedido não encontrado');
      }

      // 2. Atualizar pedido
      const { error: updateOrderError } = await supabase
        .from('orders')
        .update({
          status: newStatus,
          admin_notes: adminNotes || order.admin_notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', orderId);

      if (updateOrderError) throw updateOrderError;

      // 3. Atualizar tickets correspondentes
      const numbers: number[] = order.selected_numbers || [];
      if (newStatus === 'approved') {
        await supabase
          .from('tickets')
          .update({
            status: 'paid',
            buyer_name: order.buyer_name,
            buyer_phone: order.buyer_phone,
            updated_at: new Date().toISOString(),
          })
          .in('number', numbers);
      } else if (newStatus === 'rejected') {
        // Libera os números de volta
        await supabase
          .from('tickets')
          .update({
            status: 'available',
            order_id: null,
            buyer_name: null,
            buyer_phone: null,
            updated_at: new Date().toISOString(),
          })
          .in('number', numbers);
      }

      return { success: true };
    }

    // Modo Local
    const orders = getLocalOrders();
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) throw new Error('Pedido não encontrado no armazenamento local');

    targetOrder.status = newStatus;
    if (adminNotes !== undefined) targetOrder.admin_notes = adminNotes;
    targetOrder.updated_at = new Date().toISOString();
    saveLocalOrders([...orders]);

    const tickets = getInitialLocalTickets();
    const updatedTickets = tickets.map((t) => {
      if (targetOrder.selected_numbers.includes(t.number)) {
        if (newStatus === 'approved') {
          return { ...t, status: 'paid' as const, buyer_name: targetOrder.buyer_name, buyer_phone: targetOrder.buyer_phone };
        } else if (newStatus === 'rejected') {
          return { ...t, status: 'available' as const, order_id: null, buyer_name: null, buyer_phone: null };
        }
      }
      return t;
    });
    saveLocalTickets(updatedTickets);

    return { success: true };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Falha ao atualizar status';
    return { success: false, error: errorMsg };
  }
}

// 8. ALTERAR STATUS MANUAL DE UM NÚMERO (ADMIN)
export async function updateSingleTicket(
  ticketNumber: number,
  status: 'available' | 'pending' | 'paid',
  buyerName?: string,
  buyerPhone?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('tickets')
        .update({
          status,
          buyer_name: status === 'available' ? null : (buyerName || null),
          buyer_phone: status === 'available' ? null : (buyerPhone || null),
          order_id: status === 'available' ? null : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('number', ticketNumber);

      if (error) throw error;
      return { success: true };
    }

    const tickets = getInitialLocalTickets();
    const updated = tickets.map((t) => {
      if (t.number === ticketNumber) {
        return {
          ...t,
          status,
          buyer_name: status === 'available' ? null : (buyerName || null),
          buyer_phone: status === 'available' ? null : (buyerPhone || null),
          order_id: status === 'available' ? null : t.order_id,
        };
      }
      return t;
    });
    saveLocalTickets(updated);
    return { success: true };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erro ao alterar número';
    return { success: false, error: errorMsg };
  }
}

// 9. CARREGAR E REGISTRAR SORTEIOS
export async function getDraws(): Promise<Draw[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('draws')
      .select('*')
      .order('drawn_at', { ascending: false });

    if (!error && data) return data as Draw[];
  }
  return getLocalDraws();
}

export async function saveDraw(draw: Omit<Draw, 'id' | 'drawn_at'>): Promise<Draw> {
  const newDraw: Draw = {
    id: `draw_${Date.now()}`,
    ...draw,
    drawn_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('draws')
      .insert({
        winner_number: draw.winner_number,
        winner_name: draw.winner_name,
        winner_phone: draw.winner_phone,
        prize_title: draw.prize_title,
        order_id: draw.order_id || null,
      })
      .select()
      .single();

    if (!error && data) return data as Draw;
  }

  const current = getLocalDraws();
  saveLocalDraws([newDraw, ...current]);
  return newDraw;
}

export async function clearDraws(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('draws').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  }
  saveLocalDraws([]);
}
