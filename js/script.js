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

monogatari.script({
  'Start': [
    'jump StartRoom',
  ],

  'StartRoom': [
    'show scene #000000 with fadeIn',
    'You wake up in a black room.',
    {
      'Choice': {
      'Dialog':'What do you want to do?',
      'Remember': {
        'Text': 'Try to remember how you got here.',
        'Do': 'jump Remember',
      },
    },
  },
  ],

   'Remember': [
    'show scene #000000 with fadeIn',
    '...You can\'t remember anything...',
    {
      'Choice': {
        'Dialog': 'What do you want to do?',
        'Remember': {
        'Text': 'Try to remember how you got here.',
        'Do': 'jump Remember',
      },
      },
    },
  ],
});
