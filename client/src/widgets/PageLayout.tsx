import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { Badge } from "@/shared/ui/badge";

interface PageLayoutProps {
  // Header
  title: string;
  description?: string;
  icon?: LucideIcon;
  badge?: {
    text: string;
    variant?: "default" | "secondary" | "destructive" | "outline";
  };
  headerSize?: "default" | "large" | "small";

  // Container
  size?: "default" | "wide" | "narrow";
  padding?: "default" | "large" | "small";

  // Content
  children: ReactNode;
  contentSpacing?: "default" | "large" | "compact";
  contentBackground?: "none" | "muted" | "card";

  className?: string;
}

export function PageLayout({
  title,
  description,
  icon: Icon,
  badge,
  headerSize = "default",
  size = "default",
  padding = "default",
  children,
  contentSpacing = "default",
  contentBackground = "none",
  className,
}: PageLayoutProps) {
  const containerSizeClasses = {
    default: "container mx-auto",
    wide: "container mx-auto max-w-7xl",
    narrow: "container mx-auto max-w-4xl",
  } as const;

  const containerPaddingClasses = {
    default: "px-4 py-8",
    large: "px-6 py-12",
    small: "px-4 py-6",
  } as const;

  const titleSizes = {
    small: "text-2xl",
    default: "text-3xl",
    large: "text-4xl",
  } as const;

  const descriptionSizes = {
    small: "text-sm",
    default: "text-base",
    large: "text-lg",
  } as const;

  const headerSpacing = {
    small: "mb-6",
    default: "mb-8",
    large: "mb-12",
  } as const;

  const contentSpacingClasses = {
    default: "space-y-6",
    large: "space-y-8",
    compact: "space-y-4",
  } as const;

  const contentBackgroundClasses = {
    none: "",
    muted: "bg-muted/30 rounded-lg p-6",
    card: "bg-card border rounded-lg p-6",
  } as const;

  return (
    <div
      className={cn(
        containerSizeClasses[size],
        containerPaddingClasses[padding],
        className
      )}
    >
      <div className={cn(headerSpacing[headerSize])}>
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            {Icon && <Icon className="h-8 w-8 text-primary" />}
            <h1 className={cn("font-bold", titleSizes[headerSize])}>{title}</h1>
            {badge && <Badge variant={badge.variant}>{badge.text}</Badge>}
          </div>
          {description && (
            <p
              className={cn(
                "text-muted-foreground",
                descriptionSizes[headerSize]
              )}
            >
              {description}
            </p>
          )}
        </div>
      </div>

      <div
        className={cn(
          contentSpacingClasses[contentSpacing],
          contentBackgroundClasses[contentBackground]
        )}
      >
        {children}
      </div>
    </div>
  );
}
