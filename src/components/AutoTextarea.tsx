"use client";
import { useLayoutEffect, useRef } from "react";

/** Single-value text box that wraps and grows instead of cutting off long text. Enter doesn't add a newline. */
export function AutoTextarea(props: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 3}px`; // + borders
  }, [props.value]);
  return (
    <textarea
      {...props}
      ref={ref}
      rows={1}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
        props.onKeyDown?.(e);
      }}
      onChange={(e) => {
        e.target.value = e.target.value.replace(/\s*\n\s*/g, " ");
        props.onChange?.(e);
      }}
    />
  );
}
