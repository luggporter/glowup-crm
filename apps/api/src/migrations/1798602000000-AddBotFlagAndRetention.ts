import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBotFlagAndRetention1798602000000 implements MigrationInterface {
  name = 'AddBotFlagAndRetention1798602000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`visits\` ADD \`is_bot\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`anonymized_at\` datetime NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`anonymized_at\``,
    );
    await queryRunner.query(`ALTER TABLE \`visits\` DROP COLUMN \`is_bot\``);
  }
}
