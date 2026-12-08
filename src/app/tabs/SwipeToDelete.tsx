"use client";
import { useRef, useState, type ReactNode } from "react";
import { TrashIcon } from "@/components/icons";

const REVEAL = 96; // px of red "delete" revealed behind the card

/**
 * A tab card you can delete:
 * - Phones: swipe it left to reveal "delete" behind it (swipe right or tap the card to close).
 * - Mouse: pointing at the card swaps its arrow for a trash icon inside the card.
 * - Keyboard and screen readers: the trash button is always reachable and shows when focused.
 * The card stays full width in every state.
 */
export function SwipeToDelete({
  label,
  open,
  onOpenChange,
  onDelete,
  className,
  children,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
  className: string;
  children: ReactNode;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; base: number; dragging: boolean } | null>(null);
  const swallowClick = useRef(false);

  const offset = drag ?? (open ? -REVEAL : 0);
  const end = (cancelled: boolean) => {
    const s = start.current;
    start.current = null;
    if (!s?.dragging) return;
    swallowClick.current = !cancelled;
    onOpenChange(!cancelled && (drag ?? 0) < -REVEAL / 2);
    setDrag(null);
  };

  return (
    <li className={"tab-li swipe" + (offset ? " is-open" : "")}>
      <button
        className="swipe-del"
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        onClick={onDelete}
      >
        <TrashIcon />
        <span>delete</span>
      </button>
      <div
        className={"tab-row swipe-row " + className + (drag !== null ? " is-dragging" : "")}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") return;
          start.current = { x: e.clientX, y: e.clientY, base: open ? -REVEAL : 0, dragging: false };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (!s.dragging) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return void (start.current = null); // scrolling
            if (Math.abs(dx) < 8) return;
            s.dragging = true;
          }
          setDrag(Math.max(-REVEAL - 24, Math.min(0, s.base + dx)));
        }}
        onPointerUp={() => end(false)}
        onPointerCancel={() => end(true)}
        onClickCapture={(e) => {
          // a swipe isn't a tap; and tapping an open card closes it instead of opening the tab
          if (swallowClick.current || open) {
            e.preventDefault();
            e.stopPropagation();
            swallowClick.current = false;
            if (open) onOpenChange(false);
          }
        }}
      >
        {children}
        <button className="tab-trash" aria-label={`delete ${label}`} onClick={onDelete}>
          <TrashIcon />
        </button>
      </div>
    </li>
  );
}
