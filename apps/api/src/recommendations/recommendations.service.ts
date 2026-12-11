import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, getTableColumns, ne, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DatabaseService } from '../db/database/database.service';
import { orderItems, orders, products, productViews } from '../db/schema';
import type { RecommendationQuery } from './recommendation.schema';

@Injectable()
export class RecommendationsService {
  constructor(private readonly database: DatabaseService) {}

  async findForProduct(productId: string, query: RecommendationQuery) {
    await this.assertProductExists(productId);

    const targetViews = alias(productViews, 'target_views');
    const relatedViews = alias(productViews, 'related_views');
    const coViewers =
      sql<number>`count(distinct ${targetViews.userId})`.mapWith(Number);

    return this.database.db
      .select({ ...getTableColumns(products), coViewers })
      .from(products)
      .innerJoin(relatedViews, eq(relatedViews.productId, products.id))
      .innerJoin(
        targetViews,
        and(
          eq(targetViews.productId, productId),
          eq(targetViews.userId, relatedViews.userId),
        ),
      )
      .where(ne(products.id, productId))
      .groupBy(products.id)
      .orderBy(desc(coViewers), asc(products.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);
  }

  // Products that appear in the same non-cancelled orders as the target,
  // ranked by how many orders they share. Buyer identities are not exposed.
  async findBoughtTogether(productId: string, query: RecommendationQuery) {
    await this.assertProductExists(productId);

    const targetItems = alias(orderItems, 'target_items');
    const relatedItems = alias(orderItems, 'related_items');
    const sharedOrders =
      sql<number>`count(distinct ${relatedItems.orderId})`.mapWith(Number);

    return this.database.db
      .select({ ...getTableColumns(products), sharedOrders })
      .from(products)
      .innerJoin(relatedItems, eq(relatedItems.productId, products.id))
      .innerJoin(
        targetItems,
        and(
          eq(targetItems.productId, productId),
          eq(targetItems.orderId, relatedItems.orderId),
        ),
      )
      .innerJoin(orders, eq(orders.id, relatedItems.orderId))
      .where(and(ne(products.id, productId), ne(orders.status, 'cancelled')))
      .groupBy(products.id)
      .orderBy(desc(sharedOrders), asc(products.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);
  }

  private async assertProductExists(productId: string) {
    const [product] = await this.database.db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, productId));
    if (!product) {
      throw new NotFoundException('Product not found');
    }
  }
}
