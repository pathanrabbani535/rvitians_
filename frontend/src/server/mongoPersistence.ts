import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';

export interface PersistenceHook {
  saveCommandCenterState?(state: unknown): Promise<void>;
  saveInquiries?(records: unknown[]): Promise<void>;
  saveCareers?(records: unknown[]): Promise<void>;
  saveSocialLinks?(links: unknown[]): Promise<void>;
  saveProjectRequest?(record: Record<string, unknown>): Promise<void>;
  saveRequestsIndex?(entries: unknown[]): Promise<void>;
}

export interface CrewOpsSnapshot {
  attendance: Array<[string, unknown]>;
  reports: unknown[];
  teams: unknown[];
  tasks: unknown[];
  announcements: unknown[];
  channelMessages: unknown[];
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return null;
  }
}

function writeJsonSafe(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function stripMongoId<T extends Record<string, unknown>>(doc: T): Omit<T, '_id'> {
  const { _id: _ignored, ...rest } = doc;
  return rest;
}

export class MongoPersistence implements PersistenceHook {
  private client: MongoClient;
  private db: Db | null = null;
  private readonly uri: string;
  private readonly dbName: string;

  constructor(uri: string, dbName = 'rvitians') {
    this.uri = uri;
    this.client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 10_000,
      autoSelectFamily: false,
      family: 4,
    });
    this.dbName = dbName;
  }

  public async connect(): Promise<void> {
    try {
      await this.client.connect();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const syscall = (err as { syscall?: string })?.syscall;
      const msg = err instanceof Error ? err.message : '';
      if (
        this.uri.startsWith('mongodb+srv://') &&
        syscall === 'querySrv' &&
        (code === 'ECONNREFUSED' || code === 'ETIMEOUT' || code === 'ENOTFOUND')
      ) {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        this.client = new MongoClient(this.uri, {
          serverSelectionTimeoutMS: 10_000,
          autoSelectFamily: false,
          family: 4,
        });
        await this.client.connect();
      } else if (msg.includes('tlsv1 alert') || msg.includes('SSL routines')) {
        await new Promise((r) => setTimeout(r, 500));
        this.client = new MongoClient(this.uri, {
          serverSelectionTimeoutMS: 10_000,
          autoSelectFamily: false,
          family: 4,
        });
        await this.client.connect();
      } else {
        throw err;
      }
    }
    this.db = this.client.db(this.dbName);
    await this.db.command({ ping: 1 });
  }

  public async close(): Promise<void> {
    await this.client.close();
    this.db = null;
  }

  private getDb(): Db {
    if (!this.db) {
      throw new Error('MongoPersistence is not connected.');
    }
    return this.db;
  }

  public async hydrateToStorageDir(storageDir: string, seedDir?: string): Promise<CrewOpsSnapshot | null> {
    const db = this.getDb();
    const resolvedSeedDir = seedDir ? path.resolve(seedDir) : storageDir;
    const requestsDir = path.join(storageDir, 'requests');
    const seedRequestsDir = path.join(resolvedSeedDir, 'requests');
    if (!fs.existsSync(requestsDir)) {
      fs.mkdirSync(requestsDir, { recursive: true });
    }

    // 1. Command Center state
    const ccCol = db.collection<{ _id: string; state: unknown }>('command_center');
    const ccDoc = await ccCol.findOne({ _id: 'state' });
    const ccFile = path.join(storageDir, 'command-center.json');
    if (ccDoc?.state) {
      writeJsonSafe(ccFile, ccDoc.state);
    } else {
      const localCc = readJsonSafe<unknown>(path.join(resolvedSeedDir, 'command-center.json'));
      if (localCc) {
        writeJsonSafe(ccFile, localCc);
        await ccCol.updateOne(
          { _id: 'state' },
          { $set: { state: localCc, updatedAt: new Date().toISOString() } },
          { upsert: true },
        );
      }
    }

    // 2. Inquiries
    const inqCol = db.collection<Record<string, unknown>>('inquiries');
    const inqDocs = await inqCol.find({}).toArray();
    const inqFile = path.join(storageDir, 'inquiries.json');
    if (inqDocs.length > 0) {
      writeJsonSafe(inqFile, inqDocs.map(stripMongoId));
    } else {
      const localInq = readJsonSafe<Array<Record<string, unknown>>>(path.join(resolvedSeedDir, 'inquiries.json'));
      if (Array.isArray(localInq) && localInq.length > 0) {
        writeJsonSafe(inqFile, localInq);
        await this.saveInquiries(localInq);
      }
    }

    // 3. Careers
    const carCol = db.collection<Record<string, unknown>>('careers');
    const carDocs = await carCol.find({}).toArray();
    const carFile = path.join(storageDir, 'careers.json');
    if (carDocs.length > 0) {
      writeJsonSafe(carFile, carDocs.map(stripMongoId));
    } else {
      const localCar = readJsonSafe<Array<Record<string, unknown>>>(path.join(resolvedSeedDir, 'careers.json'));
      if (Array.isArray(localCar) && localCar.length > 0) {
        writeJsonSafe(carFile, localCar);
        await this.saveCareers(localCar);
      }
    }

    // 4. Social Links
    const settingsCol = db.collection<{ _id: string; value: unknown }>('settings');
    const socialDoc = await settingsCol.findOne({ _id: 'social_links' });
    const socialFile = path.join(storageDir, 'social-links.json');
    if (Array.isArray(socialDoc?.value)) {
      writeJsonSafe(socialFile, socialDoc.value);
    } else {
      const localSocial = readJsonSafe<unknown[]>(path.join(resolvedSeedDir, 'social-links.json'));
      if (Array.isArray(localSocial) && localSocial.length > 0) {
        writeJsonSafe(socialFile, localSocial);
        await this.saveSocialLinks(localSocial);
      }
    }

    // 5. Project Requests & Index
    const reqCol = db.collection<Record<string, unknown>>('project_requests');
    const reqDocs = await reqCol.find({}).toArray();
    const indexDoc = await settingsCol.findOne({ _id: 'requests_index' });
    const indexFile = path.join(requestsDir, 'index.json');
    const seedIndexFile = path.join(seedRequestsDir, 'index.json');

    if (reqDocs.length > 0) {
      for (const doc of reqDocs) {
        const clean = stripMongoId(doc);
        const ref = String(clean.referenceId || doc._id || '');
        if (/^RVIT-\d{4}-\d{5}$/.test(ref)) {
          writeJsonSafe(path.join(requestsDir, `${ref}.json`), clean);
        }
      }
      if (Array.isArray(indexDoc?.value)) {
        writeJsonSafe(indexFile, indexDoc.value);
      }
    } else if (fs.existsSync(seedRequestsDir)) {
      const localIndex = readJsonSafe<unknown[]>(seedIndexFile);
      if (Array.isArray(localIndex) && localIndex.length > 0) {
        writeJsonSafe(indexFile, localIndex);
        await this.saveRequestsIndex(localIndex);
      }
      const files = fs.readdirSync(seedRequestsDir).filter((f) => /^RVIT-\d{4}-\d{5}\.json$/.test(f));
      for (const f of files) {
        const rec = readJsonSafe<Record<string, unknown>>(path.join(seedRequestsDir, f));
        if (rec) {
          writeJsonSafe(path.join(requestsDir, f), rec);
          await this.saveProjectRequest(rec);
        }
      }
    }

    // 6. Crew Ops snapshot
    const crewCol = db.collection<{ _id: string; snapshot: CrewOpsSnapshot }>('crew_ops');
    const crewDoc = await crewCol.findOne({ _id: 'state' });
    return crewDoc?.snapshot ?? null;
  }

  public async saveCommandCenterState(state: unknown): Promise<void> {
    const db = this.getDb();
    await db.collection('command_center').updateOne(
      { _id: 'state' as never },
      { $set: { state, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
  }

  public async saveInquiries(records: unknown[]): Promise<void> {
    const db = this.getDb();
    const col = db.collection('inquiries');
    await col.deleteMany({});
    if (records.length > 0) {
      const docs = records.map((r, idx) => {
        const obj = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
        const id = String(obj.referenceId || `inq-${idx}`);
        return { ...obj, _id: id };
      });
      await col.insertMany(docs as never[]);
    }
  }

  public async saveCareers(records: unknown[]): Promise<void> {
    const db = this.getDb();
    const col = db.collection('careers');
    await col.deleteMany({});
    if (records.length > 0) {
      const docs = records.map((r, idx) => {
        const obj = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
        const id = String(obj.referenceId || `car-${idx}`);
        return { ...obj, _id: id };
      });
      await col.insertMany(docs as never[]);
    }
  }

  public async saveSocialLinks(links: unknown[]): Promise<void> {
    const db = this.getDb();
    await db.collection('settings').updateOne(
      { _id: 'social_links' as never },
      { $set: { value: links, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
  }

  public async saveProjectRequest(record: Record<string, unknown>): Promise<void> {
    const db = this.getDb();
    const ref = String(record.referenceId || '');
    if (!ref) return;
    await db.collection('project_requests').updateOne(
      { _id: ref as never },
      { $set: { ...record, _id: ref } },
      { upsert: true },
    );
  }

  public async saveRequestsIndex(entries: unknown[]): Promise<void> {
    const db = this.getDb();
    await db.collection('settings').updateOne(
      { _id: 'requests_index' as never },
      { $set: { value: entries, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
  }

  public async saveCrewOps(snapshot: CrewOpsSnapshot): Promise<void> {
    const db = this.getDb();
    await db.collection('crew_ops').updateOne(
      { _id: 'state' as never },
      { $set: { snapshot, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
  }
}
