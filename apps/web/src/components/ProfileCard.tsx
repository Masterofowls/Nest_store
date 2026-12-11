"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useId, useRef, useState } from "react";
import Image from "next/image";
import type { CurrentUser } from "@/entities/user/model/user.schema";
import {
    useRemoveAvatarMutation,
    useUpdateProfileMutation,
    useUploadAvatarMutation,
} from "@/shared/api/baseApi";
import { getErrorStatus } from "@/shared/api/response";
import { CameraIcon } from "./StoreIcons";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ProfileCardProps = { user: CurrentUser };

function initials(name: string) {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("") || "?"
    );
}

export default function ProfileCard({ user }: ProfileCardProps) {
    const fileInput = useRef<HTMLInputElement>(null);
    const nameId = useId();
    const [uploadAvatar, uploadState] = useUploadAvatarMutation();
    const [removeAvatar, removeState] = useRemoveAvatarMutation();
    const [updateProfile, updateState] = useUpdateProfileMutation();
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(user.name);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const busy = uploadState.isLoading || removeState.isLoading;

    async function handleFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setMessage("");
        if (!AVATAR_TYPES.includes(file.type)) {
            setError("Choose a JPEG, PNG or WebP image.");
            return;
        }
        if (file.size > MAX_AVATAR_BYTES) {
            setError("Choose an image up to 5 MB.");
            return;
        }
        setError("");
        try {
            await uploadAvatar(file).unwrap();
            setMessage("Photo updated.");
        } catch (uploadError) {
            setError(
                getErrorStatus(uploadError) === 503
                    ? "Photo uploads are not available right now. Try again later."
                    : "Couldn't upload this photo. Choose another image.",
            );
        }
    }

    async function handleRemove() {
        setError("");
        setMessage("");
        try {
            await removeAvatar().unwrap();
            setMessage("Photo removed.");
        } catch {
            setError("Couldn't remove the photo. Try again.");
        }
    }

    async function handleName(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed || trimmed.length > 100) {
            setError("Enter a name from 1 to 100 characters.");
            return;
        }
        setError("");
        try {
            await updateProfile({ name: trimmed }).unwrap();
            setEditing(false);
            setMessage("Name saved.");
        } catch {
            setError("Couldn't save your name. Try again.");
        }
    }

    return (
        <section
            aria-label="Account details"
            className="flex flex-col gap-6 rounded-panel bg-store-tile p-5 sm:flex-row sm:items-center sm:p-6"
        >
            <div className="relative size-28 shrink-0 self-center sm:self-auto">
                {user.image ? (
                    <Image
                        src={user.image}
                        alt="Your profile photo"
                        width={112}
                        height={112}
                        className="size-28 rounded-full object-cover"
                        unoptimized
                    />
                ) : (
                    <span
                        aria-hidden="true"
                        className="flex size-28 items-center justify-center rounded-full bg-store-primary text-4xl font-semibold text-white"
                    >
                        {initials(user.name)}
                    </span>
                )}
                <button
                    type="button"
                    className="absolute -right-1 -bottom-1 flex size-11 items-center justify-center rounded-full border-2 border-store-tile bg-store-surface p-0 shadow-card"
                    aria-label={user.image ? "Change photo" : "Add photo"}
                    disabled={busy}
                    onClick={() => fileInput.current?.click()}
                >
                    <CameraIcon width={20} height={20} />
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept={AVATAR_TYPES.join(",")}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(event) => void handleFile(event)}
                />
            </div>
            <div className="grid min-w-0 flex-1 gap-2">
                {editing ? (
                    <form
                        className="flex flex-wrap items-end gap-2"
                        onSubmit={(event) => void handleName(event)}
                    >
                        <div className="grid gap-1">
                            <label htmlFor={nameId} className="font-medium">
                                Name
                            </label>
                            <input
                                id={nameId}
                                value={name}
                                maxLength={100}
                                autoComplete="name"
                                required
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                            />
                        </div>
                        <button
                            type="submit"
                            className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                            disabled={updateState.isLoading}
                        >
                            Save
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setName(user.name);
                                setEditing(false);
                            }}
                        >
                            Cancel
                        </button>
                    </form>
                ) : (
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="m-0 text-2xl font-semibold break-words">
                            {user.name}
                        </p>
                        <button type="button" onClick={() => setEditing(true)}>
                            Edit name
                        </button>
                    </div>
                )}
                <dl className="m-0 grid gap-1">
                    <div className="flex flex-wrap gap-2">
                        <dt className="sr-only">Email</dt>
                        <dd className="m-0 text-store-muted">{user.email}</dd>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <dt className="sr-only">Email status</dt>
                        <dd className="m-0 text-sm text-store-muted">
                            {user.emailVerified ? "Verified" : "Not verified"}
                        </dd>
                    </div>
                </dl>
                {user.image && (
                    <button
                        type="button"
                        className="justify-self-start"
                        disabled={busy}
                        onClick={() => void handleRemove()}
                    >
                        Remove photo
                    </button>
                )}
                <p aria-live="polite" className="m-0 min-h-6 text-sm">
                    {uploadState.isLoading ? "Uploading photo…" : message}
                </p>
                {error && (
                    <p role="alert" className="m-0 text-store-danger">
                        {error}
                    </p>
                )}
            </div>
        </section>
    );
}
