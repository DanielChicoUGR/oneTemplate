import fs from 'fs-extra';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');
const FILE_PATH = path.join(DATA_DIR, 'credits.json');

type CreditsMap = Record<string, number>;

async function read(): Promise<CreditsMap> {
	await fs.ensureDir(DATA_DIR);
	if (!(await fs.pathExists(FILE_PATH))) return {};
	try {
		const data = await fs.readJSON(FILE_PATH);
		return (data ?? {}) as CreditsMap;
	} catch {
		return {};
	}
}

async function write(map: CreditsMap): Promise<void> {
	await fs.ensureDir(DATA_DIR);
	await fs.writeJSON(FILE_PATH, map, { spaces: 2 });
}

export async function getCredits(userId: string): Promise<number> {
	const map = await read();
	return map[userId] ?? 0;
}

export async function addCredits(userId: string, amount: number): Promise<number> {
	const map = await read();
	const next = (map[userId] ?? 0) + Math.max(0, amount);
	map[userId] = next;
	await write(map);
	return next;
}

export async function consumeCredit(userId: string): Promise<number> {
	const map = await read();
	const current = map[userId] ?? 0;
	if (current <= 0) throw new Error('Not enough credits');
	const next = current - 1;
	map[userId] = next;
	await write(map);
	return next;
}

