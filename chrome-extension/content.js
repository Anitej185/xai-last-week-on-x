// Content script for X.com extension
console.log('X.com Extension loaded!');

// Function to add "Last Week" tab to sidebar
function addLastWeekTab() {
  console.log('Attempting to add Last Week tab...');
  
  // First remove any existing Last Week tab
  const existing = document.getElementById('last-week-tab');
  if (existing) {
    existing.parentElement?.removeChild(existing);
    console.log('Removed existing Last Week tab');
  }
  
  // Wait for sidebar to load
  const checkSidebar = setInterval(() => {
    // Try multiple selectors for the sidebar
    const sidebar = document.querySelector('nav[aria-label="Primary"]') || 
                   document.querySelector('nav[role="navigation"]') ||
                   document.querySelector('[data-testid="primaryColumn"] nav') ||
                   document.querySelector('aside nav');
    
    console.log('Sidebar found:', !!sidebar);
    
    if (sidebar && !document.getElementById('last-week-tab')) {
      // Find the navigation list - try multiple approaches
      const navList = sidebar.querySelector('ul') || 
                     sidebar.querySelector('div[role="list"]') ||
                     sidebar.querySelector('div > div');
      
      console.log('Nav list found:', !!navList);
      
      if (navList) {
        // Create the Last Week tab to match X.com's native styling
        const lastWeekItem = document.createElement('div');
        lastWeekItem.innerHTML = `
          <a href="#" id="last-week-tab" class="last-week-nav-item" style="
            display: flex;
            align-items: center;
            padding: 12px;
            text-decoration: none;
            color: rgb(15, 20, 25);
            border-radius: 9999px;
            margin: 0;
            transition: background-color 0.2s;
            min-height: 56px;
            position: relative;
          ">
            <div style="
              width: 26.25px;
              height: 26.25px;
              margin-right: 20px;
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="26.25" height="26.25" viewBox="0 0 24 24" fill="currentColor">
                <path d="M7 4V2C7 1.45 7.45 1 8 1S9 1.45 9 2V4H15V2C15 1.45 15.45 1 16 1S17 1.45 17 2V4H19C20.1 4 21 4.9 21 6V20C21 21.1 20.1 22 19 22H5C3.9 22 3 21.1 3 20V6C3 4.9 3.9 4 5 4H7ZM5 10V20H19V10H5ZM7 12H9V14H7V12ZM11 12H13V14H11V12ZM15 12H17V14H15V12Z"/>
              </svg>
            </div>
            <div style="
              display: flex;
              align-items: center;
            ">
              <span style="
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                font-size: 20px;
                font-weight: 400;
                line-height: 24px;
                color: rgb(15, 20, 25);
              ">Last Week</span>
            </div>
          </a>
        `;
        
        // Add hover effect
        const link = lastWeekItem.querySelector('a');
        link.addEventListener('mouseenter', () => {
          link.style.backgroundColor = '#f7f9fa';
        });
        link.addEventListener('mouseleave', () => {
          link.style.backgroundColor = 'transparent';
        });
        
        // Add click handler
        link.addEventListener('click', (e) => {
          e.preventDefault();
          handleLastWeekClick();
        });
        
        // Strategy: Find Lists by its href pattern
        const listsLink = sidebar.querySelector('a[href*="/lists"], a[aria-label="Lists"]');
        const grokLink = sidebar.querySelector('a[href*="/grok"], a[href="/i/grok"], a[aria-label="Grok"]');
        
        console.log('Lists link found:', !!listsLink);
        console.log('Grok link found:', !!grokLink);
        
        if (listsLink) {
          // Find the container element for Lists (usually the parent div/li)
          let listsContainer = listsLink.parentElement;
          
          // Keep going up until we find a sibling of other nav items
          while (listsContainer && listsContainer.parentElement) {
            const siblings = Array.from(listsContainer.parentElement.children);
            // Check if this level has multiple nav items
            if (siblings.length > 5 && siblings.some(s => s.textContent?.includes('Home'))) {
              // We found the right level - insert before Lists container
              listsContainer.parentElement.insertBefore(lastWeekItem, listsContainer);
              console.log('Successfully inserted Last Week before Lists');
              break;
            }
            listsContainer = listsContainer.parentElement;
          }
        } else {
          // Fallback: Find by text content in the correct order
          const allNavItems = Array.from(navList.children);
          let insertIndex = -1;
          
          for (let i = 0; i < allNavItems.length; i++) {
            const itemText = allNavItems[i].textContent?.trim();
            if (itemText?.includes('Grok')) {
              insertIndex = i + 1; // Insert after Grok
            }
            if (itemText?.includes('Lists') && insertIndex > 0) {
              insertIndex = i; // Insert before Lists
              break;
            }
          }
          
          if (insertIndex > 0 && insertIndex < allNavItems.length) {
            navList.insertBefore(lastWeekItem, allNavItems[insertIndex]);
            console.log('Inserted Last Week at index', insertIndex);
          } else {
            navList.appendChild(lastWeekItem);
            console.log('Appended Last Week to nav list');
          }
        }
        
        clearInterval(checkSidebar);
        console.log('Last Week tab added to sidebar');
      }
    }
  }, 1000);
  
  // Stop checking after 30 seconds
  setTimeout(() => {
    clearInterval(checkSidebar);
    // If still not added, try a more aggressive approach
    if (!document.getElementById('last-week-tab')) {
      console.log('Trying aggressive injection...');
      tryAggressiveInjection();
    }
  }, 30000);
}

