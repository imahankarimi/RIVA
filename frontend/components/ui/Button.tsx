import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { ACTION_INTENT, type ActionVariant } from "../../../design-system/primitives";

type Size = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: ActionVariant;
  size?: Size;
}

const sizes: Record<Size, string> = {
  sm: "h-riva-control-sm px-3 text-riva-ui gap-1.5 rounded-md",
  md: "h-riva-control-md px-4 text-sm gap-2 rounded-md",
  lg: "h-riva-control-lg px-5 text-riva-card-title gap-2 rounded-lg",
  icon: "size-riva-control-touch rounded-md",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        data-intent={ACTION_INTENT[variant]}
        data-size={size}
        className={cn(
          "riva-action inline-flex items-center justify-center disabled:pointer-events-none",
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
