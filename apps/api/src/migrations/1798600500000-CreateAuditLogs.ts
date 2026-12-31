import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuditLogs1798600500000 implements MigrationInterface {
  name = 'CreateAuditLogs1798600500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`audit_logs\` (\`id\` varchar(36) NOT NULL, \`operator_id\` varchar(36) NULL, \`action\` varchar(64) NOT NULL, \`target_type\` varchar(64) NULL, \`target_id\` varchar(64) NULL, \`ip_hash\` varchar(64) NULL, \`meta\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`idx_audit_operator\` (\`operator_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`idx_audit_operator\` ON \`audit_logs\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_logs\``);
  }
}
