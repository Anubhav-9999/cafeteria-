import { Coffee, Menu, ShoppingCart } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";

interface NavigationProps {
  cartItemCount: number;
  onCartClick: () => void;
}

export const Navigation = ({ cartItemCount, onCartClick }: NavigationProps) => {
  return (
    <nav className="bg-card shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <Link to="/" className="flex items-center space-x-3 group">
            <Coffee className="text-primary transition-transform group-hover:rotate-12" size={32} />
            <span className="font-bold text-xl text-primary">JUIT Cafe Express</span>
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            <a href="#menu" className="text-foreground hover:text-primary transition-colors">Menu</a>
            <a href="#order" className="text-foreground hover:text-primary transition-colors">Order</a>
            <a href="#about" className="text-foreground hover:text-primary transition-colors">About</a>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={onCartClick}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                  {cartItemCount}
                </span>
              )}
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};
