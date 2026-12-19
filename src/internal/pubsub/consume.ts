import amqp from "amqplib";
import type { Channel } from "amqplib";
import { ExchangePerilDLQ } from "../routing/routing.js";
import { decode } from "@msgpack/msgpack";
import type { GameLog } from "../gamelogic/logs.js";
import { writeLog } from "../gamelogic/logs.js";

export async function declareAndBind(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType
): Promise<[Channel, amqp.Replies.AssertQueue]> {
  const channel = await conn.createChannel();
  const created_queue = await channel.assertQueue(
    queueName, //"pause_queue",army_moves,...
    {
      durable: queueType === SimpleQueueType.Durable,
      autoDelete: queueType === SimpleQueueType.Transient,
      exclusive: queueType === SimpleQueueType.Transient,
      deadLetterExchange: ExchangePerilDLQ,
    }
  );

  await channel.bindQueue(
    created_queue.queue,
    exchange, //ExchangePerilDirect
    key //""
  );

  return [channel, created_queue];
}

export async function subscribeMsgPack<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType
  // handler: (data: T) => Promise<AckType> | AckType
): Promise<void> {
  const [channel, queue] = await declareAndBind(
    conn,
    exchange,
    queueName,
    key,
    queueType
  );

  channel.consume(queue.queue, async (message: amqp.ConsumeMessage | null) => {
    if (message === null) return;
    const data = decode(message.content) as GameLog;
    await writeLog(data);
    console.log(">");
  });
}

export enum SimpleQueueType {
  Durable,
  Transient,
}
