import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createEmptyData } from "../../data/empty.js";
import { MemoryStore } from "./memoryStore.js";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultFilePath = path.resolve(moduleDirectory, "../../../data/finance360.json");

export class JsonFileStore extends MemoryStore {
  constructor(filePath = process.env.FINANCE_DATA_FILE || defaultFilePath) {
    super(readSnapshot(filePath));
    this.filePath = filePath;
  }

  async persist() {
    await fs.promises.mkdir(path.dirname(this.filePath), { recursive: true });
    const snapshot = { users: [...this.users.values()], workspaces: [...this.workspaces.values()] };
    await fs.promises.writeFile(this.filePath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  }
}

function readSnapshot(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return createEmptyData();
  }
}
