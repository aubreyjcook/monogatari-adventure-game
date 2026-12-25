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

});

// Clear the centered prompt when a choice is picked, before its jump runs,
// so the next line doesn't overlap it.
const clearCenteredDialog = () => {
  monogatari.element().find('[data-component="centered-dialog"]').remove();
};

// The choice menus are progressive: an option only shows once its id has been
// unlocked with monogatari.choices.unlock(id). At the start of a new game
// nothing is unlocked; events in the story load the options one by one.

// The first option: shown once it is unlocked, and picking it unlocks the
// second one. The no-op onRevert keeps the pick reversible.
const optionRemember = {
  'Text': 'Try to remember how you got here.',
  'Do': 'jump Remember',
  'Condition': () => monogatari.choices.unlocked('remember'),
  'onChosen': () => {
    clearCenteredDialog();

    // Progress: having tried to remember reveals the other option.
    monogatari.choices.unlock('rubHead');
  },
  'onRevert': () => {},
};

// The second option: only shows once the 'remember' pick has unlocked it.
const optionRubHead = {
  'Text': 'Rub your head.',
  'Do': 'jump RubHead',
  'Condition': () => monogatari.choices.unlocked('rubHead'),
  'onChosen': clearCenteredDialog,
  'onRevert': () => {},
};

// The choice menu shown after each room line. Every option is declared here,
// and the engine hides the ones whose Condition is not met yet.
const roomChoices = {
  'Choice': {
    'Dialog': 'centered What do you want to do?',
    'Remember': optionRemember,
    'RubHead': optionRubHead,
  },
};

monogatari.script({
  // The game starts here: the player begins in the black room.
  'Start': [
    'jump StartRoom',
  ],

  'StartRoom': [
    'show scene #000000 with fadeIn',
    'centered You wake up in a black room.',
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
    roomChoices,
  ],

  'Remember': [
    'show scene #000000 with fadeIn',
    'centered ...You can\'t remember anything...',
    roomChoices,
  ],

  'RubHead': [
    'show scene #000000 with fadeIn',
    'centered You feel your head, but nothing happens.',
    roomChoices,
  ],
});
