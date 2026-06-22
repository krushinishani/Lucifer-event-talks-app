let releaseNotes = [];
let selectedNotes = new Set();
let activeFilter = 'All';
let searchQuery = '';

// DOM Elements
const notesTimeline = document.getElementById('notes-timeline');
const searchInput = document.getElementById('search-input');
const btnRefresh = document.getElementById('btn-refresh');
const syncStatusDot = document.getElementById('sync-status-dot');
const syncStatusText = document.getElementById('sync-status-text');
const floatingActionBar = document.getElementById('floating-action-bar');
const barText = document.getElementById('bar-text');
const btnTweetBulk = document.getElementById('btn-tweet-bulk');
const filterTagsContainer = document.getElementById('filter-tags');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCount = document.getElementById('char-count');
const btnSendTweet = document.getElementById('btn-send-tweet');
const btnCloseModal = document.getElementById('btn-close-modal');
const progressCircle = document.querySelector('.progress-ring__circle');

// Setup circular progress
const radius = progressCircle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
progressCircle.style.strokeDashoffset = circumference;

// Constants
const MAX_TWEET_CHARS = 280;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    
    // Event Listeners
    btnRefresh.addEventListener('click', () => fetchReleaseNotes(true));
    searchInput.addEventListener('input', handleSearch);
    btnCloseModal.addEventListener('click', closeModal);
    tweetTextarea.addEventListener('input', updateCharCount);
    btnSendTweet.addEventListener('click', sendTweet);
    
    // Close modal on click outside
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeModal();
    });
});

// Fetch Release Notes from API
async function fetchReleaseNotes(forceRefresh = false) {
    setLoadingState(true);
    
    try {
        const url = forceRefresh ? '/api/release-notes?refresh=true' : '/api/release-notes';
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            releaseNotes = data.notes;
            renderFilters();
            renderReleaseNotes();
            updateLastUpdated();
        } else {
            showErrorState(data.error || 'Failed to fetch release notes.');
        }
    } catch (error) {
        showErrorState('Network error occurred while fetching release notes.');
        console.error(error);
    } finally {
        setLoadingState(false);
    }
}

