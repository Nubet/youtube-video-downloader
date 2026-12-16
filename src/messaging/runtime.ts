import { z } from "zod";
import { job, request } from "../domain/downloads";
import { mediaUrl, metadata } from "../domain/video";
import { context } from "./page";
export const commands = {
  page: [z.null(), context],
  playlist: [mediaUrl, z.string()],
  inspect: [z.literal(true).nullable(), metadata],
  start: [request.extend({ movie: metadata }), job],
  status: [z.null(), job.array()],
  cancel: [z.uuid(), z.null()],
  show: [z.uuid(), z.null()],
  pick: [request, job],
  chunk: [
    z.object({ jobId: z.uuid(), offset: z.int().nonnegative() }),
    z.object({ size: z.int(), data: z.instanceof(ArrayBuffer) }),
  ],
  written: [z.object({ jobId: z.uuid(), error: z.string().optional() }), z.null()],
} as const;
export type Command = keyof typeof commands;
type Input<K extends Command> = z.output<(typeof commands)[K][0]>;
function parse<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  return schema.parse(raw);
}
export function decode<K extends Command>(raw: unknown, key: K): Input<K> | undefined;
export function decode(raw: unknown, key: Command) {
  const message = z.object({ key: z.literal(key), value: commands[key][0] }).safeParse(raw);
  return message.success ? message.data.value : undefined;
}
export function send<K extends Command>(
  key: K,
  value: Input<K>,
  tabId?: number,
): Promise<z.output<(typeof commands)[K][1]>>;
export async function send(key: Command, value: unknown, tabId?: number) {
  const raw: unknown = await (tabId === undefined
    ? browser.runtime.sendMessage({ key, value })
    : browser.tabs.sendMessage(tabId, { key, value }));
  return parse(commands[key][1], raw);
}
