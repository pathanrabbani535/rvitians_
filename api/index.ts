import type { Request, Response } from 'express';
import { getApp } from '../backend/server.ts';

export default async function handler(req: Request, res: Response) {
  const app = await getApp();
  return app(req, res);
}

