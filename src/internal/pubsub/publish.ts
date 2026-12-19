import type { ConfirmChannel } from "amqplib";
import { encode } from "@msgpack/msgpack";

export async function publishMsgPack<T>(
  ch: ConfirmChannel,
  exchange: string,
  routingKey: string,
  value: T
): Promise<void> {
  const encValue = encode(value);
  const content = Buffer.from(
    encValue.buffer,
    encValue.byteOffset,
    encValue.byteLength
  );

  ch.publish(exchange, routingKey, content, {
    contentType: "application/x-msgpack",
  });

  return;
}

async function publishJSON<T>(
  ch: ConfirmChannel,
  exchange: string,
  routingKey: string,
  value: T
): Promise<void> {
  const content = Buffer.from(JSON.stringify(value));

  ch.publish(exchange, routingKey, content, {
    contentType: "application/json",
  });

  return;
}

export default publishJSON;
