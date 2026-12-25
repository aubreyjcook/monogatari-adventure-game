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
// The HUD (inventory and player panels) is hidden by default. The flag below
// controls when it becomes displayed; the story can flip it later with
// monogatari.hud.show() / monogatari.hud.hide().

const HUD_KEY = 'hud';

const DEFAULT_HUD = {
  visible: false,
};

const readHud = () => {
  const hud = monogatari.storage(HUD_KEY);
  return typeof hud === 'object' && hud !== null ? hud : { ...DEFAULT_HUD };
};

const writeHud = (hud) => {
  monogatari.storage({ [HUD_KEY]: hud });
};

// Draws or removes the HUD panels according to the flag.
const renderHud = () => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  if (readHud().visible === true) {
    renderInventory();
    renderPlayer();
  } else {
    screen.querySelector('[data-inventory]')?.remove();
    screen.querySelector('[data-player]')?.remove();
  }
};

// The HUD flag API the rest of the game can use.
monogatari.hud = {
  // Whether the HUD is currently set to be displayed.
  visible: () => readHud().visible === true,

  // Displays the HUD (and keeps it displayed from now on).
  show: () => {
    writeHud({ visible: true });
    renderHud();
  },

  // Hides the HUD.
  hide: () => {
    writeHud({ visible: false });
    renderHud();
  },

  // Redraws the HUD according to the flag.
  refresh: renderHud,
};

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
// The inventory is kept in the game's storage so it persists with saves. The
// only starting item is a note, which does nothing special yet.

const INVENTORY_KEY = 'inventory';

const readInventory = () => {
  const inventory = monogatari.storage(INVENTORY_KEY);
  return typeof inventory === 'object' && inventory !== null ? inventory : {};
};

const writeInventory = (inventory) => {
  monogatari.storage({ [INVENTORY_KEY]: inventory });
};

// Draws the inventory panel on the game screen.
const renderInventory = () => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  let panel = screen.querySelector('[data-inventory]');

  if (!panel) {
    panel = document.createElement('div');
    panel.setAttribute('data-inventory', '');
    screen.appendChild(panel);
  }

  const items = readInventory();

  panel.innerHTML = `
    <div class="inventory-title">Inventory</div>
    <div class="inventory-items">
      ${Object.values(items).map((item) => `<div class="inventory-item">${item.name}</div>`).join('')}
    </div>
  `;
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
// with saves. Both start full: 100/100 HP and 30/30 SP.

const PLAYER_KEY = 'player';

const DEFAULT_PLAYER = {
  hp: 100,
  maxHp: 100,
  sp: 30,
  maxSp: 30,
};

const readPlayer = () => {
  const player = monogatari.storage(PLAYER_KEY);
  return typeof player === 'object' && player !== null ? player : { ...DEFAULT_PLAYER };
};

const writePlayer = (player) => {
  monogatari.storage({ [PLAYER_KEY]: player });
};

// Draws the player's profile (name, age) and attributes (HP, SP) on the game
// screen. Unassigned profile fields show as a dash until another process
// assigns them.
const renderPlayer = () => {
  const screen = document.querySelector('[data-screen="game"]');

  if (!screen) {
    return;
  }

  let panel = screen.querySelector('[data-player]');

  if (!panel) {
    panel = document.createElement('div');
    panel.setAttribute('data-player', '');
    screen.appendChild(panel);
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
  `;
};

// The player API the rest of the game can use.
monogatari.player = {
  // The current attributes: { hp, maxHp, sp, maxSp }.
  stats: readPlayer,

  hp: () => readPlayer().hp,
  sp: () => readPlayer().sp,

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

$_ready(() => {
  // 2. Inside the $_ready function:

  monogatari.init('#monogatari').then(() => {
    // 3. Inside the init function:

    // Give new players their starting inventory: a single note.
    if (typeof monogatari.storage(INVENTORY_KEY) === 'undefined') {
      writeInventory({
        note: {
          name: 'note',
          description: 'A folded note. It does nothing special yet.',
        },
      });
    }

    // Give new players their starting attributes: 100/100 HP and 30/30 SP.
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

    renderHud();
  });
});
