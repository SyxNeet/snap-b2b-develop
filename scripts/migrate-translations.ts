import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateTranslations() {
  console.log('Starting migration of translations from B2BTranslation to TranslationData...');

  try {
    // Get all translation data from old table
    const oldTranslations = await prisma.b2BTranslation.findMany({
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Found ${oldTranslations.length} translation records in old table`);

    for (const oldTranslation of oldTranslations) {
      try {
        // For each old translation, we need to determine what resource it belongs to
        // Since the old table doesn't have resourceId/resourceType, we'll need to make assumptions
        // For now, let's assume they are for registration forms and use a default resourceId

        const translations = oldTranslation.translations as any;
        const languages = oldTranslation.language as string[];

        if (translations && languages && languages.length > 0) {
          // For each language in the translations, create a separate record
          // Since old table doesn't specify which form each translation belongs to,
          // we'll use a generic approach or skip for now

          console.log(`Processing translation for shop ${oldTranslation.shop} with languages: ${languages.join(', ')}`);

          // Since we don't know which specific form this translation belongs to,
          // we'll skip migrating individual records and just log the issue
          // In a real migration, you might need to determine the correct mapping
        }
      } catch (error) {
        console.error(`Error processing translation ${oldTranslation.id}:`, error);
      }
    }

    console.log('Migration completed. Note: Individual translation records were not migrated because the old table does not contain resourceId/resourceType information.');

    console.log('To complete the migration, you would need to:');
    console.log('1. Determine which form each translation belongs to');
    console.log('2. Create TranslationData records with the correct resourceId and resourceType');
    console.log('3. Delete old B2BTranslation records after verifying the migration');

  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migrateTranslations();
