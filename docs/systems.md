# Game Systems Reference

This document describes every custom system added to the game so far, where each
one lives, and — most importantly — how to modify the inventory and spell
systems to add new items and spells.

> Ads, Google AdSense, Netlify analytics, legal pages and deployment
> configuration are documented separately in
> [monetization-and-analytics.md](monetization-and-analytics.md).

## File map

| File | Purpose |
| --- | --- |
| `js/script.js` | The story: labels, dialog lines, choice menus, progress events |
| `js/main.js` | All custom systems (inventory, spells, player, HUD, choices, reader) and their APIs |
| `js/options.js` | Engine settings (storage adapter, screens, aspect ratio, etc.) |
| `style/main.css` | All custom UI styling (panels, drop-downs, reader, choice buttons) |
| `index.html` | Page shell, screens, engine scripts |
| `contact.html` | Standalone contact page (placeholder content) |
| `privacy.html` | Standalone privacy policy page (placeholder content, includes the AdSense section) |
| `style/pages.css` | Shared styling for the standalone pages |

All systems store their data in the engine's persistent storage
(`monogatari.storage(...)`), which is saved with save files. Storage keys:

| Storage key | Contents |
| --- | --- |
| `inventory` | `{ <itemId>: <item> }` — the player's items |
| `spells` | `{ known: { <spellId>: <spell> } }` — spells the player knows |
| `player` | `{ hp, maxHp, sp, maxSp, coins }` — core attributes and money |
| `playerData` | `{ name, age, ... }` — free-form profile fields |
| `hud` | `{ visible: { spells, inventory, attributes } }` — per-part visibility flags |
| `choices` | `{ unlocked: { <optionId>: true }, loopCount: 0 }` — choice progression |

---

## The HUD (three parts, one flag each)

The game UI is split into three independently gated parts:

| Part | Flag | Placement | Form |
| --- | --- | --- | --- |
| `spells` | `hud.visible.spells` | Bottom-right column, **first (top)** | Drop-down menu |
| `inventory` | `hud.visible.inventory` | Bottom-right column, **second (below)** | Drop-down menu |
| `attributes` | `hud.visible.attributes` | Top-right column | Always-open panel (Name, Age, HP, SP) |

The bottom-right column sits in the bottom part of the screen, just above the
quick menu bar on desktop widths (601px+). Spells and inventory are collapsible
drop-downs: clicking the header toggles the item list; they start collapsed.

### HUD API (`js/main.js`)

```js
monogatari.hud.show('spells');      // reveal one part
monogatari.hud.show();              // reveal all parts
monogatari.hud.hide('inventory');   // hide one part
monogatari.hud.hide();              // hide all parts
monogatari.hud.visible('attributes') // -> true/false
monogatari.hud.refresh();           // redraw according to the flags
```

- All three flags default to `false` (hidden). The story reveals them one at a
  time at different steps — currently the spell menu is revealed in the
  `Remembered` label with `monogatari.hud.show('spells')`.
- Clicking **Start** on the main menu hides all parts and resets choices, so
  every new game starts with a clean, hidden HUD.
- Old saves with the previous single `visible: true/false` flag are migrated
  automatically to the per-part shape.

---

## Inventory system

Defined in `js/main.js` under the `Inventory` section. Items are keyed by id:

```js
inventory = {
  note: {
    name: 'note',
    description: 'A folded note with something written inside.',
    text: '...written content...',
  },
};
```

### Item fields

| Field | Meaning |
| --- | --- |
| `name` | What the inventory chip shows (any string) |
| `description` | Free-form flavor text (not displayed yet, kept for later) |
| `text` | One body of readable text — makes the item **readable** |
| `pages` | Array of strings — multi-page readable content (books, journals) |

An item with `text` or `pages` automatically gets a book icon in the inventory,
and clicking it opens the **reader** UI (see below).

### Inventory API

```js
monogatari.inventory.items();              // all items, keyed by id
monogatari.inventory.add(id, item);        // add an item
monogatari.inventory.remove(id);           // remove an item
monogatari.inventory.refresh();            // redraw the inventory drop-down
```

### Adding a new item

**Option A — a starting item** (every new player gets it): add it to the
seeding block in the init function of `js/main.js`:

```js
// Give new players their starting inventory: a single note.
if (typeof monogatari.storage(INVENTORY_KEY) === 'undefined') {
  writeInventory({
    note: { /* ... */ },
    key: {
      name: 'key',
      description: 'A small brass key.',
      // no text or pages -> not readable, no book icon
    },
  });
}
```

Existing saves keep their inventory, so this only affects brand-new players.

**Option B — an item gained during the story** (the normal case): call the API
from any story event — a `Function` statement, a choice's `onChosen`, etc.:

```js
// inside js/script.js
{
  'Function': {
    'Apply': () => {
      monogatari.inventory.add('journal', {
        name: 'journal',
        description: 'A leather-bound journal.',
        pages: [
          'Day 1: The room is black. I can remember nothing.',
          'Day 2: I found a note. It knows things I do not.',
        ],
      });
    },
    'Revert': () => {},
  },
},
```

The journal above is multi-page: the reader shows Previous/Next buttons and a
page counter automatically. To write a plain single-page document, use `text:`
instead of `pages:` (newlines become paragraphs).

---

## Spells system

Defined in `js/main.js` under the `Spells` section. Spells are keyed by id
under `known`:

```js
spells = {
  known: {
    light: {
      name: 'light',
      description: 'A simple light spell. Its use will come later.',
    },
  },
};
```

### Spell fields

| Field | Meaning |
| --- | --- |
| `name` | What the spell chip shows |
| `description` | Free-form text (kept for later, e.g. casting effects or tooltips) |

Add fields as needed later (e.g. `cost` in SP) — the system stores whatever
object you pass.

### Spells API

```js
monogatari.spells.known();               // all known spells, keyed by id
monogatari.spells.has('light');          // does the player know this spell?
monogatari.spells.learn(id, spell);      // teach a spell (and redraw the menu)
monogatari.spells.forget(id);            // remove a spell
monogatari.spells.refresh();             // redraw the spell drop-down
```

### Adding a new spell

**Option A — known from the start**: add it to `DEFAULT_SPELLS` in `js/main.js`:

```js
const DEFAULT_SPELLS = {
  known: {
    light: { /* ... */ },
    shield: {
      name: 'shield',
      description: 'A barrier of hardened air.',
    },
  },
};
```

Like the starting inventory, this only seeds spells for new players (the
storage key is created once). Existing saves will not automatically get it —
for those, teach it explicitly or bump/wipe the save during development.

**Option B — learned during the story** (the normal case):

```js
// inside js/script.js, at the story step where the spell is learned
{
  'Function': {
    'Apply': () => {
      monogatari.spells.learn('shield', {
        name: 'shield',
        description: 'A barrier of hardened air.',
      });
    },
    'Revert': () => {},
  },
},
```

The spell menu itself only appears once its HUD flag is on:

```js
monogatari.hud.show('spells');
```

The player always *starts* knowing `light`, but the menu stays hidden until
the story reveals it (currently in the `Remembered` label, the moment the
player remembers how to make light).

---

## Spell-cast events

A reusable scripting event that expects the player to cast a spell through
the **spell menu** before the story advances. Defined as the `SpellEvent`
label in `js/script.js`, with the waiting logic in `js/main.js`.

- Jump to it anywhere with `'jump SpellEvent'`: it shows
  "now try casting a spell..." and the game waits.
- The player casts by opening the spell drop-down (bottom-right) and clicking
  a spell chip. The click records the cast
  (`monogatari.spells.cast(id)` / `monogatari.spells.lastCast()`) and
  continues the script.
- The `Conditional` after the wait branches by the spell's id — exactly like
  a decision — and jumps to that spell's `Cast<Spell>` label.
- The wait is cancelled on rollback (`Revert` calls
  `monogatari.spells.cancelAwait()`) and on new games.

Adding a new spell to the event:

```js
// in the SpellEvent Conditional (js/script.js), add one branch line:
'shield': 'jump CastShield',

// and anywhere in the script, the branch that casting it leads to:
'CastShield': [
  'show scene #1a1a1a with fadeIn',
  'centered A barrier shimmers around you.',
  'end',
],
```

`CastLight` is the current example: it transitions to a slightly brighter
scene and shows "Some light enters the room."

---

