import { z } from 'zod';
import { createProductSchema } from '../products/product.schema';
import { CsvFormatError } from './csv';

export const MAX_IMPORT_IMAGES = 8;
export const IMAGE_COLUMNS = Array.from(
  { length: MAX_IMPORT_IMAGES },
  (_, index) => `image${index + 1}`,
);

export const PRODUCT_REQUIRED_COLUMNS = [
  'name',
  'price',
  'stockQuantity',
] as const;

export function productOptionalColumns(role: 'admin' | 'seller'): string[] {
  return [
    'categoryId',
    'category',
    ...(role === 'admin' ? ['sellerId', 'seller'] : []),
    'brandId',
    'brand',
    'description',
    'discountPercent',
    'deliveryDays',
    'badge',
    ...IMAGE_COLUMNS,
  ];
}

// Each reference may be given by ID or by name, but not both in one file, so
// a row never has two conflicting answers.
const REFERENCE_PAIRS = [
  ['categoryId', 'category'],
  ['sellerId', 'seller'],
  ['brandId', 'brand'],
] as const;

export function checkProductColumns(
  columns: readonly string[],
  options: { role: 'admin' | 'seller'; hasDefaultSeller: boolean },
) {
  for (const [idColumn, nameColumn] of REFERENCE_PAIRS) {
    if (columns.includes(idColumn) && columns.includes(nameColumn)) {
      throw new CsvFormatError(
        `Use either ${idColumn} or ${nameColumn}, not both`,
      );
    }
  }
  if (!columns.includes('categoryId') && !columns.includes('category')) {
    throw new CsvFormatError('Missing CSV columns: categoryId or category');
  }
  if (
    options.role === 'admin' &&
    !options.hasDefaultSeller &&
    !columns.includes('sellerId') &&
    !columns.includes('seller')
  ) {
    throw new CsvFormatError(
      'Choose a seller for the import, or add a sellerId or seller column',
    );
  }
}

export type Reference = { id: string } | { name: string };

// "spec:Storage (GB)" is a specification column: attribute "Storage" with the
// unit "GB". Columns with only numbers become number attributes.
export const SPEC_PREFIX = 'spec:';
const MAX_SPEC_COLUMNS = 40;
const MAX_SPEC_VALUE = 200;
const NUMBER_VALUE = /^-?\d{1,9}(?:\.\d{1,3})?$/;

export type SpecColumn = {
  column: string;
  name: string;
  unit: string | null;
  slug: string;
  sortOrder: number;
};

export function specSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

export function parseSpecColumns(columns: readonly string[]): SpecColumn[] {
  const specs = columns
    .filter((column) => column.startsWith(SPEC_PREFIX))
    .map((column, index) => {
      const label = column.slice(SPEC_PREFIX.length).trim();
      const match = /^(.*?)\s*\(([^()]+)\)$/.exec(label);
      const name = (match ? match[1] : label).trim();
      const unit = match ? match[2].trim() : null;
      const slug = specSlug(name);
      if (!name || name.length > 120 || !slug) {
        throw new CsvFormatError(
          `${column}: use a name of 1-120 characters with letters or digits`,
        );
      }
      if (unit !== null && (unit.length === 0 || unit.length > 20)) {
        throw new CsvFormatError(`${column}: the unit must be 1-20 characters`);
      }
      return { column, name, unit, slug, sortOrder: index * 10 };
    });
  if (specs.length > MAX_SPEC_COLUMNS) {
    throw new CsvFormatError(
      `CSV has ${specs.length} spec columns; the limit is ${MAX_SPEC_COLUMNS}`,
    );
  }
  const slugs = new Set(specs.map((spec) => spec.slug));
  if (slugs.size !== specs.length) {
    throw new CsvFormatError('Two spec columns describe the same attribute');
  }
  return specs;
}

export function isNumberValue(value: string): boolean {
  return NUMBER_VALUE.test(value);
}

// A new attribute is a number attribute when every filled cell is a number.
export function inferSpecType(
  spec: SpecColumn,
  rows: readonly ProductImportRow[],
): 'number' | 'text' {
  const values = rows.flatMap((row) =>
    row.specs.filter((item) => item.slug === spec.slug),
  );
  return values.length > 0 && values.every((item) => isNumberValue(item.value))
    ? 'number'
    : 'text';
}

