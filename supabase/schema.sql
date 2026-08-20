-- ==============================================================================
-- SCHEMA SUPABASE: RIFA SOLIDÁRIA — AJUDE O JOÃO A RECOMEÇAR
-- ==============================================================================

-- Habilita a extensão UUID caso não esteja habilitada
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABELA DE CONFIGURAÇÕES DA CAMPANHA
CREATE TABLE IF NOT EXISTS campaign_settings (
    id TEXT PRIMARY KEY DEFAULT 'joao_recomecar',
    title TEXT NOT NULL DEFAULT 'Rifa Solidária — Ajude o João Carletti a Recomeçar! 🙏',
    story TEXT NOT NULL DEFAULT 'Estamos realizando uma RIFA SOLIDÁRIA para ajudar o João Carletti a dar um novo passo depois do acidente.

Nosso objetivo é arrecadar o valor necessário para comprarmos uma máquina para assar frango, possibilitando que ele possa voltar a trabalhar e reconstruir sua rotina com dignidade e esperança. ❤️',
    prize_description TEXT NOT NULL DEFAULT '🎁 Um lindo kit com produtos de cuidados pessoais, café e chocolates — tudo preparado com muito carinho!',
    ticket_price NUMERIC(10, 2) NOT NULL DEFAULT 25.00,
    total_numbers INTEGER NOT NULL DEFAULT 200,
    pix_key TEXT DEFAULT '51838078000110',
    pix_key_type TEXT DEFAULT 'CNPJ',
    pix_receiver_name TEXT DEFAULT 'Leandro Castanheiro',
    pix_qr_image_url TEXT DEFAULT '/pix_qr.png',
    target_amount NUMERIC(10, 2) NOT NULL DEFAULT 5000.00,
    is_active BOOLEAN DEFAULT true,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. TABELA DE PEDIDOS (COMPRADORES & COMPROVANTES)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    buyer_name TEXT NOT NULL,
    buyer_phone TEXT NOT NULL,
    buyer_email TEXT,
    selected_numbers INTEGER[] NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    receipt_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. TABELA DE NÚMEROS DA RIFA (1 A 200)
CREATE TABLE IF NOT EXISTS tickets (
    number INTEGER PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'pending', 'paid')),
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    buyer_name TEXT,
    buyer_phone TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. TABELA DE HISTÓRICO DE SORTEIOS
CREATE TABLE IF NOT EXISTS draws (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    winner_number INTEGER NOT NULL,
    winner_name TEXT NOT NULL,
    winner_phone TEXT NOT NULL,
    prize_title TEXT DEFAULT 'Kit de Cuidados Pessoais, Café e Chocolates',
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    drawn_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. POVOAR NÚMEROS DE 1 A 200 INICIALMENTE (SE NÃO EXISTIREM)
DO $$
BEGIN
    FOR i IN 1..200 LOOP
        INSERT INTO tickets (number, status)
        VALUES (i, 'available')
        ON CONFLICT (number) DO NOTHING;
    END LOOP;
END $$;

-- 6. INSERIR CONFIGURAÇÃO INICIAL DA CAMPANHA
INSERT INTO campaign_settings (
    id,
    title,
    story,
    prize_description,
    ticket_price,
    total_numbers,
    target_amount,
    pix_key,
    pix_key_type,
    pix_receiver_name,
    pix_qr_image_url
) VALUES (
    'joao_recomecar',
    'Rifa Solidária — Ajude o João Carletti a Recomeçar! 🙏',
    'Estamos realizando uma RIFA SOLIDÁRIA para ajudar o João Carletti a dar um novo passo depois do acidente.

Nosso objetivo é arrecadar o valor necessário para comprarmos uma máquina para assar frango, possibilitando que ele possa voltar a trabalhar e reconstruir sua rotina com dignidade e esperança. ❤️',
    '🎁 Um lindo kit com produtos de cuidados pessoais, café e chocolates — tudo preparado com muito carinho!',
    25.00,
    200,
    5000.00,
    '51838078000110',
    'CNPJ',
    'Leandro Castanheiro',
    '/pix_qr.png'
) ON CONFLICT (id) DO NOTHING;

-- 7. STORAGE BUCKET PARA COMPROVANTES
INSERT INTO storage.buckets (id, name, public) 
VALUES ('receipts', 'receipts', true)
ON CONFLICT (id) DO NOTHING;

-- 8. POLÍTICAS DE ACESSO (RLS)
ALTER TABLE campaign_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE draws ENABLE ROW LEVEL SECURITY;

-- Políticas de Leitura Pública
CREATE POLICY "Permitir leitura pública de campaign_settings" ON campaign_settings FOR SELECT USING (true);
CREATE POLICY "Permitir leitura pública de tickets" ON tickets FOR SELECT USING (true);
CREATE POLICY "Permitir leitura pública de draws" ON draws FOR SELECT USING (true);
CREATE POLICY "Permitir inserção pública de orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir leitura pública de orders por telefone/id" ON orders FOR SELECT USING (true);

-- Permissão total para service_role e anon no frontend
CREATE POLICY "Permitir atualização de tickets via app" ON tickets FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir modificação de orders" ON orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir modificação de campaign_settings" ON campaign_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir modificação de draws" ON draws FOR ALL USING (true) WITH CHECK (true);

-- Políticas de Storage para o Bucket 'receipts'
CREATE POLICY "Permitir upload público no bucket receipts" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'receipts');

CREATE POLICY "Permitir leitura pública no bucket receipts" ON storage.objects 
FOR SELECT USING (bucket_id = 'receipts');

-- Habilitar Realtime para as tabelas tickets e orders
ALTER PUBLICATION supabase_realtime ADD TABLE tickets;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE draws;
