import { Injectable, OnModuleInit, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class BackupService implements OnModuleInit {
  private readonly logger = new Logger(BackupService.name);

  onModuleInit() {
    this.createAutomaticBackup();
  }

  private getBackupDir(): string {
    const backupDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    return backupDir;
  }

  private getDbPath(): string {
    const defaultPath = path.join(process.cwd(), 'prisma', 'dev.db');
    if (fs.existsSync(defaultPath)) {
      return defaultPath;
    }
    const rootPath = path.join(process.cwd(), 'dev.db');
    if (fs.existsSync(rootPath)) {
      return rootPath;
    }
    return defaultPath;
  }

  async createAutomaticBackup(): Promise<string | null> {
    try {
      const dbPath = this.getDbPath();
      if (!fs.existsSync(dbPath)) {
        this.logger.warn(`Database file not found at ${dbPath}, skipping auto-backup.`);
        return null;
      }

      const backupDir = this.getBackupDir();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const backupFileName = `db_backup_${timestamp}.db`;
      const backupFilePath = path.join(backupDir, backupFileName);

      fs.copyFileSync(dbPath, backupFilePath);
      this.logger.log(`✅ Automatic database backup created: ${backupFileName}`);

      this.rotateOldBackups(backupDir, 30);
      return backupFileName;
    } catch (err: any) {
      this.logger.error(`Failed to create automatic database backup: ${err.message}`);
      return null;
    }
  }

  async createManualBackup(): Promise<{ success: boolean; message: string; filename: string; sizeBytes: number }> {
    const dbPath = this.getDbPath();
    if (!fs.existsSync(dbPath)) {
      throw new BadRequestException('Database file does not exist to back up');
    }

    const backupDir = this.getBackupDir();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupFileName = `manual_db_backup_${timestamp}.db`;
    const backupFilePath = path.join(backupDir, backupFileName);

    fs.copyFileSync(dbPath, backupFilePath);
    const stats = fs.statSync(backupFilePath);

    this.rotateOldBackups(backupDir, 30);

    return {
      success: true,
      message: `Database backup created successfully: ${backupFileName}`,
      filename: backupFileName,
      sizeBytes: stats.size,
    };
  }

  async listBackups(): Promise<{ success: boolean; backups: any[] }> {
    const backupDir = this.getBackupDir();
    const files = fs.readdirSync(backupDir);

    const backups = files
      .filter((file) => file.endsWith('.db'))
      .map((file) => {
        const filePath = path.join(backupDir, file);
        const stats = fs.statSync(filePath);
        return {
          filename: file,
          sizeBytes: stats.size,
          createdAt: stats.mtime,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return { success: true, backups };
  }

  getBackupFilePath(filename: string): string {
    const backupDir = this.getBackupDir();
    const filePath = path.join(backupDir, filename);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException(`Backup file ${filename} not found`);
    }
    return filePath;
  }

  private rotateOldBackups(backupDir: string, maxBackups: number) {
    try {
      const files = fs.readdirSync(backupDir);
      const dbFiles = files
        .filter((file) => file.endsWith('.db'))
        .map((file) => {
          const filePath = path.join(backupDir, file);
          return {
            filename: file,
            filePath,
            createdAt: fs.statSync(filePath).mtime,
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      if (dbFiles.length > maxBackups) {
        const filesToDelete = dbFiles.slice(maxBackups);
        for (const f of filesToDelete) {
          fs.unlinkSync(f.filePath);
          this.logger.log(`Pruned old backup file: ${f.filename}`);
        }
      }
    } catch (err: any) {
      this.logger.error(`Error pruning old backups: ${err.message}`);
    }
  }
}
