#!/bin/bash

echo "🎯 Setting up Lens of Truth Database..."
echo "======================================"
echo ""

echo "📋 This script will help you set up the Lens of Truth database."
echo ""

echo "🔧 Prerequisites:"
echo "   - Supabase project running"
echo "   - Access to Supabase Dashboard"
echo ""

echo "📝 Steps to complete:"
echo "   1. Go to your Supabase Dashboard"
echo "   2. Navigate to SQL Editor"
echo "   3. Copy the contents of: supabase/migrations/20250817000000_create_lens_of_truth_schema.sql"
echo "   4. Paste and run the SQL"
echo "   5. Verify the tables are created"
echo ""

echo "📊 Expected Results:"
echo "   ✅ 4 new tables created"
echo "   ✅ 1 new storage bucket"
echo "   ✅ RLS policies enabled"
echo "   ✅ Triggers for auto-scoring"
echo ""

echo "🚀 After setup, test by:"
echo "   1. Going to /lens-of-truth in your app"
echo "   2. Uploading an image"
echo "   3. Liking posts"
echo "   4. Refreshing to verify persistence"
echo ""

echo "📚 For detailed instructions, see: LENS_OF_TRUTH_SETUP.md"
echo ""

echo "🎉 Happy coding! The Lens of Truth is ready to shine! ✨"
