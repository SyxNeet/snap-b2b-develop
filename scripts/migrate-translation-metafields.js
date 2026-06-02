/**
 * Migration script to move translation metafields from AppInstallation to Shop
 * This script should be run once to migrate existing data
 */

const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');

// This script needs to be run with proper Shopify credentials
// You'll need to set up your Shopify app credentials

async function migrateTranslationMetafields() {
  try {
    console.log('Starting migration of translation metafields...');

    // Initialize Shopify API client
    const client = new shopifyApi({
      accessToken: process.env.SHOPIFY_ACCESS_TOKEN,
      apiVersion: LATEST_API_VERSION,
      storeDomain: process.env.SHOPIFY_STORE_DOMAIN,
    });

    // Get current app installation
    const appInstallationResponse = await client.query(`
      query {
        currentAppInstallation {
          id
          metafields(first: 100, namespace: "b2b_setting") {
            edges {
              node {
                id
                key
                value
                type
              }
            }
          }
        }
      }
    `);

    const appInstallation = appInstallationResponse.body.data.currentAppInstallation;
    const metafields = appInstallation.metafields.edges;

    console.log(`Found ${metafields.length} metafields to migrate`);

    // Get shop ID
    const shopResponse = await client.query(`
      query {
        shop {
          id
        }
      }
    `);

    const shopId = shopResponse.body.data.shop.id;

    // Migrate translation metafields
    for (const edge of metafields) {
      const { key, value, type } = edge.node;

      // Only migrate translation-related metafields
      if (key.includes('_registration_form') || key === 'registration_form_ids' || key === 'translate') {
        console.log(`Migrating metafield: ${key}`);

        try {
          await client.query(`
            mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
              metafieldsSet(metafields: $metafields) {
                metafields {
                  id
                  key
                  namespace
                  value
                }
                userErrors {
                  field
                  message
                  code
                }
              }
            }
          `, {
            variables: {
              metafields: [{
                namespace: "b2b_setting",
                key: key,
                type: type,
                value: value,
                ownerId: shopId,
              }],
            },
          });

          console.log(`Successfully migrated metafield: ${key}`);
        } catch (error) {
          console.error(`Failed to migrate metafield ${key}:`, error.message);
        }
      }
    }

    // Delete old metafields from app installation
    console.log('Deleting old metafields from app installation...');
    for (const edge of metafields) {
      const { id, key } = edge.node;

      if (key.includes('_registration_form') || key === 'registration_form_ids' || key === 'translate') {
        try {
          await client.query(`
            mutation MetafieldDelete($input: MetafieldDeleteInput!) {
              metafieldDelete(input: $input) {
                deletedMetafieldId
                userErrors {
                  field
                  message
                  code
                }
              }
            }
          `, {
            variables: {
              input: {
                id: id,
              },
            },
          });

          console.log(`Successfully deleted old metafield: ${key}`);
        } catch (error) {
          console.error(`Failed to delete old metafield ${key}:`, error.message);
        }
      }
    }

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  }
}

// Run the migration
migrateTranslationMetafields();
