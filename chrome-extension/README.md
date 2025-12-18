# Last Week on X - Chrome Extension

A Chrome extension that adds a "Last Week" tab to X.com's sidebar, providing quick access to weekly analytics and insights.

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked" and select this folder
4. The extension should now appear in your extensions list
5. Navigate to x.com to see the "Last Week" tab in the sidebar

## Features

### Core Functionality
- **Last Week Tab**: Adds a native-looking "Last Week" tab between "Grok" and "Lists" in X.com's sidebar
- **Modal Interface**: Click the tab to see a preview of upcoming features
- **Native Styling**: Perfectly matches X.com's design language and hover effects
- **Auto-Positioning**: Intelligently positions itself in the correct location

### Additional Features
- **Extension Banner**: Shows extension status in top-right corner
- **Tweet Interaction**: Logs tweet clicks for analytics
- **Popup Interface**: Extension popup with stats and controls
- **Settings Storage**: Persistent settings via Chrome storage API

## File Structure

```
chrome-extension/
├── manifest.json          # Extension configuration (Manifest V3)
├── content.js            # Main content script with Last Week tab injection
├── content.css           # Custom styles for X.com pages
├── popup.html            # Extension popup interface
├── popup.js              # Popup functionality and stats
├── background.js         # Background service worker
├── icon.svg              # Extension icon (SVG format)
└── README.md            # This documentation
```

## Usage

### Basic Usage
1. Navigate to **x.com** or **twitter.com**
2. Look for the **"Last Week"** tab in the left sidebar (between Grok and Lists)
3. Click the tab to see the feature preview modal
4. Click the extension icon in the toolbar for additional stats

### Developer Console Commands
For testing and debugging, use these commands in the browser console:

```javascript
// Manually add/refresh the Last Week tab
addLastWeekTabManually()

// Fix positioning if the tab appears in wrong location
fixLastWeekPosition()
```

## Troubleshooting

### Tab Not Appearing
1. **Reload Extension**: Go to `chrome://extensions/` and click refresh
2. **Check Console**: Press F12 and look for error messages
3. **Manual Trigger**: Run `addLastWeekTabManually()` in console
4. **Fix Position**: Run `fixLastWeekPosition()` if tab is misplaced

### Wrong Position
The extension uses multiple strategies to position the tab correctly:
- Searches for href patterns (`/i/grok`, `/lists`)
- Falls back to text content matching
- Provides manual repositioning function

## Customization

### Styling
- **Icon**: Replace `icon.svg` with your own SVG icon
- **Colors**: Modify CSS in `content.js` inline styles
- **Hover Effects**: Adjust hover colors in the event listeners

### Functionality
- **Modal Content**: Update `showLastWeekModal()` function
- **Click Handlers**: Modify `handleLastWeekClick()` for custom actions
- **Positioning**: Adjust selectors in positioning logic

### Permissions
Current permissions in `manifest.json`:
- `activeTab`: Access to current tab
- `storage`: Store extension settings
- `https://x.com/*`: Access X.com pages
- `https://twitter.com/*`: Access Twitter redirects

## Technical Details

### Positioning Algorithm
1. **Primary**: Find Lists link by href (`a[href*="/lists"]`)
2. **Secondary**: Search for "Lists" text content
3. **Fallback**: Append to navigation list
4. **Manual Fix**: `fixLastWeekPosition()` function

### Injection Strategy
- **Delayed Execution**: Waits 2 seconds for page load
- **URL Change Detection**: Re-injects on SPA navigation
- **Duplicate Prevention**: Removes existing tabs before adding new ones
- **Multiple Selectors**: Tries various sidebar selectors

### Browser Compatibility
- **Chrome**: Manifest V3 compatible
- **Edge**: Should work with Chromium-based Edge
- **Firefox**: Would need Manifest V2 conversion

## Development Status

This extension is currently a **proof of concept** for the "Last Week on X" feature. The modal shows a preview of planned functionality including:

- Weekly tweet analytics
- Engagement insights  
- Trending topic interactions
- Growth metrics and follower changes

## Contributing

To contribute to this extension:

1. Fork the repository
2. Make your changes
3. Test thoroughly on x.com
4. Submit a pull request

## License

This project is part of the Last Week on X application suite.
