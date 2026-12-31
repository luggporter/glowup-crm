import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignFavoriteAndNullableTemplate1798603000000 implements MigrationInterface {
  name = 'CampaignFavoriteAndNullableTemplate1798603000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` MODIFY \`template_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` ADD \`is_favorite\` tinyint NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` DROP COLUMN \`is_favorite\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` MODIFY \`template_id\` varchar(36) NOT NULL`,
    );
  }
}
