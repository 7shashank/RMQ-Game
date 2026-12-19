import amqp from "amqplib";
import type { ConfirmChannel } from "amqplib";
import {
  clientWelcome,
  printClientHelp,
  getInput,
  commandStatus,
  printQuit,
} from "../internal/gamelogic/gamelogic.js";
import { GameState } from "../internal/gamelogic/gamestate.js";
import { commandSpawn } from "../internal/gamelogic/spawn.js";
import { commandMove } from "../internal/gamelogic/move.js";
import {
  ExchangePerilDirect,
  PauseKey,
  ExchangePerilTopic,
  ArmyMovesPrefix,
  WarRecognitionsPrefix,
  GameLogSlug,
} from "../internal/routing/routing.js";
import { declareAndBind, SimpleQueueType } from "../internal/pubsub/consume.js";
import { subscribeJSON } from "../internal/pubsub/subscribe.js";
import publishJSON, { publishMsgPack } from "../internal/pubsub/publish.js";
import { handlerPause, handlerMove, handlerWar } from "./handler.js";
import type { GameLog } from "../internal/gamelogic/logs.js";

async function main() {
  console.log("Starting Peril client...");
  const R_MQ_CONN_STR = "amqp://guest:guest@localhost:5672/";
  const conn = await amqp.connect(R_MQ_CONN_STR);

  const userName = await clientWelcome();

  // await declareAndBind(
  //   conn,
  //   ExchangePerilDirect,
  //   `${PauseKey}.${userName}`,
  //   PauseKey,
  //   SimpleQueueType.Transient
  // );

  const gameState = new GameState(userName);
  const channel = await conn.createConfirmChannel();

  await subscribeJSON(
    conn,
    ExchangePerilDirect,
    `${PauseKey}.${userName}`,
    PauseKey,
    SimpleQueueType.Transient,
    handlerPause(gameState)
  );

  await subscribeJSON(
    conn,
    ExchangePerilTopic,
    `${ArmyMovesPrefix}.${userName}`,
    `${ArmyMovesPrefix}.*`,
    SimpleQueueType.Transient,
    handlerMove(gameState, channel)
  );

  await subscribeJSON(
    conn,
    ExchangePerilTopic,
    `${WarRecognitionsPrefix}`,
    `${WarRecognitionsPrefix}.*`,
    SimpleQueueType.Durable,
    handlerWar(gameState, channel)
  );

  printClientHelp();

  let isQuit = false;
  while (!isQuit) {
    const words = await getInput();
    if (!words.length) continue;
    switch (words[0]) {
      case "spawn":
        try {
          commandSpawn(gameState, words);
        } catch (error) {
          console.log(`Error in commandSpawn:`, error);
        }
        break;
      case "move":
        try {
          const move = commandMove(gameState, words);
          await publishJSON(
            channel,
            ExchangePerilTopic,
            `${ArmyMovesPrefix}.${userName}`,
            move
          );
          console.log("Move Published successfully...");
        } catch (error) {
          console.log(`Error in commandMove:`, error);
        }
        break;
      case "status":
        try {
          commandStatus(gameState);
        } catch (error) {
          console.log(`Error in commandStatus:`, error);
        }
        break;
      case "help":
        printClientHelp();
        break;
      case "spam":
        console.log("Spamming not allowed yet!");
        break;
      case "quit":
        isQuit = true;
        printQuit();
        break;
      default:
        console.log(`Don't understand the command`);
    }
  }
}

export async function publishGameLog(
  channel: ConfirmChannel,
  username: string,
  message: string
) {
  const gameLog: GameLog = {
    username,
    message,
    currentTime: new Date(),
  };
  await publishMsgPack(
    channel,
    ExchangePerilTopic,
    `${GameLogSlug}.${username}`,
    gameLog
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
