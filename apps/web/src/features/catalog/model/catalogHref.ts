import {
    isSelectableValue,
    serializeAttributeSelection,
    serializeBrandIds,
} from "./facetParams";

type CatalogFilter = {
    categoryId?: string | null;
    brandId?: string | null;
    attribute?: { slug: string; value: string };
};

// Catalog address for one filter combination, in the format the catalog page
// reads back: category, brands and attrs.
export function catalogHref({
    categoryId,
    brandId,
    attribute,
}: CatalogFilter): string {
    const params = new URLSearchParams();
    if (categoryId) params.set("category", categoryId);
    const brands = brandId ? serializeBrandIds([brandId]) : undefined;
    if (brands) params.set("brands", brands);
    if (attribute && isSelectableValue(attribute.value)) {
        const attrs = serializeAttributeSelection({
            [attribute.slug]: [attribute.value],
        });
        if (attrs) params.set("attrs", attrs);
    }
    const query = params.toString();
    return query ? `/catalog?${query}` : "/catalog";
}
