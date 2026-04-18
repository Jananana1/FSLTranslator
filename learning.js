// learning.js - Debugged Version

// Configuration - ADJUST THIS PATH based on your folder structure
// If labels.csv is in the same folder as learning.html, keep as is
const VIDEOS_BASE_PATH = "fsl-105-dataset/clips/";  // Update if different

let allSigns = [];
let currentFilterCategory = "all";
let currentSearchTerm = "";

// Function to load and parse CSV using PapaParse (more reliable)
async function loadCSV() {
    // First try using PapaParse if available, otherwise fallback to manual parsing
    if (typeof Papa !== 'undefined') {
        try {
            const response = await fetch('labels.csv');
            const csvText = await response.text();
            const result = Papa.parse(csvText, { header: true, skipEmptyLines: true });
            console.log('PapaParse result:', result);
            if (result.data && result.data.length > 0) {
                return result.data;
            }
        } catch (e) {
            console.warn('PapaParse failed, trying manual parsing', e);
        }
    }
    
    // Fallback: manual parsing
    try {
        const response = await fetch('labels.csv');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const csvText = await response.text();
        console.log('CSV loaded, length:', csvText.length);
        
        const lines = csvText.trim().split('\n');
        if (lines.length < 2) throw new Error('Not enough lines');
        
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        console.log('Headers:', headers);
        
        // Find which column is id, label, category (case-insensitive)
        const idCol = headers.find(h => h === 'id') || headers[0];
        const labelCol = headers.find(h => h === 'label') || headers[1];
        const catCol = headers.find(h => h === 'category') || headers[2];
        
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            if (values.length < 3) continue;
            data.push({
                id: values[headers.indexOf(idCol)],
                label: values[headers.indexOf(labelCol)],
                category: values[headers.indexOf(catCol)]
            });
        }
        console.log(`Parsed ${data.length} signs manually`);
        return data;
    } catch (error) {
        console.error('Error loading CSV:', error);
        document.getElementById('signsGrid').innerHTML = 
            '<div style="color:red; text-align:center;">Failed to load labels.csv. Make sure the file exists in the same folder as learning.html.</div>';
        return [];
    }
}

// Function to render signs
function renderSigns(signs) {
    const signsGrid = document.getElementById('signsGrid');
    if (!signsGrid) return;
    
    signsGrid.innerHTML = '';
    
    let filteredSigns = signs;
    
    // Filter by category
    if (currentFilterCategory !== 'all') {
        filteredSigns = filteredSigns.filter(sign => sign.category === currentFilterCategory);
    }
    
    // Filter by search term
    if (currentSearchTerm.trim() !== '') {
        const term = currentSearchTerm.toLowerCase();
        filteredSigns = filteredSigns.filter(sign => 
            sign.label.toLowerCase().includes(term)
        );
    }
    
    console.log(`Rendering ${filteredSigns.length} signs (total ${signs.length}, filter cat=${currentFilterCategory}, search="${currentSearchTerm}")`);
    
    if (filteredSigns.length === 0) {
        signsGrid.innerHTML = '<div style="text-align: center; grid-column: 1/-1; padding: 40px;">❌ No signs found matching your criteria. Try a different search term.</div>';
        return;
    }
    
    filteredSigns.forEach(sign => {
        const card = document.createElement('div');
        card.className = 'sign-card';
        card.onclick = () => playVideo(sign.id, sign.label);
        
        // Icon based on category
        let icon = '🤟';
        const cat = (sign.category || '').toUpperCase();
        if (cat.includes('GREET')) icon = '👋';
        else if (cat.includes('NUMBER')) icon = '🔢';
        else if (cat.includes('COLOR')) icon = '🎨';
        else if (cat.includes('FAMILY')) icon = '👨‍👩‍👧';
        else if (cat.includes('FOOD')) icon = '🍔';
        else if (cat.includes('DRINK')) icon = '🥤';
        else if (cat.includes('DAY')) icon = '📅';
        
        card.innerHTML = `
            <div class="sign-icon">${icon}</div>
            <div class="sign-name">${sign.label}</div>
            <div class="sign-category">${sign.category || 'General'}</div>
            <div class="video-count">Click to watch video</div>
        `;
        signsGrid.appendChild(card);
    });
}

