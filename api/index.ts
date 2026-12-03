import type { Request, Response } from 'express';

export default async function handler(req: Request, res: Response) {
  try {
    // @ts-expect-error generated at build time by esbuild
    const { getApp } = await import('./_server.mjs');
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[API Handler Error]', err);
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
