import React from "react";
import { cn } from "../../lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap outline-none border border-transparent rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          {
            "bg-primary text-primary-foreground hover:bg-[#333]":
              variant === "default",
            "bg-secondary text-secondary-foreground hover:bg-[#E5E5E1]":
              variant === "secondary",
            "border border-border bg-white hover:bg-accent hover:text-accent-foreground":
              variant === "outline",
            "hover:bg-accent hover:border hover:border-border hover:text-accent-foreground":
              variant === "ghost",
            "h-10 px-8 py-2": size === "default",
            "h-8 px-4": size === "sm",
            "h-12 px-10": size === "lg",
            "h-10 w-10 p-0": size === "icon",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
