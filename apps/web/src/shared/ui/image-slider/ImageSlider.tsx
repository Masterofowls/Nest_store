"use client";

import Image from "next/image";
import Link from "next/link";
import {
    type SyntheticEvent,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/StoreIcons";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import "./styles.css";

export type SliderImage = { url: string; alt: string };

type ImageSliderProps = {
    images: SliderImage[];
    label: string;
    sizes: string;
    // "tile" previews photos inside a product card; "gallery" is the full,
    // keyboard-accessible viewer on the product page.
    variant?: "tile" | "gallery";
    href?: string;
    eager?: boolean;
    priority?: boolean;
    index?: number;
    onIndexChange?: (index: number) => void;
};

function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function markLoaded(event: SyntheticEvent<HTMLImageElement>) {
    event.currentTarget.dataset.loaded = "true";
}

export default function ImageSlider({
    images,
    label,
    sizes,
    variant = "tile",
    href,
    eager = false,
    priority = false,
    index,
    onIndexChange,
}: ImageSliderProps) {
    const scrollerRef = useRef<HTMLElement>(null);
    const frameRef = useRef(0);
    const [current, setCurrent] = useState(0);
    const currentRef = useRef(0);
    const count = images.length;
    const isTile = variant === "tile";

    const goTo = useCallback(
        (target: number) => {
            const scroller = scrollerRef.current;
            if (!scroller) return;
            const next = Math.max(0, Math.min(count - 1, target));
            scroller.scrollTo({
                left: next * scroller.clientWidth,
                behavior: prefersReducedMotion() ? "auto" : "smooth",
            });
        },
        [count],
    );

    useEffect(() => {
        if (index !== undefined && index !== currentRef.current) goTo(index);
    }, [index, goTo]);

    useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

    function handleScroll() {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
            const scroller = scrollerRef.current;
            if (!scroller || scroller.clientWidth === 0) return;
            const next = Math.round(scroller.scrollLeft / scroller.clientWidth);
            if (next !== currentRef.current) {
                currentRef.current = next;
                setCurrent(next);
                onIndexChange?.(next);
            }
        });
    }

    const arrowProps = isTile
        ? // Tile arrows are a pointer shortcut; keyboard and screen reader
          // users reach every photo through the product page gallery.
          ({ tabIndex: -1, "aria-hidden": true } as const)
        : {};

    return (
        <div
            className="image-slider"
            data-variant={variant}
            role={isTile ? undefined : "group"}
            aria-roledescription={isTile ? undefined : "carousel"}
            aria-label={isTile ? undefined : label}
        >
            <section
                ref={scrollerRef}
                className="image-slider__track"
                onScroll={handleScroll}
                tabIndex={isTile || count < 2 ? undefined : 0}
                aria-label={
                    isTile || count < 2
                        ? undefined
                        : `${label}, use arrow keys to change photo`
                }
            >
                {images.map((image, slide) => {
                    const picture = (
                        <Image
                            src={image.url}
                            alt={image.alt}
                            fill
                            sizes={sizes}
                            unoptimized={!canOptimizeImage(image.url)}
                            loading={slide === 0 && eager ? "eager" : "lazy"}
                            priority={slide === 0 && priority}
                            onLoad={markLoaded}
                            className="image-slider__image"
                        />
                    );
                    return (
                        <div
                            key={image.url}
                            className="image-slider__slide"
                            role={isTile ? undefined : "group"}
                            aria-roledescription={isTile ? undefined : "slide"}
                            aria-label={
                                isTile
                                    ? undefined
                                    : `Photo ${slide + 1} of ${count}`
                            }
                        >
                            {href ? (
                                <Link
                                    href={href}
                                    tabIndex={-1}
                                    className="image-slider__link"
                                    draggable={false}
                                >
                                    {picture}
                                </Link>
                            ) : (
                                picture
                            )}
                        </div>
                    );
                })}
            </section>
            {count > 1 && (
                <>
                    <button
                        type="button"
                        className="image-slider__arrow image-slider__arrow--previous"
                        aria-label={isTile ? undefined : "Previous photo"}
                        disabled={current === 0}
                        onClick={() => goTo(current - 1)}
                        {...arrowProps}
                    >
                        <ChevronLeftIcon className="size-5" />
                    </button>
                    <button
                        type="button"
                        className="image-slider__arrow image-slider__arrow--next"
                        aria-label={isTile ? undefined : "Next photo"}
                        disabled={current === count - 1}
                        onClick={() => goTo(current + 1)}
                        {...arrowProps}
                    >
                        <ChevronRightIcon className="size-5" />
                    </button>
                    <div className="image-slider__position" aria-hidden="true">
                        {images.map((image, slide) => (
                            <span
                                key={image.url}
                                data-active={slide === current}
                            />
                        ))}
                    </div>
                    {!isTile && (
                        <output className="sr-only" aria-live="polite">
                            Photo {current + 1} of {count}
                        </output>
                    )}
                </>
            )}
        </div>
    );
}
