"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { SEPARATOR_CLASS, SEPARATOR_ORIENTATION } from "../../../design-system/primitives";

function Separator({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      role="separator"
      data-slot="separator"
      aria-orientation={orientation}
      className={cn(
        SEPARATOR_CLASS,
        SEPARATOR_ORIENTATION[orientation],
        className
      )}
      {...props}
    />
  );
}

export { Separator };
