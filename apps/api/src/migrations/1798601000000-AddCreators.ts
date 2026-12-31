import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCreators1798601000000 implements MigrationInterface {
  name = 'AddCreators1798601000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`creators\` (\`id\` varchar(36) NOT NULL, \`operator_id\` varchar(36) NOT NULL, \`name\` varchar(191) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`idx_creator_operator\` (\`operator_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`creators\` ADD CONSTRAINT \`fk_creator_operator\` FOREIGN KEY (\`operator_id\`) REFERENCES \`operators\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` ADD \`creator_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX \`idx_link_creator\` ON \`distribution_links\` (\`creator_id\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` ADD CONSTRAINT \`fk_link_creator\` FOREIGN KEY (\`creator_id\`) REFERENCES \`creators\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `DROP INDEX \`uq_campaign_channel\` ON \`distribution_links\``,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`uq_campaign_channel_creator\` ON \`distribution_links\` (\`campaign_id\`, \`channel\`, \`creator_id\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`uq_campaign_channel_creator\` ON \`distribution_links\``,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`uq_campaign_channel\` ON \`distribution_links\` (\`campaign_id\`, \`channel\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` DROP FOREIGN KEY \`fk_link_creator\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_link_creator\` ON \`distribution_links\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` DROP COLUMN \`creator_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`creators\` DROP FOREIGN KEY \`fk_creator_operator\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_creator_operator\` ON \`creators\``,
    );
    await queryRunner.query(`DROP TABLE \`creators\``);
  }
}
