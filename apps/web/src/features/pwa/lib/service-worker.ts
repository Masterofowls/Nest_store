// Development builds change file names on every edit, so the worker only
// runs in production unless NEXT_PUBLIC_ENABLE_SW=true opts in locally.
export function serviceWorkerEnabled(
    env: { NODE_ENV?: string; NEXT_PUBLIC_ENABLE_SW?: string } = {
        NODE_ENV: process.env.NODE_ENV,
        NEXT_PUBLIC_ENABLE_SW: process.env.NEXT_PUBLIC_ENABLE_SW,
    },
): boolean {
    return (
        env.NODE_ENV === "production" || env.NEXT_PUBLIC_ENABLE_SW === "true"
    );
}
