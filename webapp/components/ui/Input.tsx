"use client";
import { forwardRef } from "react";
import { Input as GlisseInput, type InputProps } from "@/components/glisse";
import { cn } from "@/lib/utils";
import { ENTRY_CLASS } from "../../../design-system/primitives";

export type { InputProps };
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => (
    <GlisseInput ref={ref} className={cn(ENTRY_CLASS, className)} {...props} />
  )
);
Input.displayName = "Input";
