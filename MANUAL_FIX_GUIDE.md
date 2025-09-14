# 🔧 Manual Database Fix Guide

Since direct database access isn't working, follow these steps manually in your Supabase dashboard.

## 📍 **Step 1: Access Your Supabase Dashboard**
1. Go to [supabase.com](https://supabase.com)
2. Sign in to your account
3. Select your project
4. **Verify the project URL** - it should be accessible

## 🗄️ **Step 2: Check Your Project Status**
1. Go to **Settings** → **General**
2. Check if project is **Active** and **Running**
3. Note down the correct **Project URL** and **Project Reference**

## 🔍 **Step 3: Run the Debug Script**
1. Go to **SQL Editor**
2. Create a **New Query**
3. Copy and paste this debug script:

```sql
-- Debug script to check current database state
SELECT 
    'Current Database Status' as info,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM public.profiles) as total_profiles;

-- Check if the trigger exists
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- Check if the function exists
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_name = 'handle_new_user';

-- Check profiles table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;
```

4. Click **Run** and check the results

## 🛠️ **Step 4: Run the Complete Fix**
1. In **SQL Editor**, create another **New Query**
2. Copy and paste the contents of `COMPLETE_SIGNUP_FIX.sql`
3. Click **Run**

## 🧪 **Step 5: Test the Fix**
1. Go back to your app
2. Try to sign up a new user
3. Check if the profile is created successfully

## 🚨 **If You Still Get Errors:**

### **Check the Error Details:**
- Look at the **browser console** (F12 → Console)
- Check **Supabase Logs** (Database → Logs)
- Look for specific error messages

### **Common Issues & Solutions:**

#### **Issue 1: "Table 'profiles' doesn't exist"**
**Solution:** The profiles table needs to be created first

#### **Issue 2: "Column 'gender' doesn't exist"**
**Solution:** Missing enum types or columns

#### **Issue 3: "Function 'handle_new_user' doesn't exist"**
**Solution:** The database trigger function is missing

#### **Issue 4: "Permission denied"**
**Solution:** RLS policies are not set up correctly

## 📞 **Need Help?**

If you're still having issues:
1. **Share the exact error message** from the browser console
2. **Share the results** of the debug script
3. **Check if your project URL is correct**

## 🎯 **Expected Result:**

After running the fix:
- ✅ New users can sign up successfully
- ✅ Profiles are automatically created
- ✅ No more database errors
- ✅ Signup form works perfectly

---

**Remember:** The fix script will create all missing database components automatically. Just run it once and your signup system should work!
