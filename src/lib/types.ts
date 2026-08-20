export type TicketStatus = 'available' | 'pending' | 'paid';

export interface Ticket {
  number: number;
  status: TicketStatus;
  order_id?: string | null;
  buyer_name?: string | null;
  buyer_phone?: string | null;
  updated_at?: string;
}

export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface Order {
  id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_email?: string | null;
  selected_numbers: number[];
  total_amount: number;
  receipt_url: string;
  status: OrderStatus;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignSettings {
  id: string;
  title: string;
  story: string;
  prize_description: string;
  ticket_price: number;
  total_numbers: number;
  pix_key: string;
  pix_key_type: string;
  pix_receiver_name: string;
  pix_qr_image_url?: string;
  target_amount: number;
  is_active: boolean;
  updated_at?: string;
}

export interface Draw {
  id: string;
  winner_number: number;
  winner_name: string;
  winner_phone: string;
  prize_title: string;
  order_id?: string | null;
  drawn_at: string;
}
