import { declareAndBind, SimpleQueueType } from "./consume.js";
import amqp from "amqplib";

export async function subscribeJSON<T>(
  conn: amqp.ChannelModel,
  exchange: string,
  queueName: string,
  key: string,
  queueType: SimpleQueueType,
  handler: (data: T) => Promise<AckType> | AckType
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
    // console.log(Buffer.from(message.content).toString("utf-8"));
    const ackType = await handler(
      JSON.parse(Buffer.from(message.content).toString("utf-8"))
    );
    switch (ackType) {
      case AckType.Ack:
        channel.ack(message);
        console.log("client acked the message");
        break;
      case AckType.NackDiscard:
        channel.nack(message, false, false);
        console.log("client nacked the message");
        break;
      case AckType.NackRequeue:
        channel.nack(message, false, true);
        console.log("client nacked the message & requeued");
        break;
    }
  });
}

export enum AckType {
  Ack,
  NackRequeue,
  NackDiscard,
}
