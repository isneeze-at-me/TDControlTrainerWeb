'use strict';
(() => {
  const key = 'td-control-trainer-web-v1';
  const choiceKey = 'td-control-trainer-storage-choice-v1';
  const clear = document.querySelector('#privacy-clear');
  const confirm = document.querySelector('#privacy-confirm');
  const cancel = document.querySelector('#privacy-cancel');
  const confirmClear = document.querySelector('#privacy-confirm-clear');
  const status = document.querySelector('#privacy-status');
  clear.hidden = false;
  function closeConfirmation() {
    confirm.hidden = true;
    clear.hidden = false;
    clear.focus();
  }
  clear.addEventListener('click', () => {
    status.textContent = '';
    clear.hidden = true;
    confirm.hidden = false;
    cancel.focus();
  });
  cancel.addEventListener('click', () => {
    closeConfirmation();
    status.textContent = 'No saved data was changed.';
  });
  confirmClear.addEventListener('click', () => {
    let message;
    try {
      localStorage.setItem(choiceKey,'off');
      localStorage.removeItem(key);
      message = localStorage.getItem(key) === null && localStorage.getItem(choiceKey) === 'off'
        ? 'Saved trainer data cleared from this browser.'
        : 'Could not confirm that the saved data was cleared. Use your browser’s site-data settings.';
    } catch {
      message = 'Browser storage is unavailable. Use your browser’s site-data settings to remove any saved data.';
    }
    closeConfirmation();
    status.textContent = message;
  });
})();

