export function handlerMove(gs) {
  return (move) => {
    handleMove(gs, move);
    console.log("> ");
  };
}

await subscribeJSON(
  conn,
  ExchangePerilTopic,
  `${ArmyMovesPrefix}.${userName}`,
  `${ArmyMovesPrefix}.*`,
  SimpleQueueType.Transient,
  handlerMove(gameState)
  /** ^ this calls the above function.
   * so this is essentially like passing:
   *  (move) => {
   *    handleMove(gs, move);
   *    console.log("> ");
   *  };
   * as the parameter. With `gs` set to `gameState`.
   */
);

// *** within subscribeJSON ***
handler(JSON.parse(Buffer.from(message.content).toString("utf-8")));
/**
 * handler = (move) => {
 *    handleMove(gs, move);
 *    console.log("> ");
 *  };
 * with `move` equal to the `JSON.parse(....)` value
 */
