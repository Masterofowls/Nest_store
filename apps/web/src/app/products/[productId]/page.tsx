import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import ProductItem from "@/components/ProductItem";
import { getProductDetail } from "@/entities/product/api/get-product-detail";
import { productHref } from "@/entities/product/model/product.schema";
import { serverApiOrigin } from "@/shared/config/server-api-origin";
import { siteUrl } from "@/shared/config/site-url";
import {
    productBreadcrumbs,
    productMetaDescription,
    productStructuredData,
    serializeStructuredData,
} from "./product-metadata";

export const instant = false;

type ProductPageProps = {
    params: Promise<{ productId: string }>;
};

// Metadata and search data only; the page itself still loads the product in
// the browser. A failed lookup falls back to the site-wide metadata.
async function loadProduct(reference: string) {
    "use cache";
    cacheLife("minutes");
    const origin = serverApiOrigin();
    if (origin === null) return null;
    try {
        return await getProductDetail(origin, reference);
    } catch {
        return null;
    }
}

export async function generateMetadata({
    params,
}: ProductPageProps): Promise<Metadata> {
    const { productId } = await params;
    const product = await loadProduct(productId);
    if (!product) return {};
    const description = productMetaDescription(product);
    return {
        title: product.name,
        description,
        alternates: { canonical: productHref(product) },
        openGraph: {
            type: "website",
            url: productHref(product),
            title: product.name,
            description,
            ...(product.imageUrl
                ? { images: [{ url: product.imageUrl }] }
                : {}),
        },
        twitter: {
            card: product.imageUrl ? "summary_large_image" : "summary",
        },
    };
}

async function ProductPageContent({ params }: ProductPageProps) {
    const { productId } = await params;
    const product = await loadProduct(productId);

    return (
        <>
            {product && (
                <script
                    type="application/ld+json"
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: serialized JSON with "<" escaped
                    dangerouslySetInnerHTML={{
                        __html: serializeStructuredData([
                            productStructuredData(product),
                            productBreadcrumbs(product, siteUrl().origin),
                        ]),
                    }}
                />
            )}
            <ProductItem productId={productId} />
        </>
    );
}

export default function ProductPage({ params }: ProductPageProps) {
    return (
        <main>
            <Suspense fallback={<output>Loading product…</output>}>
                <ProductPageContent params={params} />
            </Suspense>
        </main>
    );
}
