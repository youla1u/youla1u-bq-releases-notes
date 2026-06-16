// App State
let state = {
    releases: [],
    selectedUpdates: [], // Objects: { entryId, updateIndex, date, type, text, link }
    currentFilter: 'all',
    searchQuery: '',
    isLoading: false,
    lastUpdated: null
};

// DOM Elements
const feedContainer = document.getElementById('feed-container');
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const btnRefresh = document.getElementById('btn-refresh');
const searchInput = document.getElementById('search-input');
const filterChips = document.querySelectorAll('.chip');
const cacheTimeText = document.getElementById('cache-time');
const syncDot = document.getElementById('sync-dot');
const syncStatus = document.getElementById('sync-status');

// Selection Drawer Elements
const selectionSection = document.getElementById('selection-section');
const selectedItemsList = document.getElementById('selected-items-list');
const selectedCount = document.getElementById('selected-count');
const btnClearSelection = document.getElementById('btn-clear-selection');
const btnTweetSelected = document.getElementById('btn-tweet-selected');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCount = document.getElementById('char-count');
const charCountBadge = document.getElementById('character-count-badge');
const charWarningAlert = document.getElementById('char-warning-alert');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCopyTweet = document.getElementById('btn-copy-tweet');
const btnTweetSubmit = document.getElementById('btn-tweet-submit');

