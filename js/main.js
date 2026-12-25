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
    renderInventory();
  },

  // Removes an item by its id.
  remove: (id) => {
    const inventory = readInventory();
    delete inventory[id];
    writeInventory(inventory);
    renderInventory();
  },

  // Redraws the inventory panel.
  refresh: renderInventory,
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

    renderInventory();
  });
});
