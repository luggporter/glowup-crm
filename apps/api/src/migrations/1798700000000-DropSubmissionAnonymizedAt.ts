import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropSubmissionAnonymizedAt1798700000000 implements MigrationInterface {
  name = 'DropSubmissionAnonymizedAt1798700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`submissions\` DROP COLUMN \`anonymized_at\``,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`submissions\` ADD \`anonymized_at\` datetime NULL`,
    );
  }
}
