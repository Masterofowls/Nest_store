import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import { DatabaseService } from '../db/database/database.service';
import {
  attributes,
  banners,
  brands,
  categories,
  carts,
  cartItems,
  favourites,
  orderItems,
  orders,
  productAttributeValues,
  products,
  productImages,
  productViews,
  ratings,
  sellerProfiles,
  user,
} from '../db/schema';
import { AdminUsersService, adminUserColumns } from './admin-users.service';
import { rethrowProductReferenceError } from './admin-products.service';
import { createAdminUserSchema } from './admin.schema';
import type { CreateAdminUserInput, ExportResource } from './admin.schema';
import {
  CsvFormatError,
  csvRecords,
  detectDelimiter,
  parseCsv,
  toCsv,
} from './csv';
import {
  checkProductColumns,
  inferSpecType,
  isNumberValue,
  matchName,
  parseProductRow,
  parseSpecColumns,
  PRODUCT_REQUIRED_COLUMNS,
  productOptionalColumns,
} from './product-import';
import type { ProductImportRow, Reference, SpecColumn } from './product-import';
import {
  EXTERNAL_IMAGE_BUCKET,
  externalImagePath,
} from '../images/external-images';

export const MAX_IMPORT_ROWS = { products: 1_000, users: 100 } as const;
export const MAX_EXPORT_ROWS = 10_000;

// Admins may name new categories and brands in a product CSV; sellers must
// use existing ones, because both lists are managed by admins.
export type ProductImportScope =
  | { role: 'admin'; defaultSellerId?: string }
  | { role: 'seller'; sellerId: string };

type Named = { id: string; name: string };
type Transaction = Parameters<
  Parameters<DatabaseService['db']['transaction']>[0]
>[0];

const USER_COLUMNS = ['name', 'email', 'password'] as const;
const USER_OPTIONAL_COLUMNS = ['isAdmin'] as const;

export type RowError = { row: number; message: string };

function booleanCell(value: string | undefined): boolean | string | undefined {
  if (value === undefined || value === '') return undefined;
  const normalized = value.toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes')
    return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no')
    return false;
  return value;
}

