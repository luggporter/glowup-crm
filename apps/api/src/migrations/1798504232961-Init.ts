import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1798504232961 implements MigrationInterface {
  name = 'Init1798504232961';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`operators\` (\`id\` varchar(36) NOT NULL, \`email\` varchar(191) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_1570f3d85c3ff08bb99815897a\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`visits\` (\`id\` varchar(36) NOT NULL, \`campaign_id\` varchar(36) NOT NULL, \`link_id\` varchar(36) NULL, \`channel\` enum ('instagram', 'x', 'youtube', 'threads', 'direct') NOT NULL, \`visitor_id\` varchar(191) NOT NULL, \`ip_hash\` varchar(64) NULL, \`user_agent\` varchar(512) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_21c7fdcd0584490aa60ca67fd2\` (\`visitor_id\`), INDEX \`idx_visit_campaign\` (\`campaign_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`html_templates\` (\`id\` varchar(36) NOT NULL, \`operator_id\` varchar(36) NOT NULL, \`name\` varchar(191) NOT NULL, \`raw_html\` longtext NOT NULL, \`safe_html\` longtext NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_94d259596ea04154ecc188a57a\` (\`operator_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`campaigns\` (\`id\` varchar(36) NOT NULL, \`operator_id\` varchar(36) NOT NULL, \`template_id\` varchar(36) NOT NULL, \`name\` varchar(191) NOT NULL, \`status\` enum ('draft', 'live', 'closed') NOT NULL DEFAULT 'draft', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_6d65c67e3aa1ac5613c1773f8e\` (\`operator_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`forms\` (\`id\` varchar(36) NOT NULL, \`campaign_id\` varchar(36) NOT NULL, \`public_slug\` varchar(191) NOT NULL, \`fields\` json NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_de0ae7a3f3132cfc2a6416c443\` (\`campaign_id\`), UNIQUE INDEX \`IDX_329d4366b2970ba4f3422cea75\` (\`public_slug\`), UNIQUE INDEX \`REL_de0ae7a3f3132cfc2a6416c443\` (\`campaign_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`submissions\` (\`id\` varchar(36) NOT NULL, \`campaign_id\` varchar(36) NOT NULL, \`link_id\` varchar(36) NULL, \`channel\` enum ('instagram', 'x', 'youtube', 'threads', 'direct') NOT NULL, \`visitor_id\` varchar(191) NOT NULL, \`payload\` json NOT NULL, \`email\` varchar(191) NULL, \`name\` varchar(191) NULL, \`phone\` varchar(32) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_f54cd214ee365405fe2a51f503\` (\`email\`), INDEX \`idx_sub_campaign\` (\`campaign_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`distribution_links\` (\`id\` varchar(36) NOT NULL, \`campaign_id\` varchar(36) NOT NULL, \`channel\` enum ('instagram', 'x', 'youtube', 'threads', 'direct') NOT NULL, \`token\` varchar(191) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_62cc6a19dec57f6ace8e9190a4\` (\`campaign_id\`), UNIQUE INDEX \`IDX_ec6a9f18f55a5c7daf096decf8\` (\`token\`), UNIQUE INDEX \`uq_campaign_channel\` (\`campaign_id\`, \`channel\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`html_templates\` ADD CONSTRAINT \`FK_94d259596ea04154ecc188a57a9\` FOREIGN KEY (\`operator_id\`) REFERENCES \`operators\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` ADD CONSTRAINT \`FK_6d65c67e3aa1ac5613c1773f8ec\` FOREIGN KEY (\`operator_id\`) REFERENCES \`operators\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` ADD CONSTRAINT \`FK_e7710203c0b031e01de765c25e7\` FOREIGN KEY (\`template_id\`) REFERENCES \`html_templates\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`forms\` ADD CONSTRAINT \`FK_de0ae7a3f3132cfc2a6416c4436\` FOREIGN KEY (\`campaign_id\`) REFERENCES \`campaigns\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` ADD CONSTRAINT \`FK_62cc6a19dec57f6ace8e9190a43\` FOREIGN KEY (\`campaign_id\`) REFERENCES \`campaigns\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`distribution_links\` DROP FOREIGN KEY \`FK_62cc6a19dec57f6ace8e9190a43\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`forms\` DROP FOREIGN KEY \`FK_de0ae7a3f3132cfc2a6416c4436\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` DROP FOREIGN KEY \`FK_e7710203c0b031e01de765c25e7\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`campaigns\` DROP FOREIGN KEY \`FK_6d65c67e3aa1ac5613c1773f8ec\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`html_templates\` DROP FOREIGN KEY \`FK_94d259596ea04154ecc188a57a9\``,
    );
    await queryRunner.query(
      `DROP INDEX \`uq_campaign_channel\` ON \`distribution_links\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_ec6a9f18f55a5c7daf096decf8\` ON \`distribution_links\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_62cc6a19dec57f6ace8e9190a4\` ON \`distribution_links\``,
    );
    await queryRunner.query(`DROP TABLE \`distribution_links\``);
    await queryRunner.query(
      `DROP INDEX \`idx_sub_campaign\` ON \`submissions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_f54cd214ee365405fe2a51f503\` ON \`submissions\``,
    );
    await queryRunner.query(`DROP TABLE \`submissions\``);
    await queryRunner.query(
      `DROP INDEX \`REL_de0ae7a3f3132cfc2a6416c443\` ON \`forms\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_329d4366b2970ba4f3422cea75\` ON \`forms\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_de0ae7a3f3132cfc2a6416c443\` ON \`forms\``,
    );
    await queryRunner.query(`DROP TABLE \`forms\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_6d65c67e3aa1ac5613c1773f8e\` ON \`campaigns\``,
    );
    await queryRunner.query(`DROP TABLE \`campaigns\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_94d259596ea04154ecc188a57a\` ON \`html_templates\``,
    );
    await queryRunner.query(`DROP TABLE \`html_templates\``);
    await queryRunner.query(`DROP INDEX \`idx_visit_campaign\` ON \`visits\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_21c7fdcd0584490aa60ca67fd2\` ON \`visits\``,
    );
    await queryRunner.query(`DROP TABLE \`visits\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_1570f3d85c3ff08bb99815897a\` ON \`operators\``,
    );
    await queryRunner.query(`DROP TABLE \`operators\``);
  }
}
