import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { processRazorpayPayment, processUPIPayment, getTestCardDetails, testRazorpayConnection } from "@/services/razorpay";
import { CreditCard, Smartphone, Wallet, Info } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Alert, AlertDescription } from "./ui/alert";

interface PaymentGatewayProps {
  amount: number;
  orderId: string;
  onPaymentSuccess: (transactionId: string) => void;
  onPaymentError: (error: string) => void;
}

export const PaymentGateway = ({ amount, orderId, onPaymentSuccess, onPaymentError }: PaymentGatewayProps) => {
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [cardDetails, setCardDetails] = useState({
    number: "",
    expiry: "",
    cvv: "",
    name: ""
  });
  const [upiId, setUpiId] = useState("");
  const [userDetails, setUserDetails] = useState({
    name: "",
    email: "",
    contact: "",
    user_id: ""
  });
  const [razorpayReady, setRazorpayReady] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Test Razorpay connection and get user details
    const initializePayment = async () => {
      try {
        const isReady = await testRazorpayConnection();
        setRazorpayReady(isReady);

        // Get user details
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserDetails({
            name: user.user_metadata?.full_name || user.email?.split('@')[0] || "User",
            email: user.email || "",
            contact: user.user_metadata?.phone || "9999999999",
            user_id: user.id
          });
        }
      } catch (error) {
        console.error("Error initializing payment:", error);
      }
    };

    initializePayment();
  }, []);

  const handleCardPayment = async () => {
    if (!razorpayReady) {
      toast({
        title: "Error",
        description: "Payment gateway not ready. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      await processRazorpayPayment(
        amount,
        orderId,
        userDetails,
        (response) => {
          toast({
            title: "Payment Successful!",
            description: "Your card payment has been processed successfully",
          });
          onPaymentSuccess(response.razorpay_payment_id);
          setLoading(false);
        },
        (error) => {
          console.error('Card payment error:', error);
          onPaymentError("Card payment failed. Please try again.");
          setLoading(false);
        }
      );
    } catch (error) {
      console.error('Payment error:', error);
      onPaymentError("Payment failed. Please try again.");
      setLoading(false);
    }
  };

  const handleUpiPayment = async () => {
    if (!razorpayReady) {
      toast({
        title: "Error",
        description: "Payment gateway not ready. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      await processUPIPayment(
        amount,
        orderId,
        userDetails,
        upiId,
        (response) => {
          toast({
            title: "Payment Successful!",
            description: "Your UPI payment has been processed successfully",
          });
          onPaymentSuccess(response.razorpay_payment_id);
          setLoading(false);
        },
        (error) => {
          console.error('UPI payment error:', error);
          onPaymentError("UPI payment failed. Please try again.");
          setLoading(false);
        }
      );
    } catch (error) {
      console.error('UPI payment error:', error);
      onPaymentError("UPI payment failed. Please try again.");
      setLoading(false);
    }
  };

  const handleWalletPayment = async () => {
    if (!razorpayReady) {
      toast({
        title: "Error",
        description: "Payment gateway not ready. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      await processRazorpayPayment(
        amount,
        orderId,
        userDetails,
        (response) => {
          toast({
            title: "Payment Successful!",
            description: "Your wallet payment has been processed successfully",
          });
          onPaymentSuccess(response.razorpay_payment_id);
          setLoading(false);
        },
        (error) => {
          console.error('Wallet payment error:', error);
          onPaymentError("Wallet payment failed. Please try again.");
          setLoading(false);
        }
      );
    } catch (error) {
      console.error('Wallet payment error:', error);
      onPaymentError("Wallet payment failed. Please try again.");
      setLoading(false);
    }
  };

  const handlePayment = () => {
    switch (paymentMethod) {
      case 'card':
        handleCardPayment();
        break;
      case 'upi':
        handleUpiPayment();
        break;
      case 'wallet':
        handleWalletPayment();
        break;
      default:
        onPaymentError("Please select a payment method");
    }
  };

  const testDetails = getTestCardDetails();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payment Gateway
        </CardTitle>
        <CardDescription>
          Secure payment processing for your order
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Razorpay Status */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            {razorpayReady ? (
              <span className="text-green-600">✅ Razorpay Payment Gateway Connected (Test Mode)</span>
            ) : (
              <span className="text-red-600">❌ Razorpay Payment Gateway Loading...</span>
            )}
          </AlertDescription>
        </Alert>

        {/* Payment Amount */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-lg font-medium">Total Amount</span>
            <span className="text-2xl font-bold">₹{amount.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="space-y-3">
          <Label>Select Payment Method</Label>
          <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="card" id="card" />
              <Label htmlFor="card" className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Credit/Debit Card
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="upi" id="upi" />
              <Label htmlFor="upi" className="flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                UPI Payment
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="wallet" id="wallet" />
              <Label htmlFor="wallet" className="flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                Digital Wallet
              </Label>
            </div>
          </RadioGroup>
        </div>

        {/* Card Payment Form */}
        {paymentMethod === 'card' && (
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Test Mode:</strong> Use Razorpay's test cards. Real cards won't be charged.
                <br />
                <strong>Test Cards:</strong> {testDetails.cards[0].number} (Visa) | {testDetails.cards[1].number} (Mastercard)
                <br />
                <strong>Expiry:</strong> Any future date | <strong>CVV:</strong> Any 3 digits
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="card-name">Cardholder Name</Label>
              <Input
                id="card-name"
                placeholder="Test User"
                value={cardDetails.name}
                onChange={(e) => setCardDetails(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-number">Card Number</Label>
              <Input
                id="card-number"
                placeholder="4111111111111111 (Test Visa)"
                value={cardDetails.number}
                onChange={(e) => setCardDetails(prev => ({ ...prev, number: e.target.value }))}
                maxLength={19}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expiry">Expiry Date</Label>
                <Input
                  id="expiry"
                  placeholder="12/25"
                  value={cardDetails.expiry}
                  onChange={(e) => setCardDetails(prev => ({ ...prev, expiry: e.target.value }))}
                  maxLength={5}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cvv">CVV</Label>
                <Input
                  id="cvv"
                  placeholder="123"
                  value={cardDetails.cvv}
                  onChange={(e) => setCardDetails(prev => ({ ...prev, cvv: e.target.value }))}
                  maxLength={4}
                />
              </div>
            </div>
          </div>
        )}

        {/* UPI Payment Form */}
        {paymentMethod === 'upi' && (
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Test Mode:</strong> Use Razorpay's test UPI IDs for testing.
                <br />
                <strong>Test UPI IDs:</strong> {testDetails.upi.join(', ')}
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="upi-id">UPI ID</Label>
              <Input
                id="upi-id"
                placeholder="success@razorpay (Test UPI)"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <p className="text-sm text-gray-500">
                Use test UPI IDs: success@razorpay (success) or failure@razorpay (failure)
              </p>
            </div>
          </div>
        )}

        {/* Wallet Payment Info */}
        {paymentMethod === 'wallet' && (
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Test Mode:</strong> Razorpay will show test wallet options for payment.
              </AlertDescription>
            </Alert>
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Digital Wallet Payment</h4>
              <p className="text-sm text-blue-600">
                You will be redirected to Razorpay's test wallet interface.
                Supported wallets: Paytm, PhonePe, Google Pay, Amazon Pay
              </p>
            </div>
          </div>
        )}

        {/* Security Notice */}
        <div className="bg-green-50 p-3 rounded-lg">
          <p className="text-sm text-green-700">
            🔒 Powered by Razorpay - India's most trusted payment gateway. Your payment information is secure and encrypted.
          </p>
        </div>

        {/* Payment Button */}
        <Button 
          onClick={handlePayment}
          className="w-full" 
          size="lg"
          disabled={loading || !razorpayReady}
        >
          {loading ? "Processing Payment..." : razorpayReady ? `Pay ₹${amount.toFixed(2)} via Razorpay` : "Loading Payment Gateway..."}
        </Button>
      </CardContent>
    </Card>
  );
};