// Initialize Lucide Icons
function initIcons() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// Fetch releases from the backend
async function fetchReleases(force = false) {
    if (state.isLoading) return;
    
    state.isLoading = true;
    updateLoadingState();
    
    btnRefresh.querySelector('.icon-refresh').classList.add('spinning');
    btnRefresh.disabled = true;

    try {
        const url = `/api/releases${force ? '?force=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            state.releases = result.data;
            state.lastUpdated = new Date(result.last_updated * 1000);
            
            // Update cache/status indicators
            const timeString = state.lastUpdated.toLocaleTimeString();
            cacheTimeText.textContent = `Last checked: ${timeString}`;
            
            if (result.source === 'network') {
                syncStatus.textContent = 'Synced with Feed';
                syncDot.style.backgroundColor = 'var(--color-feature)';
            } else if (result.source === 'cache') {
                syncStatus.textContent = 'Loaded from cache';
                syncDot.style.backgroundColor = 'var(--color-general)';
            } else {
                syncStatus.textContent = 'Fallback Cache';
                syncDot.style.backgroundColor = 'var(--color-deprecation)';
            }
        } else {
            console.error('Failed to load release notes:', result.error);
            showError('Could not fetch releases. Please try again.');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        showError('Network error occurred. Check your connection.');
    } finally {
        state.isLoading = false;
        btnRefresh.querySelector('.icon-refresh').classList.remove('spinning');
        btnRefresh.disabled = false;
        updateLoadingState();
        renderFeed();
    }
}

function updateLoadingState() {
    if (state.isLoading) {
        loadingState.classList.remove('hidden');
        feedContainer.classList.add('hidden');
        emptyState.classList.add('hidden');
    } else {
        loadingState.classList.add('hidden');
        feedContainer.classList.remove('hidden');
    }
}

function showError(message) {
    feedContainer.innerHTML = `
        <div class="empty-state">
            <i data-lucide="alert-triangle" class="empty-icon" style="color: var(--color-issue)"></i>
            <h2>An Error Occurred</h2>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="fetchReleases(true)">Try Again</button>
        </div>
    `;
    initIcons();
}

// Render the feed based on filters and search
function renderFeed() {
    if (state.isLoading) return;
    
    feedContainer.innerHTML = '';
    let visibleGroupsCount = 0;
    
    state.releases.forEach(entry => {
        // Filter updates within this entry
        const matchedUpdates = entry.updates.filter(update => {
            // Check type filter
            const matchesType = state.currentFilter === 'all' || 
                                update.type.toLowerCase() === state.currentFilter.toLowerCase();
            
            // Check search query
            const matchesSearch = !state.searchQuery || 
                                  update.text_content.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                                  entry.date.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                                  update.type.toLowerCase().includes(state.searchQuery.toLowerCase());
                                  
            return matchesType && matchesSearch;
        });
        
        if (matchedUpdates.length > 0) {
            visibleGroupsCount++;
            
            const groupDiv = document.createElement('div');
            groupDiv.className = 'release-date-group';
            
            // Group Header
            const headerDiv = document.createElement('div');
            headerDiv.className = 'group-date-header';
            headerDiv.innerHTML = `
                <span>${entry.date}</span>
                <a href="${entry.link}" target="_blank" title="View official release notes">
                    <i data-lucide="external-link"></i>
                </a>
            `;
            groupDiv.appendChild(headerDiv);
            
            // Updates list
            const updatesGrid = document.createElement('div');
            updatesGrid.className = 'updates-grid';
            
            matchedUpdates.forEach((update, idx) => {
                const originalIndex = entry.updates.indexOf(update);
                const isSelected = state.selectedUpdates.some(s => s.entryId === entry.id && s.updateIndex === originalIndex);
                
                const card = document.createElement('div');
                card.className = `update-card ${isSelected ? 'selected' : ''}`;
                card.dataset.entryId = entry.id;
                card.dataset.idx = originalIndex;
                
                card.innerHTML = `
                    <div class="update-checkbox-wrapper">
                        <div class="custom-checkbox">
                            <i data-lucide="check"></i>
                        </div>
                    </div>
                    <div class="update-details">
                        <div class="update-badge-row">
                            <span class="type-badge ${update.type.toLowerCase()}">${update.type}</span>
                            <div class="card-actions">
                                <button class="btn-action copy-single" title="Copier cette mise à jour dans le presse-papiers">
                                    <i data-lucide="copy"></i>
                                </button>
                                <button class="btn-action tweet" title="Tweet this update">
                                    <i data-lucide="twitter"></i>
                                </button>
                            </div>
                        </div>
                        <div class="update-content">
                            ${update.content}
                        </div>
                    </div>
                `;
                
                // Add event listener to checkbox wrapper for select toggle
                const checkbox = card.querySelector('.update-checkbox-wrapper');
                checkbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleSelectUpdate(entry, originalIndex, update);
                });
                
                // Clicking card itself can toggle selection as well
                card.addEventListener('click', (e) => {
                    // Prevent action triggers from triggering card select
                    if (e.target.closest('a') || e.target.closest('.btn-action')) return;
                    toggleSelectUpdate(entry, originalIndex, update);
                });
                
                // Action: Copier cette mise à jour
                const btnCopySingle = card.querySelector('.btn-action.copy-single');
                btnCopySingle.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    try {
                        await navigator.clipboard.writeText(update.text_content);
                        const originalHTML = btnCopySingle.innerHTML;
                        btnCopySingle.innerHTML = `<i data-lucide="check" style="color: var(--color-feature); width: 16px; height: 16px;"></i>`;
                        initIcons();
                        setTimeout(() => {
                            btnCopySingle.innerHTML = originalHTML;
                            initIcons();
                        }, 2000);
                    } catch (err) {
                        console.error('Erreur lors de la copie : ', err);
                    }
                });
                
                // Action: Tweet this update specifically
                const btnTweet = card.querySelector('.btn-action.tweet');
                btnTweet.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openTweetModalForSingle(entry, update);
                });
                
                updatesGrid.appendChild(card);
            });
            
            groupDiv.appendChild(updatesGrid);
            feedContainer.appendChild(groupDiv);
        }
    });
    
    // Manage empty states
    if (visibleGroupsCount === 0) {
        emptyState.classList.remove('hidden');
        feedContainer.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        feedContainer.classList.remove('hidden');
    }
    
    initIcons();
}

// Toggle update selection
function toggleSelectUpdate(entry, updateIndex, update) {
    const existingIndex = state.selectedUpdates.findIndex(
        s => s.entryId === entry.id && s.updateIndex === updateIndex
    );
    
    if (existingIndex > -1) {
        state.selectedUpdates.splice(existingIndex, 1);
    } else {
        state.selectedUpdates.push({
            entryId: entry.id,
            updateIndex: updateIndex,
            date: entry.date,
            type: update.type,
            text: update.text_content,
            link: entry.link
        });
    }
    
    updateSelectionDrawer();
    
    // Toggle class on the element in DOM directly for snappy UX
    const cards = document.querySelectorAll(`.update-card[data-entry-id="${entry.id}"][data-idx="${updateIndex}"]`);
    cards.forEach(card => {
        if (existingIndex > -1) {
            card.classList.remove('selected');
        } else {
            card.classList.add('selected');
        }
    });
}

// Update the Selection Drawer UI
function updateSelectionDrawer() {
    if (state.selectedUpdates.length === 0) {
        selectionSection.classList.add('hidden');
        return;
    }
    
    selectionSection.classList.remove('hidden');
    selectedCount.textContent = state.selectedUpdates.length;
    
    selectedItemsList.innerHTML = '';
    state.selectedUpdates.forEach((item, index) => {
        const pill = document.createElement('div');
        pill.className = 'selected-item-pill';
        pill.innerHTML = `
            <span>[${item.date}] ${item.type}: ${item.text}</span>
            <button data-index="${index}" title="Remove">
                <i data-lucide="x" style="width: 14px; height: 14px;"></i>
            </button>
        `;
        
        pill.querySelector('button').addEventListener('click', (e) => {
            const idxToRemove = parseInt(e.currentTarget.dataset.index);
            const itemToRemove = state.selectedUpdates[idxToRemove];
            
            // Find corresponding entry in state.releases
            const entry = state.releases.find(r => r.id === itemToRemove.entryId);
            if (entry) {
                toggleSelectUpdate(entry, itemToRemove.updateIndex, {
                    type: itemToRemove.type,
                    text_content: itemToRemove.text
                });
            } else {
                // Direct fallback removal
                state.selectedUpdates.splice(idxToRemove, 1);
                updateSelectionDrawer();
                renderFeed();
            }
        });
        
        selectedItemsList.appendChild(pill);
    });
    
    initIcons();
}

// Generate the Tweet Content
function buildTweetText(updates) {
    if (updates.length === 1) {
        const item = updates[0];
        // Clean text to avoid double spacing and weird chars
        let cleanText = item.text.replace(/\s+/g, ' ').trim();
        
        // Let's create the tweet text template
        const prefix = `BigQuery Update (${item.date}): `;
        const tags = ` #BigQuery #GoogleCloud`;
        const link = `\n\nRead more: ${item.link}`;
        
        // Calculate max description size
        // 280 (max tweet length) - prefix length - tags length - link length (Twitter links are auto-wrapped to 23 chars)
        const twitterLinkLength = 23;
        const baseLength = prefix.length + tags.length + 12 + twitterLinkLength; // 12 for static text in link
        const maxDescLength = 280 - baseLength;
        
        if (cleanText.length > maxDescLength) {
            cleanText = cleanText.substring(0, maxDescLength - 3) + '...';
        }
        
        return `${prefix}${cleanText}${tags}${link}`;
    } else {
        // Multi-tweet compilation
        const dates = [...new Set(updates.map(u => u.date))];
        const dateStr = dates.length === 1 ? dates[0] : `${dates.length} Dates`;
        
        let header = `BigQuery Release Digest (${dateStr}):\n\n`;
        let footer = `\n#BigQuery #GoogleCloud\n${updates[0].link}`;
        
        // Fill details
        let itemsText = '';
        const twitterLinkLength = 23;
        const availableSpace = 280 - header.length - footer.replace(updates[0].link, 'x'.repeat(twitterLinkLength)).length;
        
        for (let i = 0; i < updates.length; i++) {
            const item = updates[i];
            let line = `• [${item.type}] ${item.text.replace(/\s+/g, ' ').trim()}\n`;
            
            // If it exceeds the available space, truncate or stop adding lines
            if ((itemsText + line).length > availableSpace) {
                // If this is the first item, we must truncate it. Otherwise, just add a '...' and stop.
                if (i === 0) {
                    const maxLineLength = availableSpace - 5;
                    line = `• [${item.type}] ${item.text.substring(0, maxLineLength)}...\n`;
                    itemsText += line;
                } else {
                    itemsText += `• And ${updates.length - i} more updates...\n`;
                }
                break;
            }
            itemsText += line;
        }
        
        return `${header}${itemsText}${footer}`;
    }
}

