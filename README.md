# Boo Bucks

Monsters get hungry at midnight. You've got a snack cart and $20. Buy supplies, set your prices, feed the line, and earn enough to move from the Graveyard Gate to a shop of your own.

## How a night goes

1. **Plan.** The owl says how many customers will come, what the weather is and who's out. Decide what to make, how many, and what to charge. Flyers and a helper cost extra.
2. **Open.** Tap what the front customer wants. Some pay with a big bill, so count out the change. The clock stops while you count. The bar at the top fills up with what you've earned back, and turns green the moment the night makes a profit.
3. **Count up.** Money in, money out, what's left, and what the customers said: too expensive, sold out, waited too long, went to the rival.
4. **Shop.** Spend it on recipes and gear, borrow, move to a busier spot, or save it.

What's underneath: cost and price, profit against sales, waste, demand, rent that comes due on slow nights, paying a helper, competition, borrowing, and reinvesting. None of it is labeled on screen.

## Run it

- `npm start` serves it on http://127.0.0.1:4899. Opening `public/index.html` works too.
- `npm run check` runs both gates.
- Deploy: `npx -y wrangler@4 deploy`, then compare `sha256sum` of each file in `public/` with the live copy.

## How it's built

No build step, no image or audio files, no requests off the page.

- `public/core.js`: every rule and number, no DOM. Nights are seeded from the save, so a reload can't reroll the customers. A save is written before opening and after closing, so quitting mid-night replays the plan.
- `public/game.js`: Canvas 2D at 1600×900, sound, and HTML buttons.
- `public/cast.js`: the monsters, copied from the other games.
- What a customer will pay is `mostPay()`: the item's value, +2 for their favorite, ±2 for hot or cold weather, and a dollar of luck.
- Out of cash, Boo tops up the cash box (`rescue()`), and takes it back out of later profits. Nobody can get stuck.

## Tests

- `e2e/sim.mjs`: eight scripted owners play 200 games each. Careful owners always get the shop, in 14 to 32 nights. Underpricing, overpricing, giving it away and overstocking are slower or never get there. Checks the money adds up every night. Run it after changing any number; `--report` prints the table without the checks.
- `e2e/play.mjs`: plays from a new player to the shop through the real buttons, checks change-making (short, over, exact), reload, a broken save and deleting a player, then checks the layout and takes screenshots at desktop and iPad sizes into `shots/`.

## License

MIT