export type ProductImportRow = {
  row: number;
  name: string;
  price: string;
  stockQuantity: number;
  description: string | null;
  discountPercent?: number;
  deliveryDays?: number;
  badge?: 'bestseller' | 'low_price' | null;
  category: Reference;
  brand: Reference | null;
  seller: Reference | null;
  imageUrls: string[];
  specs: { slug: string; column: string; value: string }[];
};

const imageUrl = z
  .string()
  .max(2_000)
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username &&
      !url.password
    );
  }, 'Image URL must be an http(s) URL without credentials');

const referenceName = (max: number) => z.string().trim().min(1).max(max);

const rowSchema = createProductSchema
  .pick({
    name: true,
    price: true,
    stockQuantity: true,
    description: true,
    discountPercent: true,
    deliveryDays: true,
    badge: true,
  })
  .extend({
    categoryId: z.uuid().optional(),
    category: referenceName(200).optional(),
    sellerId: z.uuid().optional(),
    seller: referenceName(200).optional(),
    brandId: z.uuid().optional(),
    brand: referenceName(120).optional(),
    imageUrls: z.array(imageUrl).max(MAX_IMPORT_IMAGES),
  });

function integerCell(value: string): number | string {
  return /^-?\d+$/.test(value) ? Number(value) : value;
}

function optionalCell(value: string | undefined): string | undefined {
  return value === undefined || value === '' ? undefined : value;
}

function optionalInteger(value: string | undefined) {
  const cell = optionalCell(value);
  return cell === undefined ? undefined : integerCell(cell);
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.map(String).join('.')}: ${issue.message}`)
    .join('; ');
}

export function parseProductRow(
  record: Record<string, string>,
  row: number,
  specColumns: readonly SpecColumn[] = [],
): { value: ProductImportRow } | { error: string } {
  const parsed = rowSchema.safeParse({
    name: record.name,
    price: record.price,
    stockQuantity: integerCell(record.stockQuantity),
    description: record.description || null,
    discountPercent: optionalInteger(record.discountPercent),
    deliveryDays: optionalInteger(record.deliveryDays),
    badge: optionalCell(record.badge),
    categoryId: optionalCell(record.categoryId),
    category: optionalCell(record.category),
    sellerId: optionalCell(record.sellerId),
    seller: optionalCell(record.seller),
    brandId: optionalCell(record.brandId),
    brand: optionalCell(record.brand),
    imageUrls: IMAGE_COLUMNS.map((column) => record[column]).filter(
      (url): url is string => Boolean(url),
    ),
  });
  if (!parsed.success) return { error: describeIssues(parsed.error) };
  const data = parsed.data;
  const category: Reference | null = data.categoryId
    ? { id: data.categoryId }
    : data.category
      ? { name: data.category }
      : null;
  if (!category) return { error: 'category: required' };
  if (new Set(data.imageUrls).size !== data.imageUrls.length) {
    return { error: 'images: the same URL appears more than once' };
  }
  const specs = specColumns
    .map((spec) => ({
      slug: spec.slug,
      column: spec.column,
      value: record[spec.column] ?? '',
    }))
    .filter((spec) => spec.value !== '');
  const longSpec = specs.find((spec) => spec.value.length > MAX_SPEC_VALUE);
  if (longSpec) {
    return {
      error: `${longSpec.column}: at most ${MAX_SPEC_VALUE} characters`,
    };
  }
  return {
    value: {
      row,
      name: data.name,
      price: data.price,
      stockQuantity: data.stockQuantity,
      description: data.description ?? null,
      discountPercent: data.discountPercent,
      deliveryDays: data.deliveryDays,
      badge: data.badge,
      category,
      brand: data.brandId
        ? { id: data.brandId }
        : data.brand
          ? { name: data.brand }
          : null,
      seller: data.sellerId
        ? { id: data.sellerId }
        : data.seller
          ? { name: data.seller }
          : null,
      imageUrls: data.imageUrls,
      specs,
    },
  };
}

export type NameMatch<T> =
  | { status: 'found'; item: T }
  | { status: 'missing' }
  | { status: 'ambiguous' };

// Exact spelling wins; otherwise a single case-insensitive match is accepted.
export function matchName<T extends { name: string }>(
  name: string,
  candidates: readonly T[],
): NameMatch<T> {
  const exact = candidates.find((item) => item.name === name);
  if (exact) return { status: 'found', item: exact };
  const folded = candidates.filter(
    (item) => item.name.toLowerCase() === name.toLowerCase(),
  );
  if (folded.length === 1) return { status: 'found', item: folded[0] };
  return folded.length === 0 ? { status: 'missing' } : { status: 'ambiguous' };
}