function readRecords(
  csv: string,
  required: readonly string[],
  optional: readonly string[],
  maxRows: number,
) {
  let records: Record<string, string>[];
  try {
    records = csvRecords(csv, required, optional);
  } catch (error) {
    if (error instanceof CsvFormatError) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
  if (records.length === 0) {
    throw new BadRequestException('CSV has no data rows');
  }
  if (records.length > maxRows) {
    throw new BadRequestException(
      `CSV has ${records.length} rows; the limit is ${maxRows}`,
    );
  }
  return records;
}

function rejectInvalidRows(errors: RowError[]) {
  if (errors.length > 0) {
    throw new BadRequestException({
      message: 'CSV has invalid rows; nothing was imported',
      errors: errors.slice(0, 50),
      error: 'Bad Request',
      statusCode: 400,
    });
  }
}

@Injectable()
export class AdminDataService {
  constructor(
    private readonly database: DatabaseService,
    private readonly users: AdminUsersService,
  ) {}

  async stats() {
    const db = this.database.db;
    const [
      userCount,
      adminCount,
      sellerCount,
      productCount,
      outOfStockCount,
      categoryCount,
      orderCount,
      pendingOrderCount,
      bannerCount,
      revenue,
    ] = await Promise.all([
      db.$count(user),
      db.$count(user, eq(user.isAdmin, true)),
      db.$count(sellerProfiles),
      db.$count(products),
      db.$count(products, eq(products.stockQuantity, 0)),
      db.$count(categories),
      db.$count(orders),
      db.$count(orders, eq(orders.status, 'pending')),
      db.$count(banners, eq(banners.isActive, true)),
      db
        .select({
          total: sql<string>`coalesce(sum(${orders.totalAmount}), 0)::text`,
        })
        .from(orders)
        .where(ne(orders.status, 'cancelled')),
    ]);
    return {
      users: userCount,
      admins: adminCount,
      sellers: sellerCount,
      products: productCount,
      outOfStockProducts: outOfStockCount,
      categories: categoryCount,
      orders: orderCount,
      pendingOrders: pendingOrderCount,
      activeBanners: bannerCount,
      revenue: revenue[0]?.total ?? '0',
    };
  }

  async importProducts(
    csv: string,
    scope: ProductImportScope = { role: 'admin' },
  ) {
    let specColumns: SpecColumn[];
    try {
      const [header = []] = parseCsv(csv, detectDelimiter(csv));
      specColumns = parseSpecColumns(header.map((name) => name.trim()));
    } catch (error) {
      if (error instanceof CsvFormatError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const records = readRecords(
      csv,
      PRODUCT_REQUIRED_COLUMNS,
      [
        ...productOptionalColumns(scope.role),
        ...specColumns.map((spec) => spec.column),
      ],
      MAX_IMPORT_ROWS.products,
    );
    try {
      checkProductColumns(Object.keys(records[0]), {
        role: scope.role,
        hasDefaultSeller:
          scope.role === 'seller' || Boolean(scope.defaultSellerId),
      });
    } catch (error) {
      if (error instanceof CsvFormatError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const errors: RowError[] = [];
    const rows: ProductImportRow[] = [];
    records.forEach((record, index) => {
      const result = parseProductRow(record, index + 2, specColumns);
      if ('error' in result) {
        errors.push({ row: index + 2, message: result.error });
      } else {
        rows.push(result.value);
      }
    });
    rejectInvalidRows(errors);
    try {
      return await this.database.db.transaction((tx) =>
        this.insertProductRows(tx, rows, scope, specColumns),
      );
    } catch (error) {
      rethrowProductReferenceError(error);
    }
  }

  private async insertProductRows(
    tx: Transaction,
    rows: ProductImportRow[],
    scope: ProductImportScope,
    specColumns: readonly SpecColumn[] = [],
  ) {
    const errors: RowError[] = [];
    const canCreate = scope.role === 'admin';
    const specAttributes = await resolveSpecAttributes(
      tx,
      specColumns,
      rows,
      canCreate,
    );
    const categoryNames = await resolveNames(
      tx,
      'category',
      rows,
      (row) => row.category,
      canCreate,
      errors,
    );
    const brandNames = await resolveNames(
      tx,
      'brand',
      rows,
      (row) => row.brand,
      canCreate,
      errors,
    );
    const sellerNames = await resolveNames(
      tx,
      'seller',
      rows,
      (row) => row.seller,
      false,
      errors,
    );
    const defaultSellerId =
      scope.role === 'seller' ? scope.sellerId : scope.defaultSellerId;

    const productIds = rows.map(() => randomUUID());
    const productValues: (typeof products.$inferInsert)[] = [];
    for (const [index, row] of rows.entries()) {
      const categoryId = referenceId(row.category, categoryNames.ids);
      const sellerId = row.seller
        ? referenceId(row.seller, sellerNames.ids)
        : defaultSellerId;
      if (!sellerId) {
        if (!row.seller) {
          errors.push({
            row: row.row,
            message:
              'seller: required; choose a seller for the import or fill in the seller column',
          });
        }
        continue;
      }
      if (!categoryId) continue;
      for (const spec of row.specs) {
        const attribute = specAttributes.bySlug.get(spec.slug);
        if (attribute && specValue(attribute.type, spec.value) === null) {
          errors.push({
            row: row.row,
            message: `${spec.column}: must be ${attribute.type === 'number' ? 'a number' : 'true or false'}`,
          });
        }
      }
      productValues.push({
        id: productIds[index],
        sellerId,
        categoryId,
        brandId: row.brand
          ? (referenceId(row.brand, brandNames.ids) ?? null)
          : null,
        name: row.name,
        price: row.price,
        stockQuantity: row.stockQuantity,
        description: row.description,
        discountPercent: row.discountPercent,
        deliveryDays: row.deliveryDays,
        badge: row.badge,
      });
    }
    // Throwing here rolls back any categories or brands created above.
    rejectInvalidRows(errors.sort((a, b) => a.row - b.row));

    await tx.insert(products).values(productValues);
    const firstImageTime = Date.now();
    const imageValues = rows.flatMap((row, index) =>
      row.imageUrls.map((url, position) => {
        const id = randomUUID();
        const productId = productIds[index];
        return {
          id,
          productId,
          bucket: EXTERNAL_IMAGE_BUCKET,
          path: externalImagePath(productId, id),
          url,
          status: 'ready',
          // Images are listed by creation time, so image1 stays first.
          createdAt: new Date(firstImageTime + position),
        };
      }),
    );
    if (imageValues.length > 0) {
      await tx.insert(productImages).values(imageValues);
    }
    const specValues = rows.flatMap((row, index) =>
      row.specs.flatMap((spec) => {
        const attribute = specAttributes.bySlug.get(spec.slug);
        const value = attribute && specValue(attribute.type, spec.value);
        return attribute && value
          ? [
              {
                productId: productIds[index],
                attributeId: attribute.id,
                ...value,
              },
            ]
          : [];
      }),
    );
    if (specValues.length > 0) {
      await tx.insert(productAttributeValues).values(specValues);
    }
    return {
      created: productValues.length,
      images: imageValues.length,
      specs: specValues.length,
      createdCategories: categoryNames.created,
      createdBrands: brandNames.created,
      createdSpecs: specAttributes.created,
    };
  }

  async importUsers(csv: string) {
    const records = readRecords(
      csv,
      USER_COLUMNS,
      USER_OPTIONAL_COLUMNS,
      MAX_IMPORT_ROWS.users,
    );
    const errors: RowError[] = [];
    const inputs: { row: number; input: CreateAdminUserInput }[] = [];
    const seen = new Set<string>();
    records.forEach((record, index) => {
      const parsed = createAdminUserSchema.safeParse({
        name: record.name,
        email: record.email,
        password: record.password,
        isAdmin: booleanCell(record.isAdmin),
      });
      if (!parsed.success) {
        errors.push({ row: index + 2, message: describeIssues(parsed) });
      } else if (seen.has(parsed.data.email)) {
        errors.push({
          row: index + 2,
          message: 'email: duplicated earlier in this file',
        });
      } else {
        seen.add(parsed.data.email);
        inputs.push({ row: index + 2, input: parsed.data });
      }
    });
    rejectInvalidRows(errors);
    let created = 0;
    const skipped: RowError[] = [];
    // Better Auth hashes each password; accounts are created one at a time.
    for (const { row, input } of inputs) {
      try {
        await this.users.create(input);
        created++;
      } catch (error) {
        if (!(error instanceof ConflictException)) throw error;
        skipped.push({ row, message: `${input.email} already exists` });
      }
    }
    return { created, skipped };
  }

  async exportResource(resource: ExportResource) {
    const db = this.database.db;
    switch (resource) {
      case 'products':
        return {
          columns: [
            'id',
            'name',
            'categoryId',
            'sellerId',
            'price',
            'stockQuantity',
            'discountPercent',
            'description',
          ] as const,
          rows: await db
            .select()
            .from(products)
            .orderBy(asc(products.id))
            .limit(MAX_EXPORT_ROWS),
        };
      case 'categories':
        return {
          columns: ['id', 'name'] as const,
          rows: await db
            .select()
            .from(categories)
            .orderBy(asc(categories.name))
            .limit(MAX_EXPORT_ROWS),
        };
      case 'users':
        return {
          columns: [
            'id',
            'name',
            'email',
            'emailVerified',
            'isAdmin',
            'createdAt',
          ] as const,
          rows: await db
            .select(adminUserColumns)
            .from(user)
            .orderBy(asc(user.createdAt), asc(user.id))
            .limit(MAX_EXPORT_ROWS),
        };
      case 'orders':
        return {
          columns: [
            'id',
            'userId',
            'status',
            'totalAmount',
            'createdAt',
            'updatedAt',
          ] as const,
          rows: await db
            .select()
            .from(orders)
            .orderBy(asc(orders.createdAt), asc(orders.id))
            .limit(MAX_EXPORT_ROWS),
        };
      case 'banners':
        return {
          columns: [
            'id',
            'title',
            'description',
            'linkUrl',
            'imageUrl',
            'isActive',
            'sortOrder',
            'createdAt',
            'updatedAt',
          ] as const,
          rows: await db
            .select()
            .from(banners)
            .orderBy(asc(banners.sortOrder), asc(banners.id))
            .limit(MAX_EXPORT_ROWS),
        };
    }
  }

  async exportCsv(resource: ExportResource): Promise<string> {
    const { columns, rows } = await this.exportResource(resource);
    return toCsv<Record<string, unknown>>(columns, rows);
  }

  async backup() {
    return this.database.db.transaction(
      async (db) => {
        const [
          productRows,
          categoryRows,
          userRows,
          sellerRows,
          orderRows,
          orderItemRows,
          bannerRows,
          imageRows,
          cartRows,
          cartItemRows,
          favouriteRows,
          viewRows,
          ratingRows,
        ] = await Promise.all([
          db.select().from(products).orderBy(asc(products.id)),
          db.select().from(categories).orderBy(asc(categories.id)),
          db.select(adminUserColumns).from(user).orderBy(asc(user.id)),
          db.select().from(sellerProfiles).orderBy(asc(sellerProfiles.id)),
          db.select().from(orders).orderBy(asc(orders.id)),
          db.select().from(orderItems).orderBy(asc(orderItems.id)),
          db.select().from(banners).orderBy(asc(banners.id)),
          db
            .select({
              id: productImages.id,
              productId: productImages.productId,
              url: productImages.url,
              createdAt: productImages.createdAt,
            })
            .from(productImages)
            .where(eq(productImages.status, 'ready'))
            .orderBy(asc(productImages.id)),
          db.select().from(carts).orderBy(asc(carts.id)),
          db.select().from(cartItems).orderBy(asc(cartItems.id)),
          db.select().from(favourites).orderBy(asc(favourites.id)),
          db.select().from(productViews).orderBy(asc(productViews.id)),
          db.select().from(ratings).orderBy(asc(ratings.id)),
        ]);
        return {
          exportedAt: new Date().toISOString(),
          products: productRows,
          categories: categoryRows,
          users: userRows,
          sellers: sellerRows,
          orders: orderRows,
          orderItems: orderItemRows,
          banners: bannerRows,
          images: imageRows,
          carts: cartRows,
          cartItems: cartItemRows,
          favourites: favouriteRows,
          productViews: viewRows,
          ratings: ratingRows,
        };
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  async sellerBackup(sellerId: string) {
    const db = this.database.db;
    return db.transaction(
      async (tx) => {
        const [seller] = await tx
          .select({
            id: sellerProfiles.id,
            storeName: sellerProfiles.storeName,
            description: sellerProfiles.description,
            createdAt: sellerProfiles.createdAt,
            updatedAt: sellerProfiles.updatedAt,
          })
          .from(sellerProfiles)
          .where(eq(sellerProfiles.id, sellerId));
        if (!seller) throw new BadRequestException('Seller profile not found');
        const productRows = await tx
          .select()
          .from(products)
          .where(eq(products.sellerId, sellerId))
          .orderBy(asc(products.id));
        const categoryRows = await tx
          .selectDistinct({
            id: categories.id,
            name: categories.name,
          })
          .from(categories)
          .innerJoin(products, eq(products.categoryId, categories.id))
          .where(eq(products.sellerId, sellerId))
          .orderBy(asc(categories.id));
        const imageRows = await tx
          .select({
            id: productImages.id,
            productId: productImages.productId,
            url: productImages.url,
            createdAt: productImages.createdAt,
          })
          .from(productImages)
          .innerJoin(products, eq(products.id, productImages.productId))
          .where(
            and(
              eq(products.sellerId, sellerId),
              eq(productImages.status, 'ready'),
            ),
          )
          .orderBy(asc(productImages.id));
        return {
          exportedAt: new Date().toISOString(),
          seller,
          products: productRows,
          categories: categoryRows,
          images: imageRows,
        };
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }
}

type NameKind = 'category' | 'brand' | 'seller';

function lookupByName(
  tx: Transaction,
  kind: NameKind,
  folded: string[],
): Promise<Named[]> {
  if (folded.length === 0) return Promise.resolve([]);
  switch (kind) {
    case 'category':
      return tx
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(inArray(sql`lower(${categories.name})`, folded));
    case 'brand':
      return tx
        .select({ id: brands.id, name: brands.name })
        .from(brands)
        .where(inArray(sql`lower(${brands.name})`, folded));
    case 'seller':
      return tx
        .select({ id: sellerProfiles.id, name: sellerProfiles.storeName })
        .from(sellerProfiles)
        .where(inArray(sql`lower(${sellerProfiles.storeName})`, folded));
  }
}

async function insertNames(tx: Transaction, kind: NameKind, names: string[]) {
  if (names.length === 0) return;
  const values = names.map((name) => ({ name }));
  if (kind === 'category') {
    await tx.insert(categories).values(values).onConflictDoNothing();
  } else if (kind === 'brand') {
    await tx.insert(brands).values(values).onConflictDoNothing();
  }
}

function uniqueIgnoringCase(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Maps each name used in the file to an ID, creating missing entries when
// allowed. Rows whose name stays unresolved are reported in `errors`.
async function resolveNames(
  tx: Transaction,
  kind: NameKind,
  rows: ProductImportRow[],
  pick: (row: ProductImportRow) => Reference | null,
  canCreate: boolean,
  errors: RowError[],
): Promise<{ ids: Map<string, string>; created: string[] }> {
  const names = [
    ...new Set(
      rows.flatMap((row) => {
        const reference = pick(row);
        return reference && 'name' in reference ? [reference.name] : [];
      }),
    ),
  ];
  const folded = [...new Set(names.map((name) => name.toLowerCase()))];
  let candidates = await lookupByName(tx, kind, folded);
  const ids = new Map<string, string>();
  const problems = new Map<string, string>();
  const missing: string[] = [];
  for (const name of names) {
    const match = matchName(name, candidates);
    if (match.status === 'found') ids.set(name, match.item.id);
    else if (match.status === 'missing' && canCreate) missing.push(name);
    else problems.set(name, match.status);
  }
  const created = uniqueIgnoringCase(missing);
  if (created.length > 0) {
    await insertNames(tx, kind, created);
    candidates = await lookupByName(tx, kind, folded);
    for (const name of missing) {
      const match = matchName(name, candidates);
      if (match.status === 'found') ids.set(name, match.item.id);
      else problems.set(name, match.status);
    }
  }
  for (const row of rows) {
    const reference = pick(row);
    if (!reference || !('name' in reference)) continue;
    const problem = problems.get(reference.name);
    if (problem === 'missing') {
      errors.push({
        row: row.row,
        message: `${kind}: no ${kind} named "${reference.name}"`,
      });
    } else if (problem === 'ambiguous') {
      errors.push({
        row: row.row,
        message: `${kind}: several entries match "${reference.name}" ignoring case; use the exact name or ${kind}Id`,
      });
    }
  }
  return { ids, created };
}

function referenceId(
  reference: Reference,
  ids: Map<string, string>,
): string | undefined {
  return 'id' in reference ? reference.id : ids.get(reference.name);
}

function describeIssues(result: {
  error: { issues: { path: PropertyKey[]; message: string }[] };
}): string {
  return result.error.issues
    .map((issue) => `${issue.path.map(String).join('.')}: ${issue.message}`)
    .join('; ');
}

type SpecAttribute = {
  id: string;
  slug: string;
  name: string;
  type: 'text' | 'number' | 'boolean';
};

// Admin imports create missing spec attributes; seller imports may only use
// attributes an admin has defined.
async function resolveSpecAttributes(
  tx: Transaction,
  specColumns: readonly SpecColumn[],
  rows: readonly ProductImportRow[],
  canCreate: boolean,
) {
  const bySlug = new Map<string, SpecAttribute>();
  const created: string[] = [];
  if (specColumns.length === 0) return { bySlug, created };
  const slugs = specColumns.map((spec) => spec.slug);
  const load = async () => {
    const found = await tx
      .select({
        id: attributes.id,
        slug: attributes.slug,
        name: attributes.name,
        type: attributes.type,
      })
      .from(attributes)
      .where(inArray(attributes.slug, slugs));
    for (const attribute of found) bySlug.set(attribute.slug, attribute);
  };
  await load();
  const missing = specColumns.filter((spec) => !bySlug.has(spec.slug));
  if (missing.length === 0) return { bySlug, created };
  if (!canCreate) {
    throw new BadRequestException(
      `Unknown specifications: ${missing.map((spec) => spec.column).join(', ')}. Ask an admin to add them first.`,
    );
  }
  const inserted = await tx
    .insert(attributes)
    .values(
      missing.map((spec) => ({
        name: spec.name,
        slug: spec.slug,
        unit: spec.unit,
        type: inferSpecType(spec, rows),
        sortOrder: spec.sortOrder,
      })),
    )
    .onConflictDoNothing()
    .returning({ name: attributes.name });
  created.push(...inserted.map((attribute) => attribute.name));
  await load();
  return { bySlug, created };
}

function specValue(
  type: SpecAttribute['type'],
  value: string,
):
  | { valueText: string }
  | { valueNumber: string }
  | { valueBoolean: boolean }
  | null {
  if (type === 'text') return { valueText: value };
  if (type === 'number') {
    return isNumberValue(value) ? { valueNumber: value } : null;
  }
  const flag = booleanCell(value);
  return typeof flag === 'boolean' ? { valueBoolean: flag } : null;
}
