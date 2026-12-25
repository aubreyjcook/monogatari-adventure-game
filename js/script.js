/* global monogatari */

// Define the messages used in the game.
monogatari.action('message').messages({

});

// Define the notifications used in the game
monogatari.action('notification').notifications({

});

// Define the images that will be available on your game's image gallery
monogatari.assets('gallery', {

});

// Define the music used in the game.
monogatari.assets('music', {

});

// Define the voice files used in the game.
monogatari.assets('voices', {

});

// Define the sounds used in the game.
monogatari.assets('sounds', {

});

// Define the videos used in the game.
monogatari.assets('videos', {

});

// Define the images used in the game.
monogatari.assets('images', {

});

// Define the backgrounds for each scene.
monogatari.assets('scenes', {

});

// Define the Characters
monogatari.characters({
  'spirit': {
    name: 'Spirit',
    color: '#5b5b5b',
    sprites: {
      default: 'spirit.png',
    },
  },
});

// Clear the centered prompt when a choice is picked, before its jump runs,
// so the next line doesn't overlap it.
const clearCenteredDialog = () => {
  monogatari.element().find('[data-component="centered-dialog"]').remove();
};

// The choice menus are progressive: an option only shows once its id has been
// unlocked with monogatari.choices.unlock(id). At the start of a new game
// nothing is unlocked; events in the story load the options one by one.

// The first option: shown once it is unlocked. The first pick enters the
// remember/rub-head loop; every pick inside the loop counts toward the
// recall. The no-op onRevert keeps the pick reversible.
const optionRemember = {
  'Text': 'Try to remember how you got here.',
  'Do': 'jump AfterRemember',
  'Condition': () => monogatari.choices.unlocked('remember'),
  'onChosen': () => {
    clearCenteredDialog();

    if (monogatari.choices.unlocked('rubHead')) {
      // Already in the loop: this pick counts toward the recall.
      monogatari.choices.countLoop();
    } else {
      // Progress: the first pick enters the loop and reveals the other option.
      monogatari.choices.unlock('rubHead');
    }
  },
  'onRevert': () => {},
};

// The second option: only shows once the 'remember' pick has unlocked it.
const optionRubHead = {
  'Text': 'Rub your head.',
  'Do': 'jump AfterRubHead',
  'Condition': () => monogatari.choices.unlocked('rubHead'),
  'onChosen': () => {
    clearCenteredDialog();

    // In the loop: this pick counts toward the recall.
    monogatari.choices.countLoop();
  },
  'onRevert': () => {},
};

// The choice menu shown after each room line. Every option is declared here,
// and the engine hides the ones whose Condition is not met yet.
const startRoomChoices = {
  'Choice': {
    'Dialog': 'centered What do you want to do?',
    'Remember': optionRemember,
    'RubHead': optionRubHead,
  },
};

// The menu shown when the recall begins: the old options are gone and a
// single new one has appeared.
const recallChoices = {
  'Choice': {
    'Dialog': 'centered Try to remember...',
    'iRemember': {
      'Text': 'Remember how to make light.',
      'Do': 'jump Remembered',
      'onChosen': clearCenteredDialog,
      'onRevert': () => {},
    },
  },
};

// ---------------------------------------------------------------------------
// Dialog system
// ---------------------------------------------------------------------------
// Talking to an entity. Begin a conversation from any choice: call
// monogatari.dialog.begin(entityId, returnLabel) in the option's onChosen and
// 'jump DialogLoop' as its Do. After each line the player picks 'Talk' (next
// line) or 'Exit' (back to returnLabel, set automatically by begin()).

const dialogChoices = {
  'Choice': {
    // Filled in by monogatari.dialog.begin() / next() with the current line.
    'Dialog': 'centered ...',
    'Talk': {
      'Text': 'Talk',
      'Do': 'jump DialogNext',
      'onChosen': clearCenteredDialog,
      'onRevert': () => {},
    },
    'Exit': {
      'Text': 'Exit',
      // Replaced by monogatari.dialog.begin() with the conversation's return
      // label. Conversations are only reachable through begin(), which sets
      // it before the menu ever shows.
      'Do': 'jump DialogLoop',
      'onChosen': () => {
        clearCenteredDialog();
        monogatari.dialog.end();
      },
      'onRevert': () => {},
    },
  },
};

// The choice the player gets when the spirit arrives.
const spiritChoices = {
  'Choice': {
    'Dialog': 'centered What do you want to do?',
    'TalkToSpirit': {
      'Text': 'Talk to the spirit.',
      'Do': 'jump DialogLoop',
      'onChosen': () => {
        clearCenteredDialog();
        monogatari.dialog.begin('spirit', 'AfterSpirit');
      },
      'onRevert': () => {},
    },
  },
};

