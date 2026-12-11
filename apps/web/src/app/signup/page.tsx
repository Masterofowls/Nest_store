import type { Metadata } from "next";
import Signup from "@/components/Signup";

export const metadata: Metadata = {
    title: "Create an account",
    robots: { index: false, follow: false },
};

export default function SignupPage() {
    return (
        <main>
            <Signup />
        </main>
    );
}
