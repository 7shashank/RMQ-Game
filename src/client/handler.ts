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

export function handlerWar(gs: GameState): (rw: RecognitionOfWar) => AckType {
  return (rw: RecognitionOfWar) => {
    const outcome = handleWar(gs, rw);
    let ackType;
    switch (outcome.result) {
      case WarOutcome.NotInvolved:
        ackType = AckType.NackRequeue;
        break;
      case WarOutcome.NoUnits:
        ackType = AckType.NackDiscard;
        break;
      case WarOutcome.OpponentWon || WarOutcome.Draw || WarOutcome.YouWon:
        ackType = AckType.Ack;
        break;
      default:
        console.log(`Error in handlerWar: outcome.result is not recognized`);
        ackType = AckType.NackDiscard;
        break;
    }
    process.stdout.write("> ");
    return ackType;
  };
}
