import amqp from "amqplib";
import process from "node:process";
import publishJSON from "../internal/pubsub/publish.js";
import {
  GameLogSlug,
  ExchangePerilDirect,
  ExchangePerilTopic,
  PauseKey,
} from "../internal/routing/routing.js";
import { printServerHelp, getInput } from "../internal/gamelogic/gamelogic.js";
// import type { PlayingState } from "../internal/gamelogic/gamestate.js";
import { subscribeMsgPack } from "../internal/pubsub/consume.js";
import { SimpleQueueType } from "../internal/pubsub/consume.js";

async function main() {
  console.log("Starting Peril server...");
  const R_MQ_CONN_STR = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(R_MQ_CONN_STR);
  console.log("Connected to RMQ...");

  const channel = await conn.createConfirmChannel();
  printServerHelp();

  // const gameLogsQ = await channel.assertQueue(GameLogSlug, {
  //   durable: true,
  // });

  // channel.bindQueue(gameLogsQ.queue, ExchangePerilTopic, `${GameLogSlug}.*`);

  await subscribeMsgPack(
    conn,
    ExchangePerilTopic,
    `${GameLogSlug}`,
    `${GameLogSlug}.*`,
    SimpleQueueType.Durable
    // handlerPause(gameState)
  );

  let isQuit = false;
  while (!isQuit) {
    const words = await getInput();
    if (!words.length) continue;
    switch (words[0]) {
      case "pause":
        // const gameState: PlayingState = { isPaused: true };
        await publishJSON(channel, ExchangePerilDirect, PauseKey, {
          isPaused: true,
        });
        break;
      case "resume":
        // const gameState: PlayingState = { isPaused: false };
        await publishJSON(channel, ExchangePerilDirect, PauseKey, {
          isPaused: false,
        });
        break;
      case "quit":
        isQuit = true;
        console.log("Exiting...");
        break;
      default:
        console.log(`Don't understand the command`);
    }
  }

  //************* this block is setup to handle disconnection from amqp conn when the node process is stopped usin ctrl+c.
  // the below line is needed to enable the node process to start listening to user inputs from the terminal.
  process.stdin.resume();
  // SIGINT - event is emitted when the user ends the node process using ctrl+c.
  process.on("SIGINT", async () => {
    console.log("Shutting down Peril");
    await conn.close();
  });
  // *************
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
