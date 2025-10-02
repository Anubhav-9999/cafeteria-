import { supabase } from "@/integrations/supabase/client";

// Test database connection and basic functionality
export const testDatabaseConnection = async () => {
  try {
    console.log("Testing database connection...");
    
    // Test 1: Check if we can connect to Supabase
    const { data: connectionTest, error: connectionError } = await supabase
      .from('menu_items')
      .select('count')
      .limit(1);
    
    if (connectionError) {
      console.error("Database connection failed:", connectionError);
      return false;
    }
    
    console.log("✅ Database connection successful");
    
    // Test 2: Check if menu items exist
    const { data: menuItems, error: menuError } = await supabase
      .from('menu_items')
      .select('*')
      .limit(5);
    
    if (menuError) {
      console.error("Menu items query failed:", menuError);
      return false;
    }
    
    console.log("✅ Menu items found:", menuItems?.length || 0);
    
    // Test 3: Check if new tables exist
    const { data: coupons, error: couponError } = await supabase
      .from('coupons')
      .select('*')
      .limit(1);
    
    if (couponError) {
      console.error("Coupons table not found:", couponError);
      console.log("❌ New features tables missing - need to run migrations");
      return false;
    }
    
    console.log("✅ Coupons table exists");
    
    // Test 4: Check if dining tables exist
    const { data: tables, error: tablesError } = await supabase
      .from('dining_tables')
      .select('*')
      .limit(1);
    
    if (tablesError) {
      console.error("Dining tables not found:", tablesError);
      return false;
    }
    
    console.log("✅ Dining tables exist:", tables?.length || 0);
    
    // Test 5: Check if database functions exist
    try {
      const { data: waitingTime, error: functionError } = await supabase.rpc('calculate_waiting_time_simple', {
        order_items_count: 3,
        order_type: 'pickup'
      });
      
      if (functionError) {
        console.error("Database functions not found:", functionError);
        return false;
      }
      
      console.log("✅ Database functions working, waiting time:", waitingTime);
    } catch (error) {
      console.error("Database function test failed:", error);
      return false;
    }
    
    console.log("🎉 All database tests passed!");
    return true;
    
  } catch (error) {
    console.error("Database test failed:", error);
    return false;
  }
};

// Test coupon validation
export const testCouponValidation = async () => {
  try {
    console.log("Testing coupon validation...");
    
    const { data: result, error } = await supabase.rpc('validate_coupon_simple', {
      coupon_code: 'WEEKEND10',
      user_id: '00000000-0000-0000-0000-000000000000', // dummy user id
      order_amount: 500
    });
    
    if (error) {
      console.error("Coupon validation failed:", error);
      return false;
    }
    
    console.log("✅ Coupon validation working:", result);
    return true;
  } catch (error) {
    console.error("Coupon test failed:", error);
    return false;
  }
};
