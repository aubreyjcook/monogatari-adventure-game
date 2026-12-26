'use strict';

/* global Monogatari, monogatari */

/**
 * =============================================================================
 * This is the file where you should put all your custom JavaScript code,
 * depending on what you want to do, there are 3 different places in this file
 * where you can add code.
 *
 * 1. Outside the $_ready function: At this point, the page may not be fully
 *    loaded yet, however you can interact with Monogatari to register new
 *    actions, components, labels, characters, etc.
 *
 * 2. Inside the $_ready function: At this point, the page has been loaded, and
 *    you can now interact with the HTML elements on it.
 *
 * 3. Inside the init function: At this point, Monogatari has been initialized,
 *    the event listeners for its inner workings have been registered, assets
 *    have been preloaded (if enabled) and your game is ready to be played.
 *
 * You should always keep the $_ready function as the last thing on this file.
 * =============================================================================
 * */

const { $_ready, $_ } = Monogatari;

// 1. Outside the $_ready function:

// How much the engine tells you while you make your game: error dialogs, and a
// step-by-step log in the browser's console. Before you release your game,
// remove the engine/debug/debug.js line from index.html: then only errors and
// warnings reach the console. Set this to 0 to turn everything off.
monogatari.debug.level(5);

// Makes user-provided values safe to write into the UI.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]));

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
// The HUD is split into three parts — spells, inventory and attributes — each
// with its own visibility flag, so the story can reveal them one at a time at
// different steps: monogatari.hud.show('spells'), monogatari.hud.hide('spells')
// and so on. Calling show() or hide() without a part acts on every part.

const HUD_KEY = 'hud';

const HUD_PARTS = ['spells', 'inventory', 'attributes'];

const DEFAULT_HUD = {
  visible: {
    spells: false,
    inventory: false,
    attributes: false,
  },
};

const readHud = () => {
  const hud = monogatari.storage(HUD_KEY);

  if (typeof hud === 'object' && hud !== null && typeof hud.visible === 'object' && hud.visible !== null) {
    return hud;
  }

  // Older saves kept a single flag for the whole HUD.
  if (typeof hud === 'object' && hud !== null && typeof hud.visible === 'boolean') {
    return {
      visible: {
        spells: hud.visible,
        inventory: hud.visible,
        attributes: hud.visible,
      },
    };
  }

  return { ...DEFAULT_HUD };
};

const writeHud = (hud) => {
  monogatari.storage({ [HUD_KEY]: hud });
};

// Sets one part's flag and redraws the HUD.
const setHudPart = (part, value) => {
  const hud = readHud();
  hud.visible[part] = value;
  writeHud(hud);
  renderHud();
};

// Draws or removes the HUD parts according to their flags.
const renderHud = () => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  const visible = readHud().visible;

  // Attributes: the top-right panel.
  if (visible.attributes === true) {
    renderPlayer();
  } else {
    screen.querySelector('[data-hud-right]')?.remove();
  }

  // Spells and inventory: the bottom-right drop-downs.
  if (visible.spells === true || visible.inventory === true) {
    let column = screen.querySelector('[data-hud-bottom]');

    if (!column) {
      column = document.createElement('div');
      column.setAttribute('data-hud-bottom', '');
      screen.appendChild(column);
    }

    if (visible.spells === true) {
      renderSpells(column);
    } else {
      column.querySelector('[data-spells]')?.remove();
    }

    if (visible.inventory === true) {
      renderInventory(column);
    } else {
      column.querySelector('[data-inventory]')?.remove();
    }
  } else {
    screen.querySelector('[data-hud-bottom]')?.remove();
  }
};