// Function to play video
async function playVideo(signId, signName) {
    const modal = document.getElementById('videoModal');
    const modalVideo = document.getElementById('modalVideo');
    const modalTitle = document.getElementById('modalTitle');
    const videoSource = document.getElementById('videoSource');
    
    if (!modal || !modalVideo) return;
    
    // Try different extensions and paths
    const possiblePaths = [
        `${VIDEOS_BASE_PATH}${signId}/0.MOV`,
        `${VIDEOS_BASE_PATH}${signId}/0.mov`,
        `${VIDEOS_BASE_PATH}${signId}/0.mp4`,
        `${VIDEOS_BASE_PATH}${signId}/1.MOV`,
        `clips/${signId}/0.MOV`,  // fallback
        `fsl-105-dataset/clips/${signId}/0.MOV`
    ];
    
    let videoUrl = null;
    for (const path of possiblePaths) {
        try {
            const response = await fetch(path, { method: 'HEAD' });
            if (response.ok) {
                videoUrl = path;
                break;
            }
        } catch(e) {}
    }
    
    if (!videoUrl) {
        modalTitle.innerHTML = `${signName} - Video not found. Make sure the clips folder is accessible.`;
        modal.style.display = "block";
        setTimeout(() => modal.style.display = "none", 2000);
        return;
    }
    
    videoSource.src = videoUrl;
    modalVideo.load();
    modalTitle.innerHTML = `${signName}`;
    modal.style.display = "block";
    
    modalVideo.onerror = () => {
        modalTitle.innerHTML = `${signName} - Error loading video.`;
    };
}

// Populate category filter
function populateCategoryFilter(categories) {
    const filterDiv = document.getElementById('categoryFilter');
    if (!filterDiv) return;
    filterDiv.innerHTML = '';
    
    const allBtn = document.createElement('button');
    allBtn.className = `category-btn ${currentFilterCategory === 'all' ? 'active' : ''}`;
    allBtn.textContent = 'All';
    allBtn.onclick = () => {
        currentFilterCategory = 'all';
        updateFilters();
    };
    filterDiv.appendChild(allBtn);
    
    categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `category-btn ${currentFilterCategory === cat ? 'active' : ''}`;
        btn.textContent = cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
        btn.onclick = () => {
            currentFilterCategory = cat;
            updateFilters();
        };
        filterDiv.appendChild(btn);
    });
}

function updateFilters() {
    renderSigns(allSigns);
    // Update active class on buttons
    document.querySelectorAll('.category-btn').forEach(btn => {
        const text = btn.textContent;
        if (text === 'All' && currentFilterCategory === 'all') btn.classList.add('active');
        else if (text.toLowerCase() === currentFilterCategory.toLowerCase()) btn.classList.add('active');
        else btn.classList.remove('active');
    });
}

function getUniqueCategories(signs) {
    const cats = new Set();
    signs.forEach(s => { if (s.category) cats.add(s.category); });
    return Array.from(cats).sort();
}

function closeModal() {
    const modal = document.getElementById('videoModal');
    const modalVideo = document.getElementById('modalVideo');
    if (modal) modal.style.display = "none";
    if (modalVideo) {
        modalVideo.pause();
        modalVideo.src = "";
    }
}

// Initialize
async function init() {
    console.log("Initializing learning page...");
    const csvData = await loadCSV();
    if (!csvData || csvData.length === 0) {
        console.error("No data from CSV");
        return;
    }
    
    allSigns = csvData.map(row => ({
        id: String(row.id || row.Id || row.ID || ''),
        label: String(row.label || row.Label || row.sign || row.Sign || ''),
        category: String(row.category || row.Category || 'General')
    })).filter(s => s.id && s.label);
    
    console.log(`Loaded ${allSigns.length} signs. First sign:`, allSigns[0]);
    
    if (allSigns.length === 0) {
        document.getElementById('signsGrid').innerHTML = '<div style="color:red;">No signs loaded. Check CSV format.</div>';
        return;
    }
    
    const categories = getUniqueCategories(allSigns);
    populateCategoryFilter(categories);
    renderSigns(allSigns);
    
    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchTerm = e.target.value;
            updateFilters();
        });
    }
    
    // Modal close
    const modal = document.getElementById('videoModal');
    const closeBtn = document.querySelector('.close-modal');
    if (closeBtn) closeBtn.onclick = closeModal;
    if (modal) window.onclick = (e) => { if (e.target === modal) closeModal(); };
}

// Start
init();