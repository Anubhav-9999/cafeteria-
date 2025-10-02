import { supabase } from "@/integrations/supabase/client";

// Types
export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_order_amount: number;
  applicable_days: string[];
  is_active: boolean;
  valid_from: string;
  valid_until: string;
  usage_limit: number | null;
  used_count: number;
}

export interface DiningTable {
  id: string;
  table_number: string;
  capacity: number;
  location: string;
  is_available: boolean;
}

export interface TableReservation {
  id: string;
  table_id: string;
  user_id: string;
  reservation_date: string;
  reservation_time: string;
  duration_hours: number;
  party_size: number;
  special_occasion: string | null;
  special_requests: string | null;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  total_amount: number | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentTransaction {
  id: string;
  order_id: string;
  transaction_id: string;
  payment_method: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  gateway_response: any;
  created_at: string;
  updated_at: string;
}

// Coupon API
export const couponApi = {
  // Get all active coupons
  async getActiveCoupons(): Promise<Coupon[]> {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .eq('is_active', true)
      .gte('valid_from', new Date().toISOString())
      .or('valid_until.is.null,valid_until.gte.' + new Date().toISOString());

    if (error) throw error;
    return data || [];
  },

  // Validate coupon code
  async validateCoupon(code: string, userId: string, orderAmount: number): Promise<{
    is_valid: boolean;
    discount_amount: number;
    coupon_id: string;
    message: string;
  }> {
    const { data, error } = await supabase.rpc('validate_coupon', {
      coupon_code: code,
      user_id: userId,
      order_amount: orderAmount,
      order_date: new Date().toISOString().split('T')[0]
    });

    if (error) throw error;
    return data[0];
  },

  // Apply coupon to order
  async applyCoupon(couponId: string, orderId: string, userId: string, discountAmount: number): Promise<void> {
    const { error } = await supabase
      .from('coupon_usage')
      .insert({
        coupon_id: couponId,
        order_id: orderId,
        user_id: userId,
        discount_amount: discountAmount,
      });

    if (error) throw error;
  }
};

// Dining Table API
export const tableApi = {
  // Get all available tables
  async getAvailableTables(): Promise<DiningTable[]> {
    const { data, error } = await supabase
      .from('dining_tables')
      .select('*')
      .eq('is_available', true)
      .order('table_number');

    if (error) throw error;
    return data || [];
  },

  // Get tables by capacity
  async getTablesByCapacity(minCapacity: number): Promise<DiningTable[]> {
    const { data, error } = await supabase
      .from('dining_tables')
      .select('*')
      .gte('capacity', minCapacity)
      .eq('is_available', true)
      .order('capacity');

    if (error) throw error;
    return data || [];
  },

  // Update table availability
  async updateTableAvailability(tableId: string, isAvailable: boolean): Promise<void> {
    const { error } = await supabase
      .from('dining_tables')
      .update({ is_available: isAvailable })
      .eq('id', tableId);

    if (error) throw error;
  }
};

// Table Reservation API
export const reservationApi = {
  // Create table reservation
  async createReservation(reservation: Omit<TableReservation, 'id' | 'created_at' | 'updated_at'>): Promise<TableReservation> {
    const { data, error } = await supabase
      .from('table_reservations')
      .insert(reservation)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Get user reservations
  async getUserReservations(userId: string): Promise<TableReservation[]> {
    const { data, error } = await supabase
      .from('table_reservations')
      .select(`
        *,
        dining_tables (
          table_number,
          capacity,
          location
        )
      `)
      .eq('user_id', userId)
      .order('reservation_date', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  // Update reservation status
  async updateReservationStatus(reservationId: string, status: TableReservation['status']): Promise<void> {
    const { error } = await supabase
      .from('table_reservations')
      .update({ status })
      .eq('id', reservationId);

    if (error) throw error;
  },

  // Cancel reservation
  async cancelReservation(reservationId: string): Promise<void> {
    await this.updateReservationStatus(reservationId, 'cancelled');
  }
};

// Payment API
export const paymentApi = {
  // Create payment transaction
  async createTransaction(transaction: Omit<PaymentTransaction, 'id' | 'created_at' | 'updated_at'>): Promise<PaymentTransaction> {
    const { data, error } = await supabase
      .from('payment_transactions')
      .insert(transaction)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Update payment status
  async updatePaymentStatus(transactionId: string, status: PaymentTransaction['status'], gatewayResponse?: any): Promise<void> {
    const updateData: any = { status };
    if (gatewayResponse) {
      updateData.gateway_response = gatewayResponse;
    }

    const { error } = await supabase
      .from('payment_transactions')
      .update(updateData)
      .eq('transaction_id', transactionId);

    if (error) throw error;
  },

  // Get payment transactions for order
  async getOrderTransactions(orderId: string): Promise<PaymentTransaction[]> {
    const { data, error } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};

// Order API
export const orderApi = {
  // Calculate waiting time
  async calculateWaitingTime(orderItemsCount: number, orderType: string): Promise<number> {
    const { data, error } = await supabase.rpc('calculate_waiting_time', {
      order_items_count: orderItemsCount,
      order_type: orderType
    });

    if (error) throw error;
    return data || 15;
  },

  // Create order with enhanced features
  async createOrder(orderData: {
    user_id: string;
    total_amount: number;
    pickup_time: string;
    special_instructions?: string;
    order_type: 'pickup' | 'dine_in' | 'delivery';
    table_number?: string;
    payment_method: string;
    estimated_waiting_time: number;
    cart_items: Array<{
      menu_item_id: string;
      quantity: number;
      price: number;
    }>;
    coupon_id?: string;
    discount_amount?: number;
  }): Promise<{ order: any; transaction?: PaymentTransaction }> {
    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: orderData.user_id,
        total_amount: orderData.total_amount,
        pickup_time: orderData.pickup_time,
        special_instructions: orderData.special_instructions,
        order_type: orderData.order_type,
        table_number: orderData.table_number,
        payment_method: orderData.payment_method,
        estimated_waiting_time: orderData.estimated_waiting_time,
        status: 'pending',
        payment_status: orderData.payment_method === 'cash' ? 'pending' : 'pending',
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Create order items
    const orderItems = orderData.cart_items.map(item => ({
      order_id: order.id,
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
      price: item.price,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    // Apply coupon if provided
    if (orderData.coupon_id && orderData.discount_amount) {
      await couponApi.applyCoupon(
        orderData.coupon_id,
        order.id,
        orderData.user_id,
        orderData.discount_amount
      );
    }

    // Create payment transaction for non-cash payments
    let transaction: PaymentTransaction | undefined;
    if (orderData.payment_method !== 'cash') {
      transaction = await paymentApi.createTransaction({
        order_id: order.id,
        transaction_id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        payment_method: orderData.payment_method,
        amount: orderData.total_amount,
        currency: 'INR',
        status: 'pending',
        gateway_response: null,
      });
    }

    return { order, transaction };
  },

  // Get user orders
  async getUserOrders(userId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          menu_items (
            name,
            description,
            price
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Update order status
  async updateOrderStatus(orderId: string, status: string): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId);

    if (error) throw error;
  }
};

// Utility functions
export const utils = {
  // Format currency
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  },

  // Format time
  formatTime(isoString: string): string {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  },

  // Format date
  formatDate(isoString: string): string {
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  },

  // Generate time slots
  generateTimeSlots(startHour: number = 8, endHour: number = 20, intervalMinutes: number = 30): string[] {
    const slots = [];
    const now = new Date();
    const currentHour = now.getHours();
    
    for (let hour = startHour; hour <= endHour; hour++) {
      if (hour < currentHour) continue;
      
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        const time = new Date();
        time.setHours(hour, minute, 0, 0);
        
        if (time < now) continue;
        
        slots.push(time.toISOString());
      }
    }
    
    return slots.slice(0, 12);
  }
};