// Open Tweet Modal
function openTweetModal(tweetText) {
    tweetTextarea.value = tweetText;
    updateTweetCharCount();
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Disable page scrolling
}

function closeTweetModal() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Enable page scrolling
}

function updateTweetCharCount() {
    const text = tweetTextarea.value;
    
    // Twitter handles URLs as 23 characters regardless of actual length.
    // Let's find URL matches in the text and compute the Twitter-adjusted character length.
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = text.match(urlRegex) || [];
    
    let twitterLength = text.length;
    urls.forEach(url => {
        twitterLength = twitterLength - url.length + 23;
    });
    
    charCount.textContent = twitterLength;
    
    if (twitterLength > 280) {
        charCountBadge.classList.add('limit-exceeded');
        charWarningAlert.classList.remove('hidden');
    } else {
        charCountBadge.classList.remove('limit-exceeded');
        charWarningAlert.classList.add('hidden');
    }
    
    // Update the link href for Twitter Intent
    const encodedText = encodeURIComponent(text);
    btnTweetSubmit.href = `https://twitter.com/intent/tweet?text=${encodedText}`;
}

// Quick tweet from a single card
function openTweetModalForSingle(entry, update) {
    const item = {
        date: entry.date,
        type: update.type,
        text: update.text_content,
        link: entry.link
    };
    const tweetText = buildTweetText([item]);
    openTweetModal(tweetText);
}

