"use client";

import {
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/StoreIcons";

type ShelfProps = {
    label: string;
    children: ReactNode;
    // Classes for the scrolling list, such as the gap between items.
    listClassName?: string;
};

function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// A horizontally scrolling row with previous and next buttons, which appear
// only when there is more to scroll in that direction.
export default function Shelf({
    label,
    children,
    listClassName = "gap-4",
}: ShelfProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const [edges, setEdges] = useState({ start: true, end: true });

    const measure = useCallback(() => {
        const list = listRef.current;
        if (!list) return;
        setEdges({
            start: list.scrollLeft <= 1,
            end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
        });
    }, []);

    useEffect(() => {
        measure();
        const list = listRef.current;
        if (!list || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        return () => observer.disconnect();
    }, [measure]);

    function scrollByPage(direction: 1 | -1) {
        const list = listRef.current;
        if (!list) return;
        list.scrollBy({
            left: direction * list.clientWidth * 0.85,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
    }

    const arrowClass =
        "size-11 min-h-11 rounded-full bg-store-tile-hover/70 p-0 text-store-ink hover:bg-store-tile-hover disabled:opacity-40";

    return (
        <div>
            <ul
                ref={listRef}
                aria-label={label}
                onScroll={measure}
                className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8 [&::-webkit-scrollbar]:hidden ${listClassName}`}
            >
                {children}
            </ul>
            {!(edges.start && edges.end) && (
                <div className="mt-2 flex justify-end gap-3">
                    <button
                        type="button"
                        className={arrowClass}
                        aria-label={`Scroll ${label} back`}
                        disabled={edges.start}
                        onClick={() => scrollByPage(-1)}
                    >
                        <ChevronLeftIcon className="size-5" />
                    </button>
                    <button
                        type="button"
                        className={arrowClass}
                        aria-label={`Scroll ${label} forward`}
                        disabled={edges.end}
                        onClick={() => scrollByPage(1)}
                    >
                        <ChevronRightIcon className="size-5" />
                    </button>
                </div>
            )}
        </div>
    );
}
