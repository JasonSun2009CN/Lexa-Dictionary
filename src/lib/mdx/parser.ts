import { inflate } from "pako";
import { lzo1xDecompress } from "lzo1x";
import { ripemd128 } from "./ripemd128";

export interface MdxHeader {
  title?: string;
  description?: string;
  encoding?: string;
  generatedBy?: string;
  encrypted?: number;
  keyCaseSensitive?: boolean;
  stripKey?: boolean;
  stylesheet?: string;
}

export interface MdxIndex {
  meta: MdxHeader;
  headwords: string[];
  offsets: number[] | Uint32Array;
  entryCount: number;
}

interface KeyBlockInfo {
  firstKey: string;
  lastKey: string;
  compSize: number;
  compAccumulator: number;
  decompSize: number;
  decompAccumulator: number;
  entries: number;
  entriesAccumulator: number;
}

interface RecordBlockInfo {
  compSize: number;
  compAccumulator: number;
  decompSize: number;
  decompAccumulator: number;
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function parseAttributes(xml: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_][\w.:-]*)\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) attrs[m[1]] = decodeHtmlEntities(m[2]);
  return attrs;
}

function decoderFor(encodingRaw: string | undefined) {
  const enc = (encodingRaw || "UTF-8").toUpperCase().replace(/_/g, "-");
  if (enc === "GBK" || enc === "GB2312" || enc === "GB18030") return new TextDecoder("gb18030");
  if (enc === "BIG5") return new TextDecoder("big5");
  if (enc === "UTF-16" || enc === "UTF16" || enc === "UTF-16LE") return new TextDecoder("utf-16le");
  return new TextDecoder("utf-8");
}

