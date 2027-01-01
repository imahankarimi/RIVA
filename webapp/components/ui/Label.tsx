"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { LABEL_CLASS } from "../../../design-system/primitives";

function Label({
  className,
  ...props
}: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        LABEL_CLASS,
        className
      )}
      {...props}
    />
  );
}

export { Label };
