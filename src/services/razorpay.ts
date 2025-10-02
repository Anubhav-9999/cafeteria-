// Razorpay Integration Service
import { supabase } from "@/integrations/supabase/client";

// Razorpay Test Credentials (Replace with your actual test keys)
const RAZORPAY_KEY_ID = "rzp_test_1DP5mmOlF5G5ag"; // Demo test key
const RAZORPAY_KEY_SECRET = "thisissecretkey"; // Demo secret key

// Load Razorpay script dynamically
export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

// Razorpay Payment Options Interface
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  notes: {
    order_id: string;
    user_id: string;
  };
  theme: {
    color: string;
  };
  modal: {
    ondismiss: () => void;
  };
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

// Create Razorpay Order
export const createRazorpayOrder = async (amount: number, orderId: string) => {
  try {
    // In a real implementation, this would be a server-side API call
    // For demo purposes, we'll simulate the order creation
    const razorpayOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      id: razorpayOrderId,
      amount: amount * 100, // Razorpay expects amount in paise
      currency: "INR",
      status: "created"
    };
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    throw error;
  }
};

// Process Razorpay Payment
export const processRazorpayPayment = async (
  amount: number,
  orderId: string,
  userDetails: {
    name: string;
    email: string;
    contact: string;
    user_id: string;
  },
  onSuccess: (response: RazorpayResponse) => void,
  onError: (error: any) => void
) => {
  try {
    // Load Razorpay script
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      throw new Error("Failed to load Razorpay SDK");
    }

    // Create Razorpay order
    const razorpayOrder = await createRazorpayOrder(amount, orderId);

    // Razorpay payment options
    const options: RazorpayOptions = {
      key: RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: "INR",
      name: "JUIT Eats Express",
      description: "Food Order Payment",
      order_id: razorpayOrder.id,
      handler: async (response: RazorpayResponse) => {
        try {
          // Verify payment on success
          await verifyRazorpayPayment(response, orderId, userDetails.user_id);
          onSuccess(response);
        } catch (error) {
          console.error("Payment verification failed:", error);
          onError(error);
        }
      },
      prefill: {
        name: userDetails.name,
        email: userDetails.email,
        contact: userDetails.contact,
      },
      notes: {
        order_id: orderId,
        user_id: userDetails.user_id,
      },
      theme: {
        color: "#3B82F6", // Blue theme matching your website
      },
      modal: {
        ondismiss: () => {
          console.log("Payment modal dismissed");
          onError(new Error("Payment cancelled by user"));
        },
      },
    };

    // Open Razorpay checkout
    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  } catch (error) {
    console.error("Error processing Razorpay payment:", error);
    onError(error);
  }
};

// Verify Razorpay Payment
const verifyRazorpayPayment = async (
  response: RazorpayResponse,
  orderId: string,
  userId: string
) => {
  try {
    // In a real implementation, this verification would happen on the server
    // For demo purposes, we'll simulate successful verification
    
    // Update payment transaction in database
    const { error: transactionError } = await supabase
      .from('payment_transactions')
      .update({
        status: 'completed',
        transaction_id: response.razorpay_payment_id,
        gateway_response: {
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_signature: response.razorpay_signature,
          status: 'captured'
        }
      })
      .eq('order_id', orderId);

    if (transactionError) throw transactionError;

    // Update order payment status
    const { error: orderError } = await supabase
      .from('orders')
      .update({ 
        payment_status: 'completed',
        stripe_payment_intent_id: response.razorpay_payment_id // Using this field for Razorpay ID
      })
      .eq('id', orderId);

    if (orderError) throw orderError;

    return true;
  } catch (error) {
    console.error("Error verifying payment:", error);
    throw error;
  }
};

// UPI Payment specific function
export const processUPIPayment = async (
  amount: number,
  orderId: string,
  userDetails: {
    name: string;
    email: string;
    contact: string;
    user_id: string;
  },
  upiId?: string,
  onSuccess: (response: RazorpayResponse) => void,
  onError: (error: any) => void
) => {
  try {
    // Load Razorpay script
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      throw new Error("Failed to load Razorpay SDK");
    }

    // Create Razorpay order
    const razorpayOrder = await createRazorpayOrder(amount, orderId);

    // UPI-specific Razorpay options
    const options: RazorpayOptions = {
      key: RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: "INR",
      name: "JUIT Eats Express",
      description: "Food Order Payment via UPI",
      order_id: razorpayOrder.id,
      handler: async (response: RazorpayResponse) => {
        try {
          await verifyRazorpayPayment(response, orderId, userDetails.user_id);
          onSuccess(response);
        } catch (error) {
          console.error("UPI Payment verification failed:", error);
          onError(error);
        }
      },
      prefill: {
        name: userDetails.name,
        email: userDetails.email,
        contact: userDetails.contact,
      },
      notes: {
        order_id: orderId,
        user_id: userDetails.user_id,
        payment_method: "upi",
        upi_id: upiId || "",
      },
      theme: {
        color: "#00D4AA", // UPI green color
      },
      modal: {
        ondismiss: () => {
          console.log("UPI Payment modal dismissed");
          onError(new Error("UPI Payment cancelled by user"));
        },
      },
    };

    // Open Razorpay UPI checkout
    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  } catch (error) {
    console.error("Error processing UPI payment:", error);
    onError(error);
  }
};

// Test Razorpay Connection
export const testRazorpayConnection = async (): Promise<boolean> => {
  try {
    const isLoaded = await loadRazorpayScript();
    return isLoaded && !!(window as any).Razorpay;
  } catch (error) {
    console.error("Razorpay connection test failed:", error);
    return false;
  }
};

// Get Razorpay Test Card Details for Testing
export const getTestCardDetails = () => {
  return {
    cards: [
      {
        number: "4111111111111111",
        expiry: "12/25",
        cvv: "123",
        name: "Test Card",
        type: "Visa"
      },
      {
        number: "5555555555554444",
        expiry: "12/25", 
        cvv: "123",
        name: "Test Card",
        type: "Mastercard"
      }
    ],
    upi: [
      "success@razorpay",
      "failure@razorpay"
    ],
    netbanking: "Test Bank",
    wallet: "Test Wallet"
  };
};
