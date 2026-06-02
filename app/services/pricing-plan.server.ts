export async function getShopInformation(graphql: any) {
  const response = await graphql(`
    {
      shop {
        email
        billingAddress {
          country
        }
        shopOwnerName
        currencyCode
        plan {
          partnerDevelopment
        }
      }
    }
  `);

  const data = await response.json();

  return data.data.shop as {
    email: string;
    billingAddress: {
      country: string;
    };
    shopOwnerName: string;
    currencyCode: string;
    plan: {
      partnerDevelopment: boolean;
    };
  };
}

export function getShopifyAppUrl(shop: string, path?: string): string {
  return `https://${shop}/admin/apps/${process.env.SHOPIFY_API_KEY}/app${path ? `/${path}` : ""}`;
}

export async function getActiveSubscription(graphql: any) {
  const response = await graphql(`
    query GetActiveAppSubscriptions {
      currentAppInstallation {
        activeSubscriptions {
          id
          name
          status
          test
          trialDays
          currentPeriodEnd
          createdAt
        }
      }
      shop {
        ianaTimezone
      }
    }
  `);

  const data = await response.json();

  return data.data;
}
