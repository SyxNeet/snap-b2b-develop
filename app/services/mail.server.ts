// Import the Nodemailer library
import Queue from "better-queue";
import nodemailer from "nodemailer";

import { type Options } from "nodemailer/lib/mailer";
import {
  DefaultB2bEmails,
  MAIL_APP_PASSWORD_1,
  MAIL_USER_1,
  MAIL_APP_PASSWORD_2,
  MAIL_USER_2,
} from "~/utils/constants";
import { getCustomerFieldFromAnswer, getEmailLimit } from "~/utils/helper";
import type { B2bEmail } from "~/utils/interfaces/automation-email";
import type { B2bCustomer } from "~/utils/interfaces/registration";
import prisma from "./db.server";
import { sendEmailByKlaviyo } from "./klaviyo.server";
const transporter1 = nodemailer.createTransport({
  host: "smtp-pulse.com",
  port: 587,
  secure: false,
  auth: {
    user: MAIL_USER_1,
    pass: MAIL_APP_PASSWORD_1,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

const transporter2 = nodemailer.createTransport({
  host: "smtp-pulse.com",
  port: 587,
  secure: false,
  auth: {
    user: MAIL_USER_2,
    pass: MAIL_APP_PASSWORD_2,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

let isUsingSecondarySMTP = false;
let bothAccountsFailed = false;
let lastResetMonth = new Date().getUTCMonth();

function checkAndResetSMTPStatus() {
  const currentMonth = new Date().getUTCMonth();
  if (currentMonth !== lastResetMonth) {
    isUsingSecondarySMTP = false;
    bothAccountsFailed = false;
    lastResetMonth = currentMonth;
    console.info("New month detected: Global SMTP account status has been reset.");
  }
}


function isQuotaError(error: any): boolean {


  const errorStr = JSON.stringify(error).toLowerCase();
  return (
    errorStr.includes("quota exceeded") || 
    errorStr.includes("limit exceeded") ||
    errorStr.includes("5.9.3")
  );
}

export function sendEmail(mailOptions: Options) {
  checkAndResetSMTPStatus();

  if (bothAccountsFailed) {
    console.error("Both Accounts fail to sents");
    return;
  }

  const currentTransporter = isUsingSecondarySMTP ? transporter2 : transporter1;
  const currentUser = isUsingSecondarySMTP ? MAIL_USER_2 : MAIL_USER_1;

  // Ensure 'from' address matches the current authenticated user to prevent 554 errors
  if (mailOptions.from) {
    if (typeof mailOptions.from === "object" && "address" in mailOptions.from) {
      mailOptions.from.address = currentUser as string;
    } else {
      mailOptions.from = currentUser as string;
    }
  }

  console.log(`Sending emails by Account ${isUsingSecondarySMTP ? "2" : "1"}: ${currentUser}`);

  currentTransporter.sendMail(mailOptions, function (error, info) {
    if (error) {
      console.error(`Sent emails false (Account ${isUsingSecondarySMTP ? "2" : "1"}):`, error);

      if (isQuotaError(error)) {
        if (!isUsingSecondarySMTP) {
          console.warn("Account 1 quota exceed");
          isUsingSecondarySMTP = true;
          
          sendEmail(mailOptions);
        } else {
          console.error("Account 2 quota exceed");
          bothAccountsFailed = true;
        }
      }
    } else {
      console.info(`Email sent (Account ${isUsingSecondarySMTP ? "2" : "1"}):`, info.response);
    }
  });
}

export const emailQueue = new Queue<
  Options & { shop: string; firstName?: string; lastName?: string },
  any
>(async function (input, cb) {
  console.log(
    `[EmailQueue] Processing email for shop: ${input.shop} | To: ${input.to} | ReplyTo: ${input.replyTo || "None"}`,
  );
  try {
    const { from, to, cc, html, subject, shop, firstName, lastName, replyTo } =
      input;
    const merchant = await prisma.merchant.findFirst({
      where: { shop },
      select: {
        emailCount: true,
        emailCountResetDate: true,
        klaviyoApiKey: true,
        subscriptionPlan: true,
      },
    });

    if (!merchant) {
      return cb(null);
    }

    if (merchant.klaviyoApiKey) {
      sendEmailByKlaviyo(input, merchant.klaviyoApiKey, firstName, lastName);
      return cb(null);
    }
    const { emailCount, emailCountResetDate, subscriptionPlan } = merchant;
    const emailLimit = getEmailLimit(subscriptionPlan || "free");
    const now = new Date();
    if (now.getTime() > new Date(emailCountResetDate).getTime()) {
      await prisma.merchant.update({
        where: { shop },
        data: {
          emailCount: 1,
          emailCountResetDate: new Date(
            new Date(emailCountResetDate).setUTCMonth(now.getMonth() + 1),
          ),
        },
      });
    } else if (emailCount < emailLimit) {
      await prisma.merchant.update({
        where: { shop },
        data: {
          emailCount: emailCount + 1,
        },
      });
    } else {
      console.warn("Merchant email count limit reached");
      return cb(null);
    }
    
    sendEmail({ from, to, cc, html, subject, replyTo });
    cb(null);
  } catch (error) {
    console.error("Error sending email:", error);
    cb(error);
  }
});

export async function generateB2bEmails(shop: string) {
  try {
    await prisma.b2bEmail.deleteMany({ where: { shop } });
    await prisma.b2bEmail.createMany({
      data: DefaultB2bEmails.map(({ body, subject, type, to, cc }) => ({
        shop,
        status: true,
        subject,
        type: type as any,
        body: body.replace(/replace_shop_url_here/g, `https://${shop}`),
        to,
        cc,
      })),
    });
  } catch (error) {
    console.error(error);
  }
}

export const getAllB2bEmails = async (shop: string, status?: boolean) => {
  return (await prisma.b2bEmail.findMany({
    where: {
      shop,
      ...(status
        ? {
            status,
          }
        : {}),
    },
    orderBy: {
      type: "asc",
    },
  })) as B2bEmail[];
};

export const updateB2bEmail = async (shop: string, id: number, data: any) => {
  await prisma.b2bEmail.update({
    where: {
      shop,
      id,
    },
    data,
  });
};

export const getB2bEmailById = async (shop: string, id: number) => {
  return (await prisma.b2bEmail.findFirst({
    where: {
      shop,
      id,
    },
  })) as B2bEmail | null;
};

export const sendB2bEmail = async ({
  customer,
  shopName = "",
  emailTemplate,
  shopEmail = "",
  shop,
}: {
  shopName?: string;
  customer: B2bCustomer;
  emailTemplate: B2bEmail;
  shopEmail?: string;
  shop: string;
}) => {
  try {
    const { body, type, subject } = emailTemplate;
    function replaceCustomerAttribute(text: string) {
      const firstName = getCustomerFieldFromAnswer(customer, "firstName");
      const lastName = getCustomerFieldFromAnswer(customer, "lastName");
      let replacedText = text
        .replaceAll("{first_name}", firstName)
        .replaceAll("{last_name}", lastName)
        .replaceAll("{email}", customer.email)
        .replaceAll("{store_name}", shopName)
        .replaceAll("{store_email}", shopEmail);

      if (shop === "k60mtz-0x.myshopify.com") {
        const phoneNumber = getCustomerFieldFromAnswer(customer, "phoneNumber");
        const company = getCustomerFieldFromAnswer(customer, "company");
        replacedText = replacedText
          .replaceAll("{phone_number}", phoneNumber)
          .replaceAll("{company}", company);
      }

      return replacedText;
    }

    const currentUser = isUsingSecondarySMTP ? MAIL_USER_2 : MAIL_USER_1;
    const toRecipients = (emailTemplate.to ?? []).filter(Boolean);
    const ccRecipients = (emailTemplate.cc ?? []).filter(Boolean);

    emailQueue.push({
      from: {
        name: type === "B1" ? "SnapB2B" : shopName as string,
        address: currentUser,
      },
      to:
        type === "B1"
          ? toRecipients.length > 0
            ? toRecipients
            : [shopEmail]
          : customer.email,
      cc: type === "B1" && ccRecipients.length > 0 ? ccRecipients : undefined,
      replyTo: shopEmail,
      subject: replaceCustomerAttribute(subject),
      html: replaceCustomerAttribute(body),
      shop,
      firstName: getCustomerFieldFromAnswer(customer, "firstName"),
      lastName: getCustomerFieldFromAnswer(customer, "lastName"),
    });
  } catch (error) {
    console.log(error);
  }
};

//In app/routes/api.admin.test-email.ts
export function getCurrentMailUser(): string {
  return isUsingSecondarySMTP ? MAIL_USER_2 : MAIL_USER_1;
}