// The HUD flags API the rest of the game can use.
monogatari.hud = {
  // Whether a part is currently set to be displayed.
  visible: (part) => readHud().visible[part] === true,

  // Displays a part (or every part when none is given).
  show: (part) => {
    if (typeof part === 'undefined') {
      const hud = readHud();

      HUD_PARTS.forEach((each) => {
        hud.visible[each] = true;
      });

      writeHud(hud);
      renderHud();
    } else {
      setHudPart(part, true);
    }
  },

  // Hides a part (or every part when none is given).
  hide: (part) => {
    if (typeof part === 'undefined') {
      const hud = readHud();

      HUD_PARTS.forEach((each) => {
        hud.visible[each] = false;
      });

      writeHud(hud);
      renderHud();
    } else {
      setHudPart(part, false);
    }
  },

  // Redraws the HUD according to the flags.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
// The inventory is kept in the game's storage so it persists with saves. The
// only starting item is a note, which can be read through the reader UI.

const INVENTORY_KEY = 'inventory';

// The starting note's written content.
const STARTING_NOTE_TEXT = [
  'This place is only a dream.',
  'Only shadows persist here.',
  'Nothing real can stand.',
].join('\n');

const readInventory = () => {
  const inventory = monogatari.storage(INVENTORY_KEY);
  return typeof inventory === 'object' && inventory !== null ? inventory : {};
};

const writeInventory = (inventory) => {
  monogatari.storage({ [INVENTORY_KEY]: inventory });
};

// Draws the inventory drop-down in the bottom-right HUD column.
const renderInventory = (column) => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  if (!column) {
    column = screen.querySelector('[data-hud-bottom]');

    if (!column) {
      column = document.createElement('div');
      column.setAttribute('data-hud-bottom', '');
      screen.appendChild(column);
    }
  }

  let panel = column.querySelector('[data-inventory]');

  if (!panel) {
    panel = document.createElement('div');
    panel.setAttribute('data-inventory', '');
    column.appendChild(panel);
  }

  const items = readInventory();

  panel.innerHTML = `
    <button class="dropdown-header" data-toggle>
      <span>Inventory</span>
      <span class="dropdown-chevron">&#9662;</span>
    </button>
    <div class="dropdown-body">
      <div class="inventory-items">
        ${Object.entries(items).map(([id, item]) => {
          const readable = itemPages(item) !== null;
          return `<div class="inventory-item${readable ? ' readable' : ''}" data-item="${id}">${escapeHtml(item.name)}</div>`;
        }).join('')}
      </div>
    </div>
  `;

  // The header opens and closes the drop-down.
  panel.querySelector('[data-toggle]').onclick = () => {
    panel.classList.toggle('open');
  };

  // Clicks on the menu shouldn't advance the game behind it.
  panel.onclick = (event) => {
    event.stopPropagation();

    const chip = event.target.closest('.inventory-item.readable');

    if (chip) {
      openReader(chip.getAttribute('data-item'));
    }
  };
};

// The inventory API the rest of the game can use.
monogatari.inventory = {
  // All the items the player currently has.
  items: readInventory,

  // Adds an item under an id, e.g. monogatari.inventory.add('key', { name: 'key' });
  add: (id, item) => {
    const inventory = readInventory();
    inventory[id] = item;
    writeInventory(inventory);
    renderHud();
  },

  // Removes an item by its id.
  remove: (id) => {
    const inventory = readInventory();
    delete inventory[id];
    writeInventory(inventory);
    renderHud();
  },

  // Redraws the inventory panel.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------
// The player's core attributes, kept in the game's storage so they persist
// with saves. HP and SP start full (100/100 and 30/30); the player starts
// with 0 coins.

const PLAYER_KEY = 'player';

const DEFAULT_PLAYER = {
  hp: 100,
  maxHp: 100,
  sp: 30,
  maxSp: 30,
  coins: 0,
};

const readPlayer = () => {
  const player = monogatari.storage(PLAYER_KEY);
  return typeof player === 'object' && player !== null ? { ...DEFAULT_PLAYER, ...player } : { ...DEFAULT_PLAYER };
};

const writePlayer = (player) => {
  monogatari.storage({ [PLAYER_KEY]: player });
};

// Draws the player's profile (name, age) and attributes (HP, SP, coins) on
// the game screen, in the right-hand HUD column. Unassigned profile fields
// show as a dash until another process assigns them.
const renderPlayer = () => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  let column = screen.querySelector('[data-hud-right]');

  if (!column) {
    column = document.createElement('div');
    column.setAttribute('data-hud-right', '');
    screen.appendChild(column);
  }

  let panel = column.querySelector('[data-player]');

  if (!panel) {
    panel = document.createElement('div');
    panel.setAttribute('data-player', '');
    column.appendChild(panel);
  }

  const player = readPlayer();
  const data = readPlayerData();
  const shown = (value) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    return text === '' ? '—' : escapeHtml(text);
  };

  panel.innerHTML = `
    <div class="player-stat name">Name: ${shown(data.name)}</div>
    <div class="player-stat age">Age: ${shown(data.age)}</div>
    <div class="player-stat hp">HP ${player.hp}/${player.maxHp}</div>
    <div class="player-stat sp">SP ${player.sp}/${player.maxSp}</div>
    <div class="player-stat coins">Coins: ${player.coins}</div>
  `;

  // Clicks on the panel shouldn't advance the game behind it.
  panel.onclick = (event) => {
    event.stopPropagation();
  };
};

