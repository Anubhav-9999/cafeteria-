import { Plus } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";

interface MenuItemCardProps {
  id: string;
  name: string;
  description: string;
  price: number;
  onAddToCart: (id: string) => void;
}

export const MenuItemCard = ({ id, name, description, price, onAddToCart }: MenuItemCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-border/50">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-xl">{name}</CardTitle>
          <span className="bg-accent text-accent-foreground px-3 py-1 rounded-full text-sm font-medium">
            ₹{price.toFixed(2)}
          </span>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button 
          onClick={() => onAddToCart(id)} 
          className="w-full"
          size="sm"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
};
