import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface LayoutProps {
  children: ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl" | "6xl" | "full";
  padding?: "none" | "sm" | "md" | "lg";
  spacing?: "none" | "sm" | "md" | "lg";
}

const maxWidthClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  "6xl": "max-w-6xl",
  full: "max-w-full",
};

const paddingClasses = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

const spacingClasses = {
  none: "",
  sm: "space-y-4",
  md: "space-y-6",
  lg: "space-y-8",
};

export function Layout({
  children,
  className,
  maxWidth = "full",
  padding = "md",
  spacing = "md",
}: LayoutProps) {
  return (
    <div
      className={cn(
        "container mx-auto",
        maxWidthClasses[maxWidth],
        paddingClasses[padding],
        spacingClasses[spacing],
        className
      )}
    >
      {children}
    </div>
  );
}

// Specialized layout components
export function PageLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Layout maxWidth="full" padding="md" spacing="md" className={className}>
      {children}
    </Layout>
  );
}

export function CenteredLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Layout maxWidth="4xl" padding="lg" spacing="lg" className={className}>
      {children}
    </Layout>
  );
}
