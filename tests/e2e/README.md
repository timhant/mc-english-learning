# End-to-end tests

These tests run the real addon inside a real Bedrock Dedicated Server. They use
the `@minecraft/server-gametest` module and simulated players.

Run them with:

```bash
npm run test:e2e
```

Environment variables:

| Variable | Default | Meaning |
|:--|:--|:--|
| `E2E_HOST` | `alienware` | SSH host of the test server |
| `E2E_DIR` | `/data/minecraft/gametest` | Test server directory |
| `E2E_TMUX` | `minecraftgt` | tmux socket and session name |
| `E2E_USER` | `tthant` | Linux user that runs BDS |
| `E2E_KEEP` | unset | Set to `1` to leave the server running |

The runner builds a test-only copy of the addon, deploys it, starts the test
server, runs each GameTest one at a time, and stops the server. It never touches
the Server5 world.

## One-time test server setup

Create a separate BDS directory. Do not use the Server5 directory. Example:

```bash
sudo mkdir -p /data/minecraft/gametest
sudo chown -R tthant:tthant /data/minecraft/gametest
cd /data/minecraft/gametest
ln -sf /data/minecraft/server5/bedrock_server bedrock_server
cp -a /data/minecraft/server5/config .
cp -a /data/minecraft/server5/definitions .
cp -a /data/minecraft/server5/data .
cp /data/minecraft/server5/server.properties .
cp /data/minecraft/server5/permissions.json .
cp /data/minecraft/server5/allowlist.json .
mkdir -p behavior_packs resource_packs worlds
```

Link the vanilla packs from Server5, but not the addon packs:

```bash
for d in /data/minecraft/server5/behavior_packs/*; do
  b=$(basename "$d")
  [ "$b" = "EnglishLearning_BP" ] && continue
  ln -s "$d" "behavior_packs/$b"
done
for d in /data/minecraft/server5/resource_packs/*; do
  b=$(basename "$d")
  [ "$b" = "EnglishLearning_RP" ] && continue
  ln -s "$d" "resource_packs/$b"
done
```

Edit `server.properties`:

```properties
server-name=GameTest
gamemode=creative
difficulty=peaceful
allow-cheats=true
online-mode=false
server-port=19150
server-portv6=19151
view-distance=8
level-name=GameTest
```

Start the server once to generate `worlds/GameTest`. Stop it. Then enable the
`gametest` experiment in `worlds/GameTest/level.dat`. The NBT key for Beta APIs
is `gametest`.

The experiment compound should look like this:

```text
experiments: {
  experiments_ever_used: 1b
  saved_with_toggled_experiments: 1b
  gametest: 1b
}
```

Also set `commandsEnabled` and `cheatsEnabled` to `1b`.

After the world is created and the experiment is enabled, copy it to a template.
The runner restores `worlds/GameTest` from this template before each run, so
leftover GameTest structures cannot block later runs:

```bash
cd /data/minecraft/gametest
mkdir -p world_template
cp -a worlds/GameTest world_template/GameTestBase
rm -f world_template/GameTestBase/world_behavior_packs.json
rm -f world_template/GameTestBase/world_resource_packs.json
```

After this one-time setup, `npm run test:e2e` handles pack deployment, pack
activation, world reset, server start, test execution, and server stop.

## What the tests cover

- Real BDS 1.26 script runtime and addon module loading.
- The bed review handler with night, day, and sneaking conditions.
- A complete review session: question generation, correct answers, feedback,
  finish summary, XP, reward choice, and inventory delivery.
- Wrong answers: retry insertion, retry counter, and review box reset to 0.
- `coal ore` never gets a single-letter question.
- English options stay in normal case.
- Word audio is blocked while a quiz session is active.
- The quiz book is given on join, is not duplicated, and is not consumed by a
  review or by an item pickup.
- A full inventory drops the quiz book, and the player picks it back up.
- Legacy `minecraft:written_book` copies are removed without touching the
  custom `eng:quiz_book` item.
- The review safety check blocks a visible monster at 6 blocks, allows a
  monster at 9 blocks, and allows a monster behind a wall.

## Known limits

- Simulated players do not fire `playerInteractWithBlock` on Bedrock 1.26.
  The suite calls the exported `handleBedInteraction` with a synthetic event.
  This exercises the production handler, but not the engine event dispatch.
- Native form rendering is replaced by a test form driver. The driver returns
  selections, so the quiz state machine runs end to end without a client UI.
- The `/eng:quiz` chat command path is not covered yet.
- Simulated players cannot break blocks on Bedrock 1.26. `breakBlock` returns
  false in every tested position, gamemode, and tool, and `lookAt` throws
  `UnsupportedFunctionalityError`. Mining itself therefore cannot be simulated.
  The suite covers item survival through use, pickup, and legacy cleanup instead.

A future protocol-level client test can cover the native form packets and the
real bed interaction event.
