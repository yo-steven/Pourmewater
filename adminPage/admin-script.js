let html5QrCode;
let isScanning = false;
let lastScanTime = 0;
let isProcessing = false;
const SCAN_COOLDOWN = 1250;

let analyticsVisible = false;
let charts = {};

document.addEventListener('DOMContentLoaded', function() {
    loadStats();
    loadSurveyData();
    loadGiveawayData();
    setupEventListeners();

    analyticsVisible = false;
});

function setupEventListeners() {
    document.getElementById('start-scan').addEventListener('click', startScanning);
    document.getElementById('stop-scan').addEventListener('click', stopScanning);
}

async function startScanning() {
    try {
        if (html5QrCode) {
            try {
                await html5QrCode.stop();
            } catch (e) {
                // Ignore errors when stopping
            }
        }

        html5QrCode = new Html5Qrcode("qr-reader");

        const cameras = await Html5Qrcode.getCameras();

        if (cameras && cameras.length) {
            let cameraId = cameras[0].id;

            // Prefer back camera
            for (let camera of cameras) {
                if (camera.label && camera.label.toLowerCase().includes('back')) {
                    cameraId = camera.id;
                    break;
                }
            }

            const config = {
                fps: 10,
                qrbox: { width: 300, height: 300 },
                aspectRatio: 1.0,
                showTorchButtonIfSupported: true,
                showZoomSliderIfSupported: true,
                defaultZoomValueIfSupported: 1,
                // More aggressive scanning
                experimentalFeatures: {
                    useBarCodeDetectorIfSupported: true
                }
            };

            await html5QrCode.start(
                cameraId,
                config,
                onScanSuccess,
                onScanFailure
            );

            isScanning = true;
            document.getElementById('start-scan').disabled = true;
            document.getElementById('stop-scan').disabled = false;

            showResult('success', '📷 Camera Active', 'Point camera at QR code. Make sure it\'s well-lit and steady.');

        } else {
            throw new Error('No cameras found');
        }

    } catch (err) {
        console.error('Failed to start scanning:', err);
        let errorMessage = 'Failed to start camera. ';

        if (err.name === 'NotAllowedError' || err.message.includes('Permission')) {
            errorMessage += 'Please allow camera permissions and refresh the page.';
        } else if (err.message.includes('NotFoundError') || err.message.includes('No cameras')) {
            errorMessage += 'No cameras found on this device.';
        } else if (err.message.includes('NotReadableError')) {
            errorMessage += 'Camera is already in use by another application.';
        } else {
            errorMessage += 'Please check camera permissions and try again.';
        }

        showResult('error', '❌ Camera Error', errorMessage);

        document.getElementById('start-scan').disabled = false;
        document.getElementById('stop-scan').disabled = true;
    }
}

async function stopScanning() {
    if (html5QrCode && isScanning) {
        try {
            await html5QrCode.stop();
            isScanning = false;
            document.getElementById('start-scan').disabled = false;
            document.getElementById('stop-scan').disabled = true;
            showResult('success', '📷 Camera Stopped', 'Camera has been stopped');
        } catch (err) {
            console.error('Failed to stop scanning:', err);
            showResult('error', '❌ Error', 'Failed to stop camera');
        }
    }
}

