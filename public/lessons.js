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
    {title:'Practice',body:"Try opening the real Dashboard from the Off-Screen Menu.",instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
  {id:3,title:'Quick Calibrate',summary:'Learn how to check and improve accuracy.',pages:[
    {title:'Calibration Overview',body:"Have you ever looked at a button but the computer thought you were looking somewhere else? Calibration helps TD Control work out exactly where you're looking.",scene:'practice'},
    {title:'Open the Dashboard',body:"Let's open Quick Calibration. In the Off-Screen Menu, select the highlighted Dashboard button.",instruction:'Select Dashboard in the trainer.',scene:'menu',highlight:'dashboard',action:'dashboard'},
    {title:'Quick Calibration',body:'Quick Calibration lets you check your accuracy without going through Settings.',instruction:'Select the highlighted Quick Calibration button.',scene:'dashboard',highlight:'calibrate',action:'calibrate'},
    {title:'Track Status',body:"Before checking accuracy, check your position. Track Status shows whether the eye tracker can see your eyes and whether you're at a suitable distance.",scene:'track-status',example:'overview'},
    {title:'Live Eye Tracking Dots',body:"The white dots show the position of the eyes detected by the tracker, not where you're looking on the screen. They help you see whether your eyes are too high, low, left or right.",scene:'track-status',example:'eyes'},
    {title:'Proximity Indicator',body:'The white arrow tells you how far you are from the eye tracker. Too high means too close; too low means too far away. Aim for the middle of the green area.',scene:'track-status',example:'distance'},
    {title:'Optimal Position',body:'For the best results, aim for both eye dots near the center and the arrow near the middle of the green area. If you need help adjusting your position or device, ask someone before continuing.',scene:'track-status',example:'optimal'},
    {title:'Test Calibration',body:"Look at the small dots inside the dotted circles. The orange indicator shows where TD Control thinks you're looking. In this trainer the indicator is simulated.",scene:'calibration-test',example:'good'},
    {title:'Good Calibration',body:"When you look at the center, the orange indicator should be inside the dotted circle. That's a useful sign that TD Control is tracking your gaze accurately.",scene:'calibration-test',example:'good'},
    {title:'Poor Calibration',body:'If the orange indicator often falls outside the dotted circle, check your position first. A new calibration may help.',scene:'calibration-test',example:'poor'},
    {title:'Helpful Tip',body:"Calibration isn't a test of your ability. If selecting things feels difficult, you can try calibrating again, even if the orange indicator is inside the circle.",scene:'calibration-test',example:'good'},
    {title:'Start Calibration',body:"Let's see how a new calibration works.",instruction:'Select Calibrate.',scene:'calibration-test',example:'good',action:'start-calibration'},
    {title:'Center Target',body:'In real TD Control, look at the center dot until it blinks and disappears.',instruction:'Here in the trainer, select the orange dot.',scene:'calibration-targets',action:'center-target'},
    {title:'Corner Targets',body:'In real TD Control, look at each orange dot until it blinks and disappears.',instruction:'Here, select all four dots in any order.',scene:'calibration-targets',action:'corner-targets'},
    {title:'Check Your Results',body:"After calibration, the test screen returns. Look at the targets again to see whether the orange indicator is closer to where you're looking.",scene:'calibration-test',example:'good'},
    {title:'Recalibrate',body:"If your accuracy still isn't comfortable, you can select Calibrate and try again.",scene:'calibration-test',example:'good',review:'Calibrate'},
    {title:'Close Calibration',body:"When you're happy with the results, select Close to return to what you were doing.",instruction:'Select Close in the trainer.',scene:'calibration-test',example:'good',action:'close-calibration'},
    {title:'Practice',body:"If you're ready, try Quick Calibration in real TD Control. Check your position and accuracy, and recalibrate if needed. Close Quick Calibration to return to the trainer.",instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
  {id:4,title:'Pause Gaze',summary:'Rest your eyes and resume when ready.',catVideo:true,pages:[
    {title:'Pause Gaze Overview',body:"Sometimes you want to look at your screen without selecting anything. Pause Gaze lets you do that while keeping your computer awake. You can start using your eyes again whenever you're ready.",scene:'practice'},
    {title:'Why Pause Gaze?',body:'Imagine watching a movie, reading an article or looking at a photo. Pause Gaze gives you a chance to look around without accidentally clicking something.',scene:'cat-video'},
    {title:'Open the Off-Screen Menu',body:'Look below the middle of the bottom edge of your screen.',instruction:'Here in the trainer, select Look Below the Screen.',scene:'reveal',action:'reveal'},
    {title:'Pause Gaze',body:'Select the highlighted Pause Gaze button.',scene:'menu',highlight:'pause',action:'pause'},
    {title:'Gaze Is Paused',body:'Notice the orange line along the bottom of the screen. It tells you gaze is paused. You can look around without making selections.',scene:'paused',paused:true,flashPause:true},
    {title:'Resume Gaze',body:'Ready to use your eyes again? Look below the screen.',instruction:'In this exercise, select Look Below the Screen.',scene:'reveal',paused:true,action:'reveal'},
    {title:'Resume Interaction',body:'Select Resume Gaze. The orange line disappears and you can select things again.',scene:'resume',paused:true,action:'resume'},
    {title:'Helpful Tip',tip:true,body:"Want your battery to last longer? Pausing eye gaze when you’re reading, watching a video or otherwise not using TD Control can reduce its power consumption and help extend your device’s battery life. Resume gaze whenever you’re ready to interact again.",scene:'practice'},
    {title:'Practice',body:"Try pausing and resuming gaze in real TD Control if you're ready. Make sure the orange line disappears before returning to the trainer.",instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
  {id:5,title:'Device Sleep',summary:'Learn about sleep and waking your device.',pages:[
    {title:'Device Sleep Overview',body:"If you're taking a longer break, Sleep can help save battery power. Unlike Pause Gaze, Sleep turns off the display and stops eye control.",scene:'practice'},
    {title:'Why Use Sleep?',body:"Use Sleep when you won't need your computer for a while. If you just want to read, watch something or rest your eyes, Pause Gaze is the better choice.",scene:'practice'},
    {title:'Important Information',warning:true,body:'Before using Sleep, make sure you have a reliable way to wake your device. TD Control cannot wake a sleeping computer using eye gaze. Arrange help if you cannot use a physical wake control.',scene:'practice'},
    {title:'Open the Off-Screen Menu',body:"Let's practice safely in the trainer.",instruction:'Select Look Below the Screen to open the Off-Screen Menu.',scene:'reveal',action:'reveal'},
    {title:'Open the Dashboard',body:'Sleep is available in the Dashboard.',instruction:'Select the highlighted Dashboard button.',scene:'menu',highlight:'dashboard',action:'dashboard'},
    {title:'Sleep',body:'The moon icon opens the Sleep confirmation.',instruction:'Select the highlighted Sleep button.',scene:'dashboard',highlight:'sleep',action:'sleep'},
    {title:'Sleep Confirmation',body:'Sleep puts the device to sleep. Cancel keeps it awake. This is only a simulation, so your actual device will stay awake.',scene:'sleep-confirmation'},
    {title:'Confirm Sleep',body:"We're only demonstrating what happens. Your actual computer will stay awake.",instruction:'Select Sleep in the simulated confirmation.',scene:'sleep-confirmation',action:'confirm-sleep'},
    {title:'Device Sleeping',body:"This dark screen shows what a sleeping device looks like. In real TD Control you couldn't select Next with your eyes while asleep.",instruction:'Here, select Next to learn how to wake it.',scene:'device-sleeping'},
    {title:'Wake the Device',body:"A real sleeping device needs a way to wake it, such as a physical power button. If you can't operate it, arrange help.",instruction:'Select the simulated power button to see the device wake up.',scene:'wake-device',action:'wake-device'},
    {title:'Helpful Tip',tip:true,body:'If you need to start using your computer again independently with your eyes, choose Pause Gaze instead of Sleep.',scene:'practice'},
    {title:'Practice',warning:true,body:"If you have a reliable way to wake your device and you're ready, open the real Dashboard and select Sleep to see the confirmation. Choose Cancel, not Sleep, so you keep eye control. If you're unsure, skip this practice.",instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
  {id:6,title:'Keyboard',summary:'Practice typing with your eyes.',pages:[
    {title:'Keyboard Overview',body:"The Keyboard lets you write emails, search the web and type in Windows apps using your eyes. Let’s practice typing in the trainer first.",scene:'practice'},
    {title:'Open the Off-Screen Menu',body:'Look just below the middle of the bottom edge of the screen to open the Off-Screen Menu.',instruction:'Select Look Below the Screen in the trainer.',scene:'reveal',action:'reveal'},
    {title:'Open the Keyboard',body:'Select Keyboard from the Off-Screen Menu. It opens on top of the app you are using.',instruction:'Select the highlighted Keyboard button.',scene:'menu',highlight:'keyboard',action:'keyboard'},
    {title:'Keyboard Overview',body:'The letters are arranged like a familiar QWERTY keyboard. Select a letter to type it into the active text field. The trainer highlights the next key during each exercise.',scene:'keyboard'},
    {title:'Type a Word',body:'Let’s type the word cat. Select each letter in order. Watch the text appear in the practice field.',instruction:'Select C, A, then T.',scene:'keyboard',action:'keyboard-exercise',keys:['c','a','t'],samples:['c','ca','cat']},
    {title:'Space',body:'The long Space key inserts a space between words.',instruction:'Select Space to add a space after cat.',scene:'keyboard',initial:'cat',action:'keyboard-exercise',keys:['Space'],samples:['cat ']},
    {title:'Enter',body:'Enter starts a new line in a text editor. In some apps it may instead submit a form or send a message.',instruction:'Select Enter to start a new line.',scene:'keyboard',initial:'cat ',action:'keyboard-exercise',keys:['Enter'],samples:['cat \n']},
    {title:'Backspace',body:'Backspace removes the character immediately before the cursor. It is useful for correcting a typo.',instruction:'Select Backspace to change catt to cat.',scene:'keyboard',initial:'catt',action:'keyboard-exercise',keys:['Backspace'],samples:['cat']},
    {title:'Delete Word',body:'The ABC Delete Word key removes an entire word before the cursor, rather than one letter at a time.',instruction:'Select Delete Word to remove world.',scene:'keyboard',initial:'Hello world',action:'keyboard-exercise',keys:['Delete Word'],samples:['Hello ']},
    {title:'Shift',body:'Shift lets you type a capital letter. After typing that letter, the keyboard returns to lowercase.',instruction:'Select Shift, then H.',scene:'keyboard',action:'keyboard-exercise',keys:['Shift','h'],samples:['','H']},
    {title:'Caps Lock',body:'Use Caps Lock when you want to type several capital letters. Turn it off when you are done.',instruction:'Select Caps Lock, O, K, then Caps Lock again.',scene:'keyboard',action:'keyboard-exercise',keys:['Caps Lock','o','k','Caps Lock'],samples:['','O','OK','OK']},
    {title:'Word Predictions',body:'Predictions suggest words as you type. They can save you from selecting every letter. These three examples are scripted, not live predictions.',scene:'keyboard',initial:'hel',predictions:['hello','help','held'],highlight:'prediction'},
    {title:'Choose a Prediction',body:'Choose a suggested word when it matches what you want to say.',instruction:'Select hello.',scene:'keyboard',initial:'hel',predictions:['hello','help','held'],action:'keyboard-exercise',keys:['hello'],samples:['hello ']},
    {title:'Numbers',body:'Use the numbers and symbols keyboard to enter numbers and common punctuation.',instruction:'Select 123 to open that keyboard.',scene:'keyboard',action:'keyboard-exercise',keys:['123'],samples:['']},
    {title:'Numbers and Symbols',body:'The number keys share a page with frequently used symbols. You can type a phone number, a date or a price here.',scene:'keyboard',layout:'numbers'},
    {title:'Additional Characters',body:'Use the additional characters page for less common punctuation and symbols.',scene:'keyboard',layout:'symbols'},
    {title:'Function Keys',body:'The function-key page provides keys such as Escape, Tab and F1–F12. Their effects depend on the Windows app you are using.',scene:'keyboard',layout:'function'},
    {title:'Return to Letters',body:'Select ABC to return to the letters keyboard.',instruction:'Select ABC.',scene:'keyboard',layout:'function',action:'keyboard-exercise',keys:['ABC'],samples:['']},
    {title:'Keyboard Menu',body:'The keyboard has its own contextual menu for controls that affect the keyboard, rather than the text you are typing.',instruction:'Select the Keyboard Menu button in this practice diagram.',scene:'keyboard',action:'keyboard-exercise',keys:['Keyboard Menu'],samples:['']},
    {title:'Show or Hide Trace',body:'The trace is the visual feedback that follows your gaze. Hiding it can make the keyboard less distracting without turning off eye gaze.',instruction:'Select Hide Trace, then Show Trace.',scene:'keyboard',context:true,action:'keyboard-exercise',keys:['Hide Trace','Show Trace'],samples:['','']},
    {title:'Move the Keyboard',body:'Move the keyboard if it covers something you need to see in an app.',instruction:'Select Move Keyboard to see a different position.',scene:'keyboard',context:true,action:'keyboard-exercise',keys:['Move Keyboard'],samples:['']},
    {title:'Resize the Keyboard',body:'Change the keyboard size to balance typing comfort with the space available for your app.',instruction:'Select Resize Keyboard.',scene:'keyboard',context:true,moved:true,action:'keyboard-exercise',keys:['Resize Keyboard'],samples:['']},
    {title:'Pause and Resume',body:'Pause gaze when you want to look around without selecting keys. Resume when you are ready to type again.',instruction:'Select Pause Gaze, then Resume Gaze.',scene:'keyboard',context:true,resized:true,action:'keyboard-exercise',keys:['Pause Gaze','Resume Gaze'],samples:['','']},
    {title:'More Keyboard Tools',body:'Help explains the controls, Notepad gives you a place to write, and the language option lets you choose a different keyboard language. We’ll explore their settings later.',scene:'keyboard',context:true,overview:true},
    {title:'Close the Keyboard',body:'Close hides the keyboard and returns you to your app without exiting TD Control.',instruction:'Select Close Keyboard.',scene:'keyboard',context:true,action:'keyboard-exercise',keys:['Close Keyboard'],samples:['']},
    {title:'Practice',body:'Try opening the real TD Control keyboard. Practice typing a few words in a safe text field, correcting a mistake and closing the keyboard when you are finished.',instruction:'When you’re done practicing, select Next to return to the main menu.',scene:'practice'}
  ]},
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
