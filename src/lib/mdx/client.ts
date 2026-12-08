import type { MdxHeader } from "./parser";

export interface ImportResult {
  meta: MdxHeader;
  headwords: string[];
  offsets: number[] | Uint32Array;
  entryCount: number;
}

export interface LookupResult {
  headword: string;
  definition: string;
  stylesheet: string;
}

export interface Suggestion {
  dictId: string;
  word: string;
}

interface Pending {
  resolve: (value: any) => void;
  reject: (reason?: unknown) => void;
  onProgress?: (done: number, total: number) => void;
}

class MdxClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();

  private ensure() {
    if (this.worker) return this.worker;
    this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (event) => {
      const msg = event.data;
      const pending = this.pending.get(msg.id);
      if (!pending) return;
      if (msg.progress) {
        pending.onProgress?.(msg.progress.done, msg.progress.total);
        return;
      }
      this.pending.delete(msg.id);
      if (msg.error) pending.reject(new Error(msg.error));
      else pending.resolve(msg.result);
    };
    this.worker.onerror = (err) => {
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    };
    return this.worker;
  }

  private request<T>(
    payload: Record<string, unknown>,
    transfer: Transferable[] = [],
    onProgress?: (done: number, total: number) => void,
  ): Promise<T> {
    const worker = this.ensure();
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject, onProgress });
      worker.postMessage({ id, ...payload }, transfer);
    });
  }

  importDictionary(
    dictId: string,
    buffer: ArrayBuffer,
    onProgress?: (done: number, total: number) => void,
  ) {
    return this.request<ImportResult>(
      { op: "import", dictId, buffer },
      [buffer],
      onProgress,
    );
  }

  load(
    dictId: string,
    buffer: ArrayBuffer,
    headwords: string[],
    offsets: number[] | Uint32Array,
  ) {
    return this.request<{ ok: true }>({ op: "load", dictId, buffer, headwords, offsets });
  }

  unload(dictId: string) {
    return this.request<{ ok: true }>({ op: "unload", dictId });
  }

  lookup(dictId: string, word: string) {
    return this.request<LookupResult | null>({ op: "lookup", dictId, word });
  }

  suggest(query: string, limit = 12, dictIds?: string[]) {
    return this.request<Suggestion[]>({ op: "suggest", query, limit, dictIds });
  }

  search(
    query: string,
    limit = 40,
    dictIds?: string[],
    mode: "prefix" | "contains" | "fuzzy" = "prefix",
  ) {
    return this.request<Suggestion[]>({ op: "search", query, limit, dictIds, mode });
  }
}

export const mdx = new MdxClient();
