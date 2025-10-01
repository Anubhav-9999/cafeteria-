import { ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import heroImage from "@/assets/hero-food.jpg";

export const Hero = () => {
  return (
    <section className="bg-gradient-to-br from-accent to-background py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="md:flex items-center gap-12">
          <div className="md:w-1/2 mb-10 md:mb-0">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 leading-tight">
              Hungry? We've Got You Covered!
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Order your favorite meals from JUIT cafeteria with just a few clicks. Fresh, delicious, and delivered fast.
            </p>
            <Button 
              variant="hero" 
              onClick={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}
            >
              View Menu <ArrowRight className="ml-2" />
            </Button>
          </div>
          <div className="md:w-1/2 flex justify-center">
            <img 
              src={heroImage} 
              alt="Delicious food from JUIT Cafeteria" 
              className="rounded-2xl shadow-2xl max-w-full h-auto hover:scale-105 transition-transform duration-300"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
