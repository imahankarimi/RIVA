import React from "react";
import { cn } from "@/lib/utils";

import { BADGE_CLASS, BADGE_VARIANTS as badgeVariants, type BadgeVariant } from "../../../design-system/primitives";

function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        BADGE_CLASS,
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };