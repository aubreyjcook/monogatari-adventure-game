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

// The two options the player can pick after each room line. The no-op
// onRevert keeps each option reversible, so the Back button still works.
const optionRemember = {
  'Text': 'Try to remember how you got here.',
  'Do': 'jump Remember',
  'onChosen': clearCenteredDialog,
  'onRevert': () => {},
};

const optionRubHead = {
  'Text': 'Rub your head.',
  'Do': 'jump RubHead',
  'onChosen': clearCenteredDialog,
  'onRevert': () => {},
};

// The choice menu shown after each room line.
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
