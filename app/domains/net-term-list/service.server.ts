import prisma from "~/services/db.server";

export async function getAllNetTerms(shop: string) {
  const netTerms = await prisma.netTerm.findMany({
    where: {
      shop,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return netTerms;
}

export async function bulkActivateNetTerms(ids: string[], shop: string) {
  const idArray = ids.map((id) => +id);
  await prisma.netTerm.updateMany({
    where: {
      id: { in: idArray },
      shop,
    },
    data: {
      status: "ACTIVE",
    },
  });
}

export async function bulkDeactivateNetTerms(ids: string[], shop: string) {
  const idArray = ids.map((id) => +id);
  await prisma.netTerm.updateMany({
    where: {
      id: { in: idArray },
      shop,
    },
    data: {
      status: "INACTIVE",
    },
  });
}

export async function bulkDeleteNetTerms(ids: string[], shop: string) {
  const idArray = ids.map((id) => +id);
  await prisma.netTerm.deleteMany({
    where: {
      id: { in: idArray },
      shop,
    },
  });
}