// More aggressive injection method
function tryAggressiveInjection() {
  // Look for Grok and Lists elements to position between them
  const grokElements = Array.from(document.querySelectorAll('*')).filter(el => 
    el.textContent && el.textContent.trim() === 'Grok' && 
    el.tagName !== 'TITLE' && 
    el.offsetParent !== null
  );
  
  const listsElements = Array.from(document.querySelectorAll('*')).filter(el => 
    el.textContent && el.textContent.trim() === 'Lists' && 
    el.tagName !== 'TITLE' && 
    el.offsetParent !== null
  );
  
  console.log('Found grok elements:', grokElements.length);
  console.log('Found lists elements:', listsElements.length);
  
  if (grokElements.length > 0 && listsElements.length > 0) {
    const grokEl = grokElements[0];
    const listsEl = listsElements[0];
    const container = grokEl.closest('nav, aside, div[role="navigation"]') || grokEl.parentElement;
    
    if (container && !container.querySelector('#last-week-tab')) {
      // Create a Last Week element that matches X.com styling
      const lastWeekEl = document.createElement('div');
      lastWeekEl.id = 'last-week-tab';
      lastWeekEl.innerHTML = `
        <div style="
          display: flex;
          align-items: center;
          padding: 12px;
          cursor: pointer;
          border-radius: 9999px;
          margin: 0;
          transition: background-color 0.2s;
          color: rgb(15, 20, 25);
          font-size: 20px;
          font-weight: 400;
          min-height: 56px;
        " onmouseover="this.style.backgroundColor='rgb(247, 249, 250)'" onmouseout="this.style.backgroundColor='transparent'">
          <div style="width: 26.25px; height: 26.25px; margin-right: 20px; display: flex; align-items: center; justify-content: center;">
            <svg width="26.25" height="26.25" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 4V2C7 1.45 7.45 1 8 1S9 1.45 9 2V4H15V2C15 1.45 15.45 1 16 1S17 1.45 17 2V4H19C20.1 4 21 4.9 21 6V20C21 21.1 20.1 22 19 22H5C3.9 22 3 21.1 3 20V6C3 4.9 3.9 4 5 4H7ZM5 10V20H19V10H5ZM7 12H9V14H7V12ZM11 12H13V14H11V12ZM15 12H17V14H15V12Z"/>
            </svg>
          </div>
          Last Week
        </div>
      `;
      
      lastWeekEl.addEventListener('click', handleLastWeekClick);
      
      // Insert before Lists element
      const listsParent = listsEl.closest('li, div, a') || listsEl;
      listsParent.parentNode.insertBefore(lastWeekEl, listsParent);
      
      console.log('Aggressively injected Last Week tab between Grok and Lists');
    }
  }
}

// Handle Last Week tab click
function handleLastWeekClick() {
  console.log('Last Week tab clicked!');
  
  // Show a modal or redirect to your Last Week content
  showLastWeekModal();
}

// Show Last Week modal
function showLastWeekModal() {
  // Remove existing modal if any
  const existingModal = document.getElementById('last-week-modal');
  if (existingModal) {
    existingModal.remove();
  }
  
  // Create modal
  const modal = document.createElement('div');
  modal.id = 'last-week-modal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.4);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  
  modal.innerHTML = `
    <div style="
      background: white;
      border-radius: 16px;
      padding: 24px;
      max-width: 500px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
    ">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2 style="margin: 0; font-size: 20px; font-weight: bold; color: #0f1419;">Last Week on X</h2>
        <button id="close-modal" style="
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          color: #536471;
          padding: 4px;
        ">&times;</button>
      </div>
      <div style="color: #536471; line-height: 1.5;">
        <p>Welcome to Last Week on X! This feature will show you:</p>
        <ul style="margin: 16px 0; padding-left: 20px;">
          <li>Your most engaging tweets from the past week</li>
          <li>Weekly analytics and insights</li>
          <li>Trending topics you interacted with</li>
          <li>Growth metrics and follower changes</li>
        </ul>
        <p style="margin-top: 20px; padding: 16px; background: #f7f9fa; border-radius: 8px;">
          🚧 This feature is currently in development. Stay tuned for updates!
        </p>
      </div>
    </div>
  `;
  
  // Add close functionality
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
  
  modal.querySelector('#close-modal').addEventListener('click', () => {
    modal.remove();
  });
  
  document.body.appendChild(modal);
}

