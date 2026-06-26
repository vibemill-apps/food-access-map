// FoodMap main JavaScript
// Handles map initialization, data fetching, markers, list, filters, and adding points

let map;
let markersLayer = L.layerGroup();
let allPoints = [];
let activeMarkerId = null;
let clickLat = null;
let clickLng = null;

function initMap() {
    map = L.map('map', {
        center: [30.2672, -97.7431], // Austin, TX
        zoom: 13,
        zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    markersLayer.addTo(map);

    // Click on map to set lat/lng for add form
    map.on('click', function(e) {
        clickLat = e.latlng.lat.toFixed(6);
        clickLng = e.latlng.lng.toFixed(6);
        document.getElementById('new-lat').value = clickLat;
        document.getElementById('new-lng').value = clickLng;
        // Show a temporary marker (very simple)
        // If you want more polish, add a draggable marker.
    });

    loadPoints();
}

function loadPoints() {
    fetch('/api/points')
        .then(res => res.json())
        .then(points => {
            allPoints = points;
            renderPoints(points);
        })
        .catch(err => console.error('Failed to load points', err));
}

function renderPoints(points) {
    markersLayer.clearLayers();
    const listEl = document.getElementById('points-list');
    listEl.innerHTML = '';

    points.forEach(p => {
        // Marker
        const marker = L.marker([p.lat, p.lng])
            .bindPopup(`<strong>${p.name}</strong><br>${p.description || ''}<br><small>${p.hours || ''}</small>`);
        marker._pointId = p.id;
        marker.on('click', function() {
            highlightPoint(p.id);
        });
        markersLayer.addLayer(marker);

        // List card
        const card = document.createElement('div');
        card.className = 'point-card';
        card.dataset.id = p.id;
        card.innerHTML = `
            <div class="name">${p.name}</div>
            <div class="meta">
                <span class="badge bg-secondary">${p.category.replace('_', ' ')}</span>
                ${p.hours ? '<br>' + p.hours : ''}
                ${p.dietary_restrictions && p.dietary_restrictions !== 'none' ? '<br>Diet: ' + p.dietary_restrictions : ''}
            </div>
        `;
        card.addEventListener('click', function() {
            highlightPoint(p.id);
            map.setView([p.lat, p.lng], 15);
            map.closePopup();
            // Open popup
            const marker = findMarkerById(p.id);
            if (marker) marker.openPopup();
        });
        listEl.appendChild(card);
    });
}

function findMarkerById(id) {
    let found = null;
    markersLayer.eachLayer(layer => {
        if (layer._pointId === id) found = layer;
    });
    return found;
}

function highlightPoint(id) {
    // Remove active class from all cards
    document.querySelectorAll('.point-card').forEach(c => c.classList.remove('active'));
    const card = document.querySelector(`.point-card[data-id="${id}"]`);
    if (card) card.classList.add('active');
    activeMarkerId = id;
}

function filterByCategory(category) {
    const filtered = category === 'all' ? allPoints : allPoints.filter(p => p.category === category);
    renderPoints(filtered);
}

function toggleForm() {
    const form = document.getElementById('add-form');
    const btn = document.getElementById('toggle-form-btn');
    if (form.style.display === 'block') {
        form.style.display = 'none';
        btn.textContent = '+ Add a food point';
    } else {
        form.style.display = 'block';
        btn.textContent = '- Close form';
    }
}

function addPoint() {
    const name = document.getElementById('new-name').value.trim();
    const category = document.getElementById('new-category').value;
    const lat = parseFloat(document.getElementById('new-lat').value);
    const lng = parseFloat(document.getElementById('new-lng').value);
    const description = document.getElementById('new-description').value.trim();
    const feedback = document.getElementById('add-feedback');

    if (!name) { feedback.textContent = 'Name is required.'; return; }
    if (isNaN(lat) || isNaN(lng)) { feedback.textContent = 'Valid lat/lng required (click map or type).'; return; }

    feedback.textContent = 'Submitting...';
    fetch('/api/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: name,
            category: category,
            lat: lat,
            lng: lng,
            description: description
        })
    })
    .then(res => {
        if (!res.ok) throw new Error('Server error');
        return res.json();
    })
    .then(newPoint => {
        feedback.textContent = 'Point added! Refreshing...';
        // Reset form
        document.getElementById('new-name').value = '';
        document.getElementById('new-lat').value = '';
        document.getElementById('new-lng').value = '';
        document.getElementById('new-description').value = '';
        // Reload points
        loadPoints();
        setTimeout(() => { feedback.textContent = ''; }, 2000);
    })
    .catch(err => {
        feedback.textContent = 'Error: ' + err.message;
    });
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', initMap);
