import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Target, BarChart3, Play, ArrowRight, Database } from "lucide-react";

export function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Hero Section */}
      <section className="relative py-16 px-4 text-center">
        <div className="container mx-auto max-w-4xl">
          <Badge variant="outline" className="mb-6">
            Professional Trading Platform
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            EX Backtest
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Develop, test and optimize trading algorithms using advanced
            analytical tools and comprehensive backtesting engine
          </p>
          <div className="mb-6 p-4 bg-muted/50 rounded-lg border border-primary/20">
            <p className="text-sm text-muted-foreground">
              <strong>Important:</strong> First initialize the database in the Data section, 
              then proceed to backtests and optimization
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={() => navigate("/data")}>
              <Database className="mr-2 h-5 w-5" />
              Initialize Data
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/backtest")}
            >
              <Play className="mr-2 h-5 w-5" />
              Start Testing
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/optimization")}
            >
              Optimize Strategy
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Backtest Card */}
            <Card
              className="cursor-pointer transition-all hover:shadow-lg hover:scale-105"
              onClick={() => navigate("/backtest")}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <Target className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">Backtest</CardTitle>
                <CardDescription>
                  Test your trading strategies on historical market data
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button size="lg" className="w-full">
                  <Play className="mr-2 h-5 w-5" />
                  Start Testing
                </Button>
              </CardContent>
            </Card>

            {/* Optimization Card */}
            <Card
              className="cursor-pointer transition-all hover:shadow-lg hover:scale-105"
              onClick={() => navigate("/optimization")}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <BarChart3 className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">Optimization</CardTitle>
                <CardDescription>
                  Optimize strategy parameters for maximum performance
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button size="lg" variant="outline" className="w-full">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Optimize Strategy
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