// Example: Add a simple banner to the page
function addExtensionBanner() {
  const banner = document.createElement('div');
  banner.id = 'x-extension-banner';
  banner.textContent = 'X.com Extension Active';
  banner.style.cssText = `
    position: fixed;
    top: 0;
    right: 0;
    background: #1d9bf0;
    color: white;
    padding: 8px 12px;
    font-size: 12px;
    z-index: 10000;
    border-radius: 0 0 0 8px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  `;
  document.body.appendChild(banner);
  
  // Auto-hide after 3 seconds
  setTimeout(() => {
    banner.style.opacity = '0.3';
  }, 3000);
}

// Wait for page to load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    addExtensionBanner();
    setTimeout(addLastWeekTab, 2000); // Wait 2 seconds for page to fully load
  });
} else {
  addExtensionBanner();
  setTimeout(addLastWeekTab, 2000); // Wait 2 seconds for page to fully load
}

// Also try again when the URL changes (for SPA navigation)
let currentUrl = location.href;
setInterval(() => {
  if (location.href !== currentUrl) {
    currentUrl = location.href;
    console.log('URL changed, trying to add Last Week tab again...');
    setTimeout(addLastWeekTab, 1000);
  }
}, 1000);

// Add a global function for manual testing
window.addLastWeekTabManually = () => {
  console.log('Manual trigger activated');
  addLastWeekTab();
  tryAggressiveInjection();
};

// Function to fix positioning of Last Week tab
window.fixLastWeekPosition = () => {
  console.log('Fixing Last Week position...');
  
  // Find the existing Last Week tab
  const existing = document.getElementById('last-week-tab');
  if (!existing) {
    console.log('No existing Last Week tab found, adding new one...');
    addLastWeekTab();
    return;
  }
  
  const sidebar = existing.closest('nav, aside');
  if (!sidebar) {
    console.log('Could not find sidebar');
    return;
  }
  
  // Find Lists link by href
  const listsLink = sidebar.querySelector('a[href*="/lists"], a[aria-label="Lists"]');
  
  if (listsLink) {
    // Find the container at the same level as existing Last Week tab
    let listsContainer = listsLink;
    const existingLevel = existing.parentElement;
    
    // Navigate up from lists link to find the same level container
    while (listsContainer && listsContainer.parentElement !== existingLevel) {
      listsContainer = listsContainer.parentElement;
    }
    
    if (listsContainer && listsContainer !== existing) {
      // Remove existing and insert before Lists
      existing.parentElement.removeChild(existing);
      listsContainer.parentElement.insertBefore(existing, listsContainer);
      console.log('Successfully repositioned Last Week before Lists');
      return;
    }
  }
  
  // Fallback: Find by counting positions
  const parent = existing.parentElement;
  const siblings = Array.from(parent.children);
  let grokIndex = -1;
  let listsIndex = -1;
  
  for (let i = 0; i < siblings.length; i++) {
    const text = siblings[i].textContent?.trim();
    if (text?.includes('Grok')) grokIndex = i;
    if (text?.includes('Lists')) listsIndex = i;
  }
  
  if (grokIndex !== -1 && listsIndex !== -1 && listsIndex > grokIndex) {
    // Move to position between Grok and Lists
    parent.removeChild(existing);
    parent.insertBefore(existing, siblings[listsIndex]);
    console.log('Repositioned Last Week between Grok and Lists by index');
  } else {
    console.log('Could not determine correct position');
  }
};

// Example: Listen for tweet interactions
document.addEventListener('click', (event) => {
  // Check if clicked element is a tweet
  const tweetElement = event.target.closest('[data-testid="tweet"]');
  if (tweetElement) {
    console.log('Tweet clicked:', tweetElement);
  }
});

// Message listener for popup communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getTweetCount') {
    const tweets = document.querySelectorAll('[data-testid="tweet"]');
    sendResponse({ count: tweets.length });
  }
});