// The player API the rest of the game can use.
monogatari.player = {
  // The current attributes: { hp, maxHp, sp, maxSp }.
  stats: readPlayer,

  hp: () => readPlayer().hp,
  sp: () => readPlayer().sp,
  coins: () => readPlayer().coins,

  // Sets HP, clamped between 0 and the maximum.
  setHp: (hp) => {
    const player = readPlayer();
    player.hp = Math.max(0, Math.min(player.maxHp, hp));
    writePlayer(player);
    renderHud();
    return player.hp;
  },

  // Sets SP, clamped between 0 and the maximum.
  setSp: (sp) => {
    const player = readPlayer();
    player.sp = Math.max(0, Math.min(player.maxSp, sp));
    writePlayer(player);
    renderHud();
    return player.sp;
  },

  // Sets the coins to an exact amount (never below 0).
  setCoins: (coins) => {
    const player = readPlayer();
    player.coins = Math.max(0, Math.floor(coins));
    writePlayer(player);
    renderHud();
    return player.coins;
  },

  // Gives the player coins.
  addCoins: (amount) => {
    return monogatari.player.setCoins(readPlayer().coins + Math.floor(amount));
  },

  // Spends coins: refuses (returns false) when the player can't afford it.
  spendCoins: (amount) => {
    const cost = Math.floor(amount);
    const player = readPlayer();

    if (player.coins < cost) {
      return false;
    }

    monogatari.player.setCoins(player.coins - cost);
    return true;
  },

  // Redraws the player panel.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Player Data
// ---------------------------------------------------------------------------
// Free-form data about the player, like their name and age. The fields start
// unassigned and are filled in by another process (for example, an input
// dialog). Kept in storage so they persist with saves.

const PLAYER_DATA_KEY = 'playerData';

const DEFAULT_PLAYER_DATA = {
  name: '',
  age: '',
};

const readPlayerData = () => {
  const data = monogatari.storage(PLAYER_DATA_KEY);
  return typeof data === 'object' && data !== null ? data : { ...DEFAULT_PLAYER_DATA };
};

const writePlayerData = (data) => {
  monogatari.storage({ [PLAYER_DATA_KEY]: data });
};

// The player-data API the rest of the game can use.
monogatari.playerData = {
  // All the stored fields, e.g. { name: '', age: '' }.
  data: readPlayerData,

  // Reads one field, e.g. monogatari.playerData.get('name').
  get: (field) => readPlayerData()[field],

  // Assigns one field and redraws the player panel.
  set: (field, value) => {
    const data = readPlayerData();
    data[field] = value;
    writePlayerData(data);
    renderHud();
    return value;
  },

  // Assigns several fields at once, e.g.
  // monogatari.playerData.assign({ name: 'Ada', age: 24 });
  assign: (object) => {
    const data = { ...readPlayerData(), ...object };
    writePlayerData(data);
    renderHud();
    return data;
  },

  // Redraws the player panel.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Spells
// ---------------------------------------------------------------------------
// The spells the player knows, kept in storage so they persist with saves.
// The player starts knowing the light spell, and can learn more later with
// monogatari.spells.learn(id, spell). The spell menu is part of the HUD: it
// only appears once its own flag is turned on with
// monogatari.hud.show('spells').

const SPELLS_KEY = 'spells';

const DEFAULT_SPELLS = {
  known: {
    light: {
      name: 'light',
      description: 'A simple light spell. Its use will come later.',
    },
  },
};

const readSpells = () => {
  const spells = monogatari.storage(SPELLS_KEY);
  return typeof spells === 'object' && spells !== null ? spells : { ...DEFAULT_SPELLS };
};

const writeSpells = (spells) => {
  monogatari.storage({ [SPELLS_KEY]: spells });
};

// Whether the story is currently waiting for the player to cast a spell.
let castPending = false;

// Draws the spell drop-down in the bottom-right HUD column.
const renderSpells = (column) => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  if (!column) {
    column = screen.querySelector('[data-hud-bottom]');

    if (!column) {
      column = document.createElement('div');
      column.setAttribute('data-hud-bottom', '');
      screen.appendChild(column);
    }
  }

  let panel = column.querySelector('[data-spells]');

  if (!panel) {
    panel = document.createElement('div');
    panel.setAttribute('data-spells', '');
    column.appendChild(panel);
  }

  const spells = readSpells();

  panel.innerHTML = `
    <button class="dropdown-header" data-toggle>
      <span>Spells</span>
      <span class="dropdown-chevron">&#9662;</span>
    </button>
    <div class="dropdown-body">
      <div class="spells-items">
        ${Object.entries(spells.known).map(([id, spell]) => `<div class="spell-item" data-spell="${id}">${escapeHtml(spell.name)}</div>`).join('')}
      </div>
    </div>
  `;

  // The header opens and closes the drop-down.
  panel.querySelector('[data-toggle]').onclick = () => {
    panel.classList.toggle('open');
  };

  // Clicking a spell casts it; clicks never advance the game behind the menu.
  panel.onclick = (event) => {
    event.stopPropagation();

    const chip = event.target.closest('.spell-item[data-spell]');

    if (chip) {
      monogatari.spells.cast(chip.getAttribute('data-spell'));
    }
  };
};

// The spells API the rest of the game can use.
monogatari.spells = {
  // All the known spells, keyed by id.
  known: () => readSpells().known,

  // Whether the player knows a spell, e.g. monogatari.spells.has('light').
  has: (id) => typeof readSpells().known[id] !== 'undefined',

  // Records that a spell was cast: stores the id and counts, and - when the
  // story is waiting for a cast (a spell event) - continues the script.
  cast: (id) => {
    const spells = readSpells();
    spells.lastCast = id;

    if (typeof spells.casts !== 'object' || spells.casts === null) {
      spells.casts = {};
    }

    spells.casts[id] = (typeof spells.casts[id] === 'number' ? spells.casts[id] : 0) + 1;
    writeSpells(spells);

    if (castPending) {
      castPending = false;
      monogatari.next();
    }
  },

  // The id of the spell cast last, if any.
  lastCast: () => readSpells().lastCast,

  // Called by a spell event: the story now waits for the player to cast a
  // spell through the spell menu.
  awaitCast: () => {
    castPending = true;
  },

  // Cancels a pending spell event (rollback, new game).
  cancelAwait: () => {
    castPending = false;
  },

  // Teaches the player a spell and redraws the menu.
  learn: (id, spell) => {
    const spells = readSpells();
    spells.known[id] = spell;
    writeSpells(spells);
    renderHud();
    return spell;
  },

  // Makes the player forget a spell.
  forget: (id) => {
    const spells = readSpells();
    delete spells.known[id];
    writeSpells(spells);
    renderHud();
  },

  // Redraws the spell menu.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Choices
// ---------------------------------------------------------------------------
// The game's choice options are progressive: an option only shows in the
// menus once its id has been unlocked. Events in the story call
// monogatari.choices.unlock(id) as progress occurs, and the engine hides
// every option whose Condition is not met. New games start with nothing
// unlocked, so the menus start empty and fill in over time. The loop counter
// below tracks how many times the player has picked through the loop, and
// drives events like the recall scene.

const CHOICES_KEY = 'choices';

// How many loop picks it takes before the recall scene occurs.
const RECALL_AFTER = 4;

const DEFAULT_CHOICES = {
  unlocked: {},
  loopCount: 0,
};

const readChoices = () => {
  const choices = monogatari.storage(CHOICES_KEY);
  return typeof choices === 'object' && choices !== null ? choices : { ...DEFAULT_CHOICES };
};

const writeChoices = (choices) => {
  monogatari.storage({ [CHOICES_KEY]: choices });
};

// The choices API the script uses to update the menus.
monogatari.choices = {
  // Whether an option id has been unlocked.
  unlocked: (id) => readChoices().unlocked[id] === true,

  // Unlocks an option so the choice menus start showing it.
  unlock: (id) => {
    const choices = readChoices();
    choices.unlocked[id] = true;
    writeChoices(choices);
  },

  // How many times the player has picked through the remember/rub-head loop.
  loopCount: () => {
    const count = readChoices().loopCount;
    return typeof count === 'number' ? count : 0;
  },

  // Counts one more pick of the loop.
  countLoop: () => {
    const choices = readChoices();
    choices.loopCount = monogatari.choices.loopCount() + 1;
    writeChoices(choices);
  },

  // Whether the loop has run long enough for the recall scene to occur.
  recalled: () => monogatari.choices.loopCount() >= RECALL_AFTER,

  // Locks every option and resets the counter: a new game starts fresh.
  reset: () => {
    writeChoices({ ...DEFAULT_CHOICES });
  },

  // All the ids that are unlocked right now.
  available: () => Object.keys(readChoices().unlocked),
};

// ---------------------------------------------------------------------------
// Reader
// ---------------------------------------------------------------------------
// A standardized UI for reading the text content of inventory items: notes,
// books, journals, etc. An item is readable when it has a `text` string or a
// `pages` array of strings. Open it with monogatari.reader.open(id), or by
// clicking a readable item in the inventory panel. The player can close and
// reopen it at will.

// The item the reader is showing right now: { id, page }.
let readerState = null;

// Returns the pages of a readable item, or null when it has no text.
const itemPages = (item) => {
  if (typeof item === 'object' && item !== null) {
    if (Array.isArray(item.pages)) {
      return item.pages.map((page) => String(page));
    }

    if (typeof item.text === 'string') {
      return [item.text];
    }
  }

  return null;
};

// Removes the reading UI.
const closeReader = () => {
  const screen = document.querySelector('[data-screen="game"]');

  screen?.querySelector('[data-reader]')?.remove();
  readerState = null;
};

// Opens the reading UI on an item's content.
const openReader = (itemId) => {
  const item = readInventory()[itemId];
  const pages = itemPages(item);

  if (!item) {
    monogatari.debug.log(`Reader: there is no item '${itemId}' in the inventory`);
    return;
  }

  if (pages === null) {
    monogatari.debug.log(`Reader: item '${itemId}' has no text to read`);
    return;
  }

  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  // Close whatever the reader was showing.
  closeReader();

  readerState = { id: itemId, page: 0 };

  const overlay = document.createElement('div');
  overlay.setAttribute('data-reader', '');
  screen.appendChild(overlay);

  // Draws the current page into the reader.
  const draw = () => {
    const page = readerState ? readerState.page : 0;
    const pageCount = pages.length;
    const title = typeof item.name === 'string' ? escapeHtml(item.name) : '—';
    const paragraphs = pages[page]
      .split('\n')
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join('');

    overlay.innerHTML = `
      <div class="reader-backdrop" data-action="close"></div>
      <div class="reader-panel">
        <div class="reader-header">
          <div class="reader-title">${title}</div>
          <button class="reader-close" data-action="close" title="Close">&times;</button>
        </div>
        <div class="reader-body">${paragraphs}</div>
        ${pageCount > 1 ? `
        <div class="reader-footer">
          <button class="reader-nav" data-action="prev" ${page === 0 ? 'disabled' : ''}>Previous</button>
          <span class="reader-page">${page + 1} / ${pageCount}</span>
          <button class="reader-nav" data-action="next" ${page === pageCount - 1 ? 'disabled' : ''}>Next</button>
        </div>
        ` : ''}
      </div>
    `;
  };

  // Handle the reader's own clicks without advancing the game behind it.
  overlay.addEventListener('click', (event) => {
    event.stopPropagation();

    const action = event.target.closest('[data-action]')?.getAttribute('data-action');

    if (action === 'close') {
      closeReader();
    } else if (action === 'prev' && readerState && readerState.page > 0) {
      readerState.page -= 1;
      draw();
    } else if (action === 'next' && readerState && readerState.page < pages.length - 1) {
      readerState.page += 1;
      draw();
    }
  });

  // Keep keyboard shortcuts (like space to advance) from reaching the game
  // while the reader is open.
  overlay.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });

  draw();
};

