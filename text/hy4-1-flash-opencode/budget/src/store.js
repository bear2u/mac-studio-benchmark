import fs from 'node:fs/promises';
import path from 'node:path';

export function createStore(dataFile) {
  let tail = Promise.resolve();
  let seq = 0;

  async function readAll() {
    try {
      const raw = await fs.readFile(dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async function writeAll(items) {
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    const tmp = `${dataFile}.${process.pid}.${++seq}.tmp`;
    await fs.writeFile(tmp, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
    await fs.rename(tmp, dataFile);
  }

  function enqueue(work) {
    const result = tail.catch(() => {}).then(work);
    tail = result.catch(() => {});
    return result;
  }

  return {
    list: () => enqueue(readAll),
    get: (id) => enqueue(async () => (await readAll()).find((item) => item.id === id) ?? null),
    add: (item) => enqueue(async () => {
      const items = await readAll();
      items.push(item);
      await writeAll(items);
      return item;
    }),
    update: (id, item) => enqueue(async () => {
      const items = await readAll();
      const index = items.findIndex((existing) => existing.id === id);
      if (index === -1) return null;
      items[index] = item;
      await writeAll(items);
      return item;
    }),
    remove: (id) => enqueue(async () => {
      const items = await readAll();
      const index = items.findIndex((existing) => existing.id === id);
      if (index === -1) return false;
      items.splice(index, 1);
      await writeAll(items);
      return true;
    }),
  };
}
