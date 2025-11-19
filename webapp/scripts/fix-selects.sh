#!/bin/bash
# Fix all .select('*') to use explicit columns

COLUMNS="id, user_id, user_name, title, description, status, created_at, updated_at, code_snippet, programming_language, framework, category, tags, estimated_time_minutes, accepted_by_id, accepted_by_name, accepted_time, completed_time, rating, review_feedback"

echo "🔧 Fixing all .select('*') queries to use explicit columns..."

# Fix in lib/supabase.ts
sed -i '' "s/.select('\*')/.select('$COLUMNS')/g" lib/supabase.ts
echo "✅ Fixed lib/supabase.ts"

# Fix in components
find components -name "*.tsx" -type f -exec sed -i '' "s/.select('\*')/.select('$COLUMNS')/g" {} \;
echo "✅ Fixed components"

echo "✅ All select queries fixed!"