async function onScanSuccess(decodedText, decodedResult) {
    const now = Date.now();

    // Check if we're still in cooldown period
    if (now - lastScanTime < SCAN_COOLDOWN) {
        console.log('Scan ignored - in cooldown period');
        return;
    }

    // Check if we're already processing a scan
    if (isProcessing) {
        console.log('Scan ignored - already processing');
        return;
    }

    isProcessing = true;
    lastScanTime = now;

    console.log('QR Code detected:', decodedText);

    // Show immediate feedback
    showResult('info', '🔍 Processing...', 'Verifying QR code with database...');

    try {
        // Parse QR code data
        let ticketData;
        try {
            ticketData = JSON.parse(decodedText);
        } catch (e) {
            showResult('error', '❌ Invalid QR Code', 'This QR code is not a valid PMW Fest ticket.');
            addToRecentScans({
                success: false,
                message: 'Invalid QR format',
                ticketData: { customerName: 'Unknown', ticketType: 'Invalid' }
            });
            return;
        }

        // Check if it has the right structure
        if (!ticketData.ticketId || !ticketData.event || ticketData.event !== 'PMW Fest 2.0') {
            showResult('error', '❌ Wrong Event', 'This QR code is not for PMW Fest 2.0.');
            addToRecentScans({
                success: false,
                message: 'Wrong event QR code',
                ticketData: { customerName: 'Unknown', ticketType: 'Invalid' }
            });
            return;
        }

        // Verify ticket with server
        const response = await fetch('/admin/verify-ticket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ticketId: ticketData.ticketId })
        });

        const result = await response.json();

        if (result.success) {
            showResult('success', '✅ Valid Ticket', `
                <div style="text-align: left; line-height: 1.6;">
                    <strong>Customer:</strong> ${result.ticket.customerName}<br>
                    <strong>Email:</strong> ${result.ticket.customerEmail}<br>
                    <strong>Type:</strong> ${result.ticket.ticketType}<br>
                    <strong>Ticket ID:</strong> ${result.ticket.ticketId}<br>
                    <strong>Promo Used:</strong> ${result.ticket.promoCode || 'None'}<br>
                    <strong>Total Paid:</strong> CAD $${result.ticket.totalAmount}
                </div>
            `, `
                <button class="btn btn-primary" onclick="markAsUsed('${result.ticket.ticketId}')">
                    ✓ Admit Customer
                </button>
            `);

            // Add to recent scans with full info
            addToRecentScans({
                success: true,
                ticket: result.ticket,
                message: 'Valid ticket'
            });
        } else {
            showResult('error', '❌ Invalid Ticket', result.message);
            addToRecentScans({
                success: false,
                message: result.message,
                ticketData: ticketData
            });
        }

        updateStats();

    } catch (error) {
        console.error('Scan processing error:', error);
        showResult('error', '❌ System Error', 'Failed to verify ticket. Please try again.');
        addToRecentScans({
            success: false,
            message: 'System error during verification',
            ticketData: { customerName: 'Unknown', ticketType: 'Error' }
        });
    } finally {
        // Reset processing flag after a delay to ensure cooldown
        setTimeout(() => {
            isProcessing = false;
        }, 100);
    }
}

function onScanFailure(error) {
    // Only log significant errors
    if (!error.includes('NotFoundException') && 
        !error.includes('No MultiFormat Readers') && 
        !error.includes('No barcode or QR code detected')) {
        console.log('Scan error:', error);
    }
}

async function markAsUsed(ticketId) {
    try {
        showResult('info', '🔄 Processing...', 'Marking ticket as used...');

        const response = await fetch('/admin/mark-used', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ticketId })
        });

        const result = await response.json();

        if (result.success) {
            showResult('success', '✅ Customer Admitted', 'Ticket has been marked as used and customer has been admitted to the event.');
            updateStats();

            // Update the most recent scan to show it's used
            const recentList = document.getElementById('recent-list');
            if (recentList.children.length > 0) {
                const firstItem = recentList.children[0];
                firstItem.innerHTML += '<div style="color: #22c562; font-weight: bold; margin-top: 5px;">✓ ADMITTED</div>';
            }
        } else {
            showResult('error', '❌ Error', 'Failed to mark ticket as used. Please try again.');
        }
    } catch (error) {
        console.error('Mark used error:', error);
        showResult('error', '❌ System Error', 'Failed to communicate with server.');
    }
}

function showResult(type, status, details, actions = '') {
    const resultDiv = document.getElementById('scan-result');

    resultDiv.className = `result-card ${type}`;
    resultDiv.innerHTML = `
        <div class="result-header">
            <span class="result-status">${status}</span>
            <span class="result-time">${new Date().toLocaleTimeString()}</span>
        </div>
        <div class="result-details">${details}</div>
        <div class="result-actions">${actions}</div>
    `;

    resultDiv.classList.remove('hidden');

    // Auto-hide info messages after 5 seconds
    if (type === 'info') {
        setTimeout(() => {
            if (resultDiv.className.includes('info')) {
                resultDiv.classList.add('hidden');
            }
        }, 5000);
    }
}

