import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/utils/cn";
import { ArrowRight, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

export interface ModuleCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  variant?: "default" | "featured" | "compact";
  className?: string;
  children?: React.ReactNode;
  metrics?: {
    label: string;
    value: string | number;
  }[];
}

export function ModuleCard({
  title,
  description,
  icon: Icon,
  href,
  onClick,
  variant = "default",
  className,
  children,
  metrics,
}: ModuleCardProps) {
  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  const cardClasses = cn(
    "group relative overflow-hidden transition-all duration-300 hover:shadow-lg",
    variant === "featured" &&
      "border-primary/20 bg-gradient-to-br from-primary/5 to-transparent",
    variant === "compact" && "p-4",
    className
  );

  const headerClasses = cn("space-y-2", variant === "compact" && "pb-2");

  return (
    <Card className={cardClasses}>
      {variant === "featured" && (
        <div className="absolute top-3 right-3">
          <Zap className="h-4 w-4 text-primary" />
        </div>
      )}

      <CardHeader className={headerClasses}>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={cn(
                "rounded-lg p-2 transition-colors",
                variant === "featured"
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <CardTitle
                className={cn(
                  "text-lg font-semibold leading-tight",
                  variant === "compact" && "text-base"
                )}
              >
                {title}
              </CardTitle>
            </div>
          </div>
        </div>

        <CardDescription
          className={cn(
            "text-sm leading-relaxed",
            variant === "compact" && "text-xs"
          )}
        >
          {description}
        </CardDescription>

        {metrics && metrics.length > 0 && (
          <div className="flex flex-wrap gap-4 pt-2">
            {metrics.map((metric, index) => (
              <div key={index} className="text-center">
                <div className="text-lg font-semibold text-primary">
                  {metric.value}
                </div>
                <div className="text-xs text-muted-foreground">
                  {metric.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardHeader>

      {children && (
        <CardContent className={cn("pt-0", variant === "compact" && "pt-2")}>
          {children}
        </CardContent>
      )}

      {(href || onClick) && (
        <CardContent className="pt-0">
          {href ? (
            <Button
              asChild
              variant={variant === "featured" ? "default" : "outline"}
              className="w-full group/btn"
            >
              <Link to={href}>
                <span>Go to module</span>
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
              </Link>
            </Button>
          ) : (
            <Button
              onClick={handleClick}
              variant={variant === "featured" ? "default" : "outline"}
              className="w-full group/btn"
            >
              <span>Go to module</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// Component for a group of modules
export interface ModuleGridProps {
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}

export function ModuleGrid({
  children,
  columns = 3,
  className,
}: ModuleGridProps) {
  const gridClasses = cn(
    "grid gap-6",
    {
      "grid-cols-1": columns === 1,
      "grid-cols-1 md:grid-cols-2": columns === 2,
      "grid-cols-1 md:grid-cols-2 lg:grid-cols-3": columns === 3,
      "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4": columns === 4,
    },
    className
  );

  return <div className={gridClasses}>{children}</div>;
}

// Component for a section of modules
export interface ModuleSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function ModuleSection({
  title,
  description,
  children,
  className,
}: ModuleSectionProps) {
  return (
    <section className={cn("space-y-6", className)}>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
