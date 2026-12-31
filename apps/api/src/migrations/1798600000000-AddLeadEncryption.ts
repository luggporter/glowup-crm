import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLeadEncryption1798600000000 implements MigrationInterface {
  name = 'AddLeadEncryption1798600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_f54cd214ee365405fe2a51f503\` ON \`submissions\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`payload\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`email\``,
    );
    await queryRunner.query(`ALTER TABLE \`submissions\` DROP COLUMN \`name\``);
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`phone\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`payload_enc\` text NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`email_enc\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`name_enc\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`phone_enc\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`email_hash\` char(64) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`phone_hash\` char(64) NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX \`idx_sub_email_hash\` ON \`submissions\` (\`email_hash\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`idx_sub_email_hash\` ON \`submissions\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`phone_hash\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`email_hash\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`phone_enc\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`name_enc\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`email_enc\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`payload_enc\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`phone\` varchar(32) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`name\` varchar(191) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`email\` varchar(191) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`payload\` json NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX \`IDX_f54cd214ee365405fe2a51f503\` ON \`submissions\` (\`email\`)`,
    );
  }
}