// ---------------------------------------------------------------------------
// Spell-cast event
// ---------------------------------------------------------------------------
// A reusable event that expects the player to cast a spell through the spell
// menu (the bottom-right drop-down) before the story advances. See the
// `SpellEvent` label below: any point in the script can wait for a spell with
// 'jump SpellEvent', and casting branches by the spell's id, like a decision.

monogatari.script({
  // The game starts here: the player begins in the black room.
  'Start': [
    'jump StartRoom',
  ],

  'StartRoom': [
    'show scene #000000 with fadeIn',
    'centered You wake up in a black room.',
    'centered You feel disoriented.',
    {
      // Progress: when the first "What do you want to do?" prompt shows,
      // the first option is loaded into the menu.
      'Function': {
        'Apply': () => {
          monogatari.choices.unlock('remember');
        },
        'Revert': () => {},
      },
    },
    startRoomChoices,
  ],

  'Remember': [
    'show scene #000000 with fadeIn',
    'centered ...You can\'t remember anything...',
    startRoomChoices,
  ],

  'RubHead': [
    'show scene #000000 with fadeIn',
    'centered You feel your head, but nothing happens.',
    startRoomChoices,
  ],

  // After a loop pick: go back to the loop, or move on to the recall scene
  // once the loop has run three times.
  'AfterRemember': [
    {
      'Conditional': {
        'Condition': () => monogatari.choices.recalled(),
        'True': 'jump Recall',
        'False': 'jump Remember',
      },
    },
  ],

  'AfterRubHead': [
    {
      'Conditional': {
        'Condition': () => monogatari.choices.recalled(),
        'True': 'jump Recall',
        'False': 'jump RubHead',
      },
    },
  ],

  // The new scene: the menu has cleared and only the new option remains.
  'Recall': [
    'show scene #000000 with fadeIn',
    'centered You start to recall something...',
    'centered ...You remember that you know a way to make... Light?',
    recallChoices,
  ],

  // Placeholder destination for the "I remember!" option.
  'Remembered': [
    'centered You remember...',
    {
      // Progress: reaching the point where the player remembers how to make
      // light reveals the spell menu. The other HUD parts are revealed at
      // their own steps.
      'Function': {
        'Apply': () => {
          monogatari.hud.show('spells');
        },
        'Revert': () => {},
      },
    },
    'centered ...something about light.',
    'jump SpellEvent',
  ],

  // The spell-cast event: the message shows, the game waits for the player
  // to click a spell in the spell menu, and the cast branches by the spell's
  // id. Add new spells by adding a branch line below and a matching
  // `Cast<Spell>` label.
  'SpellEvent': [
    'centered now try casting a spell...',
    {
      'Function': {
        'Apply': () => {
          // Wait for a click on a spell in the spell menu.
          monogatari.spells.awaitCast();
          return false;
        },
        'Revert': () => {
          monogatari.spells.cancelAwait();
        },
      },
    },
    {
      'Conditional': {
        // The id of the cast spell picks the branch, like a decision.
        'Condition': () => monogatari.spells.lastCast(),
        'light': 'jump CastLight',
        // Future spells, e.g.:
        // 'shield': 'jump CastShield',
        'False': 'jump SpellEvent',
      },
    },
  ],

  // Where the story goes after a spell is cast. Each spell gets its own
  // label; this is where its effect and the next transition live.
  'CastLight': [
    'show scene #1a1a1a with fadeIn',
    'centered Some light enters the room.',
    'centered You\'re just able to make out what\'s in front of you.',
    {
      'Function': {
        'Apply': () => {
          monogatari.hud.show('inventory');
        },
        'Revert': () => {},
      },
    },
    'centered You check around on your person. You remember you have something with you...',
    'show character spirit default with fadeIn',
    'centered A faint gray shape drifts into view.',
    'centered Spirit: You... you can see me?',
    spiritChoices,
  ],

  // After the conversation with the spirit ends.
  'AfterSpirit': [
    'hide character spirit with fadeOut',
    'centered The spirit fades back into the dark.',
    'end',
  ],

  // The conversation loop: shows the current line, then the Talk/Exit choice.
  'DialogLoop': [
    dialogChoices,
  ],

  // 'Talk': move to the next line and show the menu again.
  'DialogNext': [
    {
      'Function': {
        'Apply': () => {
          monogatari.dialog.next();
        },
        'Revert': () => {},
      },
    },
    'jump DialogLoop',
  ],
});
