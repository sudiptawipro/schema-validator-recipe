// The side panel does the API work itself: it is an equally privileged extension
// context, and an MV3 service worker can be terminated mid-stream.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});
