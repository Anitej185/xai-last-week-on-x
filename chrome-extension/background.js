// Background script for X.com extension

// Extension installation/update handler
chrome.runtime.onInstalled.addListener((details) => {
  console.log('X.com Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings
    chrome.storage.sync.set({
      extensionEnabled: true,
      highlightTweets: false,
      autoRefresh: false
    });
  }
});

// Handle messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  switch (request.action) {
    case 'getSettings':
      chrome.storage.sync.get(['extensionEnabled', 'highlightTweets', 'autoRefresh'], (result) => {
        sendResponse(result);
      });
      return true; // Keep message channel open for async response
      
    case 'saveSettings':
      chrome.storage.sync.set(request.settings, () => {
        sendResponse({ success: true });
      });
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Tab update listener (optional - for detecting navigation to X.com)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    if (tab.url.includes('x.com') || tab.url.includes('twitter.com')) {
      console.log('User navigated to X.com');
      // Could inject additional scripts or update badge here
    }
  }
});
