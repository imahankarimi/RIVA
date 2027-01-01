"use client";
import { forwardRef } from "react";
import { Button as GlisseButton, type ButtonProps } from "@/components/glisse";
import { cn } from "@/lib/utils";
import { ACTION_INTENT } from "../../../design-system/primitives";

export type { ButtonProps };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className, ...props }, ref) => {
    if (variant === "glass" || variant === "filled") {
      return <GlisseButton ref={ref} variant={variant} size={size} className={className} {...props} />;
    }
    return (
      <GlisseButton
        ref={ref}
        variant={variant}
        size={size}
        data-intent={ACTION_INTENT[variant]}
        data-size={size}
        className={cn("riva-action", className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
