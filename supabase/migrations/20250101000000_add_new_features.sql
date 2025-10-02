-- Add new features to the cafeteria system

-- Add waiting time estimation to orders
ALTER TABLE public.orders 
ADD COLUMN estimated_waiting_time INTEGER DEFAULT 15; -- in minutes

-- Add order type (pickup, dine_in, delivery)
ALTER TABLE public.orders 
ADD COLUMN order_type TEXT NOT NULL DEFAULT 'pickup' CHECK (order_type IN ('pickup', 'dine_in', 'delivery'));

-- Add table information for dine-in orders
ALTER TABLE public.orders 
ADD COLUMN table_number TEXT;

-- Add payment method
ALTER TABLE public.orders 
ADD COLUMN payment_method TEXT CHECK (payment_method IN ('cash', 'card', 'upi', 'wallet'));

-- Create coupons table
CREATE TABLE public.coupons (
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

-- Create coupon usage tracking
CREATE TABLE public.coupon_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(coupon_id, order_id)
);

-- Create tables for dine-in
CREATE TABLE public.dining_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number TEXT UNIQUE NOT NULL,
  capacity INTEGER NOT NULL,
  location TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create table reservations for birthday parties
CREATE TABLE public.table_reservations (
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

-- Create payment transactions table
CREATE TABLE public.payment_transactions (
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

-- Enable RLS for new tables
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for coupons (public read access for active coupons)
CREATE POLICY "Anyone can view active coupons"
  ON public.coupons FOR SELECT
  USING (is_active = true AND (valid_until IS NULL OR valid_until > now()));

-- RLS Policies for coupon_usage (users can view their own usage)
CREATE POLICY "Users can view their coupon usage"
  ON public.coupon_usage FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create coupon usage"
  ON public.coupon_usage FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for dining_tables (public read access)
CREATE POLICY "Anyone can view available tables"
  ON public.dining_tables FOR SELECT
  USING (true);

-- RLS Policies for table_reservations (users can manage their own reservations)
CREATE POLICY "Users can view their reservations"
  ON public.table_reservations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create reservations"
  ON public.table_reservations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their reservations"
  ON public.table_reservations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their reservations"
  ON public.table_reservations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for payment_transactions (users can view their own transactions)
CREATE POLICY "Users can view their payment transactions"
  ON public.payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = payment_transactions.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Add triggers for updated_at
CREATE TRIGGER update_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dining_tables_updated_at
  BEFORE UPDATE ON public.dining_tables
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_table_reservations_updated_at
  BEFORE UPDATE ON public.table_reservations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample dining tables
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
('T10', 4, 'Center');

-- Insert sample coupons
INSERT INTO public.coupons (code, description, discount_type, discount_value, minimum_order_amount, applicable_days) VALUES
('WEEKEND10', '10% off on weekends', 'percentage', 10.00, 0.00, ARRAY['saturday', 'sunday']),
('BIGORDER15', '15% off on orders above ₹5000', 'percentage', 15.00, 5000.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
('FIRSTORDER', '₹100 off on first order', 'fixed', 100.00, 200.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
('BIRTHDAY20', '20% off on birthday bookings', 'percentage', 20.00, 1000.00, ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

-- Create function to calculate waiting time based on order complexity and current queue
CREATE OR REPLACE FUNCTION calculate_waiting_time(order_items_count INTEGER, order_type TEXT)
RETURNS INTEGER AS $$
DECLARE
  base_time INTEGER := 10; -- Base 10 minutes
  item_time INTEGER := 2; -- 2 minutes per item
  type_multiplier DECIMAL := 1.0;
  current_queue INTEGER;
BEGIN
  -- Get current queue size (pending + preparing orders)
  SELECT COUNT(*) INTO current_queue
  FROM public.orders
  WHERE status IN ('pending', 'preparing')
  AND created_at > now() - INTERVAL '2 hours';
  
  -- Adjust multiplier based on order type
  IF order_type = 'dine_in' THEN
    type_multiplier := 1.2; -- Dine-in takes 20% longer
  ELSIF order_type = 'delivery' THEN
    type_multiplier := 1.5; -- Delivery takes 50% longer
  END IF;
  
  -- Calculate total waiting time
  RETURN ROUND((base_time + (order_items_count * item_time) + (current_queue * 3)) * type_multiplier);
END;
$$ LANGUAGE plpgsql;

-- Create function to validate coupon
CREATE OR REPLACE FUNCTION validate_coupon(
  coupon_code TEXT,
  user_id UUID,
  order_amount DECIMAL,
  order_date DATE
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
  usage_count INTEGER;
BEGIN
  -- Get day name
  day_name := LOWER(TO_CHAR(order_date, 'day'));
  day_name := TRIM(day_name);
  
  -- Get coupon details
  SELECT * INTO coupon_record
  FROM public.coupons
  WHERE code = coupon_code
  AND is_active = true
  AND (valid_until IS NULL OR valid_until > now())
  AND (valid_from IS NULL OR valid_from <= now());
  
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
  
  -- Check usage limit
  IF coupon_record.usage_limit IS NOT NULL THEN
    SELECT COUNT(*) INTO usage_count
    FROM public.coupon_usage
    WHERE coupon_id = coupon_record.id;
    
    IF usage_count >= coupon_record.usage_limit THEN
      RETURN QUERY SELECT false, 0.00::DECIMAL, coupon_record.id, 'Coupon usage limit exceeded'::TEXT;
      RETURN;
    END IF;
  END IF;
  
  -- Check if user has already used this coupon
  IF EXISTS (
    SELECT 1 FROM public.coupon_usage cu
    JOIN public.orders o ON cu.order_id = o.id
    WHERE cu.coupon_id = coupon_record.id
    AND cu.user_id = user_id
  ) THEN
    RETURN QUERY SELECT false, 0.00::DECIMAL, coupon_record.id, 'You have already used this coupon'::TEXT;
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
