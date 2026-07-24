"use server";

import { getDb, syncFromSheet, resetClicks } from '@/lib/db';

export async function getDashboardData() {
  return await getDb();
}

export async function triggerSync() {
  const success = await syncFromSheet();
  const db = await getDb();
  return { success, db };
}

export async function triggerReset() {
  const db = await resetClicks();
  return { success: true, db };
}