function addToRecentScans(scanResult) {
    const recentList = document.getElementById('recent-list');
    const scanItem = document.createElement('div');
    scanItem.className = `scan-item ${scanResult.success ? 'success' : 'error'}`;

    const status = scanResult.success ? '✅ Valid' : '❌ Invalid';
    let customerInfo = 'Unknown Customer';
    let ticketInfo = '';

    if (scanResult.success && scanResult.ticket) {
        customerInfo = `${scanResult.ticket.customerName}`;
        ticketInfo = `<small style="color: #ccc;">${scanResult.ticket.customerEmail}</small><br>
                     <small>${scanResult.ticket.ticketType} - ID: ${scanResult.ticket.ticketId.substring(0, 8)}...</small>`;
    } else if (scanResult.ticketData) {
        customerInfo = scanResult.ticketData.customerName || 'Unknown';
        ticketInfo = `<small style="color: #ccc;">${scanResult.message}</small>`;
    }

    scanItem.innerHTML = `
        <div>
            <strong>${status}</strong><br>
            <span>${customerInfo}</span><br>
            ${ticketInfo}
        </div>
        <div style="text-align: right;">
            <div>${new Date().toLocaleTimeString()}</div>
        </div>
    `;

    recentList.insertBefore(scanItem, recentList.firstChild);

    // Keep only last 15 scans
    while (recentList.children.length > 15) {
        recentList.removeChild(recentList.lastChild);
    }
}

async function loadStats() {
    try {
        const response = await fetch('/admin/stats');

        if (response.status === 401) {
            window.location.href = '/admin/login';
            return;
        }

        const stats = await response.json();

        document.getElementById('totalScanned').textContent = stats.scannedToday || 0;
        document.getElementById('totalSold').textContent = stats.totalSold || 0;
    } catch (error) {
        console.error('Failed to load stats:', error);
        document.getElementById('totalScanned').textContent = 'Error';
        document.getElementById('totalSold').textContent = 'Error';
    }
}

async function updateStats() {
    loadStats();
}



