import { MigrationInterface, QueryRunner, Table, TableColumn } from 'typeorm';

export class AddNewsletterCampaigns1707500000000 implements MigrationInterface {
  name = 'AddNewsletterCampaigns1707500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if enum exists before creating
    const enumExists = await queryRunner.query(`
      SELECT 1 FROM pg_type WHERE typname = 'newsletter_campaigns_status_enum'
    `);
    
    if (enumExists.length === 0) {
      await queryRunner.query(`
        CREATE TYPE "newsletter_campaigns_status_enum" AS ENUM ('draft', 'scheduled', 'sending', 'sent', 'failed')
      `);
    }

    // Check if table exists before creating
    const tableExists = await queryRunner.hasTable('newsletter_campaigns');
    if (!tableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'newsletter_campaigns',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
              generationStrategy: 'uuid',
              default: 'uuid_generate_v4()',
            },
            {
              name: 'subject',
              type: 'varchar',
            },
            {
              name: 'preview_text',
              type: 'varchar',
              isNullable: true,
            },
            {
              name: 'content',
              type: 'text',
            },
            {
              name: 'status',
              type: 'newsletter_campaigns_status_enum',
              default: "'draft'",
            },
            {
              name: 'scheduled_at',
              type: 'timestamp',
              isNullable: true,
            },
            {
              name: 'sent_at',
              type: 'timestamp',
              isNullable: true,
            },
            {
              name: 'recipients_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'sent_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'failed_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'open_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'click_count',
              type: 'int',
              default: 0,
            },
            {
              name: 'created_by',
              type: 'uuid',
              isNullable: true,
            },
            {
              name: 'sent_by',
              type: 'uuid',
              isNullable: true,
            },
            {
              name: 'created_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
            },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'CURRENT_TIMESTAMP',
            },
          ],
        }),
        true,
      );
    }

    // Add new columns to newsletter_subscribers if they don't exist
    const subscribersTable = await queryRunner.getTable('newsletter_subscribers');
    
    const hasUnsubscribeToken = subscribersTable?.findColumnByName('unsubscribe_token');
    if (!hasUnsubscribeToken) {
      await queryRunner.addColumn(
        'newsletter_subscribers',
        new TableColumn({
          name: 'unsubscribe_token',
          type: 'varchar',
          isNullable: true,
          isUnique: true,
        }),
      );
    }

    const hasWelcomeEmailSent = subscribersTable?.findColumnByName('welcome_email_sent');
    if (!hasWelcomeEmailSent) {
      await queryRunner.addColumn(
        'newsletter_subscribers',
        new TableColumn({
          name: 'welcome_email_sent',
          type: 'boolean',
          default: false,
        }),
      );
    }

    // Generate unsubscribe tokens for existing subscribers that don't have one
    await queryRunner.query(`
      UPDATE newsletter_subscribers 
      SET unsubscribe_token = uuid_generate_v4() 
      WHERE unsubscribe_token IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const subscribersTable = await queryRunner.getTable('newsletter_subscribers');
    
    // Remove columns from newsletter_subscribers if they exist
    if (subscribersTable?.findColumnByName('welcome_email_sent')) {
      await queryRunner.dropColumn('newsletter_subscribers', 'welcome_email_sent');
    }
    
    if (subscribersTable?.findColumnByName('unsubscribe_token')) {
      await queryRunner.dropColumn('newsletter_subscribers', 'unsubscribe_token');
    }

    // Drop newsletter_campaigns table if exists
    const tableExists = await queryRunner.hasTable('newsletter_campaigns');
    if (tableExists) {
      await queryRunner.dropTable('newsletter_campaigns');
    }

    // Drop enum if exists
    const enumExists = await queryRunner.query(`
      SELECT 1 FROM pg_type WHERE typname = 'newsletter_campaigns_status_enum'
    `);
    if (enumExists.length > 0) {
      await queryRunner.query(`DROP TYPE "newsletter_campaigns_status_enum"`);
    }
  }
}
