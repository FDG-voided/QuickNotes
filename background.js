chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-notepad') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle-notepad' }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('QuickNotes: Content script not ready yet');
          }
        });
      }
    });
  } else if (command === 'spotlight-search') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'spotlight-search' }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('QuickNotes: Content script not ready yet');
          }
        });
      }
    });
  }
});