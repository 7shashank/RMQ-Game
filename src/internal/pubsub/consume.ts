import amqp from "amqplib";
import type { Channel } from "amqplib";
import { ExchangePerilDLQ } from "../routing/routing.js";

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

export enum SimpleQueueType {
  Durable,
  Transient,
}
