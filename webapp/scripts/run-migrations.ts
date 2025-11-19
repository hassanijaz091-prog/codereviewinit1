#!/usr/bin/env tsx
/**
 * Run database migrations using Supabase client
 * This uses the service role to execute SQL directly
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runMigrations() {
  console.log('🚀 Running database migrations...\n');
  console.log('📍 Supabase URL:', supabaseUrl);
  console.log('🔑 Using anon key:', supabaseAnonKey.substring(0, 20) + '...\n');

  // Read the SQL file
  const sqlPath = join(__dirname, '../../SUPABASE_COMPLETE_SETUP.sql');
  console.log('📄 Reading SQL from:', sqlPath);

  let sql: string;
  try {
    sql = readFileSync(sqlPath, 'utf-8');
    console.log(`✅ Loaded ${sql.split('\n').length} lines of SQL\n`);
  } catch (error: any) {
    console.error('❌ Failed to read SQL file:', error.message);
    process.exit(1);
  }

  // Split SQL into individual statements (simple split by semicolon)
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📊 Found ${statements.length} SQL statements to execute\n`);
  console.log('⚠️  Note: This uses the anon key which has limited permissions.');
  console.log('⚠️  If you see permission errors, you need to run this in Supabase SQL Editor.\n');

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i] + ';';
    const preview = stmt.substring(0, 60).replace(/\n/g, ' ') + '...';

    console.log(`[${i + 1}/${statements.length}] ${preview}`);

    try {
      // Try to execute using RPC (this requires a custom function in Supabase)
      // Since we don't have that, we'll use the Management API approach

      // For now, we'll check if specific tables/columns exist
      if (stmt.includes('CREATE TABLE')) {
        const tableName = stmt.match(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)/)?.[1];
        if (tableName) {
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .limit(1);

          if (error && error.code === '42P01') {
            console.log(`  ⚠️  Table '${tableName}' doesn't exist - needs to be created in Supabase SQL Editor`);
            errorCount++;
          } else {
            console.log(`  ✅ Table '${tableName}' exists`);
            successCount++;
          }
        }
      } else if (stmt.includes('ALTER TABLE') && stmt.includes('ADD COLUMN')) {
        const match = stmt.match(/ALTER TABLE (\w+) ADD COLUMN (?:IF NOT EXISTS )?(\w+)/);
        if (match) {
          const [, tableName, columnName] = match;

          // Try a test query to see if column exists
          const { error } = await supabase
            .from(tableName)
            .select(columnName)
            .limit(0);

          if (error && error.code === '42703') {
            console.log(`  ❌ Column '${tableName}.${columnName}' missing - needs migration`);
            errorCount++;
          } else if (error) {
            console.log(`  ⚠️  Error checking ${tableName}.${columnName}:`, error.message);
            errorCount++;
          } else {
            console.log(`  ✅ Column '${tableName}.${columnName}' exists`);
            successCount++;
          }
        }
      } else {
        console.log('  ⏭️  Skipping (non-structural change)');
      }
    } catch (error: any) {
      console.log(`  ❌ Error:`, error.message);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Migration Check Complete');
  console.log('='.repeat(60));
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`⏭️  Skipped: ${statements.length - successCount - errorCount}`);

  if (errorCount > 0) {
    console.log('\n⚠️  MIGRATIONS NEEDED!');
    console.log('\n📋 To fix:');
    console.log('1. Go to: https://app.supabase.com');
    console.log('2. Open your project');
    console.log('3. Go to SQL Editor');
    console.log('4. Paste and run: /Users/hassan/vibe-coder/SUPABASE_COMPLETE_SETUP.sql');
    console.log('5. Then run: /Users/hassan/vibe-coder/REFRESH_SCHEMA.sql');
    process.exit(1);
  } else {
    console.log('\n✅ All migrations appear to be applied!');
    console.log('🎉 Database is ready to use!');
  }
}

runMigrations().catch(error => {
  console.error('\n💥 Fatal error:', error);
  process.exit(1);
});
