import { handlePause } from "../internal/gamelogic/pause.js";
import { handleMove } from "../internal/gamelogic/move.js";
import type {
  PlayingState,
  GameState,
} from "../internal/gamelogic/gamestate.js";
import type { ArmyMove } from "../internal/gamelogic/gamedata.js";
import { AckType } from "../internal/pubsub/subscribe.js";
import { MoveOutcome } from "../internal/gamelogic/move.js";

export function handlerPause(gs: GameState): (ps: PlayingState) => AckType {
  return (ps: PlayingState) => {
    handlePause(gs, ps);
    console.log("> ");
    return AckType.Ack;
  };
}

export function handlerMove(gs: GameState): (move: ArmyMove) => AckType {
  return (move: ArmyMove) => {
    const moveOutcome = handleMove(gs, move);
    console.log("> ");
    return moveOutcome === MoveOutcome.Safe ||
      moveOutcome === MoveOutcome.MakeWar
      ? AckType.Ack
      : AckType.NackDiscard;
  };
}
