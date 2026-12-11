import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconFrame({ children, ...props }: IconProps) {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...props}
        >
            {children}
        </svg>
    );
}

export function GridIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <rect x="4" y="4" width="6" height="6" rx="1.5" />
            <rect x="14" y="4" width="6" height="6" rx="1.5" />
            <rect x="4" y="14" width="6" height="6" rx="1.5" />
            <rect x="14" y="14" width="6" height="6" rx="1.5" />
        </IconFrame>
    );
}

export function SearchIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
        </IconFrame>
    );
}

export function BoxIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M4 8 12 4l8 4v8l-8 4-8-4Z" />
            <path d="m4 8 8 4 8-4M12 12v8" />
        </IconFrame>
    );
}

export function HeartIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.2 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
        </IconFrame>
    );
}

export function CartIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M3 4h2.5l2.2 11h10.6L20.5 7H7" />
            <circle cx="9" cy="19.5" r="1.2" />
            <circle cx="17" cy="19.5" r="1.2" />
        </IconFrame>
    );
}

export function UserIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <circle cx="12" cy="8.5" r="3.8" />
            <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
        </IconFrame>
    );
}

export function HomeIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M4 10.5 12 4l8 6.5V20h-5v-5.5h-6V20H4Z" />
        </IconFrame>
    );
}

export function TruckIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M3 6h11v10H3zM14 9.5h4l3 3.5v3h-7" />
            <circle cx="7" cy="17.5" r="1.6" />
            <circle cx="17.5" cy="17.5" r="1.6" />
        </IconFrame>
    );
}

export function ScaleIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 4v16M7 20h10M5 7h14" />
            <path d="m5 7-2.5 6a2.7 2.7 0 0 0 5 0ZM19 7l-2.5 6a2.7 2.7 0 0 0 5 0Z" />
        </IconFrame>
    );
}

export function StarIcon(props: IconProps) {
    return (
        <IconFrame fill="currentColor" stroke="none" {...props}>
            <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" />
        </IconFrame>
    );
}

export function ChevronLeftIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="m15 6-6 6 6 6" />
        </IconFrame>
    );
}

export function ChevronRightIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="m9 6 6 6-6 6" />
        </IconFrame>
    );
}

export function ShareIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 15V3" />
            <path d="m7 8 5-5 5 5" />
            <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </IconFrame>
    );
}

export function QrCodeIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <rect x="4" y="4" width="6" height="6" rx="1" />
            <rect x="14" y="4" width="6" height="6" rx="1" />
            <rect x="4" y="14" width="6" height="6" rx="1" />
            <path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
        </IconFrame>
    );
}

export function CloseIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M6 6l12 12M18 6 6 18" />
        </IconFrame>
    );
}

export function MapPinIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
            <circle cx="12" cy="9.5" r="2.5" />
        </IconFrame>
    );
}

export function CameraIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
        </IconFrame>
    );
}

export function CardIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 10h18M7 15h4" />
        </IconFrame>
    );
}

export function PhoneIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <rect x="7" y="2.5" width="10" height="19" rx="2" />
            <path d="M11 18h2" />
        </IconFrame>
    );
}

export function CashIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <rect x="2.5" y="6" width="19" height="12" rx="2" />
            <circle cx="12" cy="12" r="2.5" />
            <path d="M6 9v.01M18 15v.01" />
        </IconFrame>
    );
}

export function CheckIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </IconFrame>
    );
}

export function PauseIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M9 5v14M15 5v14" />
        </IconFrame>
    );
}

export function PlayIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M8 5.5v13l10-6.5z" />
        </IconFrame>
    );
}

export function StoreIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M4 9.5 5.5 4h13L20 9.5" />
            <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
            <path d="M5.5 12v8h13v-8" />
            <path d="M10 20v-4.5h4V20" />
        </IconFrame>
    );
}

export function TransferIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M7 4v13" />
            <path d="m3.5 13.5 3.5 3.5 3.5-3.5" />
            <path d="M17 20V7" />
            <path d="m13.5 10.5 3.5-3.5 3.5 3.5" />
        </IconFrame>
    );
}

export function ExternalLinkIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M14 4h6v6" />
            <path d="M20 4 11 13" />
            <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </IconFrame>
    );
}

export function AlertIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 4 2.8 19.5h18.4Z" />
            <path d="M12 10v4" />
            <path d="M12 17h.01" />
        </IconFrame>
    );
}

export function TagIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.2 6.2a1.4 1.4 0 0 1-2 0Z" />
            <path d="M8 8h.01" />
        </IconFrame>
    );
}

export function PlusIcon(props: IconProps) {
    return (
        <IconFrame {...props}>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </IconFrame>
    );
}
