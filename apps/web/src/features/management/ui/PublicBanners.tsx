"use client";

import Image from "next/image";
import Link from "next/link";
import type { KeyboardEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    PauseIcon,
    PlayIcon,
} from "@/components/StoreIcons";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import { usePublicBannersQuery } from "../api/management-api";

export default function PublicBanners() {
    const query = usePublicBannersQuery();
    const listRef = useRef<HTMLUListElement>(null);
    const listId = useId();
    const [current, setCurrent] = useState(0);
    // Paused by the buyer's button; hover and focus pause it temporarily.
    const [paused, setPaused] = useState(false);
    const [held, setHeld] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);
    const count = query.data?.length ?? 0;

    useEffect(() => {
        // Without matchMedia the preference is unknown, so slides stay still.
        if (typeof window.matchMedia !== "function") return;
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    const autoplay = count > 1 && !paused && !held && !reducedMotion;
    useEffect(() => {
        if (!autoplay) return;
        const timer = window.setTimeout(() => {
            const list = listRef.current;
            if (!list) return;
            list.scrollTo({
                left: ((current + 1) % count) * list.clientWidth,
                behavior: "smooth",
            });
        }, 6000);
        return () => window.clearTimeout(timer);
    }, [autoplay, current, count]);

    function showSlide(index: number) {
        const list = listRef.current;
        if (!list) return;
        list.scrollTo({ left: index * list.clientWidth, behavior: "smooth" });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (count < 2) return;
        if (event.key === "ArrowRight") {
            event.preventDefault();
            showSlide((current + 1) % count);
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            showSlide((current - 1 + count) % count);
        }
    }

    function handleScroll() {
        const list = listRef.current;
        if (!list || list.clientWidth === 0) return;
        setCurrent(Math.round(list.scrollLeft / list.clientWidth));
    }
    if (query.isLoading)
        return (
            <output className="mb-6 block aspect-[3/1] max-h-72 w-full rounded-panel bg-store-tile p-6 text-store-muted sm:aspect-[4/1]">
                Loading banners…
            </output>
        );
    if (query.isError)
        return (
            <p role="alert" className="mb-6">
                Couldn't load banners.{" "}
                <button onClick={() => void query.refetch()}>Retry</button>
            </p>
        );
    if (!query.data || query.data.length === 0) return null;

    const banners = query.data;
    return (
        // The carousel region pauses on hover or focus and takes arrow keys.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <section
            aria-roledescription="carousel"
            aria-label="Promotions"
            className="relative mb-6"
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    setHeld(false);
            }}
            onKeyDown={handleKeyDown}
        >
            <ul
                id={listId}
                ref={listRef}
                className="flex snap-x snap-mandatory overflow-x-auto rounded-panel [scrollbar-width:none]"
                aria-live={autoplay ? "off" : "polite"}
                onScroll={handleScroll}
            >
                {banners.map((banner, index) => (
                    <li
                        key={banner.id}
                        aria-roledescription="slide"
                        aria-label={`${index + 1} of ${count}`}
                        inert={index !== current}
                        className="relative flex aspect-[16/9] w-full shrink-0 snap-start flex-col justify-end overflow-hidden bg-store-primary p-5 text-white sm:aspect-[3/1] sm:p-8 lg:aspect-[4/1] lg:p-10"
                    >
                        {banner.imageUrl && (
                            <Image
                                src={banner.imageUrl}
                                alt=""
                                fill
                                sizes="(max-width: 1440px) 100vw, 1376px"
                                priority={index === 0}
                                unoptimized={!canOptimizeImage(banner.imageUrl)}
                                className="object-cover"
                            />
                        )}
                        {banner.imageUrl && (
                            <span
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-store-ink/80 via-store-ink/30 to-transparent sm:bg-gradient-to-r sm:from-store-ink/75 sm:via-store-ink/25"
                            />
                        )}
                        <div className="relative max-w-lg">
                            <h2 className="text-2xl text-white sm:text-3xl lg:text-4xl">
                                {banner.title}
                            </h2>
                            {banner.description && (
                                <p className="mt-2 text-white/90 sm:text-lg">
                                    {banner.description}
                                </p>
                            )}
                            {banner.linkUrl && (
                                <Link
                                    className="mt-3 inline-flex min-h-11 items-center rounded-control bg-store-surface px-5 font-semibold text-store-ink hover:text-store-primary"
                                    href={banner.linkUrl}
                                >
                                    View {banner.title}
                                </Link>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            {count > 1 && (
                <>
                    <button
                        className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 rounded-full bg-store-surface/90 p-0 text-store-ink shadow-card hover:bg-store-surface md:inline-flex"
                        type="button"
                        aria-controls={listId}
                        aria-label="Previous promotion"
                        onClick={() => showSlide((current - 1 + count) % count)}
                    >
                        <ChevronLeftIcon className="size-5" />
                    </button>
                    <button
                        className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 rounded-full bg-store-surface/90 p-0 text-store-ink shadow-card hover:bg-store-surface md:inline-flex"
                        type="button"
                        aria-controls={listId}
                        aria-label="Next promotion"
                        onClick={() => showSlide((current + 1) % count)}
                    >
                        <ChevronRightIcon className="size-5" />
                    </button>
                    <div className="mt-2 flex items-center justify-center gap-1">
                        {!reducedMotion && (
                            <button
                                className="mr-2 inline-flex size-11 items-center justify-center rounded-full bg-transparent p-0 text-store-muted hover:bg-store-tile hover:text-store-ink"
                                type="button"
                                aria-controls={listId}
                                aria-label={
                                    paused
                                        ? "Play promotions"
                                        : "Pause promotions"
                                }
                                onClick={() => setPaused((value) => !value)}
                            >
                                {paused ? (
                                    <PlayIcon className="size-4" />
                                ) : (
                                    <PauseIcon className="size-4" />
                                )}
                            </button>
                        )}
                        {banners.map((banner, index) => (
                            <button
                                key={banner.id}
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-transparent p-0 hover:bg-transparent"
                                type="button"
                                aria-controls={listId}
                                aria-current={
                                    index === current ? "true" : undefined
                                }
                                aria-label={`Show promotion ${index + 1}: ${banner.title}`}
                                onClick={() => showSlide(index)}
                            >
                                <span
                                    aria-hidden="true"
                                    className={`block h-1.5 rounded-full ${index === current ? "w-5 bg-store-primary" : "w-1.5 bg-store-border"}`}
                                />
                            </button>
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}
