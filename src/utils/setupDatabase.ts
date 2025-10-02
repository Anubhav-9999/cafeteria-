import { supabase } from "@/integrations/supabase/client";

// Setup all required data for the application
export const setupDatabase = async () => {
  try {
    console.log("🚀 Setting up database...");

    // 1. Ensure sample menu items exist
    const { data: existingItems } = await supabase
      .from('menu_items')
      .select('*')
      .limit(1);

    if (!existingItems || existingItems.length === 0) {
      console.log("📝 Adding sample menu items...");
      
      const sampleMenuItems = [
        // Monday items
        { name: 'Curry Chawal', description: '1 Plate', price: 38.00, day_of_week: 'monday', category: 'main' },
        { name: 'Dahi Tikki', description: '1 Plate', price: 22.00, day_of_week: 'monday', category: 'snack' },
        { name: 'Dahi Papri Chaat', description: '1 Plate', price: 22.00, day_of_week: 'monday', category: 'snack' },
        { name: 'Kathi Roll', description: '1 Piece', price: 25.00, day_of_week: 'monday', category: 'snack' },
        { name: 'Chana Kulcha', description: '1 Plate', price: 28.00, day_of_week: 'monday', category: 'main' },
        { name: 'Chana Samosa', description: '1 Plate', price: 30.00, day_of_week: 'monday', category: 'snack' },
        
        // Tuesday items
        { name: 'Rajma Rice', description: '1 Plate', price: 40.00, day_of_week: 'tuesday', category: 'main' },
        { name: 'Aloo Paratha', description: '2 Pieces', price: 35.00, day_of_week: 'tuesday', category: 'main' },
        { name: 'Chole Bhature', description: '1 Plate', price: 45.00, day_of_week: 'tuesday', category: 'main' },
        
        // Wednesday items
        { name: 'Dal Makhani', description: '1 Plate', price: 42.00, day_of_week: 'wednesday', category: 'main' },
        { name: 'Butter Naan', description: '2 Pieces', price: 20.00, day_of_week: 'wednesday', category: 'main' },
        { name: 'Paneer Butter Masala', description: '1 Plate', price: 55.00, day_of_week: 'wednesday', category: 'main' },
        
        // Available all days
        { name: 'Kesar Mawa Malai', description: 'Amul Ice Cream', price: 25.00, day_of_week: 'all', category: 'dessert' },
        { name: 'Choco Centre Treat', description: 'Amul Ice Cream', price: 33.00, day_of_week: 'all', category: 'dessert' },
        { name: 'Rabri Malai Kulfi', description: 'Amul Ice Cream', price: 21.00, day_of_week: 'all', category: 'dessert' },
        { name: 'Amul Lassi', description: 'Sweet & Refreshing', price: 25.00, day_of_week: 'all', category: 'beverage' },
        { name: 'Masala Chai', description: 'Hot Tea', price: 15.00, day_of_week: 'all', category: 'beverage' },
        { name: 'Cold Coffee', description: 'Iced Coffee', price: 30.00, day_of_week: 'all', category: 'beverage' },
      ];

      const { error: menuError } = await supabase
        .from('menu_items')
        .insert(sampleMenuItems);

      if (menuError) {
        console.error("Error adding menu items:", menuError);
      } else {
        console.log("✅ Sample menu items added");
      }
    }

    // 2. Ensure coupons exist
    const { data: existingCoupons } = await supabase
      .from('coupons')
      .select('*')
      .limit(1);

    if (!existingCoupons || existingCoupons.length === 0) {
      console.log("🎟️ Adding sample coupons...");
      
      const sampleCoupons = [
        {
          code: 'WEEKEND10',
          description: '10% off on weekends',
          discount_type: 'percentage',
          discount_value: 10.00,
          minimum_order_amount: 0.00,
          applicable_days: ['saturday', 'sunday'],
          is_active: true,
          valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year from now
        },
        {
          code: 'BIGORDER15',
          description: '15% off on orders above ₹5000',
          discount_type: 'percentage',
          discount_value: 15.00,
          minimum_order_amount: 5000.00,
          applicable_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
          is_active: true,
          valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          code: 'FIRSTORDER',
          description: '₹100 off on first order',
          discount_type: 'fixed',
          discount_value: 100.00,
          minimum_order_amount: 200.00,
          applicable_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
          is_active: true,
          valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          code: 'BIRTHDAY20',
          description: '20% off on birthday bookings',
          discount_type: 'percentage',
          discount_value: 20.00,
          minimum_order_amount: 1000.00,
          applicable_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
          is_active: true,
          valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        }
      ];

      const { error: couponError } = await supabase
        .from('coupons')
        .insert(sampleCoupons);

      if (couponError) {
        console.error("Error adding coupons:", couponError);
      } else {
        console.log("✅ Sample coupons added");
      }
    }

    // 3. Ensure dining tables exist
    const { data: existingTables } = await supabase
      .from('dining_tables')
      .select('*')
      .limit(1);

    if (!existingTables || existingTables.length === 0) {
      console.log("🪑 Adding dining tables...");
      
      const sampleTables = [
        { table_number: 'T1', capacity: 2, location: 'Window Side', is_available: true },
        { table_number: 'T2', capacity: 4, location: 'Center', is_available: true },
        { table_number: 'T3', capacity: 6, location: 'Corner', is_available: true },
        { table_number: 'T4', capacity: 2, location: 'Window Side', is_available: true },
        { table_number: 'T5', capacity: 8, location: 'Birthday Party Area', is_available: true },
        { table_number: 'T6', capacity: 4, location: 'Center', is_available: true },
        { table_number: 'T7', capacity: 6, location: 'Corner', is_available: true },
        { table_number: 'T8', capacity: 2, location: 'Window Side', is_available: true },
        { table_number: 'T9', capacity: 10, location: 'Birthday Party Area', is_available: true },
        { table_number: 'T10', capacity: 4, location: 'Center', is_available: true },
      ];

      const { error: tableError } = await supabase
        .from('dining_tables')
        .insert(sampleTables);

      if (tableError) {
        console.error("Error adding tables:", tableError);
      } else {
        console.log("✅ Dining tables added");
      }
    }

    console.log("🎉 Database setup completed successfully!");
    return true;

  } catch (error) {
    console.error("❌ Database setup failed:", error);
    return false;
  }
};

// Function to check if all required tables exist
export const checkTablesExist = async () => {
  const tables = ['menu_items', 'coupons', 'dining_tables', 'cart_items', 'orders', 'order_items', 'table_reservations', 'payment_transactions', 'coupon_usage'];
  const results: { [key: string]: boolean } = {};

  for (const table of tables) {
    try {
      const { error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      results[table] = !error;
      if (error) {
        console.error(`❌ Table ${table} not accessible:`, error.message);
      } else {
        console.log(`✅ Table ${table} exists`);
      }
    } catch (error) {
      results[table] = false;
      console.error(`❌ Table ${table} check failed:`, error);
    }
  }

  return results;
};
