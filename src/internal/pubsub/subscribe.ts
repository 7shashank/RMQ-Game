import { declareAndBind, SimpleQueueType } from "./consume.js";
import amqp from "amqplib";

export async function subscribeJSON<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType,
  handler: (data: T) => void
): Promise<void> {
  const [channel, queue] = await declareAndBind(
    conn,
    exchange,
    queueName,
    key,
    queueType
  );

  channel.consume(queue.queue, (message: amqp.ConsumeMessage | null) => {
    if (message === null) return;
    // console.log(Buffer.from(message.content).toString("utf-8"));
    handler(JSON.parse(Buffer.from(message.content).toString("utf-8")));
    channel.ack(message);
  });
}
