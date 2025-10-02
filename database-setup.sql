-- Complete Database Setup for JUIT Eats Express
-- Run this in your Supabase SQL Editor

-- 1. Create all tables if they don't exist

-- Coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10, 2) NOT NULL,
  minimum_order_amount DECIMAL(10, 2) DEFAULT 0,
  valid_from TIMESTAMPTZ DEFAULT now(),
  valid_until TIMESTAMPTZ,
  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,
  applicable_days TEXT[] DEFAULT ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Coupon usage tracking
CREATE TABLE IF NOT EXISTS public.coupon_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(coupon_id, order_id)
);

-- Dining tables
CREATE TABLE IF NOT EXISTS public.dining_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number TEXT UNIQUE NOT NULL,
  capacity INTEGER NOT NULL,
  location TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Table reservations
CREATE TABLE IF NOT EXISTS public.table_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID REFERENCES public.dining_tables(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reservation_date DATE NOT NULL,
  reservation_time TIME NOT NULL,
  duration_hours INTEGER DEFAULT 2,
  party_size INTEGER NOT NULL,
  special_occasion TEXT,
  special_requests TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  total_amount DECIMAL(10, 2),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Payment transactions
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  transaction_id TEXT UNIQUE NOT NULL,
  payment_method TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  gateway_response JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add new columns to orders table if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'estimated_waiting_time') THEN
        ALTER TABLE public.orders ADD COLUMN estimated_waiting_time INTEGER DEFAULT 15;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'order_type') THEN
        ALTER TABLE public.orders ADD COLUMN order_type TEXT NOT NULL DEFAULT 'pickup' CHECK (order_type IN ('pickup', 'dine_in', 'delivery'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'table_number') THEN
        ALTER TABLE public.orders ADD COLUMN table_number TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'payment_method') THEN
        ALTER TABLE public.orders ADD COLUMN payment_method TEXT CHECK (payment_method IN ('cash', 'card', 'upi', 'wallet'));
    END IF;
END $$;

-- 2. Enable RLS on new tables
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS policies

-- Coupons policies
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
CREATE POLICY "Anyone can view active coupons"
  ON public.coupons FOR SELECT
  USING (is_active = true AND (valid_until IS NULL OR valid_until > now()));

-- Coupon usage policies
DROP POLICY IF EXISTS "Users can view their coupon usage" ON public.coupon_usage;
CREATE POLICY "Users can view their coupon usage"
  ON public.coupon_usage FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create coupon usage" ON public.coupon_usage;
CREATE POLICY "Users can create coupon usage"
  ON public.coupon_usage FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Dining tables policies
DROP POLICY IF EXISTS "Anyone can view available tables" ON public.dining_tables;
CREATE POLICY "Anyone can view available tables"
  ON public.dining_tables FOR SELECT
  USING (true);

-- Table reservations policies
DROP POLICY IF EXISTS "Users can view their reservations" ON public.table_reservations;
CREATE POLICY "Users can view their reservations"
  ON public.table_reservations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create reservations" ON public.table_reservations;
CREATE POLICY "Users can create reservations"
  ON public.table_reservations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their reservations" ON public.table_reservations;
CREATE POLICY "Users can update their reservations"
  ON public.table_reservations FOR UPDATE
  USING (auth.uid() = user_id);

-- Payment transactions policies
DROP POLICY IF EXISTS "Users can view their payment transactions" ON public.payment_transactions;
CREATE POLICY "Users can view their payment transactions"
  ON public.payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = payment_transactions.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- 4. Insert sample data

-- Sample coupons
INSERT INTO public.coupons (code, description, discount_type, discount_value, minimum_order_amount, applicable_days, valid_until) 
VALUES 
('WEEKEND10', '10% off on weekends', 'percentage', 10.00, 0.00, ARRAY['saturday', 'sunday'], '2025-12-31 23:59:59'),
('BIGORDER15', '15% off on orders above ₹5000', 'percentage', 15.00, 5000.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], '2025-12-31 23:59:59'),
('FIRSTORDER', '₹100 off on first order', 'fixed', 100.00, 200.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], '2025-12-31 23:59:59'),
('BIRTHDAY20', '20% off on birthday bookings', 'percentage', 20.00, 1000.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], '2025-12-31 23:59:59')
ON CONFLICT (code) DO NOTHING;

-- Sample dining tables
INSERT INTO public.dining_tables (table_number, capacity, location) VALUES
('T1', 2, 'Window Side'),
('T2', 4, 'Center'),
('T3', 6, 'Corner'),
('T4', 2, 'Window Side'),
('T5', 8, 'Birthday Party Area'),
('T6', 4, 'Center'),
('T7', 6, 'Corner'),
('T8', 2, 'Window Side'),
('T9', 10, 'Birthday Party Area'),
('T10', 4, 'Center')
ON CONFLICT (table_number) DO NOTHING;

-- 5. Create simple functions

-- Simple coupon validation function
CREATE OR REPLACE FUNCTION validate_coupon_simple(
  coupon_code TEXT,
  user_id UUID,
  order_amount DECIMAL
)
RETURNS TABLE(
  is_valid BOOLEAN,
  discount_amount DECIMAL,
  coupon_id UUID,
  message TEXT
) AS $$
DECLARE
  coupon_record RECORD;
  day_name TEXT;
BEGIN
  -- Get current day
  day_name := LOWER(TO_CHAR(CURRENT_DATE, 'day'));
  day_name := TRIM(day_name);
  
  -- Get coupon details
  SELECT * INTO coupon_record
  FROM public.coupons
  WHERE code = coupon_code
  AND is_active = true
  AND (valid_until IS NULL OR valid_until > now());
  
  -- Check if coupon exists
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0.00::DECIMAL, NULL::UUID, 'Invalid coupon code'::TEXT;
    RETURN;
  END IF;
  
  -- Check if coupon is applicable for the day
  IF NOT (day_name = ANY(coupon_record.applicable_days)) THEN
    RETURN QUERY SELECT false, 0.00::DECIMAL, coupon_record.id, 'Coupon not valid for this day'::TEXT;
    RETURN;
  END IF;
  
  -- Check minimum order amount
  IF order_amount < coupon_record.minimum_order_amount THEN
    RETURN QUERY SELECT false, 0.00::DECIMAL, coupon_record.id, 
      FORMAT('Minimum order amount is ₹%s', coupon_record.minimum_order_amount)::TEXT;
    RETURN;
  END IF;
  
  -- Calculate discount amount
  IF coupon_record.discount_type = 'percentage' THEN
    RETURN QUERY SELECT true, 
      (order_amount * coupon_record.discount_value / 100)::DECIMAL,
      coupon_record.id,
      'Coupon applied successfully'::TEXT;
  ELSE
    RETURN QUERY SELECT true,
      LEAST(coupon_record.discount_value, order_amount)::DECIMAL,
      coupon_record.id,
      'Coupon applied successfully'::TEXT;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Simple waiting time calculation
CREATE OR REPLACE FUNCTION calculate_waiting_time_simple(order_items_count INTEGER, order_type TEXT)
RETURNS INTEGER AS $$
DECLARE
  base_time INTEGER := 10;
  item_time INTEGER := 2;
  type_multiplier DECIMAL := 1.0;
BEGIN
  -- Adjust multiplier based on order type
  IF order_type = 'dine_in' THEN
    type_multiplier := 1.2;
  ELSIF order_type = 'delivery' THEN
    type_multiplier := 1.5;
  END IF;
  
  -- Calculate total waiting time
  RETURN ROUND((base_time + (order_items_count * item_time)) * type_multiplier);
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- Success message
SELECT 'Database setup completed successfully!' as status;