// The reader API the rest of the game can use.
monogatari.reader = {
  open: openReader,
  close: closeReader,
  isOpen: () => readerState !== null,
};

// ---------------------------------------------------------------------------
// Dialog (conversations)
// ---------------------------------------------------------------------------
// Talking to entities. Register entities with names, lines and optional
// topics, then start a conversation anywhere in the story: the conversation
// shows the entity's lines one by one, and after each line the player picks
// 'Talk' (next line), any unlocked topic (ask about it) or 'Exit' (leave the
// conversation and jump back to where the story left off). Topics unlock as
// the story progresses, e.g. after a conversation mentions something.

// The conversation that is open right now:
// { id, returnLabel, line, topic }.
let dialogState = null;

const dialogEntities = {};

const DIALOG_KEY = 'dialog';

// The dialog progress kept in storage:
// { unlocked: { '<entity>.<topic>': true } }.
const readDialogProgress = () => {
  const progress = monogatari.storage(DIALOG_KEY);
  return typeof progress === 'object' && progress !== null ? progress : { unlocked: {} };
};

const writeDialogProgress = (progress) => {
  monogatari.storage({ [DIALOG_KEY]: progress });
};

// Unlocks the topics the current line reveals: a topic with unlockOnLine set
// unlocks as soon as that line of the conversation is shown, so it appears in
// the very same conversation menu.
const unlockRevealedTopics = () => {
  if (!dialogState || dialogState.topic !== null) {
    return;
  }

  const entity = dialogEntities[dialogState.id];

  if (!entity || !entity.topics) {
    return;
  }

  Object.entries(entity.topics).forEach(([topicId, topic]) => {
    if (typeof topic.unlockOnLine === 'number' && dialogState.line >= topic.unlockOnLine) {
      monogatari.dialog.unlockTopic(dialogState.id, topicId);
    }
  });
};

