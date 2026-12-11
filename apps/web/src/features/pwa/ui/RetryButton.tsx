"use client";

export default function RetryButton() {
    return (
        <button
            type="button"
            className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
            onClick={() => window.location.reload()}
        >
            Try again
        </button>
    );
}
