import { Link, useLocation } from "react-router-dom";
import { Button } from "./button";
import { TrendingUp, Target, User, Menu } from "lucide-react";
import { useState } from "react";
const navigationItems = [
  {
    path: "/backtest",
    label: "Backtest",
    icon: TrendingUp,
  },
  {
    path: "/optimization",
    label: "Optimization",
    icon: Target,
  },
  {
    path: "/profile",
    label: "Profile",
    icon: User,
  },
];

export function Navigation() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <TrendingUp className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg">EX Backtest</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navigationItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Button key={item.path} asChild variant={isActive ? "default" : "ghost"} className="flex items-center space-x-2">
                  <Link to={item.path}>
                    <IconComponent className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                </Button>
              );
            })}
          </div>

          {/* Mobile Menu Button */}
          <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t py-4">
            <div className="flex flex-col space-y-2">
              {navigationItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Button key={item.path} asChild variant={isActive ? "default" : "ghost"} className="justify-start" onClick={() => setIsMobileMenuOpen(false)}>
                    <Link to={item.path} className="flex items-center space-x-2 w-full">
                      <IconComponent className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
