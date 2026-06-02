import prisma from "~/services/db.server";

export interface OrderAnalytics {
  totalOrders: number;
  totalRevenue: number;
}

export async function getOrderAnalytics(shop: string): Promise<OrderAnalytics> {
  const [totalOrders, totalRevenue] = await Promise.all([
    prisma.b2BOrder.count({
      where: { shop },
    }),
    prisma.b2BOrder.aggregate({
      where: { shop },
      _sum: {
        revenue: true,
      },
    }),
  ]);

  return {
    totalOrders,
    totalRevenue: totalRevenue._sum.revenue || 0,
  };
}
