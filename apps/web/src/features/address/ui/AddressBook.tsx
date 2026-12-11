"use client";

import { useId, useState } from "react";
import type { DeliveryAddress } from "@/entities/address/model/address.schema";
import {
    useDeleteAddressMutation,
    useGetAddressesQuery,
    useUpdateAddressMutation,
} from "@/shared/api/baseApi";
import { MapPinIcon } from "@/components/StoreIcons";
import AddressForm from "./AddressForm";

type AddressBookProps = {
    // With selection the list becomes a radio group, as on checkout.
    selectedId?: string | null;
    onSelect?: (address: DeliveryAddress) => void;
    headingLevel?: "h2" | "h3";
};

export default function AddressBook({
    selectedId,
    onSelect,
    headingLevel: Heading = "h2",
}: AddressBookProps) {
    const headingId = useId();
    const addressesQuery = useGetAddressesQuery();
    const [updateAddress, updateState] = useUpdateAddressMutation();
    const [deleteAddress, deleteState] = useDeleteAddressMutation();
    const [adding, setAdding] = useState(false);
    const addresses = addressesQuery.data ?? [];
    const selectable = onSelect !== undefined;
    const showForm = adding || (addressesQuery.isSuccess && !addresses.length);

    return (
        <section aria-labelledby={headingId} className="grid gap-4">
            <Heading id={headingId}>Delivery addresses</Heading>
            {addressesQuery.isLoading && <output>Loading addresses…</output>}
            {addressesQuery.isError && (
                <p role="alert">
                    Couldn't load your addresses.{" "}
                    <button
                        type="button"
                        onClick={() => void addressesQuery.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}
            {(updateState.isError || deleteState.isError) && (
                <p role="alert">Couldn't change this address. Try again.</p>
            )}
            {addresses.length > 0 && (
                <fieldset className="grid gap-2 border-0 p-0">
                    <legend className="sr-only">
                        {selectable
                            ? "Choose where to deliver"
                            : "Saved addresses"}
                    </legend>
                    <ul className="grid gap-2">
                        {addresses.map((address) => (
                            <li
                                key={address.id}
                                className="flex flex-wrap items-start gap-3 rounded-tile bg-store-tile p-4 has-[:checked]:bg-store-primary-soft has-[:checked]:outline has-[:checked]:outline-2 has-[:checked]:outline-store-primary"
                            >
                                <MapPinIcon className="mt-0.5 shrink-0 text-store-primary" />
                                <div className="min-w-0 flex-1">
                                    {selectable ? (
                                        <label className="flex cursor-pointer items-start gap-2">
                                            <input
                                                type="radio"
                                                name={`${headingId}-address`}
                                                className="mt-1"
                                                checked={
                                                    selectedId === address.id
                                                }
                                                onChange={() =>
                                                    onSelect(address)
                                                }
                                            />
                                            <AddressText address={address} />
                                        </label>
                                    ) : (
                                        <AddressText address={address} />
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {!address.isDefault && (
                                        <button
                                            type="button"
                                            disabled={updateState.isLoading}
                                            onClick={() =>
                                                void updateAddress({
                                                    id: address.id,
                                                    changes: {
                                                        isDefault: true,
                                                    },
                                                })
                                            }
                                        >
                                            Make default
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={deleteState.isLoading}
                                        aria-label={`Delete ${address.label}`}
                                        onClick={() =>
                                            void deleteAddress(address.id)
                                        }
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </fieldset>
            )}
            {showForm ? (
                <AddressForm
                    onSaved={(saved) => {
                        setAdding(false);
                        onSelect?.(saved);
                    }}
                    onCancel={
                        addresses.length ? () => setAdding(false) : undefined
                    }
                />
            ) : (
                addressesQuery.isSuccess &&
                addresses.length < 10 && (
                    <button
                        type="button"
                        className="justify-self-start"
                        onClick={() => setAdding(true)}
                    >
                        Add address
                    </button>
                )
            )}
        </section>
    );
}

function AddressText({ address }: { address: DeliveryAddress }) {
    return (
        <span className="grid gap-1">
            <span className="font-semibold">
                {address.label}
                {address.isDefault && (
                    <span className="ml-2 rounded-control bg-store-surface px-2 py-0.5 text-sm font-normal text-store-muted">
                        Default
                    </span>
                )}
            </span>
            <span className="text-store-muted">{address.address}</span>
        </span>
    );
}
