import type { ReactNode } from "react";
import { useMemo } from "react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { toast } from "sonner";

// Types for notifications
export type NotificationType = "success" | "error" | "warning" | "info";

export interface NotificationConfig {
  type: NotificationType;
  title?: string;
  message: string;
  description?: string;
  duration?: number; // in milliseconds
  icon?: ReactNode;
  actions?: NotificationAction[]; // not used by sonner by default, kept for API compatibility
}

export interface NotificationAction {
  label: string;
  action: () => void;
  variant?: "default" | "destructive" | "outline" | "secondary";
  autoClose?: boolean; // if true, closes notification after action
}

// Lightweight notify hook using sonner directly - MEMOIZED to prevent infinite loops
export const useNotify = () => {
  return useMemo(() => ({
    success: (message: string, options?: Partial<NotificationConfig>) =>
      toast.success(options?.title ? options.title : message, {
        description: options?.title ? message : options?.description,
        duration: options?.duration,
        icon: options?.icon,
        action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
        cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
      }),
    error: (message: string, options?: Partial<NotificationConfig>) =>
      toast.error(options?.title ? options.title : message, {
        description: options?.title ? message : options?.description,
        duration: options?.duration,
        icon: options?.icon,
        action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
        cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
      }),
    warning: (message: string, options?: Partial<NotificationConfig>) =>
      toast.warning(options?.title ? options.title : message, {
        description: options?.title ? message : options?.description,
        duration: options?.duration,
        icon: options?.icon,
        action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
        cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
      }),
    info: (message: string, options?: Partial<NotificationConfig>) =>
      toast.info(options?.title ? options.title : message, {
        description: options?.title ? message : options?.description,
        duration: options?.duration,
        icon: options?.icon,
        action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
        cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
      }),
  }), []); // Empty dependency array - functions are stable
};

// Utility functions for quick notifications
export const notify = {
  success: (message: string, options?: Partial<NotificationConfig>) =>
    toast.success(options?.title ? options.title : message, {
      description: options?.title ? message : options?.description,
      duration: options?.duration,
      icon: options?.icon,
      action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
      cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
    }),
  error: (message: string, options?: Partial<NotificationConfig>) =>
    toast.error(options?.title ? options.title : message, {
      description: options?.title ? message : options?.description,
      duration: options?.duration,
      icon: options?.icon,
      action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
      cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
    }),
  warning: (message: string, options?: Partial<NotificationConfig>) =>
    toast.warning(options?.title ? options.title : message, {
      description: options?.title ? message : options?.description,
      duration: options?.duration,
      icon: options?.icon,
      action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
      cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
    }),
  info: (message: string, options?: Partial<NotificationConfig>) =>
    toast.info(options?.title ? options.title : message, {
      description: options?.title ? message : options?.description,
      duration: options?.duration,
      icon: options?.icon,
      action: options?.actions?.[0] ? { label: options.actions[0].label, onClick: options.actions[0].action } : undefined,
      cancel: options?.actions?.[1] ? { label: options.actions[1].label, onClick: options.actions[1].action } : undefined,
    }),
};

// Component for replacing existing Alert usage
export function NotificationAlert({ variant = "info", title, children, onClose, actions, className }: { variant?: NotificationType; title?: string; children: ReactNode; onClose?: () => void; actions?: NotificationAction[]; className?: string }) {
  const getIcon = () => {
    switch (variant) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getColors = () => {
    switch (variant) {
      case "success":
        return "border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200";
      case "error":
        return "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200";
      case "warning":
        return "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200";
      case "info":
        return "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200";
    }
  };

  return (
    <Card className={cn("border-l-4", getColors(), className)}>
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>

          <div className="flex-1 space-y-2">
            {title && <div className="font-medium text-sm">{title}</div>}
            <div className="text-sm">{children}</div>

            {actions && actions.length > 0 && (
              <div className="flex space-x-2 mt-3">
                {actions.map((action, index) => (
                  <Button key={index} size="sm" variant={action.variant || "outline"} onClick={action.action} className="h-8 px-3 text-xs">
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} className="h-6 w-6 p-0">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
