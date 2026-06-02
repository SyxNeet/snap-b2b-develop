import { json, type ActionFunctionArgs } from "@remix-run/node";
import prisma from "~/services/db.server";
import { sendB2bEmail } from "~/services/mail.server";
import {
  triggerShopifyFlow,
  upsertShopifyCustomers,
} from "~/services/registration.server";
import { authenticate, unauthenticated } from "~/services/shopify.server";
import { customerRegisterAssignTag } from "~/services/systeme.server";
import type { QuestionAnswer } from "~/utils/interfaces/registration";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { admin, session } = await authenticate.public.appProxy(request);
    if (!session) throw new Error("unauthorized");
    const { shop } = session;

    const {
      form: { id, updatedAt },
      questions,
    }: {
      form: { id: number; updatedAt: string };
      questions: QuestionAnswer[];
    } = await request.json();

    const form = await prisma.registrationForm.findFirst({
      where: {
        id,
        updatedAt: new Date(updatedAt),
      },
    });

    if (!form)
      return json({
        success: false,
        msg: "Something went wrong",
        error: "Form not found",
      });

    const emailQuestionId = (form.questions as any[]).find(
      (q) => q.config.saveAs === "email",
    )?.id;
    const email = questions.find(
      (question) => question.id === emailQuestionId,
    )?.value;

    const existingCustomer = await prisma.b2bCustomer.findFirst({
      where: {
        shop,
        email,
      },
    });
    if (existingCustomer)
      return json({
        success: false,
        ec: 700,
        msg: "There is an existing submission with this email",
      });

    const customer = await prisma.b2bCustomer.create({
      data: {
        shop,
        email,
        form,
        answers: questions as any,
      },
    });

    // Assign tag to merchant on systeme when they have customer register to become b2b customer
    customerRegisterAssignTag(shop);

    triggerShopifyFlow(admin, "user-register-for-b2b", {
      "User email": customer.email,
    });

    const emailTemplates = await prisma.b2bEmail.findMany({
      where: {
        shop,
        type: {
          not: "B4",
        },
        status: true,
      },
    });
    const B1EmailTemplate = emailTemplates.find(({ type }) => type === "B1");
    const B2EmailTemplate = emailTemplates.find(({ type }) => type === "B2");
    const B3EmailTemplate = emailTemplates.find(({ type }) => type === "B3");
    let merchant;
    if (emailTemplates.length > 0)
      merchant = await prisma.merchant.findFirst({
        where: { shop },
        select: {
          name: true,
          email: true,
        },
      });
    if (B1EmailTemplate) {
      sendB2bEmail({
        customer: customer as any,
        emailTemplate: B1EmailTemplate,
        shopEmail: merchant?.email as string,
        shopName: merchant?.name as string,
        shop,
      });
    }

    if (B2EmailTemplate) {
      sendB2bEmail({
        customer: customer as any,
        emailTemplate: B2EmailTemplate,
        shopEmail: merchant?.email,
        shopName: merchant?.name as string,
        shop,
      });
    }

    if (form.approval === "auto") {
      const { storefront } = await unauthenticated.storefront(shop);
      const errors = await upsertShopifyCustomers({
        admin,
        customers: [customer as any],
        storefront,
        emailTemplate: B3EmailTemplate as any,
        shopName: merchant?.name as string,
        shopEmail: merchant?.email as string,
        shop,
      });
      if (errors.length > 0)
        return json({
          success: false,
          msg: errors[0].msg,
          error: errors[0].error,
        });
    }

    return { success: true, msg: "Created wholesaler successfully" };
  } catch (error: any) {
    console.error(error);
    return json({
      success: false,
      msg: "Something went wrong",
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
  }
};
