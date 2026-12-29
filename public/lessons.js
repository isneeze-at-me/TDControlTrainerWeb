'use strict';
window.TRAINER_CHAPTERS = [
  {id:1, title:'Off-Screen Menu', summary:'Find the menu and learn what each tool does.', pages:[
    {title:'Find the Off-Screen Menu', body:'TD Control keeps its menus out of the way until you need them. To open the Off-Screen Menu, look just below the middle of the bottom edge of your screen.', instruction:'Here in the trainer, select the highlighted Look Below the Screen button to see what happens.', scene:'reveal', action:'reveal'},
    {title:'Off-Screen Menu overview', body:"Think of the Off-Screen Menu as your starting point for TD Control. It lets you open tools without leaving what you are doing. Let’s look at each button.", scene:'menu'},
    {title:'Help', body:"If you’re unsure what a button does, Help is a good place to start. It explains how to use TD Control.", scene:'menu', highlight:'help'},
    {title:'Keyboard', body:'Want to write an email, search the web or type a message? The Keyboard lets you type in Windows apps using your eyes. It also includes Notepad for writing notes.', scene:'menu', highlight:'keyboard'},
    {title:'Switcher', body:'TD Switcher helps you move between apps and open the ones you use most. You can keep shortcuts to your favorite apps, such as your communication app or web browser, in one convenient place.', scene:'menu', highlight:'switcher'},
    {title:'Dashboard', body:'The Dashboard is where you can check your eye-tracking accuracy, change settings, and access other tools. It also includes options to put your computer to sleep or exit or restart TD Control.', scene:'menu', highlight:'dashboard'},
    {title:'Pause Gaze', body:'Sometimes you just want to read or watch something without selecting anything. Pause Gaze lets you do that. An orange line at the bottom tells you gaze is paused. To start using your eyes again, look below the screen and select Resume Gaze.', scene:'menu', highlight:'pause'},
    {title:'Continuous Mode', body:'Continuous Mode is useful when you want to repeat the same mouse action. The pointer follows your eyes like a regular mouse. Depending on your settings, you may see the Modes button instead. We’ll explore the different modes in Chapter 8.', scene:'menu', highlight:'continuous'},
    {title:'Practice Opening the Off-Screen Menu', body:'If you’re ready, try opening the real TD Control menu by looking just below the middle of your screen. Close it or look back at the trainer when you’re done. You can practice again or select Next to move on.', scene:'practice'}
  ]},
  {id:2,title:'Dashboard',summary:'Explore system tools and settings.'},
  {id:3,title:'Quick Calibrate',summary:'Learn how to check and improve accuracy.'},
  {id:4,title:'Pause Gaze',summary:'Rest your eyes and resume when ready.'},
  {id:5,title:'Device Sleep',summary:'Learn about sleep and waking your device.'},
  {id:6,title:'Keyboard',summary:'Practice typing with your eyes.'},
  {id:7,title:'Switcher',summary:'Move between open applications.'},
  {id:8,title:'Interaction Modes',summary:'Explore the different ways to interact.'},
  {id:9,title:'Interaction Menu Details',summary:'Learn individual mouse actions.'},
  {id:10,title:'Continuous Mode',summary:'Practice repeated cursor actions.'},
  {id:11,title:'Repeat Click Mode',summary:'Learn repeated click interaction.'}
];
window.TRAINER_MENU = [
  {id:'help',glyph:'?',label:'Help'},
  {id:'keyboard',glyph:'⌨',label:'Keyboard'},
  {id:'switcher',glyph:'▤',label:'Switcher'},
  {id:'dashboard',glyph:'▦',label:'Dashboard'},
  {id:'pause',glyph:'Ⅱ',label:'Pause Gaze'},
  {id:'continuous',glyph:'↻',label:'Continuous Mode'}
];