// The input prompt that the current line set (main lines or the open topic's
// lines) carries, if any: { index, label }.
const currentInputLine = () => {
  if (!dialogState) {
    return undefined;
  }

  const entity = dialogEntities[dialogState.id];

  if (dialogState.topic) {
    const topic = entity.topics ? entity.topics[dialogState.topic] : undefined;
    return topic ? topic.inputLine : undefined;
  }

  return entity.inputLine;
};

// Rewires the Talk option: when the current line asks the player something
// (the line set's inputLine), Talk leads to that story label instead of the
// next line.
const rewireTalkForInput = () => {
  if (!dialogState) {
    return;
  }

  const input = currentInputLine();

  if (input && dialogState.line === input.index) {
    dialogChoices.Choice.Talk.Do = `jump ${input.label}`;
  } else {
    dialogChoices.Choice.Talk.Do = 'jump DialogNext';
  }
};

// The dialog system API. It drives the shared dialogChoices statement in
// js/script.js: the menu's prompt and its Exit jump are filled in when a
// conversation begins.
monogatari.dialog = {
  // Registers a talkable entity:
  // { name, lines: [...], topics: { id: { lines: [...], unlockOnLine: 0 | unlockOnExit: true } } }.
  register: (id, entity) => {
    dialogEntities[id] = entity;
  },

  // Prepares a conversation with an entity and fills the shared choice menu.
  // Call it from a choice's onChosen right before its Do jumps to DialogLoop.
  begin: (id, returnLabel) => {
    const entity = dialogEntities[id];

    if (!entity) {
      monogatari.debug.log(`Dialog: there is no entity '${id}'`);
      return;
    }

    dialogState = { id, returnLabel, line: 0, topic: null };

    // The menu's prompt shows the first line, and its Exit option jumps back
    // to this conversation's own return label.
    dialogChoices.Choice.Dialog = `centered ${escapeHtml(entity.name)}: ${escapeHtml(entity.lines[0])}`;
    dialogChoices.Choice.Exit.Do = `jump ${returnLabel}`;

    unlockRevealedTopics();
    rewireTalkForInput();
  },

  // Whether a conversation is open.
  open: () => dialogState !== null,

  // The conversation's current lines: the topic's when one is open.
  currentLines: () => {
    if (!dialogState) {
      return [];
    }

    const entity = dialogEntities[dialogState.id];
    return dialogState.topic ? entity.topics[dialogState.topic].lines : entity.lines;
  },

  // Moves the conversation to the next line (the last line repeats).
  next: () => {
    if (!dialogState) {
      return;
    }

    const entity = dialogEntities[dialogState.id];
    const lines = monogatari.dialog.currentLines();
    dialogState.line = Math.min(dialogState.line + 1, lines.length - 1);
    dialogChoices.Choice.Dialog = `centered ${escapeHtml(entity.name)}: ${escapeHtml(lines[dialogState.line])}`;

    unlockRevealedTopics();
    rewireTalkForInput();
  },

  // Ends the conversation. Topics marked unlockOnExit unlock here, so the
  // next conversation offers them.
  end: () => {
    if (dialogState) {
      const entity = dialogEntities[dialogState.id];

      if (entity && entity.topics) {
        Object.entries(entity.topics).forEach(([topicId, topic]) => {
          if (topic.unlockOnExit === true) {
            monogatari.dialog.unlockTopic(dialogState.id, topicId);
          }
        });
      }
    }

    dialogState = null;
  },

  // Unlocks a topic so the conversation menu offers it.
  unlockTopic: (entityId, topicId) => {
    const progress = readDialogProgress();
    progress.unlocked[`${entityId}.${topicId}`] = true;
    writeDialogProgress(progress);
  },

  // Whether the current conversation can offer a topic right now.
  canAsk: (topicId) => {
    if (!dialogState || dialogState.topic === topicId) {
      return false;
    }

    return readDialogProgress().unlocked[`${dialogState.id}.${topicId}`] === true;
  },

  // Switches the conversation to one of the entity's topics.
  askTopic: (topicId) => {
    if (!dialogState) {
      return;
    }

    const entity = dialogEntities[dialogState.id];
    const topic = entity.topics ? entity.topics[topicId] : undefined;

    if (!topic) {
      monogatari.debug.log(`Dialog: entity '${dialogState.id}' has no topic '${topicId}'`);
      return;
    }

    dialogState.topic = topicId;
    dialogState.line = 0;
    dialogChoices.Choice.Dialog = `centered ${escapeHtml(entity.name)}: ${escapeHtml(topic.lines[0])}`;
    rewireTalkForInput();
  },

  // Locks every topic again: a new game starts fresh.
  reset: () => {
    writeDialogProgress({ unlocked: {} });
  },
};

