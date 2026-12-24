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
  // The game starts here: the player begins in the green room.
  'Start': [
    'jump GreenRoom',
  ],

  // The green room: the player can go to the blue room.
  'GreenRoom': [
    'show scene #4caf50 with fadeIn',
    'You are in the green room.',
    {
      'Choice': {
        'Dialog': 'Where do you want to go?',
        'Blue': {
          'Text': 'Go to the blue room',
          'Do': 'jump BlueRoom',
        },
      },
    },
  ],

  // The blue room: the player can go back to the green room.
  'BlueRoom': [
    'show scene #2196f3 with fadeIn',
    'You are in the blue room.',
    {
      'Choice': {
        'Dialog': 'Where do you want to go?',
        'Green': {
          'Text': 'Go back to the green room',
          'Do': 'jump GreenRoom',
        },
      },
    },
  ],
});
