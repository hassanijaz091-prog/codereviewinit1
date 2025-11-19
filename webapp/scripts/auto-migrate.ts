#!/usr/bin/env tsx
/**
 * Automatic database migration script
 * Adds missing columns to review_requests table
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dzndcboffraerpijjqus.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR6bmRjYm9mZnJhZXJwaWpqcXVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM0ODA2MDEsImV4cCI6MjA3OTA1NjYwMX0.eSaQlGR1TEEn0VCOmQgGwFWcUT6EfuK52sJkfwtbkw8';

async function runMigration() {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 AUTOMATIC DATABASE MIGRATION');
  console.log('='.repeat(80) + '\n');

  console.log('⚠️  IMPORTANT: This script cannot run the SQL automatically.');
  console.log('⚠️  You MUST run the SQL in Supabase Dashboard manually.\n');

  console.log('📋 COPY THIS SQL TO YOUR CLIPBOARD:\n');
  console.log('='.repeat(80));

  const sql = `
-- Add missing columns to review_requests table
ALTER TABLE review_requests
ADD COLUMN IF NOT EXISTS error_location TEXT,
ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS tech_stack TEXT[],
ADD COLUMN IF NOT EXISTS live_share_url TEXT;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_review_requests_urgency ON review_requests(urgency);

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';

SELECT 'Migration complete!' as status;
`.trim();

  console.log(sql);
  console.log('='.repeat(80) + '\n');

  console.log('📍 STEPS TO FIX:\n');
  console.log('1. Copy the SQL above (Cmd+C)');
  console.log('2. Open: https://app.supabase.com/project/dzndcboffraerpijjqus/sql/new');
  console.log('3. Paste the SQL (Cmd+V)');
  console.log('4. Click "Run" or press Cmd+Enter');
  console.log('5. Refresh your webapp\n');

  console.log('='.repeat(80));
  console.log('💡 TIP: The SQL is SAFE to run multiple times (idempotent)');
  console.log('='.repeat(80) + '\n');

  // Try to copy to clipboard
  try {
    const { execSync } = require('child_process');
    execSync('pbcopy', { input: sql });
    console.log('✅ SQL COPIED TO CLIPBOARD!\n');
    console.log('Now just:');
    console.log('1. Open the link above');
    console.log('2. Paste (Cmd+V)');
    console.log('3. Run\n');
  } catch (e) {
    console.log('⚠️  Could not auto-copy. Please copy the SQL manually.\n');
  }

  // Open browser automatically
  try {
    const { execSync } = require('child_process');
    execSync('open https://app.supabase.com/project/dzndcboffraerpijjqus/sql/new');
    console.log('✅ OPENED SUPABASE SQL EDITOR IN BROWSER!\n');
  } catch (e) {
    console.log('⚠️  Could not auto-open browser.\n');
  }
}

runMigration().catch(console.error);
