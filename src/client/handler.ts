import { handlePause } from "../internal/gamelogic/pause.js";
import { handleMove } from "../internal/gamelogic/move.js";
import type {
  PlayingState,
  GameState,
} from "../internal/gamelogic/gamestate.js";
import type {
  ArmyMove,
  RecognitionOfWar,
} from "../internal/gamelogic/gamedata.js";
import { AckType } from "../internal/pubsub/subscribe.js";
import { MoveOutcome } from "../internal/gamelogic/move.js";
import type { ConfirmChannel } from "amqplib";
import publishJSON from "../internal/pubsub/publish.js";
import {
  ExchangePerilTopic,
  WarRecognitionsPrefix,
} from "../internal/routing/routing.js";
import { handleWar, WarOutcome } from "../internal/gamelogic/war.js";
import { publishGameLog } from "./index.js";

export function handlerPause(gs: GameState): (ps: PlayingState) => AckType {
  return (ps: PlayingState) => {
    handlePause(gs, ps);
    console.log("> ");
    return AckType.Ack;
  };
}

export function handlerMove(
  gs: GameState,
  channel: ConfirmChannel
): (move: ArmyMove) => Promise<AckType> | AckType {
  return async (move: ArmyMove) => {
    const moveOutcome = handleMove(gs, move);
    console.log("> ");
    if (moveOutcome === MoveOutcome.MakeWar) {
      const rw: RecognitionOfWar = {
        attacker: move.player,
        defender: gs.getPlayerSnap(),
      };

      try {
        await publishJSON(
          channel,
          ExchangePerilTopic,
          `${WarRecognitionsPrefix}.${gs.getUsername()}`,
          rw
        );
      } catch (e) {
        return AckType.NackRequeue;
      }

      return AckType.Ack;
    }
    // return moveOutcome === MoveOutcome.Safe ||
    //   moveOutcome === MoveOutcome.MakeWar
    //   ? AckType.Ack
    //   : AckType.NackDiscard;
    return moveOutcome === MoveOutcome.Safe ? AckType.Ack : AckType.NackDiscard;
  };
}

export function handlerWar(
  gs: GameState,
  channel: ConfirmChannel
): (rw: RecognitionOfWar) => Promise<AckType> | AckType {
  return async (rw: RecognitionOfWar) => {
    const outcome = handleWar(gs, rw);
    let ackType;
    switch (outcome.result) {
      case WarOutcome.NotInvolved:
        ackType = AckType.NackRequeue;
        break;
      case WarOutcome.NoUnits:
        ackType = AckType.NackDiscard;
        break;
      case WarOutcome.OpponentWon:
        ackType = AckType.Ack;
        try {
          await publishGameLog(
            channel,
            gs.getUsername(),
            `${outcome.winner} won a war against ${outcome.loser}`
          );
        } catch (e) {
          console.log("Fat Gaya reeee.....", e);
          return AckType.NackRequeue;
        }
        break;
      case WarOutcome.YouWon:
        ackType = AckType.Ack;
        try {
          await publishGameLog(
            channel,
            gs.getUsername(),
            `${outcome.winner} won a war against ${outcome.loser}`
          );
        } catch (e) {
          console.log("Fat Gaya reeee.....", e);
          return AckType.NackRequeue;
        }
        break;
      case WarOutcome.Draw:
        ackType = AckType.Ack;
        try {
          await publishGameLog(
            channel,
            gs.getUsername(),
            `A war between ${outcome.attacker} and ${outcome.defender} resulted in a draw`
          );
        } catch (e) {
          console.log("Fat Gaya reeee.....", e);
          return AckType.NackRequeue;
        }
        break;
      default:
        console.log(`Error in handlerWar: outcome.result is not recognized`);
        // outcome.result;
        ackType = AckType.NackDiscard;
        break;
    }
    console.log("**************** outcome.result: ", outcome.result);
    process.stdout.write("> ");
    return ackType;
  };
}
