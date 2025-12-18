// Popup script for X.com extension

document.addEventListener('DOMContentLoaded', async () => {
  // Get current active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Check if we're on X.com
  if (!tab.url.includes('x.com') && !tab.url.includes('twitter.com')) {
    document.getElementById('tweet-count').textContent = 'N/A';
    document.getElementById('status').textContent = 'Not on X.com';
    return;
  }
  
  // Get tweet count from content script
  refreshStats();
  
  // Event listeners
  document.getElementById('refresh-btn').addEventListener('click', refreshStats);
  document.getElementById('highlight-btn').addEventListener('click', highlightTweets);
  document.getElementById('settings-btn').addEventListener('click', openSettings);
});

async function refreshStats() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'getTweetCount' });
    document.getElementById('tweet-count').textContent = response.count || 0;
    document.getElementById('status').textContent = 'Active';
  } catch (error) {
    console.error('Error getting stats:', error);
    document.getElementById('tweet-count').textContent = 'Error';
    document.getElementById('status').textContent = 'Error';
  }
}

async function highlightTweets() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    await chrome.tabs.sendMessage(tab.id, { action: 'highlightTweets' });
    
    // Update button text temporarily
    const btn = document.getElementById('highlight-btn');
    const originalText = btn.textContent;
    btn.textContent = 'Highlighted!';
    btn.disabled = true;
    
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 2000);
  } catch (error) {
    console.error('Error highlighting tweets:', error);
  }
}

function openSettings() {
  // For now, just show an alert
  alert('Settings feature coming soon!');
}
