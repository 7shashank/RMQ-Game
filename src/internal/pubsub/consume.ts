import amqp from "amqplib";
import type { Channel } from "amqplib";

export async function declareAndBind(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType
): Promise<[Channel, amqp.Replies.AssertQueue]> {
  const channel = await conn.createChannel();
  const pause_queue = await channel.assertQueue(
    queueName, //"pause_queue"
    {
      durable: queueType === SimpleQueueType.Durable,
      autoDelete: queueType === SimpleQueueType.Transient,
      exclusive: queueType === SimpleQueueType.Transient,
    }
  );

  await channel.bindQueue(
    pause_queue.queue,
    exchange, //ExchangePerilDirect
    key //""
  );

  return [channel, pause_queue];
}

export enum SimpleQueueType {
  Durable,
  Transient,
}
