// Quick test to verify database schema is correct
// Run: npx tsx lib/test-db.ts

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabaseSchema() {
  console.log('🧪 Testing database schema...\n');

  // Test 1: Insert a minimal review request (BASIC MODE - only existing columns)
  const testData = {
    user_id: '00000000-0000-0000-0000-000000000000', // Dummy UUID
    user_name: 'Test User',
    title: 'Test Request',
    description: 'Testing schema with basic fields only',
    status: 'pending',
  };

  console.log('📝 Attempting to insert test data:', testData);

  const { data, error } = await supabase
    .from('review_requests')
    .insert(testData)
    .select()
    .single();

  if (error) {
    console.error('\n❌ ERROR:', error);
    console.error('\nError Code:', error.code);
    console.error('Error Message:', error.message);

    if (error.code === 'PGRST204') {
      console.error('\n🚨 PGRST204 = Column not found');
      console.error('Solution: Run SUPABASE_COMPLETE_SETUP.sql, then REFRESH_SCHEMA.sql');
    } else if (error.code === '42703') {
      console.error('\n🚨 42703 = Column does not exist in database');
      console.error('Solution: Run SUPABASE_COMPLETE_SETUP.sql in Supabase SQL Editor');
    } else if (error.code === '23503') {
      console.error('\n🚨 23503 = Foreign key violation (user_id does not exist)');
      console.error('This is expected with dummy UUID - schema is correct!');
      console.error('✅ Database schema is set up correctly');
    }

    process.exit(error.code === '23503' ? 0 : 1);
  }

  console.log('\n✅ Success! Request created:', data.id);
  console.log('Database schema is correctly configured.\n');

  // Cleanup
  if (data?.id) {
    await supabase.from('review_requests').delete().eq('id', data.id);
    console.log('🧹 Test data cleaned up');
  }
}

testDatabaseSchema().catch(console.error);