/** Strip characters exactly like MDict / Eudic do when indexing keys. */
export function normalizeKey(key: string, caseSensitive: boolean) {
  const stripped = key.replace(/[()., '/\\@_-]/g, "");
  return caseSensitive ? stripped : stripped.toLowerCase();
}

function mdxDecrypt(block: Uint8Array): Uint8Array {
  if (block.length < 8) return block;
  const seed = new Uint8Array(8);
  seed.set(block.subarray(4, 8), 0);
  seed.set([0x95, 0x36, 0x00, 0x00], 4);
  const key = ripemd128(seed);

  const out = new Uint8Array(block.length);
  out.set(block.subarray(0, 8), 0);
  let previous = 0x36;
  for (let i = 8; i < block.length; i++) {
    const b = block[i];
    // The rolling XOR index is relative to the encrypted payload (bytes
    // after the 8-byte compression header), not the whole block.
    const j = i - 8;
    let t = ((b >> 4) | (b << 4)) & 0xff;
    t = t ^ previous ^ (j & 0xff) ^ key[j % key.length];
    previous = b;
    out[i] = t;
  }
  return out;
}

export class MdxParser {
  private bytes: Uint8Array;
  private view: DataView;
  private header: MdxHeader = {};
  private version = 2;
  private numWidth = 8;
  private encrypt = 0;
  private decoder = new TextDecoder("utf-8");
  private keyBlockInfos: KeyBlockInfo[] = [];
  private keyDataStart = 0;
  private keyDataEnd = 0;
  private recordBlockInfos: RecordBlockInfo[] = [];
  private recordDataStart = 0;
  private totalDecompressedSize = 0;
  private entriesCount = 0;
  private recordBlockCache = new Map<number, Uint8Array>();

  constructor(buffer: ArrayBuffer) {
    this.bytes = new Uint8Array(buffer);
    this.view = new DataView(buffer);
    this.readHeader();
    this.readKeyHeader();
    this.readRecordHeader();
    this.readRecordInfo();
  }

  private u32(offset: number) {
    return this.view.getUint32(offset, false);
  }

  private u64(offset: number) {
    return Number(this.view.getBigUint64(offset, false));
  }

  private num(offset: number) {
    return this.numWidth === 8 ? this.u64(offset) : this.u32(offset);
  }

  private readHeader() {
    const headerSize = this.u32(0);
    const headerBytes = this.bytes.subarray(4, 4 + headerSize);
    const text = new TextDecoder("utf-16le")
      .decode(headerBytes)
      .replace(/\u0000+$/g, "")
      .replace(/^\uFEFF/, "");

    const attrs = parseAttributes(text);
    this.header = {
      title: attrs.Title || attrs.title || undefined,
      description: attrs.Description || undefined,
      encoding: attrs.Encoding || "UTF-8",
      generatedBy: attrs.GeneratedByEngineVersion || attrs.RequiredEngineVersion || "1.2",
      encrypted: attrs.Encrypted ? Number(attrs.Encrypted) : 0,
      keyCaseSensitive: attrs.KeyCaseSensitive === "Yes",
      stripKey: attrs.StripKey === "Yes",
      stylesheet: attrs.StyleSheet || undefined,
    };

    this.version = parseFloat(this.header.generatedBy || "1.2") || 1.2;
    this.numWidth = this.version >= 2 ? 8 : 4;
    this.encrypt = this.header.encrypted || 0;
    this.decoder = decoderFor(this.header.encoding);
    this.keyDataStart = 4 + headerSize + 4;
  }

  private readKeyHeader() {
    let offset = this.keyDataStart;
    const count = this.numWidth === 8 ? 5 : 4;
    const head: number[] = [];
    for (let i = 0; i < count; i++) {
      head.push(this.num(offset));
      offset += this.numWidth;
    }
    const keyBlocksNum = head[0];
    this.entriesCount = head[1];
    if (this.version >= 2) {
      // [2] key block info decompressed size
      var keyInfoCompSize = head[3];
      var keyBlocksTotalSize = head[4];
      offset += 4; // adler32
    } else {
      var keyInfoCompSize = head[2];
      var keyBlocksTotalSize = head[3];
    }

    const infoStart = offset;
    let infoRaw = this.bytes.subarray(infoStart, infoStart + keyInfoCompSize);
    if (this.encrypt & 2) infoRaw = mdxDecrypt(infoRaw);

    if (this.version >= 2) {
      const compType = this.u32At(infoRaw, 0);
      if (compType === 2) infoRaw = inflate(infoRaw.subarray(8));
      else if (compType === 1) infoRaw = lzo1xDecompress(infoRaw.subarray(8));
      else if (compType === 0) infoRaw = infoRaw.subarray(8);
    }

    this.keyBlockInfos = this.parseKeyBlockInfo(infoRaw, keyBlocksNum);
    this.keyDataStart = infoStart + keyInfoCompSize;
    this.keyDataEnd = this.keyDataStart + keyBlocksTotalSize;
  }

  private u32At(bytes: Uint8Array, offset: number) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
  }

  private parseKeyBlockInfo(raw: Uint8Array, blockCount: number): KeyBlockInfo[] {
    const result: KeyBlockInfo[] = [];
    const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    let p = 0;
    let compAccu = 0;
    let decompAccu = 0;
    let entriesAccu = 0;
    const numWidth = this.numWidth;
    const sizeWidth = this.version >= 2 ? 2 : 1;
    const term = this.version >= 2 ? 1 : 0;
    const utf16 = this.header.encoding?.toUpperCase().includes("UTF-16");

    const readNum = (width: number) =>
      width === 8 ? Number(view.getBigUint64(p, false)) : view.getUint32(p, false);
    const readSize = () => (sizeWidth === 2 ? view.getUint16(p, false) : view.getUint8(p));

    const readText = (size: number) => {
      const byteLen = utf16 ? (size + term) * 2 : size + term;
      const chunk = raw.subarray(p, p + byteLen);
      p += byteLen;
      const textLen = utf16 ? chunk.length - term * 2 : chunk.length - term;
      return this.decoder.decode(chunk.subarray(0, textLen)).replace(/\u0000+$/g, "");
    };

    for (let i = 0; i < blockCount; i++) {
      const entries = readNum(numWidth);
      p += numWidth;
      const firstKeySize = readSize();
      p += sizeWidth;
      const firstKey = readText(firstKeySize);
      const lastKeySize = readSize();
      p += sizeWidth;
      const lastKey = readText(lastKeySize);
      const compSize = readNum(numWidth);
      p += numWidth;
      const decompSize = readNum(numWidth);
      p += numWidth;

      result.push({
        firstKey,
        lastKey,
        compSize,
        compAccumulator: compAccu,
        decompSize,
        decompAccumulator: decompAccu,
        entries,
        entriesAccumulator: entriesAccu,
      });
      compAccu += compSize;
      decompAccu += decompSize;
      entriesAccu += entries;
    }
    return result;
  }

  private readRecordHeader() {
    let offset = this.keyDataEnd;
    const nums: number[] = [];
    for (let i = 0; i < 4; i++) {
      nums.push(this.num(offset));
      offset += this.numWidth;
    }
    this.recordDataStart = offset;
    const infoSize = nums[2];
    this.totalDecompressedSize = 0;
    let p = offset;
    let compAccu = 0;
    let decompAccu = 0;
    const infos: RecordBlockInfo[] = [];
    for (let i = 0; i < nums[0]; i++) {
      const compSize = this.num(p);
      p += this.numWidth;
      const decompSize = this.num(p);
      p += this.numWidth;
      infos.push({
        compSize,
        compAccumulator: compAccu,
        decompSize,
        decompAccumulator: decompAccu,
      });
      compAccu += compSize;
      decompAccu += decompSize;
    }
    this.recordBlockInfos = infos;
    this.totalDecompressedSize = decompAccu;
    this.recordDataStart = offset + infoSize;
  }

  private readRecordInfo() {
    // Parsed in readRecordHeader; kept for symmetry.
  }

  private decompressBlock(block: Uint8Array, decompSize: number, encryptRecords: boolean): Uint8Array {
    if (!block.length) return block;
    let data = block;
    if (encryptRecords) data = mdxDecrypt(data);
    const type = this.u32At(data, 0);
    const payload = data.subarray(8);
    if (type === 0) return payload;
    if (type === 1) {
      try {
        return lzo1xDecompress(payload);
      } catch {
        // Some writers prefix the LZO stream with a 2-byte size header.
        try {
          return lzo1xDecompress(payload.subarray(2), decompSize);
        } catch {
          return lzo1xDecompress(payload);
        }
      }
    }
    if (type === 2) return inflate(payload);
    return payload;
  }

  private getKeyBlock(index: number) {
    const info = this.keyBlockInfos[index];
    if (!info) return new Uint8Array();
    const start = this.keyDataStart + info.compAccumulator;
    const block = this.bytes.subarray(start, start + info.compSize);
    return this.decompressBlock(block, info.decompSize, !!(this.encrypt & 1));
  }

  /** Build the full headword + record-offset index (used once at import time). */
  buildIndex(onProgress?: (done: number, total: number) => void): MdxIndex {
    const headwords: string[] = [];
    const offsets: number[] = [];
    const utf16 = this.header.encoding?.toUpperCase().includes("UTF-16");
    const numWidth = this.numWidth;

    for (let b = 0; b < this.keyBlockInfos.length; b++) {
      const raw = this.getKeyBlock(b);
      const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
      let p = 0;
      const entryCount = this.keyBlockInfos[b].entries;
      for (let i = 0; i < entryCount; i++) {
        const offset =
          numWidth === 8 ? Number(view.getBigUint64(p, false)) : view.getUint32(p, false);
        p += numWidth;
        let end = p;
        if (utf16) {
          while (end + 1 < raw.length && !(raw[end] === 0 && raw[end + 1] === 0)) end += 2;
        } else {
          while (end < raw.length && raw[end] !== 0) end++;
        }
        let word = this.decoder
          .decode(raw.subarray(p, end))
          .replace(/^\uFEFF/, "")
          .trim();
        p = end + (utf16 ? 2 : 1);
        // A few dictionaries ship a BOM-only / empty key but keep the real
        // headword at the start of the record (e.g. Collins "zygote").
        if (!word) {
          const prefix = this.readDefinitionByOffset(offset, offset + 240);
          const recovered = prefix.match(/^([^\r\n<]{1,64})\r?\n/);
          if (recovered) word = recovered[1].trim();
        }
        headwords.push(word);
        offsets.push(offset);
      }
      onProgress?.(b + 1, this.keyBlockInfos.length);
    }

    return {
      meta: this.header,
      headwords,
      offsets,
      entryCount: headwords.length,
    };
  }

  getRecordOffset(word: string, keyToIndex?: Map<string, number>, headwords?: string[]) {
    if (keyToIndex && headwords) {
      const idx = keyToIndex.get(normalizeKey(word, !!this.header.keyCaseSensitive));
      if (idx === undefined) return undefined;
      return { index: idx, headword: headwords[idx] };
    }
    return undefined;
  }

  /** Decompress a record block once and keep a few around for repeat lookups. */
  private readRecordBlock(blockId: number) {
    const cached = this.recordBlockCache.get(blockId);
    if (cached) {
      this.recordBlockCache.delete(blockId);
      this.recordBlockCache.set(blockId, cached);
      return cached;
    }
    const info = this.recordBlockInfos[blockId];
    const start = this.recordDataStart + info.compAccumulator;
    const block = this.bytes.subarray(start, start + info.compSize);
    const data = this.decompressBlock(block, info.decompSize, !!(this.encrypt & 1));
    this.recordBlockCache.set(blockId, data);
    if (this.recordBlockCache.size > 8) {
      const oldest = this.recordBlockCache.keys().next().value;
      if (oldest !== undefined) this.recordBlockCache.delete(oldest);
    }
    return data;
  }

  /** Read a single definition by its global record offset. */
  readDefinitionByOffset(offset: number, nextOffset: number): string {
    if (nextOffset <= offset) return "";
    const startBlock = this.findRecordBlock(offset);
    if (startBlock < 0) return "";
    const endBlock = Math.max(startBlock, this.findRecordBlock(nextOffset - 1));
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (let b = startBlock; b <= endBlock; b++) {
      const info = this.recordBlockInfos[b];
      const data = this.readRecordBlock(b);
      const from = b === startBlock ? offset - info.decompAccumulator : 0;
      const to =
        b === endBlock
          ? Math.min(nextOffset - info.decompAccumulator, data.length)
          : data.length;
      if (to > from) {
        const chunk = data.subarray(from, to);
        chunks.push(chunk);
        total += chunk.length;
      }
    }
    if (chunks.length === 1) return this.decoder.decode(chunks[0]);
    // A record can straddle two record blocks. Join the bytes before decoding
    // so multi-byte UTF-8 characters at the seam stay intact.
    const merged = new Uint8Array(total);
    let p = 0;
    for (const chunk of chunks) {
      merged.set(chunk, p);
      p += chunk.length;
    }
    return this.decoder.decode(merged);
  }

  private findRecordBlock(offset: number) {
    let left = 0;
    let right = this.recordBlockInfos.length - 1;
    let ans = -1;
    while (left <= right) {
      const mid = (left + right) >> 1;
      if (this.recordBlockInfos[mid].decompAccumulator <= offset) {
        ans = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
    return ans;
  }

  getTotalDecompressedSize() {
    return this.totalDecompressedSize;
  }

  getEntryCount() {
    return this.entriesCount;
  }

  getHeader() {
    return this.header;
  }
}