// Export visible releases to CSV
function exportToCSV() {
    let csvRows = [];
    // CSV Headers
    csvRows.push(['Date', 'Type', 'Content', 'Link'].map(h => `"${h.replace(/"/g, '""')}"`).join(','));
    
    state.releases.forEach(entry => {
        const matchedUpdates = entry.updates.filter(update => {
            const matchesType = state.currentFilter === 'all' || 
                                update.type.toLowerCase() === state.currentFilter.toLowerCase();
            const matchesSearch = !state.searchQuery || 
                                  update.text_content.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                                  entry.date.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                                  update.type.toLowerCase().includes(state.searchQuery.toLowerCase());
            return matchesType && matchesSearch;
        });
        
        matchedUpdates.forEach(update => {
            const date = entry.date.replace(/"/g, '""');
            const type = update.type.replace(/"/g, '""');
            const content = update.text_content.replace(/"/g, '""').replace(/\n/g, ' ');
            const link = entry.link.replace(/"/g, '""');
            csvRows.push(`"${date}","${type}","${content}","${link}"`);
        });
    });
    
    if (csvRows.length <= 1) {
        alert("Aucune note de version à exporter avec les filtres actuels.");
        return;
    }
    
    const csvContent = csvRows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Light / Dark Theme Management
function initTheme() {
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (!btnThemeToggle) return;
    
    const moonIcon = btnThemeToggle.querySelector('.theme-icon-moon');
    const sunIcon = btnThemeToggle.querySelector('.theme-icon-sun');
    
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        moonIcon.classList.add('hidden');
        sunIcon.classList.remove('hidden');
    } else {
        document.body.classList.remove('light-theme');
        moonIcon.classList.remove('hidden');
        sunIcon.classList.add('hidden');
    }
}

function toggleTheme() {
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (!btnThemeToggle) return;
    
    const moonIcon = btnThemeToggle.querySelector('.theme-icon-moon');
    const sunIcon = btnThemeToggle.querySelector('.theme-icon-sun');
    
    if (document.body.classList.contains('light-theme')) {
        document.body.classList.remove('light-theme');
        localStorage.setItem('theme', 'dark');
        moonIcon.classList.remove('hidden');
        sunIcon.classList.add('hidden');
    } else {
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
        moonIcon.classList.add('hidden');
        sunIcon.classList.remove('hidden');
    }
    initIcons();
}

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Button
    btnRefresh.addEventListener('click', () => {
        fetchReleases(true);
    });
    
    // Export CSV Button
    const btnExport = document.getElementById('btn-export');
    if (btnExport) {
        btnExport.addEventListener('click', exportToCSV);
    }
    
    // Theme Toggle Button
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
        btnThemeToggle.addEventListener('click', toggleTheme);
    }
    
    // Search
    searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderFeed();
    });
    
    // Filters
    filterChips.forEach(chip => {
        chip.addEventListener('click', (e) => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            state.currentFilter = chip.dataset.type;
            renderFeed();
        });
    });
    
    // Reset Filters in empty state
    document.getElementById('btn-reset-filters').addEventListener('click', () => {
        searchInput.value = '';
        state.searchQuery = '';
        filterChips.forEach(c => c.classList.remove('active'));
        document.querySelector('.chip[data-type="all"]').classList.add('active');
        state.currentFilter = 'all';
        renderFeed();
    });
    
    // Clear Selection
    btnClearSelection.addEventListener('click', () => {
        state.selectedUpdates = [];
        updateSelectionDrawer();
        renderFeed();
    });
    
    // Tweet Selected button
    btnTweetSelected.addEventListener('click', () => {
        if (state.selectedUpdates.length === 0) return;
        const tweetText = buildTweetText(state.selectedUpdates);
        openTweetModal(tweetText);
    });
    
    // Modal Close
    btnCloseModal.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });
    
    // Modal Text Change (dynamic character update)
    tweetTextarea.addEventListener('input', updateTweetCharCount);
    
    // Modal Copy to Clipboard
    btnCopyTweet.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(tweetTextarea.value);
            
            // Temporary feedback on copy button
            const originalHTML = btnCopyTweet.innerHTML;
            btnCopyTweet.innerHTML = `<i data-lucide="check"></i><span>Copied!</span>`;
            initIcons();
            btnCopyTweet.classList.add('btn-primary');
            btnCopyTweet.classList.remove('btn-secondary');
            
            setTimeout(() => {
                btnCopyTweet.innerHTML = originalHTML;
                initIcons();
                btnCopyTweet.classList.remove('btn-primary');
                btnCopyTweet.classList.add('btn-secondary');
            }, 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
    });
    
    // Post on X click (closes modal after a small timeout)
    btnTweetSubmit.addEventListener('click', () => {
        setTimeout(closeTweetModal, 1000);
    });
}

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleases();
});
