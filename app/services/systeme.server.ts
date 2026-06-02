import { type IContactItem, type ISystemEContacts } from "~/interfaces/systeme";
import db from "./db.server";

const SYSTEME_API_KEY =
  "4pg70r5twzfmj9owwk469gc8qcr20oc1fw19oo7kd0hd567om2yoo1zm722gbmdh";

export const assignTagToContact = async (
  merchantEmail: string,
  tagId: number,
) => {
  const contact = await getContactByEmail(merchantEmail);

  if (contact) {
    let contactId;

    if (contact.items.length !== 0) {
      contactId = contact.items[0]?.id;
    } else {
      const newContact = await createContact(merchantEmail);

      if (newContact) {
        contactId = newContact.id;
      }
    }

    if (contactId) {
      await assignsATag(contactId, tagId);
    }

    console.log(`Assign tag ${tagId} for ${merchantEmail} success`);
  }
};

export const merchantInstallAssignTag = async (merchantEmail: string) => {
  const tagId = 1163360;
  await assignTagToContact(merchantEmail, tagId);
};

export const removeTagByEmail = async (
  merchantEmail: string,
  tagIdToRemove: number,
) => {
  try {
    const contact = await getContactByEmail(merchantEmail);

    if (contact) {
      let contactId;

      if (contact.items.length !== 0) {
        contactId = contact.items[0]?.id;
      }

      if (contactId) {
        await removeTag(contactId, tagIdToRemove);
        console.log(`Remove tag ${tagIdToRemove} for ${merchantEmail} success`);
      }
    }
  } catch (error) {
    console.error("Error removing tag by email", error);
  }
};

const removeTag = async (contactId: number, tagId: number) => {
  const url = `https://api.systeme.io/api/contacts/${contactId}/tags/${tagId}`;
  const options = {
    method: "DELETE",
    headers: { "X-API-Key": SYSTEME_API_KEY },
  };

  const response = await fetch(url, options);

  if (!response.ok) {
    console.log(`Contact ${contactId} remove tag ${tagId} failed`);
  }
};

/**
 * Assign tag to merchant on systeme when they have customer register to become b2b customer
 * Tag: {
        "id": 1163362,
        "name": "snapb2b_first_registration"
    },
    {
        "id": 1163364,
        "name": "snapb2b_10_registrations"
    }
 */
export const customerRegisterAssignTag = async (shopDomain: string) => {
  const totalB2BCustomer = await db.b2bCustomer.count({
    where: {
      shop: shopDomain,
    },
  });

  switch (totalB2BCustomer) {
    case 1: {
      const merchantEmail = (
        await db.merchant.findFirst({
          where: {
            shop: shopDomain,
          },
        })
      )?.email;

      if (!merchantEmail) {
        throw new Error("Merchant email not found");
      }

      const tagId = 1163362;
      await assignTagToContact(merchantEmail, tagId);
      break;
    }
    case 10: {
      const merchantEmail = (
        await db.merchant.findFirst({
          where: {
            shop: shopDomain,
          },
        })
      )?.email;

      if (!merchantEmail) {
        throw new Error("Merchant email not found");
      }

      const tagId = 1163364;
      await assignTagToContact(merchantEmail, tagId);
      break;
    }
    default:
      break;
  }
};

const getContactByEmail = async (email: string) => {
  try {
    const url = "https://api.systeme.io/api/contacts?email=" + email;
    const options = {
      method: "GET",
      headers: {
        accept: "application/json",
        "X-API-Key": SYSTEME_API_KEY,
      },
    };

    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error("Get contact failed");
    }

    const data = await response.json();

    return data as Promise<ISystemEContacts>;
  } catch (e) {
    console.error("Error getting contact by email", e);
  }
};

const createContact = async (email: string) => {
  try {
    const url = "https://api.systeme.io/api/contacts";
    const options = {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "X-API-Key": SYSTEME_API_KEY,
      },
      body: JSON.stringify({ email: email, locale: "en" }),
    };

    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error("Create contact failed");
    }

    const data = await response.json();

    return data as Promise<IContactItem>;
  } catch (e) {
    console.error(e);
  }
};

const assignsATag = async (contactId: number, tagId: number) => {
  const url = `https://api.systeme.io/api/contacts/${contactId}/tags`;
  const options = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-API-Key": SYSTEME_API_KEY,
    },
    body: JSON.stringify({ tagId }),
  };

  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error("Assign tag failed");
  }
};
