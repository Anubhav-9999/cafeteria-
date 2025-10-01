import { useState, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { Hero } from "@/components/Hero";
import { MenuSection } from "@/components/MenuSection";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { CheckoutForm } from "@/components/CheckoutForm";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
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
      />
      <Hero />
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
    </div>
  );
};

export default Index;
