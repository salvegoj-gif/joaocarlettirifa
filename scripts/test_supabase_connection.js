const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://iwijvcpdmspwpjpekeiu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml3aWp2Y3BkbXNwd3BqcGVrZWl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyNTIxMTQsImV4cCI6MjEwMjgyODExNH0.tO-XF-SgbCzZCjvMMhkWD6AJY6KRboHk0AiurN01Hdg';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  console.log('🔄 Testando conexão com o Supabase...');
  
  const { data: campaign, error: campaignError } = await supabase
    .from('campaign_settings')
    .select('*')
    .limit(1);

  if (campaignError) {
    console.log('⚠️ Tabela campaign_settings ainda não existe ou sem permissão:', campaignError.message);
    console.log('💡 DICA: Execute o arquivo supabase/schema.sql no SQL Editor do Supabase!');
  } else {
    console.log('✅ Tabela campaign_settings encontrada com sucesso!', campaign);
  }

  const { data: tickets, error: ticketsError } = await supabase
    .from('tickets')
    .select('number, status')
    .limit(5);

  if (ticketsError) {
    console.log('⚠️ Tabela tickets:', ticketsError.message);
  } else {
    console.log(`✅ Tabela tickets conectada! Primeiros números:`, tickets);
  }

  const { data: buckets, error: bucketError } = await supabase.storage.getBucket('receipts');
  if (bucketError) {
    console.log('⚠️ Bucket receipts:', bucketError.message);
  } else {
    console.log('✅ Bucket receipts disponível!');
  }
}

testConnection();
