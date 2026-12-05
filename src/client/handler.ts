import { handlePause } from "../internal/gamelogic/pause.js";
import type {
  PlayingState,
  GameState,
} from "../internal/gamelogic/gamestate.js";

export function handlerPause(gs: GameState): (ps: PlayingState) => void {
  return (ps: PlayingState) => {
    handlePause(gs, ps);
    console.log("> ");
  };
}
