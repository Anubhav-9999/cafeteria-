import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PaymentGateway } from "./PaymentGateway";
import { Clock, CreditCard, Gift, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Textarea } from "./ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

interface CheckoutFormProps {
  cartItems: any[];
  total: number;
  onOrderComplete: () => void;
}

interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  minimum_order_amount: number;
}

interface DiningTable {
  id: string;
  table_number: string;
  capacity: number;
  location: string;
  is_available: boolean;
}

export const CheckoutForm = ({ cartItems, total, onOrderComplete }: CheckoutFormProps) => {
  const [loading, setLoading] = useState(false);
  const [pickupTime, setPickupTime] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [orderType, setOrderType] = useState("pickup");
  const [selectedTable, setSelectedTable] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [availableTables, setAvailableTables] = useState<DiningTable[]>([]);
  const [estimatedWaitingTime, setEstimatedWaitingTime] = useState(15);
  const [paymentGatewayOpen, setPaymentGatewayOpen] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    fetchAvailableTables();
    calculateEstimatedWaitingTime();
  }, [orderType, cartItems]);

  const fetchAvailableTables = async () => {
    if (orderType !== 'dine_in') return;
    
    try {
      const { data, error } = await supabase
        .from('dining_tables')
        .select('*')
        .eq('is_available', true)
        .order('table_number');

      if (error) throw error;
      setAvailableTables(data || []);
    } catch (error) {
      console.error('Error fetching tables:', error);
    }
  };

  const calculateEstimatedWaitingTime = async () => {
    try {
      const { data, error } = await supabase.rpc('calculate_waiting_time_simple', {
        order_items_count: cartItems.length,
        order_type: orderType
      });

      if (error) throw error;
      setEstimatedWaitingTime(data || 15);
    } catch (error) {
      console.error('Error calculating waiting time:', error);
      setEstimatedWaitingTime(15);
    }
  };

  const validateCoupon = async () => {
    if (!couponCode.trim()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.rpc('validate_coupon_simple', {
        coupon_code: couponCode,
        user_id: user.id,
        order_amount: total
      });

      if (error) throw error;

      if (data && data.length > 0) {
        const result = data[0];
        if (result.is_valid) {
          setAppliedCoupon({
            id: result.coupon_id,
            code: couponCode,
            description: '',
            discount_type: '',
            discount_value: 0,
            minimum_order_amount: 0
          });
          setDiscountAmount(result.discount_amount);
          toast({
            title: "Coupon Applied!",
            description: `You saved ₹${result.discount_amount.toFixed(2)}`,
          });
        } else {
          toast({
            title: "Invalid Coupon",
            description: result.message,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Error validating coupon:', error);
      toast({
        title: "Error",
        description: "Failed to validate coupon",
        variant: "destructive",
      });
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode("");
  };

  const handlePaymentSuccess = async (transactionId: string) => {
    try {
      // Clear cart after successful payment
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error: clearError } = await supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id);

        if (clearError) throw clearError;
      }

      setPaymentGatewayOpen(false);
      toast({
        title: "Payment Successful!",
        description: `Your order has been placed and paid. Transaction ID: ${transactionId.slice(-8)}`,
      });
      onOrderComplete();
    } catch (error) {
      console.error('Error after payment success:', error);
      toast({
        title: "Payment Successful",
        description: "Payment completed but there was an issue clearing the cart. Please refresh the page.",
        variant: "destructive",
      });
    }
  };

  const handlePaymentError = (error: string) => {
    setPaymentGatewayOpen(false);
    toast({
      title: "Payment Failed",
      description: error,
      variant: "destructive",
    });
  };

  const generateTimeSlots = () => {
    const slots = [];
    const now = new Date();
    const currentHour = now.getHours();
    
    // Generate slots from 8 AM to 8 PM
    for (let hour = 8; hour <= 20; hour++) {
      // Skip past hours
      if (hour < currentHour) continue;
      
      for (let minute of [0, 30]) {
        const time = new Date();
        time.setHours(hour, minute, 0, 0);
        
        // Skip if time is in the past
        if (time < now) continue;
        
        slots.push(time.toISOString());
      }
    }
    
    return slots.slice(0, 12); // Return next 12 available slots
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!pickupTime) {
      toast({
        title: "Error",
        description: "Please select a pickup time",
        variant: "destructive",
      });
      return;
    }

    if (orderType === 'dine_in' && !selectedTable) {
      toast({
        title: "Error",
        description: "Please select a table for dine-in",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Error",
          description: "You must be signed in to place an order",
          variant: "destructive",
        });
        return;
      }

      const finalTotal = total - discountAmount;

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          total_amount: finalTotal,
          pickup_time: pickupTime,
          special_instructions: specialInstructions || null,
          status: 'pending',
          payment_status: paymentMethod === 'cash' ? 'pending' : 'pending',
          order_type: orderType,
          table_number: orderType === 'dine_in' ? selectedTable : null,
          payment_method: paymentMethod,
          estimated_waiting_time: estimatedWaitingTime,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = cartItems.map(item => ({
        order_id: order.id,
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        price: item.menu_items.price,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Apply coupon if used
      if (appliedCoupon) {
        const { error: couponError } = await supabase
          .from('coupon_usage')
          .insert({
            coupon_id: appliedCoupon.id,
            order_id: order.id,
            user_id: user.id,
            discount_amount: discountAmount,
          });

        if (couponError) throw couponError;
      }

      // Handle payment based on method
      if (paymentMethod === 'cash') {
        // For cash payments, complete the order immediately
        // Clear cart
        const { error: clearError } = await supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id);

        if (clearError) throw clearError;

        toast({
          title: "Order placed!",
          description: `Your order has been placed. Estimated waiting time: ${estimatedWaitingTime} minutes. Pay cash on ${orderType === 'dine_in' ? 'arrival' : 'pickup'}.`,
        });

        onOrderComplete();
      } else {
        // For digital payments, create transaction record and open payment gateway
        const { error: paymentError } = await supabase
          .from('payment_transactions')
          .insert({
            order_id: order.id,
            transaction_id: `txn_${Date.now()}`,
            payment_method: paymentMethod,
            amount: finalTotal,
            status: 'pending',
          });

        if (paymentError) throw paymentError;

        // Store order ID and open payment gateway
        setCurrentOrderId(order.id);
        setPaymentGatewayOpen(true);
      }
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const timeSlots = generateTimeSlots();
  const finalTotal = total - discountAmount;

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Checkout
        </CardTitle>
        <CardDescription>Complete your order details</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Order Type Selection */}
          <div className="space-y-3">
            <Label>Order Type *</Label>
            <RadioGroup value={orderType} onValueChange={setOrderType}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pickup" id="pickup" />
                <Label htmlFor="pickup" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Pickup
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="dine_in" id="dine_in" />
                <Label htmlFor="dine_in" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Dine In
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Table Selection for Dine In */}
          {orderType === 'dine_in' && (
            <div className="space-y-2">
              <Label htmlFor="table">Select Table *</Label>
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a table" />
                </SelectTrigger>
                <SelectContent>
                  {availableTables.map((table) => (
                    <SelectItem key={table.id} value={table.table_number}>
                      Table {table.table_number} - {table.capacity} seats ({table.location})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Time Selection */}
          <div className="space-y-2">
            <Label htmlFor="pickup-time" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {orderType === 'dine_in' ? 'Arrival Time' : 'Pickup Time'} *
            </Label>
            <select
              id="pickup-time"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            >
              <option value="">Select a time</option>
              {timeSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {formatTime(slot)}
                </option>
              ))}
            </select>
          </div>

          {/* Waiting Time Display */}
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="flex items-center gap-2 text-blue-700">
              <Clock className="h-4 w-4" />
              <span className="font-medium">Estimated Waiting Time: {estimatedWaitingTime} minutes</span>
            </div>
          </div>

          {/* Coupon Section */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              Coupon Code
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="Enter coupon code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                disabled={!!appliedCoupon}
              />
              {!appliedCoupon ? (
                <Button type="button" onClick={validateCoupon} disabled={!couponCode.trim()}>
                  Apply
                </Button>
              ) : (
                <Button type="button" variant="outline" onClick={removeCoupon}>
                  Remove
                </Button>
              )}
            </div>
            {appliedCoupon && (
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Coupon Applied</Badge>
                <span className="text-sm text-green-600">
                  You saved ₹{discountAmount.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="space-y-3">
            <Label>Payment Method *</Label>
            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="cash" id="cash" />
                <Label htmlFor="cash">Cash on {orderType === 'dine_in' ? 'Arrival' : 'Pickup'}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="card" id="card" />
                <Label htmlFor="card">Credit/Debit Card</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="upi" id="upi" />
                <Label htmlFor="upi">UPI Payment</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Special Instructions */}
          <div className="space-y-2">
            <Label htmlFor="instructions">Special Instructions (Optional)</Label>
            <Textarea
              id="instructions"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Any special requests for your order..."
              rows={3}
            />
          </div>

          {/* Order Summary */}
          <div className="pt-4 border-t space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span>Total</span>
                <span>₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>
            
            <Button 
              type="submit" 
              className="w-full" 
              size="lg"
              disabled={loading}
            >
              {loading ? "Placing Order..." : `Place Order - ₹${finalTotal.toFixed(2)}`}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>

    {/* Payment Gateway Dialog */}
    <Dialog open={paymentGatewayOpen} onOpenChange={setPaymentGatewayOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Complete Payment</DialogTitle>
        </DialogHeader>
        {currentOrderId && (
          <PaymentGateway
            amount={finalTotal}
            orderId={currentOrderId}
            onPaymentSuccess={handlePaymentSuccess}
            onPaymentError={handlePaymentError}
          />
        )}
      </DialogContent>
    </Dialog>
    </>
  );
};