// Survey data management
async function loadSurveyData() {
    try {
        const response = await fetch('/admin/survey-responses');
        const data = await response.json();

        const surveysContainer = document.getElementById('surveys-list');

        if (data.responses && data.responses.length > 0) {
            surveysContainer.innerHTML = data.responses.map(response => `
                <div class="survey-item">
                    <div class="item-header">
                        <div class="item-date">${new Date(response.submittedAt).toLocaleDateString()} ${new Date(response.submittedAt).toLocaleTimeString()}</div>
                    </div>
                    <div class="survey-content">
                        <div class="survey-question">
                            <div class="question-label">Music Type:</div>
                            <div class="question-answer">${response.musicType}</div>
                        </div>
                        <div class="survey-question">
                            <div class="question-label">Time Preference:</div>
                            <div class="question-answer">${response.timePreference}</div>
                        </div>
                        <div class="survey-question">
                            <div class="question-label">Dance Importance:</div>
                            <div class="question-answer">${response.danceImportance}</div>
                        </div>
                        <div class="survey-question">
                            <div class="question-label">Price Range:</div>
                            <div class="question-answer">${response.priceRange}</div>
                        </div>
                        <div class="survey-question">
                            <div class="question-label">Dream Experience:</div>
                            <div class="question-answer">${response.dreamExperience}</div>
                        </div>
                        <div class="survey-question">
                            <div class="question-label">Venue Preference:</div>
                            <div class="question-answer">${response.venuePreference}</div>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            surveysContainer.innerHTML = '<div style="text-align: center; color: #999; padding: 40px;">No survey responses yet</div>';
        }

        // Update stat
        document.getElementById('totalSurveys').textContent = data.responses ? data.responses.length : 0;

    } catch (error) {
        console.error('Failed to load survey data:', error);
        document.getElementById('surveys-list').innerHTML = '<div style="text-align: center; color: #ef4444; padding: 20px;">Error loading survey data</div>';
    }
}

async function loadGiveawayData() {
    try {
        const response = await fetch('/admin/giveaway-entries');
        const data = await response.json();

        const giveawaysContainer = document.getElementById('giveaways-list');

        if (data.entries && data.entries.length > 0) {
            giveawaysContainer.innerHTML = data.entries.map(entry => `
                <div class="giveaway-item">
                    <div class="item-header">
                        <div class="item-date">${new Date(entry.submittedAt).toLocaleDateString()} ${new Date(entry.submittedAt).toLocaleTimeString()}</div>
                    </div>
                    <div class="giveaway-content">
                        <div class="participant-name">${entry.name}</div>
                        <div class="participant-email">${entry.email}</div>
                    </div>
                </div>
            `).join('');
        } else {
            giveawaysContainer.innerHTML = '<div style="text-align: center; color: #999; padding: 40px;">No giveaway entries yet</div>';
        }

        // Update stat
        document.getElementById('totalGiveaways').textContent = data.entries ? data.entries.length : 0;

    } catch (error) {
        console.error('Failed to load giveaway data:', error);
        document.getElementById('giveaways-list').innerHTML = '<div style="text-align: center; color: #ef4444; padding: 20px;">Error loading giveaway data</div>';
    }
}


function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');

    // Set active button
    event.target.classList.add('active');

    // Load data for the selected tab
    if (tabName === 'surveys') {
        loadSurveyData();
    } else if (tabName === 'giveaways') {
        loadGiveawayData();
    }
}

async function downloadEmails(type) {
    try {
        const response = await fetch(`/admin/download-emails?type=${type}`);

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `giveaway-${type}-${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } else {
            throw new Error('Download failed');
        }
    } catch (error) {
        console.error('Download error:', error);
        alert('Failed to download file. Please try again.');
    }
}


async function downloadSurveys() {
    try {
        const response = await fetch('/admin/download-surveys');

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `survey-responses-${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } else {
            throw new Error('Download failed');
        }
    } catch (error) {
        console.error('Download error:', error);
        alert('Failed to download survey data. Please try again.');
    }
}

async function toggleAnalytics() {
    const analyticsSection = document.getElementById('analytics-section');
    const toggleText = document.getElementById('analytics-toggle-text');

    if (analyticsVisible) {
        analyticsSection.classList.add('hidden');
        toggleText.textContent = 'Show Analytics';
        analyticsVisible = false;

        // Destroy existing charts
        Object.values(charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        charts = {};
    } else {
        analyticsSection.classList.remove('hidden');
        toggleText.textContent = 'Hide Analytics';
        analyticsVisible = true;

        // Load and display analytics
        await loadAnalytics();
    }
}

async function loadAnalytics() {
    try {
        const response = await fetch('/admin/survey-analytics');
        const data = await response.json();

        if (data.error) {
            throw new Error(data.error);
        }

        // Create charts
        createTimePreferenceChart(data.timePreferences);
        createPriceRangeChart(data.priceRanges);
        createVenuePreferenceChart(data.venuePreferences);
        createMusicKeywordsChart(data.musicKeywords);

    } catch (error) {
        console.error('Failed to load analytics:', error);
        alert('Failed to load analytics data. Please try again.');
    }
}

function createTimePreferenceChart(data) {
    const ctx = document.getElementById('timeChart').getContext('2d');

    // Destroy existing chart if it exists
    if (charts.timeChart) charts.timeChart.destroy();

    charts.timeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(data).map(key => key.replace(' (', '\n(')),
            datasets: [{
                data: Object.values(data),
                backgroundColor: [
                    '#ff6b35',
                    '#ffa500',
                    '#ffd700',
                    '#32cd32'
                ],
                borderColor: '#1a1a1a',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: 'white',
                        padding: 15,
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

function createPriceRangeChart(data) {
    const ctx = document.getElementById('priceChart').getContext('2d');

    if (charts.priceChart) charts.priceChart.destroy();

    charts.priceChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(data),
            datasets: [{
                label: 'Responses',
                data: Object.values(data),
                backgroundColor: 'rgba(255, 107, 53, 0.7)',
                borderColor: '#ff6b35',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: 'white',
                        stepSize: 1
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: 'white',
                        maxRotation: 45
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

function createVenuePreferenceChart(data) {
    const ctx = document.getElementById('venueChart').getContext('2d');

    if (charts.venueChart) charts.venueChart.destroy();

    charts.venueChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(data).map(key => 
                key.length > 25 ? key.substring(0, 25) + '...' : key
            ),
            datasets: [{
                data: Object.values(data),
                backgroundColor: [
                    '#8b5cf6',
                    '#06b6d4',
                    '#10b981'
                ],
                borderColor: '#1a1a1a',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: 'white',
                        padding: 15,
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

function createMusicKeywordsChart(data) {
    const ctx = document.getElementById('musicChart').getContext('2d');
    
    if (charts.musicChart) charts.musicChart.destroy();
    
    const sortedData = Object.entries(data)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 8);
    
    charts.musicChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedData.map(([key]) => key.charAt(0).toUpperCase() + key.slice(1)),
            datasets: [{
                label: 'Mentions',
                data: sortedData.map(([,value]) => value),
                backgroundColor: 'rgba(255, 165, 0, 0.7)',
                borderColor: '#ffa500',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        color: 'white',
                        stepSize: 1
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: 'white'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}



async function logout() {
    try {
        await fetch('/admin/logout', { method: 'POST' });
        window.location.href = '/admin/login';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = '/admin/login';
    }
}



