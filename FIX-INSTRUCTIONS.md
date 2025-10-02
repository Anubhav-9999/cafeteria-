# 🔧 Fix Instructions for JUIT Eats Express

## 🚨 **CRITICAL: Database Setup Required**

The website features are not working because the database tables and functions haven't been created yet. Follow these steps to fix everything:

### Step 1: Run Database Setup SQL

1. **Open your Supabase Dashboard**
   - Go to [supabase.com](https://supabase.com)
   - Sign in to your account
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run the Setup Script**
   - Open the file `database-setup.sql` in your project root
   - Copy ALL the contents
   - Paste into the Supabase SQL Editor
   - Click "Run" button

4. **Verify Success**
   - You should see "Database setup completed successfully!" message
   - If there are errors, check the error messages and fix them

### Step 2: Test the Website

1. **Open the website**: `http://localhost:8081/`

2. **Click the "🚀 Setup DB" button** (bottom right corner)
   - This will populate sample data
   - Check browser console for success messages

3. **Click the "🔍 Test DB" button**
   - This will test all database connections
   - Check browser console for test results

### Step 3: Test All Features

#### ✅ **Add to Cart**
1. Browse menu items
2. Click "Add to Cart" on any item
3. Check if cart count increases in navigation

#### ✅ **Coupon System**
1. Add items to cart (total > ₹100)
2. Go to checkout
3. Try these coupon codes:
   - `WEEKEND10` (weekends only)
   - `BIGORDER15` (orders > ₹5000)
   - `FIRSTORDER` (₹100 off)
   - `BIRTHDAY20` (birthday bookings)

#### ✅ **Dine-In & Table Booking**
1. Go to checkout
2. Select "Dine In" option
3. Choose from available tables (T1-T10)
4. Complete the order

#### ✅ **Birthday Party Booking**
1. Click "Birthday Party" button in navigation
2. Select date, time, party size
3. Choose table from available options
4. Submit reservation

#### ✅ **Payment Gateway**
1. Add items to cart
2. Go to checkout
3. Select any payment method except "Cash"
4. Use test credentials:
   - **Card**: `4111111111111111`, Expiry: `12/25`, CVV: `123`
   - **UPI**: `success@razorpay`

## 🐛 **Common Issues & Solutions**

### Issue: "Add to Cart" not working
**Solution**: 
- Make sure you're signed in
- Check browser console for errors
- Run database setup if tables are missing

### Issue: Coupons not applying
**Solution**:
- Ensure database functions are created
- Check if coupon is valid for current day
- Verify minimum order amount

### Issue: Tables not showing
**Solution**:
- Run the database setup SQL
- Check if dining_tables table exists
- Verify sample data was inserted

### Issue: Payment gateway not opening
**Solution**:
- Check browser console for Razorpay errors
- Ensure internet connection for Razorpay script
- Try refreshing the page

## 📋 **Database Tables Created**

After running the setup, these tables will be created:
- ✅ `coupons` - Coupon management
- ✅ `coupon_usage` - Coupon usage tracking
- ✅ `dining_tables` - Table management
- ✅ `table_reservations` - Reservation system
- ✅ `payment_transactions` - Payment tracking

## 🔧 **Database Functions Created**

- ✅ `validate_coupon_simple()` - Coupon validation
- ✅ `calculate_waiting_time_simple()` - Waiting time calculation

## 🎯 **Sample Data Inserted**

- ✅ **4 Coupons**: WEEKEND10, BIGORDER15, FIRSTORDER, BIRTHDAY20
- ✅ **10 Tables**: T1-T10 with different capacities
- ✅ **Menu Items**: Already exist from previous setup

## 🚀 **After Setup is Complete**

1. **Remove Debug Buttons**: Delete the debug panel from `src/pages/Index.tsx`
2. **Test All Features**: Go through each feature systematically
3. **Check Console**: Monitor browser console for any remaining errors
4. **Production Ready**: Your website will be fully functional!

## 📞 **Still Having Issues?**

If you're still experiencing problems:

1. **Check Browser Console**: Look for JavaScript errors
2. **Check Supabase Logs**: Look for database errors
3. **Verify Environment**: Ensure Supabase URL and keys are correct
4. **Test Connection**: Use the "🔍 Test DB" button to diagnose

## 🎉 **Expected Results**

After completing the setup:
- ✅ Add to cart works perfectly
- ✅ All coupon codes apply correctly
- ✅ Table booking shows all 10 tables
- ✅ Payment gateway opens with Razorpay
- ✅ Birthday booking system functional
- ✅ Waiting time estimation works
- ✅ All features integrated seamlessly

**Your cafeteria website will be fully functional with all modern features!** 🚀
