import type { SVGProps } from "react";

// Same artwork as app/icon.svg, inlined so it renders without a request.
export default function BrandMark(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 64 64"
            width="32"
            height="32"
            {...props}
        >
            <rect width="64" height="64" rx="14" fill="#1250f0" />
            <path
                d="M24 24v-4a8 8 0 0 1 16 0v4"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinecap="round"
            />
            <path
                d="M15.5 24h33l-2.6 24.8a5 5 0 0 1-5 4.5H23.1a5 5 0 0 1-5-4.5Z"
                fill="#fff"
            />
            <path
                d="M37.2 33.2c-1.2-1.6-3-2.6-5.2-2.6-2.9 0-5.1 1.7-5.1 3.9 0 5.1 10.4 2.7 10.4 7.9 0 2.4-2.3 4.3-5.3 4.3-2.3 0-4.3-1-5.4-2.8"
                fill="none"
                stroke="#1250f0"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
