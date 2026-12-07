"use client";

import { useEffect, useRef, useState } from "react";

/** Where the card menu is drawn: fixed to the viewport, next to the button that opened it. */
export interface CardMenu {
  subjectId: string;
  triggerId: string;
  x: number;
  y: number;
  up: boolean;
  maxHeight: number;
}

/**
 * The state of the one menu the planner draws for all its cards: it opens beside a trigger on
 * the side with more room, closes on an outside click, resize or scroll of the page (not of the
 * menu itself), and moves between its items with the keyboard.
 */
export function useCardMenu() {
  const [menu, setMenu] = useState<CardMenu | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = (restoreFocus: boolean) => {
    if (menu && restoreFocus) document.getElementById(menu.triggerId)?.focus();
    setMenu(null);
  };

  /** Opens the menu of a subject from its trigger button, or closes it when it is already open. */
  const toggle = (
    subjectId: string,
    triggerId: string,
    trigger: HTMLElement,
  ) => {
    if (menu?.triggerId === triggerId) return close(false);
    const r = trigger.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    // Open on the side with more room, and scroll inside if it still does not fit.
    const up = below < 320 && above > below;
    setMenu({
      subjectId,
      triggerId,
      x: r.right,
      y: r.bottom,
      up,
      maxHeight: Math.max(160, up ? above : below),
    });
  };

  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus();
    const closeNow = () => setMenu(null);
    // Scrolling inside the menu itself (a long list of divisions) must not close it.
    const onScroll = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) closeNow();
    };
    const outside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !document.getElementById(menu.triggerId)?.contains(target)
      )
        closeNow();
    };
    document.addEventListener("mousedown", outside);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", closeNow);
    return () => {
      document.removeEventListener("mousedown", outside);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", closeNow);
    };
  }, [menu]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ??
        []),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      e.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") setMenu(null);
  };

  return { menu, menuRef, toggle, close, onKeyDown };
}
