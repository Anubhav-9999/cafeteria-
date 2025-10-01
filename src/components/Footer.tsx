import { Coffee, MapPin, Phone, Mail } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="bg-card text-card-foreground py-12 border-t">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Coffee className="text-primary" size={28} />
              <span className="font-bold text-xl">JUIT Cafe Express</span>
            </div>
            <p className="text-muted-foreground">
              Serving delicious meals to the JUIT community. Order online for quick pickup.
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-bold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li><a href="#menu" className="text-muted-foreground hover:text-primary transition">Menu</a></li>
              <li><a href="#order" className="text-muted-foreground hover:text-primary transition">Order</a></li>
              <li><a href="#about" className="text-muted-foreground hover:text-primary transition">About</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-bold mb-4">Contact</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>JUIT Campus, Waknaghat</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <span>cafe@juit.ac.in</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-border mt-8 pt-8 text-center text-muted-foreground">
          <p>&copy; 2024 JUIT Cafe Express. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