## Dialog (conversations)

Talking to entities. Defined in `js/main.js` (`monogatari.dialog`) with the
`DialogLoop`/`DialogNext` labels and the shared `dialogChoices` menu in
`js/script.js`.

- Register a talkable entity:
  `monogatari.dialog.register(id, { name, lines, topics })`.
- Start a conversation from any choice option: call
  `monogatari.dialog.begin(id, returnLabel)` in its `onChosen` and use
  `'jump DialogLoop'` as its `Do`.
- The conversation shows the entity's lines one at a time; after each line
  the player gets **Talk** (next line; the last line repeats), any unlocked
  **topics**, and **Exit** (leave and jump back to `returnLabel`, which
  `begin()` wires into the Exit option automatically).
- `monogatari.dialog.end()` clears the conversation state (also called on new
  games), and `monogatari.dialog.reset()` locks all topics again for a new
  game.

### Topics

Topics are extra questions that appear in the conversation menu once they are
unlocked. An entity declares them:

```js
monogatari.dialog.register('spirit', {
  name: 'Spirit',
  lines: ['This place is the void.'],
  topics: {
    void: {
      lines: [
        'The void is what the room floats in.',
        'It takes what the room lets go.',
      ],
      unlockOnLine: 0, // unlock as soon as this line of the conversation shows
    },
  },
});
```

Two unlock triggers are supported:

- `unlockOnLine: n` — unlocks the moment line `n` of the conversation is
  shown, so the topic appears **in the current conversation menu** (no need
  to exit and talk again).
- `unlockOnExit: true` — unlocks when the conversation ends, so it appears
  the next time the player talks to the entity.

Then a matching option is declared once in `dialogChoices`
(`js/script.js`), gated by `canAsk`:

```js
'TopicVoid': {
  'Text': 'The void?',
  'Do': 'jump DialogLoop',
  'Condition': () => monogatari.dialog.canAsk('void'),
  'onChosen': () => {
    clearCenteredDialog();
    monogatari.dialog.askTopic('void');
  },
  'onRevert': () => {},
},
```

