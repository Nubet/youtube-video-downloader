export type Bytes = Uint8Array;
export function varint(value: number | string) {
  let bits = BigInt.asUintN(64, BigInt(value));
  const bytes = [];
  do {
    bytes.push(Number(bits & 127n) | (bits > 127n ? 128 : 0));
    bits >>= 7n;
  } while (bits);
  return bytes;
}
export function encode(...pairs: [number, Bytes | string | number | undefined][]) {
  const result: number[] = [];
  for (const [field, value] of pairs) {
    if (value === undefined || value === 0 || value === "") continue;
    if (typeof value === "number") {
      result.push(...varint(field * 8), ...varint(value));
      continue;
    }
    const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
    result.push(...varint(field * 8 + 2), ...varint(bytes.length));
    for (const byte of bytes) result.push(byte);
  }
  return Uint8Array.from(result);
}
export class Reader {
  offset = 0;
  constructor(readonly data: Bytes) {}
  get remaining() {
    return this.data.length - this.offset;
  }
  take(size: number) {
    if (size < 0 || size > this.remaining) throw Error("Niepełna ramka");
    const start = this.offset;
    this.offset += size;
    return this.data.subarray(start, this.offset);
  }
  byte() {
    const value = this.data[this.offset++];
    if (value === undefined) throw Error("Brak bajtu");
    return value;
  }
  integer() {
    let result = 0;
    for (let shift = 0; shift < 70; shift += 7) {
      const byte = this.byte();
      result += (byte & 127) * 2 ** shift;
      if (byte < 128) return result;
    }
    throw Error("Błędny varint");
  }
  ump() {
    const first = this.byte();
    const count = first < 128 ? 0 : first < 192 ? 1 : first < 224 ? 2 : first < 240 ? 3 : 4;
    const scale = count === 4 ? 1 : 2 ** (7 - count);
    let value = first % scale;
    for (let index = 0; index < count; index++) value += this.byte() * scale * 256 ** index;
    return value;
  }
}
export function fields(data: Bytes = new Uint8Array()) {
  const reader = new Reader(data);
  const values = new Map<number, (Bytes | number)[]>();
  while (reader.remaining) {
    const tag = reader.integer(),
      wire = tag % 8,
      key = Math.floor(tag / 8);
    if (!key || ![0, 1, 2, 5].includes(wire)) throw Error("Błędne pole protobuf");
    const value =
      wire === 0
        ? reader.integer()
        : reader.take(wire === 2 ? reader.integer() : wire === 1 ? 8 : 4);
    const list = values.get(key) ?? [];
    list.push(value);
    values.set(key, list);
  }
  const blocks = (key: number) =>
    (values.get(key) ?? []).filter((value) => value instanceof Uint8Array);
  const bytes = (key: number) => blocks(key).at(-1);
  function num(key: number, fallback = 0) {
    const value = values.get(key)?.at(-1);
    return typeof value === "number" ? value : fallback;
  }
  function packed(key: number) {
    const result: number[] = [];
    for (const value of values.get(key) ?? []) {
      if (typeof value === "number") result.push(value);
      else {
        const reader = new Reader(value);
        while (reader.remaining) result.push(reader.integer());
      }
    }
    return result;
  }
  return {
    num,
    bytes,
    blocks,
    packed,
    text: (key: number) => new TextDecoder().decode(bytes(key)),
  };
}
export function* parts(data: Bytes) {
  const reader = new Reader(data);
  while (reader.remaining) {
    const type = reader.ump();
    yield { type, data: reader.take(reader.ump()) };
  }
}