// The demo entity. Register your own entities the same way.
monogatari.dialog.register('voice', {
  name: 'The Voice',
  lines: [
    'Who is there?',
    'You should not be here.',
    'Leave, before the room remembers you too.',
  ],
});

// The spirit that arrives after the light spell is cast. Its first line
// mentions the void, which unlocks the 'void' topic right in that same
// conversation.
monogatari.dialog.register('spirit', {
  name: 'Spirit',
  lines: [
    'Things here are only shadows',    'This place is the void.',
  ],
  topics: {
    void: {
      lines: [
        'You do not know the void',
        'Who are you?',
        'The room is small, but names hold well here.',
      ],
      unlockOnLine: 1,
      // The question line: pressing Talk there leads to the name input.
      inputLine: { index: 1, label: 'AskName' },
    },
  },
});

// ---------------------------------------------------------------------------
// Ads
// ---------------------------------------------------------------------------
// Google AdSense placeholders. The publisher id is defined once here; replace
// it with your own (ca-pub-...). The loader script is injected only in the web
// build: the desktop app removes the placeholders and never requests ads. The
// slots themselves are small and sit out of the story's way (see index.html
// and style/main.css).

// TODO: Replace with your AdSense publisher id.
const AD_CLIENT = 'ca-pub-XXXXXXXXXXXXXXXX';

