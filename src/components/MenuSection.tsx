import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MenuItemCard } from "./MenuItemCard";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  day_of_week: string;
  category: string;
}

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const MenuSection = () => {
  const [selectedDay, setSelectedDay] = useState('monday');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchMenuItems();
  }, [selectedDay]);

  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .or(`day_of_week.eq.${selectedDay},day_of_week.eq.all`)
        .eq('available', true);

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error) {
      console.error('Error fetching menu items:', error);
      toast({
        title: "Error",
        description: "Failed to load menu items",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (menuItemId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Please sign in",
          description: "You need to be signed in to add items to cart",
        });
        return;
      }

      // Check if item already exists in cart
      const { data: existing } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('menu_item_id', menuItemId)
        .single();

      if (existing) {
        // Update quantity
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + 1 })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Insert new cart item
        const { error } = await supabase
          .from('cart_items')
          .insert({ user_id: user.id, menu_item_id: menuItemId, quantity: 1 });

        if (error) throw error;
      }

      toast({
        title: "Added to cart",
        description: "Item has been added to your cart",
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast({
        title: "Error",
        description: "Failed to add item to cart",
        variant: "destructive",
      });
    }
  };

  const mainItems = menuItems.filter(item => item.category === 'main' || item.category === 'snack');
  const beveragesAndDesserts = menuItems.filter(item => item.category === 'beverage' || item.category === 'dessert');

  return (
    <section id="menu" className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-foreground mb-12">Our Weekly Menu</h2>
        
        {/* Day Selector */}
        <div className="flex overflow-x-auto gap-2 mb-8 pb-2 scrollbar-hide">
          {DAYS.map((day) => (
            <Button
              key={day}
              variant={selectedDay === day ? "default" : "outline"}
              onClick={() => setSelectedDay(day)}
              className="whitespace-nowrap capitalize"
            >
              {day}
            </Button>
          ))}
        </div>

        {/* Menu Items */}
        {loading ? (
          <div className="text-center py-12">Loading menu...</div>
        ) : (
          <>
            {mainItems.length > 0 && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {mainItems.map((item) => (
                  <MenuItemCard
                    key={item.id}
                    id={item.id}
                    name={item.name}
                    description={item.description || ''}
                    price={item.price}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            )}

            {beveragesAndDesserts.length > 0 && (
              <>
                <h3 className="text-2xl font-bold text-foreground mb-6">Beverages & Desserts</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {beveragesAndDesserts.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      id={item.id}
                      name={item.name}
                      description={item.description || ''}
                      price={item.price}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
};
