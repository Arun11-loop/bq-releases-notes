document.addEventListener('DOMContentLoaded', () => {
    // State management variables
    let allNotes = [];
    let filteredNotes = [];
    let selectedNote = null;
    let activeCategory = 'all';
    let searchQuery = '';

    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const btnRefreshIcon = document.getElementById('btn-refresh-icon');
    const notesContainer = document.getElementById('notes-container');
    const cardsWrapper = document.getElementById('cards-wrapper');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const btnRetry = document.getElementById('btn-retry');
    const emptyState = document.getElementById('empty-state');
    
    const searchInput = document.getElementById('search-input');
    const searchClearBtn = document.getElementById('search-clear-btn');
    const filterTabsContainer = document.getElementById('filter-tabs');
    
    // Stats elements
    const totalCountEl = document.getElementById('total-count');
    const featuresCountEl = document.getElementById('features-count');
    const announcementsCountEl = document.getElementById('announcements-count');
    const fixesCountEl = document.getElementById('fixes-count');

    // Floating action bar elements
    const floatingActionBar = document.getElementById('floating-action-bar');
    const selectedCardTitle = document.getElementById('selected-card-title');
    const btnTweet = document.getElementById('btn-tweet');
    const btnDeselect = document.getElementById('btn-deselect');

    // Initialize application
    init();

    function init() {
        fetchNotes();
        setupEventListeners();
    }

    // ==========================================================================
    // Fetch and Process Release Notes
    // ==========================================================================
    async function fetchNotes() {
        setLoadingState(true);
        setErrorState(false);
        setEmptyState(false);
        deselectCard();
        
        try {
            const response = await fetch('/api/notes');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            
            if (result.status === 'success') {
                allNotes = result.data;
                updateStats(allNotes);
                applyFilterAndSearch();
            } else {
                throw new Error(result.message || 'Unknown error occurred while fetching notes.');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            errorMessage.textContent = error.message;
            setErrorState(true);
        } finally {
            setLoadingState(false);
        }
    }

    function updateStats(notes) {
        let features = 0;
        let announcements = 0;
        let fixes = 0;

        notes.forEach(note => {
            if (note.category === 'Feature') features++;
            else if (note.category === 'Announcement') announcements++;
            else if (note.category === 'Fix') fixes++;
        });

        totalCountEl.textContent = notes.length;
        featuresCountEl.textContent = features;
        announcementsCountEl.textContent = announcements;
        fixesCountEl.textContent = fixes;
    }

    // ==========================================================================
    // UI State Management
    // ==========================================================================
    function setLoadingState(isLoading) {
        if (isLoading) {
            loadingState.style.display = 'block';
            cardsWrapper.style.display = 'none';
            btnRefreshIcon.classList.add('spinning');
            btnRefresh.disabled = true;
        } else {
            loadingState.style.display = 'none';
            btnRefreshIcon.classList.remove('spinning');
            btnRefresh.disabled = false;
        }
    }

    function setErrorState(isError) {
        errorState.style.display = isError ? 'block' : 'none';
        if (isError) cardsWrapper.style.display = 'none';
    }

    function setEmptyState(isEmpty) {
        emptyState.style.display = isEmpty ? 'block' : 'none';
    }

    // ==========================================================================
    // Event Listeners Setup
    // ==========================================================================
    function setupEventListeners() {
        // Refresh & Retry buttons
        btnRefresh.addEventListener('click', fetchNotes);
        btnRetry.addEventListener('click', fetchNotes);

        // Tab Filtering
        filterTabsContainer.addEventListener('click', (e) => {
            const tab = e.target.closest('.tab-btn');
            if (!tab) return;
            
            // Set active class
            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            tab.classList.add('active');
            
            activeCategory = tab.dataset.category;
            applyFilterAndSearch();
        });

        // Search Input Filtering
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim().toLowerCase();
            
            // Show or hide clear button
            if (searchQuery.length > 0) {
                searchClearBtn.style.display = 'block';
            } else {
                searchClearBtn.style.display = 'none';
            }
            
            applyFilterAndSearch();
        });

        // Clear search input
        searchClearBtn.addEventListener('click', () => {
            searchInput.value = '';
            searchQuery = '';
            searchClearBtn.style.display = 'none';
            searchInput.focus();
            applyFilterAndSearch();
        });

        // Deselect Button
        btnDeselect.addEventListener('click', deselectCard);

        // Tweet Action
        btnTweet.addEventListener('click', shareOnTwitter);
    }

    // ==========================================================================
    // Filter and Search Processing
    // ==========================================================================
    function applyFilterAndSearch() {
        filteredNotes = allNotes.filter(note => {
            // Check Category
            const matchesCategory = activeCategory === 'all' || note.category === activeCategory;
            
            // Check Search Text
            const matchesSearch = searchQuery === '' || 
                note.title.toLowerCase().includes(searchQuery) || 
                note.raw_description_text.toLowerCase().includes(searchQuery);
                
            return matchesCategory && matchesSearch;
        });

        renderNotes(filteredNotes);
    }

    // ==========================================================================
    // Rendering Logic
    // ==========================================================================
    function renderNotes(notes) {
        cardsWrapper.innerHTML = '';
        
        if (notes.length === 0) {
            cardsWrapper.style.display = 'none';
            setEmptyState(true);
            deselectCard();
            return;
        }

        setEmptyState(false);
        cardsWrapper.style.display = 'flex';

        notes.forEach((note, index) => {
            const card = document.createElement('div');
            card.className = `note-card cat-${note.category}`;
            card.id = `note-card-${index}`;
            
            // Re-apply selected class if it's the currently active selection
            if (selectedNote && selectedNote.title === note.title && selectedNote.updated === note.updated) {
                card.classList.add('selected');
            }

            // HTML content structure for the card
            card.innerHTML = `
                <div class="card-header">
                    <span class="badge badge-${note.category.toLowerCase()}">${note.category}</span>
                    <div class="card-meta">
                        <span class="card-date"><i class="fa-regular fa-calendar"></i> ${note.updated}</span>
                    </div>
                </div>
                <h3 class="card-title">${note.title}</h3>
                <div class="card-description">${note.description}</div>
                <div class="card-footer">
                    <a href="${note.link}" class="card-link" target="_blank" rel="noopener noreferrer">
                        Read Official Documentation <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                    <button class="card-action-trigger" title="Quick Tweet">
                        <i class="fa-brands fa-x-twitter"></i> Tweet This
                    </button>
                </div>
            `;

            // Card Click Selector
            card.addEventListener('click', (e) => {
                // If the user clicked on a link inside the card, do not toggle selection
                if (e.target.closest('a')) return;
                
                // If click was the tweet icon button in card footer, handle tweet immediately
                if (e.target.closest('.card-action-trigger')) {
                    selectCard(note, card);
                    shareOnTwitter();
                    return;
                }

                toggleCardSelection(note, card);
            });

            cardsWrapper.appendChild(card);
        });
    }

    // ==========================================================================
    // Card Selection Management
    // ==========================================================================
    function toggleCardSelection(note, cardElement) {
        if (selectedNote && selectedNote.title === note.title && selectedNote.updated === note.updated) {
            deselectCard();
        } else {
            selectCard(note, cardElement);
        }
    }

    function selectCard(note, cardElement) {
        selectedNote = note;
        
        // Remove selection from all cards
        document.querySelectorAll('.note-card').forEach(card => card.classList.remove('selected'));
        
        // Add selection to active card
        cardElement.classList.add('selected');

        // Update floating action bar
        selectedCardTitle.textContent = `Selected: "${note.title}"`;
        floatingActionBar.classList.add('visible');
    }

    function deselectCard() {
        selectedNote = null;
        document.querySelectorAll('.note-card').forEach(card => card.classList.remove('selected'));
        floatingActionBar.classList.remove('visible');
    }

    // ==========================================================================
    // Share on Twitter / X
    // ==========================================================================
    function shareOnTwitter() {
        if (!selectedNote) return;

        const maxTweetLength = 280;
        
        // Assemble parts
        const hashtags = "\n\n#BigQuery #GoogleCloud #CloudComputing";
        const link = `\nSource: ${selectedNote.link}`;
        
        // Base prefix
        let prefix = `Google Cloud BigQuery Update - [${selectedNote.category}]\n📢 "${selectedNote.title}"\n\n`;
        
        // Clean description snippet
        let desc = selectedNote.raw_description_text.replace(/\s+/g, ' ').trim();
        
        // Calculate dynamic budget remaining for description snippet
        const textReserve = prefix.length + link.length + hashtags.length;
        const budget = maxTweetLength - textReserve;

        if (desc.length > budget) {
            // Cut text at word boundary and append ellipse
            desc = desc.substring(0, budget - 3);
            const lastSpace = desc.lastIndexOf(' ');
            if (lastSpace > 0) {
                desc = desc.substring(0, lastSpace);
            }
            desc += "...";
        }

        const tweetContent = `${prefix}${desc}${link}${hashtags}`;
        
        // Open Twitter in new window
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetContent)}`;
        window.open(twitterUrl, '_blank', 'width=550,height=420,toolbar=no,menubar=no,scrollbars=yes');
    }
});
