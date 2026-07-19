// Google Translate Loading Management
function initGoogleTranslateLoading() {
    const translateElement = document.getElementById('google_translate_element');

    if (!translateElement) return;

    // Create loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.id = 'translate-loading';
    loadingIndicator.innerHTML = `
        <div class="translate-spinner"></div>
        <span>Loading...</span>
    `;

    // Add loading indicator to translate element
    translateElement.appendChild(loadingIndicator);

    // Check if Google Translate has loaded
    let checkInterval = setInterval(() => {
        const gadget = translateElement.querySelector('.goog-te-gadget');
        const menuFrame = translateElement.querySelector('.goog-te-menu-frame');

        if (gadget || menuFrame || window.google?.translate) {
            // Google Translate has loaded
            const loading = document.getElementById('translate-loading');
            if (loading) {
                loading.remove();
            }
            clearInterval(checkInterval);
        }
    }, 100);

    // Fallback: Remove loading after 10 seconds
    setTimeout(() => {
        const loading = document.getElementById('translate-loading');
        if (loading) {
            loading.remove();
        }
        clearInterval(checkInterval);
    }, 10000);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initGoogleTranslateLoading);

// Also initialize when translate script loads (backup)
window.addEventListener('load', () => {
    setTimeout(initGoogleTranslateLoading, 500);
});


// Survey Banner functionality
function closeSurveyBanner() {
    const banner = document.querySelector('.survey-banner');
    if (banner) {
        banner.classList.add('hidden');
    }
}