// Whether the game is running inside the desktop app (Electron/Electrobun).
const isDesktopApp = () => typeof navigator !== 'undefined' && /Electron|electrobun/i.test(navigator.userAgent);

// Loads the AdSense script (once) and asks it to fill every placeholder.
const setupAds = () => {
  const placeholders = document.querySelectorAll('[data-ad-placeholder]');

  if (isDesktopApp()) {
    placeholders.forEach((placeholder) => placeholder.remove());
    return;
  }

  if (!document.querySelector('script[data-adsense]')) {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CLIENT}`;
    script.setAttribute('data-adsense', '');
    document.head.appendChild(script);
  }

  placeholders.forEach((placeholder) => {
    const slot = placeholder.querySelector('ins.adsbygoogle');

    if (!slot) {
      return;
    }

    slot.setAttribute('data-ad-client', AD_CLIENT);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
      // A failing ad must never break the game.
      monogatari.debug.log('AdSense push failed:', error);
    }
  });
};

// The ads API the rest of the game can use.
monogatari.ads = {
  setup: setupAds,

  // Hides or shows the in-game ad placeholder.
  hideGameAd: () => document.getElementById('ad-game')?.classList.add('hidden'),
  showGameAd: () => document.getElementById('ad-game')?.classList.remove('hidden'),
};

// ---------------------------------------------------------------------------
// Legal links
// ---------------------------------------------------------------------------
// Small, quiet links to the contact and privacy policy pages on the main menu.

const setupLegalLinks = () => {
  const screen = document.querySelector('[data-screen="main"]');

  if (!screen || screen.querySelector('[data-legal]')) {
    return;
  }

  const links = document.createElement('div');
  links.setAttribute('data-legal', '');
  links.innerHTML = `
    <a href="./contact.html">Contact</a>
    <a href="./privacy.html">Privacy Policy</a>
  `;
  screen.appendChild(links);
};

$_ready(() => {
  // 2. Inside the $_ready function:

  // Starting a new game closes the reader, hides the HUD, resets the choice
  // menus, cancels any pending spell event and ends any conversation.
  monogatari.on('click', '[data-action="start"]', () => {
    closeReader();
    monogatari.hud.hide();
    monogatari.choices.reset();
    monogatari.spells.cancelAwait();
    monogatari.dialog.end();
    monogatari.dialog.reset();
  });

  monogatari.init('#monogatari').then(() => {
    // 3. Inside the init function:

    // Give new players their starting inventory: a single note.
    if (typeof monogatari.storage(INVENTORY_KEY) === 'undefined') {
      writeInventory({
        starting_note: {
          name: 'note',
          description: 'A note of paper.',
          text: STARTING_NOTE_TEXT,
        },
      });
    }

    // Older saves may have the note without its written content: add it back.
    const inventory = readInventory();
    if (inventory.starting_note && typeof inventory.starting_note.text === 'undefined') {
      inventory.starting_note.text = STARTING_NOTE_TEXT;
      writeInventory(inventory);
    }

    // Give new players their starting attributes: 100/100 HP, 30/30 SP and
    // 0 coins.
    if (typeof monogatari.storage(PLAYER_KEY) === 'undefined') {
      writePlayer({ ...DEFAULT_PLAYER });
    }

    // Give new players their unassigned profile fields: name and age.
    if (typeof monogatari.storage(PLAYER_DATA_KEY) === 'undefined') {
      writePlayerData({ ...DEFAULT_PLAYER_DATA });
    }

    // The HUD starts hidden; the flag decides when it shows later.
    if (typeof monogatari.storage(HUD_KEY) === 'undefined') {
      writeHud({ ...DEFAULT_HUD });
    }

    // The choice registry starts empty: options load as progress occurs.
    if (typeof monogatari.storage(CHOICES_KEY) === 'undefined') {
      writeChoices({ ...DEFAULT_CHOICES });
    }

    // The player starts knowing the light spell.
    if (typeof monogatari.storage(SPELLS_KEY) === 'undefined') {
      writeSpells({ ...DEFAULT_SPELLS });
    }

    // The dialog topics start locked: conversations unlock them.
    if (typeof monogatari.storage(DIALOG_KEY) === 'undefined') {
      writeDialogProgress({ unlocked: {} });
    }

    renderHud();

    // A new game starts with the reader closed.
    closeReader();

    // Set up the ad placeholders (web build only).
    setupAds();

    // Add the contact and privacy policy links to the main menu.
    setupLegalLinks();
  });
});
