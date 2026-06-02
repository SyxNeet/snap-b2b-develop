import prisma from "~/services/db.server";
import { type ISubscription } from "~/utils/interfaces/subscription";

/**
 * Lấy danh sách subscription active của một shop
 */
export async function getActiveSubscriptionsByShop(shop: string): Promise<ISubscription[]> {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        shop,
        status: "ACTIVE"
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return subscriptions;
  } catch (error) {
    console.error("Error fetching active subscriptions:", error);
    return [];
  }
}

/**
 * Lấy tất cả subscription của một shop (không phân biệt status)
 */
export async function getAllSubscriptionsByShop(shop: string): Promise<ISubscription[]> {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        shop
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return subscriptions;
  } catch (error) {
    console.error("Error fetching all subscriptions:", error);
    return [];
  }
}

/**
 * Lấy subscription mới nhất active của shop
 */
export async function getLatestActiveSubscription(shop: string): Promise<ISubscription | null> {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        shop,
        status: "ACTIVE"
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return subscription;
  } catch (error) {
    console.error("Error fetching latest active subscription:", error);
    return null;
  }
} 