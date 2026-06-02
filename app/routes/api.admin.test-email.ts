import { type ActionFunctionArgs } from "@remix-run/node";
import prisma from "~/services/db.server";
import { emailQueue, getCurrentMailUser } from "~/services/mail.server";
import { authenticate } from "~/services/shopify.server";
import type { B2bEmail } from "~/utils/interfaces/automation-email";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const {
      session: { shop },
    } = await authenticate.admin(request);
    const { emailTemplate, to }: { emailTemplate: B2bEmail; to: string } =
      await request.json();

    const merchant = await prisma.merchant.findFirst({
      where: { shop },
      select: { email: true },
    });
    const currentEmail = getCurrentMailUser(); 
    emailQueue.push({
      from: { address: currentEmail as string, name: "SnapB2b" },
      to,
      replyTo: merchant?.email,
      html: emailTemplate.body,
      subject: emailTemplate.subject,
      shop,
    });
    return { success: true };
  } catch (error) {
    console.error(error);
    return {
      //
      success: false,
      error: error instanceof Error ? error.message : JSON.stringify(error),
    };
  }
};
