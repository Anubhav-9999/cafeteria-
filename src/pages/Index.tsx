import { BirthdayBooking } from "@/components/BirthdayBooking";
import { CartDrawer } from "@/components/CartDrawer";
import { CheckoutForm } from "@/components/CheckoutForm";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { MenuSection } from "@/components/MenuSection";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { checkTablesExist, setupDatabase } from "@/utils/setupDatabase";
import { testCouponValidation, testDatabaseConnection } from "@/utils/testDatabase";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [birthdayBookingOpen, setBirthdayBookingOpen] = useState(false);
  const [cartItemCount, setCartItemCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check auth status
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      fetchCartCount();
    }
  }, [user, cartOpen]);

  const fetchCartCount = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('cart_items')
      .select('*, menu_items(name, description, price)')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching cart:', error);
      return;
    }

    setCartItems(data || []);
    setCartItemCount(data?.length || 0);
  };

  const handleCheckout = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const handleOrderComplete = () => {
    setCheckoutOpen(false);
    fetchCartCount();
  };

  const handleBirthdayBookingComplete = () => {
    setBirthdayBookingOpen(false);
  };

  const runDatabaseTests = async () => {
    console.log("🔍 Running database tests...");
    const dbTest = await testDatabaseConnection();
    const couponTest = await testCouponValidation();
    
    if (dbTest && couponTest) {
      console.log("🎉 All tests passed!");
    } else {
      console.log("❌ Some tests failed - check console for details");
    }
  };

  const setupDatabaseData = async () => {
    console.log("🚀 Setting up database...");
    const tablesCheck = await checkTablesExist();
    const setupResult = await setupDatabase();
    
    if (setupResult) {
      console.log("✅ Database setup completed!");
      // Refresh the page to reload data
      window.location.reload();
    } else {
      console.log("❌ Database setup failed - check console");
    }
  };

  const calculateTotal = () => {
    const subtotal = cartItems.reduce(
      (sum, item) => sum + (item.menu_items?.price || 0) * item.quantity,
      0
    );
    const tax = subtotal * 0.05;
    return subtotal + tax;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation 
        cartItemCount={cartItemCount} 
        onCartClick={() => {
          if (!user) {
            navigate('/auth');
          } else {
            setCartOpen(true);
          }
        }}
        onBirthdayBookingClick={() => {
          if (!user) {
            navigate('/auth');
          } else {
            setBirthdayBookingOpen(true);
          }
        }}
      />
      <Hero />
      
      {/* Debug Panel - Remove in production */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        <Button 
          onClick={setupDatabaseData}
          variant="outline"
          size="sm"
          className="bg-green-500 text-white hover:bg-green-600"
        >
          🚀 Setup DB
        </Button>
        <Button 
          onClick={runDatabaseTests}
          variant="outline"
          size="sm"
          className="bg-red-500 text-white hover:bg-red-600"
        >
          🔍 Test DB
        </Button>
      </div>
      
      <MenuSection />
      <Footer />
      
      <CartDrawer 
        open={cartOpen} 
        onClose={() => setCartOpen(false)}
        onCheckout={handleCheckout}
      />

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Complete Your Order</DialogTitle>
          </DialogHeader>
          <CheckoutForm 
            cartItems={cartItems}
            total={calculateTotal()}
            onOrderComplete={handleOrderComplete}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={birthdayBookingOpen} onOpenChange={setBirthdayBookingOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Birthday Party Booking</DialogTitle>
          </DialogHeader>
          <BirthdayBooking onBookingComplete={handleBirthdayBookingComplete} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;
