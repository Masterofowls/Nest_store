import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { isPostgresConstraint } from '../common/postgres-constraint';
import { DatabaseService } from '../db/database/database.service';
import { favourites, products } from '../db/schema';
import type { FavouriteQuery } from './favourite.schema';

const favouriteFields = {
  id: favourites.id,
  productId: favourites.productId,
  productName: favourites.productName,
  createdAt: favourites.createdAt,
};

const firstImageUrl = sql.raw(
  `(select "product_images"."url" from "product_images" where "product_images"."product_id" = "favourites"."product_id" and "product_images"."status" = 'ready' order by "product_images"."created_at", "product_images"."id" limit 1)`,
) as SQL<string | null>;
const effectivePrice = sql`round(${products.price} * (100 - ${products.discountPercent}) / 100.0, 2)`;

// Products deleted after saving keep their name but have no live price.
const listFields = {
  ...favouriteFields,
  price: products.price,
  discountPercent: products.discountPercent,
  stockQuantity: products.stockQuantity,
  imageUrl: firstImageUrl,
};

const sortOrders: Record<FavouriteQuery['sort'], SQL[]> = {
  newest: [desc(favourites.createdAt), desc(favourites.id)],
  oldest: [asc(favourites.createdAt), asc(favourites.id)],
  price_asc: [sql`${effectivePrice} asc nulls last`, asc(favourites.id)],
  price_desc: [sql`${effectivePrice} desc nulls last`, asc(favourites.id)],
  name: [asc(favourites.productName), asc(favourites.id)],
  discount: [
    sql`${products.discountPercent} desc nulls last`,
    desc(favourites.createdAt),
    asc(favourites.id),
  ],
};

@Injectable()
export class FavouritesService {
  constructor(private readonly database: DatabaseService) {}

  findAll(userId: string, query: FavouriteQuery) {
    const search = query.search?.toLowerCase();
    return this.database.db
      .select(listFields)
      .from(favourites)
      .leftJoin(products, eq(products.id, favourites.productId))
      .where(
        and(
          eq(favourites.userId, userId),
          search
            ? sql`strpos(lower(${favourites.productName}), ${search}) > 0`
            : undefined,
          query.inStock === 'true' ? gt(products.stockQuantity, 0) : undefined,
        ),
      )
      .orderBy(...sortOrders[query.sort])
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);
  }

  async create(userId: string, productId: string) {
    try {
      return await this.database.db.transaction(async (tx) => {
        const [product] = await tx
          .select({ name: products.name })
          .from(products)
          .where(eq(products.id, productId))
          .for('share');
        if (!product) {
          throw new NotFoundException('Product not found');
        }
        const [favourite] = await tx
          .insert(favourites)
          .values({ userId, productId, productName: product.name })
          .returning(favouriteFields);
        if (!favourite) {
          throw new Error('Favourite insert did not return a favourite');
        }
        return favourite;
      });
    } catch (error) {
      if (
        isPostgresConstraint(error, '23505', 'favourites_user_product_unique')
      ) {
        throw new ConflictException('Product is already in favourites');
      }
      if (
        isPostgresConstraint(error, '23503', 'favourites_user_id_user_id_fk')
      ) {
        throw new UnauthorizedException('User account no longer exists');
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    const [deleted] = await this.database.db
      .delete(favourites)
      .where(and(eq(favourites.id, id), eq(favourites.userId, userId)))
      .returning({ id: favourites.id });
    if (!deleted) {
      throw new NotFoundException('Favourite not found');
    }
  }
}