function setLoadingState(isLoading) {
    if (isLoading) {
        btnRefresh.classList.add('loading');
        btnRefresh.disabled = true;
        syncStatusDot.classList.add('syncing');
        syncStatusText.textContent = 'Syncing...';
        
        if (releaseNotes.length === 0) {
            notesTimeline.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <h3>Fetching BigQuery Release Notes</h3>
                    <p>Connecting to Google Cloud RSS feed. This will only take a moment...</p>
                </div>
            `;
        }
    } else {
        btnRefresh.classList.remove('loading');
        btnRefresh.disabled = false;
        syncStatusDot.classList.remove('syncing');
        syncStatusText.textContent = 'Synced';
    }
}

function updateLastUpdated() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    syncStatusText.textContent = `Synced at ${timeStr}`;
}

function showErrorState(message) {
    notesTimeline.innerHTML = `
        <div class="empty-state">
            <svg class="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3>Unable to load notes</h3>
            <p>${message}</p>
            <button class="btn-refresh" style="margin-top: 1rem;" onclick="fetchReleaseNotes(true)">Try Again</button>
        </div>
    `;
}

// Extract all unique categories to render filters dynamic
function renderFilters() {
    const categories = ['All', ...new Set(releaseNotes.map(n => n.type))];
    
    // Save current active state
    filterTagsContainer.innerHTML = '';
    
    const label = document.createElement('span');
    label.className = 'filter-label';
    label.textContent = 'Filter by:';
    filterTagsContainer.appendChild(label);
    
    categories.forEach(category => {
        const btn = document.createElement('button');
        btn.className = `tag-btn ${category === activeFilter ? 'active' : ''}`;
        btn.textContent = category;
        
        // Define inline CSS variable for glows based on category
        const colorVar = getCategoryColor(category);
        btn.style.setProperty('--btn-color', colorVar);
        btn.style.setProperty('--btn-color-glow', `rgba(${hexToRgb(colorVar)}, 0.15)`);
        
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = category;
            renderReleaseNotes();
        });
        
        filterTagsContainer.appendChild(btn);
    });
}

function getCategoryColor(type) {
    const colors = {
        'Feature': '#10b981',
        'Issue': '#ef4444',
        'Announcement': '#8b5cf6',
        'Fixed': '#eab308',
        'Changed': '#f97316',
        'Deprecated': '#ec4899',
        'Update': '#64748b'
    };
    return colors[type] || '#0ea5e9';
}

function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '14, 165, 233';
}

// Render Release Notes
function renderReleaseNotes() {
    notesTimeline.innerHTML = '';
    
    // Filter notes
    const filteredNotes = releaseNotes.filter(note => {
        const matchesCategory = activeFilter === 'All' || note.type === activeFilter;
        
        const noteText = `${note.date} ${note.type} ${note.text}`.toLowerCase();
        const matchesSearch = noteText.includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });
    
    if (filteredNotes.length === 0) {
        notesTimeline.innerHTML = `
            <div class="empty-state">
                <svg class="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3>No release notes found</h3>
                <p>Try adjusting your search query or filter tags to find what you are looking for.</p>
            </div>
        `;
        return;
    }
    
    // Group notes by date
    const grouped = {};
    filteredNotes.forEach(note => {
        if (!grouped[note.date]) {
            grouped[note.date] = [];
        }
        grouped[note.date].push(note);
    });
    
    // Render groups
    Object.keys(grouped).forEach(date => {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'date-group';
        
        const dateHeader = document.createElement('div');
        dateHeader.className = 'date-header';
        dateHeader.innerHTML = `
            <span class="date-title">${date}</span>
            <div class="date-line"></div>
        `;
        dateGroup.appendChild(dateHeader);
        
        const grid = document.createElement('div');
        grid.className = 'notes-grid';
        
        grouped[date].forEach(note => {
            const card = createNoteCard(note);
            grid.appendChild(card);
        });
        
        dateGroup.appendChild(grid);
        notesTimeline.appendChild(dateGroup);
    });
    
    updateFloatingActionBar();
}

// Create a single Release Note card
function createNoteCard(note) {
    const card = document.createElement('div');
    card.className = `note-card ${selectedNotes.has(note.id) ? 'selected' : ''}`;
    
    const color = getCategoryColor(note.type);
    card.style.setProperty('--theme-color', color);
    card.style.setProperty('--theme-color-glow', `rgba(${hexToRgb(color)}, 0.15)`);
    
    // Inject card elements
    card.innerHTML = `
        <div class="note-header">
            <div class="badge-container">
                <span class="category-badge">${note.type}</span>
            </div>
            <div class="select-indicator" title="Select update to Tweet">
                <svg viewBox="0 0 24 24">
                    <path d="M20 6L9 17L4 12" stroke="currentColor"/>
                </svg>
            </div>
        </div>
        <div class="note-body">
            ${note.html}
        </div>
        <div class="note-footer">
            <button class="btn-tweet-inline" title="Tweet this individual update">
                <svg viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                Tweet
            </button>
        </div>
    `;
    
    // Event: Click to toggle card selection (unless clicking links, buttons, or list items)
    card.addEventListener('click', (e) => {
        if (e.target.closest('a') || e.target.closest('.btn-tweet-inline') || e.target.closest('li')) {
            return;
        }
        toggleNoteSelection(note.id);
    });
    
    // Event: Click inline tweet button
    const btnTweet = card.querySelector('.btn-tweet-inline');
    btnTweet.addEventListener('click', (e) => {
        e.stopPropagation();
        openTweetComposer(`BigQuery Update (${note.date}) - ${note.type}:\n${truncateText(note.text, 180)}`);
    });
    
    // Event: Setup clickable bullet list items for specific sub-bullet selection to Tweet!
    const listItems = card.querySelectorAll('.note-body li');
    listItems.forEach(li => {
        li.title = "Click to select this specific point to Tweet";
        li.addEventListener('click', (e) => {
            e.stopPropagation();
            
            // Toggle highlight
            const wasSelected = li.classList.contains('selected-bullet');
            
            // Clear other bullets in this card
            listItems.forEach(item => item.classList.remove('selected-bullet'));
            
            if (!wasSelected) {
                li.classList.add('selected-bullet');
                // Open Tweet composer directly with the text of this bullet!
                const bulletText = li.textContent.trim();
                openTweetComposer(`BigQuery Update (${note.date}):\n"${truncateText(bulletText, 180)}"`);
            }
        });
    });
    
    return card;
}

// Selection Management
function toggleNoteSelection(id) {
    if (selectedNotes.has(id)) {
        selectedNotes.delete(id);
    } else {
        selectedNotes.add(id);
    }
    
    renderReleaseNotes();
}

function updateFloatingActionBar() {
    if (selectedNotes.size > 0) {
        barText.textContent = `${selectedNotes.size} ${selectedNotes.size === 1 ? 'update' : 'updates'} selected`;
        floatingActionBar.classList.add('visible');
        
        // Setup bulk tweet callback
        btnTweetBulk.onclick = () => {
            const selectedItems = releaseNotes.filter(n => selectedNotes.has(n.id));
            let tweetDraft = `BigQuery Updates:\n`;
            
            selectedItems.forEach((item, index) => {
                const bullet = `• [${item.date}] ${item.type}: ${item.text}`;
                if ((tweetDraft + bullet + '\n').length < MAX_TWEET_CHARS - 30) {
                    tweetDraft += `${bullet}\n`;
                } else if (index < selectedItems.size - 1) {
                    tweetDraft += `• ...and more.`;
                    return;
                }
            });
            
            openTweetComposer(tweetDraft.trim());
        };
    } else {
        floatingActionBar.classList.remove('visible');
    }
}

// Search Query Handler
function handleSearch(e) {
    searchQuery = e.target.value;
    renderReleaseNotes();
}

// Tweet Composer Modal Management
function openTweetComposer(initialText) {
    tweetTextarea.value = initialText;
    updateCharCount();
    tweetModal.classList.add('visible');
    tweetTextarea.focus();
}

function closeModal() {
    tweetModal.classList.remove('visible');
    // Clear selection on successfully composition to reset TUI
    selectedNotes.clear();
    document.querySelectorAll('.selected-bullet').forEach(li => li.classList.remove('selected-bullet'));
    renderReleaseNotes();
}

function updateCharCount() {
    const textLength = tweetTextarea.value.length;
    charCount.textContent = `${textLength}/${MAX_TWEET_CHARS}`;
    
    // Update circle progress
    const pct = Math.min(textLength / MAX_TWEET_CHARS, 1);
    const offset = circumference - (pct * circumference);
    progressCircle.style.strokeDashoffset = offset;
    
    // Change progress circle color dynamically
    if (textLength > MAX_TWEET_CHARS) {
        progressCircle.style.stroke = 'var(--color-issue)';
        charCount.style.color = 'var(--color-issue)';
        btnSendTweet.disabled = true;
    } else if (textLength > MAX_TWEET_CHARS - 20) {
        progressCircle.style.stroke = 'var(--color-fixed)';
        charCount.style.color = 'var(--color-fixed)';
        btnSendTweet.disabled = false;
    } else {
        progressCircle.style.stroke = 'var(--color-primary)';
        charCount.style.color = 'var(--text-secondary)';
        btnSendTweet.disabled = false;
    }
}

function sendTweet() {
    const tweetText = tweetTextarea.value;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&hashtags=BigQuery,GCP`;
    window.open(url, '_blank');
    closeModal();
}

// Utilities
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}
