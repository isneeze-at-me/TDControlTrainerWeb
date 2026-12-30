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
    {title:'Practice Opening the Off-Screen Menu', body:'If you’re ready, try opening the real TD Control menu by looking just below the middle of your screen. Close it or look back at the trainer when you’re done. You can practice again as often as you like.', instruction:'When you’re done practicing, select Next to return to the main menu.', scene:'practice'}
  ]},
  {id:2,title:'Dashboard',summary:'Explore system tools and settings.',pages:[
    {title:'Find the Off-Screen Menu',body:'To get to the Dashboard, first open the Off-Screen Menu by looking just below the middle of the bottom edge of your screen.',instruction:'Select the highlighted Look Below the Screen button in the trainer.',scene:'reveal',action:'reveal'},
    {title:'Open the Dashboard',body:"Now that the Off-Screen Menu is open, let’s use it to open the Dashboard, where TD Control keeps its tools and settings.",instruction:'Select the highlighted Dashboard button in the simulated menu.',scene:'menu',highlight:'dashboard',action:'dashboard'},
    {title:'Dashboard Overview',body:"The Dashboard brings useful tools together in one place. Let’s look at what each button does and when you might need it.",scene:'dashboard'},
    {title:'Copy',body:"Imagine you’ve selected a website address to share. Copy remembers that address so you can paste it somewhere else. The original stays where it is.",scene:'dashboard',highlight:'copy'},
    {title:'Cut',body:'Cut is useful when you want to move selected text rather than make a copy. For example, you can cut a sentence from one part of a document and paste it into another.',scene:'dashboard',highlight:'cut'},
    {title:'Paste',body:'After copying or cutting something, choose where you want it to go and use Paste. For example, you could paste a copied website address into a message.',scene:'dashboard',highlight:'paste'},
    {title:'Quick Calibration',body:'If buttons aren’t responding where you expect, Quick Calibration lets you check and improve your accuracy without opening Settings.',scene:'dashboard',highlight:'calibrate'},
    {title:'Notepad',body:"Notepad gives you a place to write and edit text using your eyes. We’ll explore the keyboard and its controls later.",scene:'dashboard',highlight:'notepad'},
    {title:'Settings',body:"Settings lets you adjust TD Control to suit the way you use your computer. We’ll explore these options in later lessons.",scene:'dashboard',highlight:'settings'},
    {title:'Sleep',warning:true,body:'Sleep saves power during longer breaks. Before using it, make sure you have a reliable way to wake your device again.',scene:'dashboard',highlight:'sleep'},
    {title:'Help',body:'If you’re not sure how to use a Dashboard control, Help explains the available features.',scene:'dashboard',highlight:'help'},
    {title:'Exit or Restart',warning:true,body:'Exit or Restart affects TD Control itself, not just this menu. Exiting may leave you without eye-gaze control. Make sure you have a reliable way to restart TD Control before using this option.',scene:'dashboard',highlight:'exit'},
    {title:'Close',body:"Use Close when you’re finished with the Dashboard. It takes you back to what you were doing without turning off TD Control.",scene:'dashboard',highlight:'close'},
    {title:'Practice',body:"Try opening the real Dashboard from the Off-Screen Menu. When you’re done, use Close, not Exit or Restart, to return to the trainer.",instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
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
  {id:'help',label:'Help'},
  {id:'keyboard',label:'Keyboard'},
  {id:'switcher',label:'Switcher'},
  {id:'dashboard',label:'Dashboard'},
  {id:'pause',label:'Pause Gaze'},
  {id:'continuous',label:'Continuous Mode'}
];


// Dashboard review uses the desktop trainer's original icon names and lesson
// order. Its labeled practice layout is independent of the real TD interface.
window.TRAINER_DASHBOARD = [
  {id:'exit',label:'Exit or Restart'},
  {id:'copy',label:'Copy'},
  {id:'cut',label:'Cut'},
  {id:'paste',label:'Paste'},
  {id:'help',label:'Help'},
  {id:'close',label:'Close'},
  {id:'calibrate',label:'Quick Calibration'},
  {id:'notepad',label:'Notepad'},
  {id:'settings',label:'Settings'},
  {id:'sleep',label:'Sleep'}
];