API: `unlockTopic(entityId, topicId)` (unlock at any story event),
`canAsk(topicId)` (condition for the option), `askTopic(topicId)` (switch the
conversation to the topic's lines). The current example: the spirit's first
line mentions the void, and "The void?" appears in that same conversation's
menu immediately.

### Input lines

A line can ask the player something: when the conversation is on that line,
**Talk** leads to a story label instead of the next line. Give the line set an
`inputLine: { index, label }` (on the entity for main lines, or on a topic for
its lines), and add a label in `js/script.js` that shows the engine's `Input`
statement, then continues the conversation:

```js
'AskName': [
  {
    'Input': {
      'Text': 'What is your name?',
      'Validation': (input) => /^[A-Za-z]+$/.test(input.trim()),
      'Save': (input) => {
        monogatari.playerData.set('name', input.trim());
        return true;
      },
      'Revert': () => {},
      'Warning': 'Your name must contain only letters!',
    },
  },
  {
    'Function': {
      'Apply': () => {
        monogatari.dialog.next(); // move past the question
      },
      'Revert': () => {},
    },
  },
  'jump DialogLoop',
],
```

The current example: the spirit's "Who are you?" line leads to the name
input, which accepts letters only and stores the name in the player profile.

Example — a choice that talks to the demo entity `voice` and returns to
`AfterTalk` when the player exits:

```js
{
  'Choice': {
    'Dialog': 'centered What do you want to do?',
    'TalkToVoice': {
      'Text': 'Talk to the voice.',
      'Do': 'jump DialogLoop',
      'onChosen': () => {
        clearCenteredDialog();
        monogatari.dialog.begin('voice', 'AfterTalk');
      },
      'onRevert': () => {},
    },
  },
},
```

---

## Reader system

Defined in `js/main.js` under the `Reader` section. A standardized reading UI
for the text content of items — notes now, books and journals later.

- Opens over the game screen with a backdrop, title header, scrollable body,
  and a **×** close button. Multi-page content gets Previous/Next buttons and
  a page counter. The player can close and reopen it freely; nothing is
  consumed.
- Reader clicks/keypresses are isolated from the game, so reading never
  advances the dialog behind it.
- Closing happens on **Start** and on new games.

### Reader API

```js
monogatari.reader.open('note');   // open an inventory item's content
monogatari.reader.close();        // close it
monogatari.reader.isOpen();       // true/false
```

To make any future item readable, just give it `text` or `pages` — the
inventory marks it with a book icon and clicking it opens the reader. No
other wiring needed.

---

## Player attributes and profile

Defined in `js/main.js` (Player / Player Data sections).

```js
monogatari.player.stats();        // { hp, maxHp, sp, maxSp, coins }
monogatari.player.hp();           // current HP
monogatari.player.sp();           // current SP
monogatari.player.setHp(n);       // clamped to 0..maxHp
monogatari.player.setSp(n);       // clamped to 0..maxSp
monogatari.player.coins();        // current coins
monogatari.player.setCoins(n);    // exact amount, never below 0
monogatari.player.addCoins(n);    // give coins (floors to integers)
monogatari.player.spendCoins(n);  // returns true when paid, false if unaffordable
monogatari.player.refresh();

monogatari.playerData.data();             // { name, age, ... }
monogatari.playerData.get('name');
monogatari.playerData.set('name', 'Ada');
monogatari.playerData.assign({ name: 'Ada', age: 24 });
monogatari.playerData.refresh();
```

The player starts with **0 coins**; `coins` defaults are merged into older
saves automatically. Coins display in the attributes panel (gold, under SP).

`name` and `age` start unassigned (shown as `—` in the panel) and are meant to
be assigned by a later input process. Values are HTML-escaped before display.

---

## Progressive choices system

Defined in `js/main.js` (Choices section) and used throughout `js/script.js`.

Choice options are declared once with a `Condition` that checks the unlock
registry; the engine hides options whose condition isn't met. Progress events
call `monogatari.choices.unlock(id)`, and a loop counter drives events like
the recall scene.

```js
monogatari.choices.unlocked('remember');   // is this option unlocked?
monogatari.choices.unlock('remember');     // reveal it in the menus
monogatari.choices.loopCount();            // loop picks so far
monogatari.choices.countLoop();            // +1 loop pick
monogatari.choices.recalled();             // loopCount >= RECALL_AFTER
monogatari.choices.reset();                // lock everything, reset counter
monogatari.choices.available();            // currently unlocked ids
```

`RECALL_AFTER` (currently `4`) controls how many loop picks it takes for the
recall scene to occur.

### Adding a new choice option

Declare it once in the shared menu object in `js/script.js`, gated by its id:

```js
const optionPushWall = {
  'Text': 'Push the wall.',
  'Do': 'jump AfterPushWall',
  'Condition': () => monogatari.choices.unlocked('pushWall'),
  'onChosen': () => { clearCenteredDialog(); },
  'onRevert': () => {},
};

const startRoomChoices = {
  'Choice': {
    'Dialog': 'centered What do you want to do?',
    'Remember': optionRemember,
    'RubHead': optionRubHead,
    'PushWall': optionPushWall,
  },
};
```

Then unlock it at the story event that should reveal it:

```js
{ 'Function': { 'Apply': () => monogatari.choices.unlock('pushWall'), 'Revert': () => {} } },
```

Unlocks persist with saves and are not undone by rollback (progress semantics);
only a new game (Start) resets them.

---

## Current story flow

```
Start
 └─ StartRoom          black room, "You wake up in a black room.",
    "You feel disoriented."  → unlocks 'remember'
    menu: [Try to remember how you got here.]          (only option)
        │ (first pick enters the loop: unlocks 'rubHead', no count)
        ▼
 Remember / RubHead    ("...You can't remember anything..." /
    "You feel your head, but nothing happens.")
    menu: [remember, rub head]  ← every pick here counts
        │ (after RECALL_AFTER loop picks)
        ▼
 Recall               "You start to recall something..."
    "...You remember that you know a way to make... Light?"
    menu: [Remember how to make light.]               (old options cleared)
        │
        ▼
 Remembered           "You remember..."
    → monogatari.hud.show('spells')   ← spell menu appears (light)
    "...something about light."
    → end
```

---

## Styling hooks (`style/main.css`)

| Element | Selector |
| --- | --- |
| Attributes panel (top-right) | `[data-screen="game"] [data-hud-right]`, `[data-player]` |
| Bottom-right drop-down column | `[data-screen="game"] [data-hud-bottom]` |
| Drop-down headers / bodies | `.dropdown-header`, `.dropdown-body`, `.open`, `.dropdown-chevron` |
| Inventory chips | `[data-inventory] .inventory-item`, `.readable` (book icon via `::before`) |
| Spell chips | `[data-spells] .spell-item` |
| Choice buttons | `[data-component="choice-container"] button`, per-option icons via `button[data-choice="..."]` |
| Reader | `[data-screen="game"] [data-reader]` and its `.reader-*` children |
| Centered story text | `[data-component="centered-dialog"]` |
| Main menu centering | `[data-screen="main"] main-menu` |

All panels use the same frosted-glass recipe (translucent black + blur + thin
white border) so they stay readable over any scene color.

---

## Ad placeholders (Google AdSense)

Unobtrusive placeholder slots for Google AdSense, ready for your publisher id:

- One slot on the **main menu**, below the centered menu buttons.
- One slot on the **game screen**, bottom-center just above the quick menu bar
  (hidden on narrow screens, where the UI is already crowded).

Setup when you have an AdSense account:

1. In `js/main.js`, replace `AD_CLIENT` (`ca-pub-XXXXXXXXXXXXXXXX`) with your
   publisher id — it is applied to every slot automatically.
2. In `index.html`, replace each `data-ad-slot="0000000000"` with your ad
   unit ids (created in the AdSense dashboard).
3. The Content-Security-Policy in `index.html` already allows the AdSense
   domains (`pagead2.googlesyndication.com`, `*.googlesyndication.com`,
   `googleads.g.doubleclick.net`).

Behavior:

- The loader script is injected at startup only in the web build; the desktop
  app (Electron/Electrobun) removes the placeholders and never requests ads.
- Ad failures are caught and logged — they never break the game.
- `monogatari.ads.hideGameAd()` / `monogatari.ads.showGameAd()` toggle the
  in-game slot (e.g. to hide it during important scenes).
- The slots are styled small and quiet in `style/main.css`
  (`.ad-placeholder`): max width 20rem, max height 6rem, positioned so they
  never cover the story text or the game's own menus.

---

## Netlify deployment and analytics

The app is configured for Netlify in `netlify.toml`:

- `command = "bun build-web.ts"`, `publish = "build/web"` — when deploying
  from Git, select the **Bun** runtime in the Netlify site settings.
- A SPA fallback redirect (`/* → /index.html, 200`) serves the game for
  unknown paths; real files like `contact.html` and `privacy.html` are served
  first and keep their own URLs.

Analytics compatibility:

- **Netlify Web Analytics** (pageviews, unique visitors, bandwidth) is
  collected server-side from the CDN logs — no client code, nothing to allow
  in the CSP. Pageviews are HTML responses only, so the game's single-page
  flow counts one pageview per load; the contact and privacy pages count as
  their own pages.
- **Netlify Real User Monitoring** injects a small async snippet into served
  HTML. The Content-Security-Policy in `index.html`, `contact.html` and
  `privacy.html` already allows its host (`netlify-rum.netlify.app`) in
  `script-src`/`script-src-elem`, so the injected snippet runs. Both products
  are enabled from the Netlify dashboard (site > Analytics & metrics).

---

## Quick recipes

**Reveal a HUD part at a story step**

```js
{ 'Function': { 'Apply': () => monogatari.hud.show('inventory'), 'Revert': () => {} } },
```

**Teach a spell at a story step**

```js
{ 'Function': { 'Apply': () => monogatari.spells.learn('shield', { name: 'shield', description: '...' }), 'Revert': () => {} } },
```

**Hand the player a readable item at a story step**

```js
{ 'Function': { 'Apply': () => monogatari.inventory.add('journal', { name: 'journal', text: 'Day 1...' }), 'Revert': () => {} } },
```

**Unlock a new choice option at a story step**

```js
{ 'Function': { 'Apply': () => monogatari.choices.unlock('pushWall'), 'Revert': () => {} } },
```

Everything above is reverted-safe: the `Revert` no-ops keep rollback working
while the changes themselves persist as story progress.
