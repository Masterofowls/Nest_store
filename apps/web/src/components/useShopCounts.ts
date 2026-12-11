"use client";

import {
    useGetCartQuery,
    useGetCurrentUserQuery,
    useGetFavouritesQuery,
    useGetOrdersQuery,
} from "@/shared/api/baseApi";

export function useShopCounts() {
    const { data: user } = useGetCurrentUserQuery();
    const { data: cart } = useGetCartQuery(undefined, { skip: !user });
    const { data: favourites } = useGetFavouritesQuery(undefined, {
        skip: !user,
    });
    const { data: orders } = useGetOrdersQuery(undefined, { skip: !user });
    return {
        // Orders still waiting to be fulfilled; cancelled ones are not counted.
        activeOrderCount:
            orders?.filter((order) => order.status === "pending").length ?? 0,
        cartCount:
            cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0,
        favouriteCount: favourites?.length ?? 0,
    };
}
