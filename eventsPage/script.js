// Initialize Stripe
const stripe = Stripe("pk_test_51RmqVwPYL6af8lji8MHWyretBrbhKymNkbyyrgB0qGAPTExGvdZuMAzBaIQDkt2Tlinm4hrR1JaBp9JX2j86LQSB00yuvdppD2");

// Create payment popup modal
function createStripeModal() {
    const modal = document.createElement('div');
    modal.id = 'stripeModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        padding-top: 75px;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: flex-start;
        justify-content: center;
        z-index: 10000;
        overflow: auto;
        font-family: 'Montserrat', sans-serif;
    `;

    modal.innerHTML = `
        <div style="background: #1a1a1a; padding: 10px; border-radius: 20px; width: 100%; max-width: 900px; position: relative;">
            <span onclick="closeStripeModal()" style="position: absolute; top: 15px; right: 20px; color: #ff6b35; font-size: 2rem; cursor: pointer; font-weight: bold;">&times;</span>

            <h3 style="color: #ff6b35; text-align: center; margin-bottom: 30px; font-size: 1.8rem;">Secure Checkout</h3>

            <div id="checkout-summary" style="background: rgba(255,107,53,0.1); padding: 20px; border-radius: 15px; margin-bottom: 30px; border: 2px solid rgba(255,107,53,0.3);">
                <h4 style="color: white; margin-bottom: 15px;">Order Summary</h4>
                <div style="display: flex; justify-content: space-between; color: #cccccc; margin-bottom: 10px;">
                    <span id="summary-ticket-type">Early Bird Ticket</span>
                    <span id="summary-quantity">x1</span>
                </div>
                <div style="display: flex; justify-content: space-between; color: #cccccc; margin-bottom: 15px;">
                    <span>Price per ticket</span>
                    <span id="summary-price">$89.99</span>
                </div>
                <hr style="border: 1px solid rgba(255,107,53,0.3); margin: 15px 0;">
                <div style="display: flex; justify-content: space-between; color: #ff6b35; font-weight: bold; font-size: 1.3rem;">
                    <span>Total</span>
                    <span id="summary-total">CAD $89.99</span>
                </div>
            </div>

            <!-- Stripe Elements Container -->
            <div id="payment-element" style="margin-bottom: 20px;"></div>

            <div id="payment-message" class="payment-message" style="display: none; padding: 15px; border-radius: 10px; margin-bottom: 20px; text-align: center;"></div>

            <button id="submit-payment" style="
                width: 100%;
                background: linear-gradient(45deg, #ff6b35, #ffa500);
                color: white;
                padding: 18px;
                border: none;
                border-radius: 50px;
                font-size: 1.2rem;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.3s ease;
                text-transform: uppercase;
                letter-spacing: 1px;
            " onmouseover="this.style.background='linear-gradient(45deg, #ffa500, #ffd700)'" onmouseout="this.style.background='linear-gradient(45deg, #ff6b35, #ffa500)'">
                <span id="button-text">Pay Now</span>
                <div id="spinner" style="display: none; width: 20px; height: 20px; border: 2px solid transparent; border-top: 2px solid white; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto;"></div>
            </button>

            <div style="text-align: center; margin-top: 20px; color: #999; font-size: 0.9rem;">
                <i class="fas fa-lock" style="color: #ff6b35; margin-right: 5px;"></i>
                Secured by Stripe. Your payment information is encrypted.
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    return modal;
}

function closeStripeModal() {
    const modal = document.getElementById('stripeModal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
    }
}


function setLoading(isLoading) {
    const button = document.getElementById('submit-payment');
    const buttonText = document.getElementById('button-text');
    const spinner = document.getElementById('spinner');

    if (isLoading) {
        button.disabled = true;
        buttonText.style.display = 'none';
        spinner.style.display = 'block';
    } else {
        button.disabled = false;
        buttonText.style.display = 'block';
        spinner.style.display = 'none';
    }
}


// Parallax effect for hero background
function initParallaxEffect() {
    const heroBackground = document.querySelector('.events-hero-background');

    if (!heroBackground) return;

    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        const rate = scrolled * 0.5;

        heroBackground.style.transform = `translateY(${rate}px)`;
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initParallaxEffect);


// Add to Calendar Functionality
// Fixed Add to Calendar Functionality
function addToCalendar() {
    const eventDetails = {
        title: "PMW Fest 2.0 - Indoor Beach Music & Arts Festival",
        start: new Date("2025-10-11T20:00:00"),
        end: new Date("2025-10-12T02:00:00"),
        description: "Canada's Only Cold-Cancelling Indoor Beach Music & Arts Festival featuring Afro Beats, RnB, Hip Hop, Dancehall, Soca, and more!",
        location: "World Waterpark, 8882 170 Street Northwest, Edmonton, AB T5T 4M2",
    };

    // Create calendar URLs
    const startTime = eventDetails.start.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const endTime = eventDetails.end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const googleUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventDetails.title)}&dates=${startTime}/${endTime}&details=${encodeURIComponent(eventDetails.description)}&location=${encodeURIComponent(eventDetails.location)}`;

    const outlookUrl = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(eventDetails.title)}&startdt=${startTime}&enddt=${endTime}&body=${encodeURIComponent(eventDetails.description)}&location=${encodeURIComponent(eventDetails.location)}`;

    // Create ICS content without newlines in the template literal
    const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//PMW Fest//EN',
        'BEGIN:VEVENT',
        `UID:${Date.now()}@pmwfest.com`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
        `DTSTART:${startTime}`,
        `DTEND:${endTime}`,
        `SUMMARY:${eventDetails.title}`,
        `DESCRIPTION:${eventDetails.description}`,
        `LOCATION:${eventDetails.location}`,
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');

    // Show calendar options modal
    const modal = document.createElement("div");
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        font-family: 'Montserrat', sans-serif;
        padding: 20px;
        box-sizing: border-box;
    `;

    modal.innerHTML = `
        <div style="
            background: #1a1a1a; 
            padding: 40px; 
            border-radius: 20px; 
            text-align: center; 
            width: 100%; 
            max-width: 450px; 
            border: 2px solid #ff6b35;
            position: relative;
        ">
            <span onclick="closeCalendarModal()" style="
                position: absolute; 
                top: 15px; 
                right: 20px; 
                color: #ff6b35; 
                font-size: 2rem; 
                cursor: pointer; 
                font-weight: bold;
                line-height: 1;
            ">&times;</span>

            <h3 style="color: #ff6b35; margin-bottom: 20px; font-size: 1.8rem; margin-top: 10px;">Add to Calendar</h3>
            <p style="color: #cccccc; margin-bottom: 30px; font-size: 1.1rem;">Choose your preferred calendar app:</p>

            <div style="display: flex; flex-direction: column; gap: 15px;">
                <button onclick="openGoogleCalendar()" style="
                    padding: 18px; 
                    background: #4285f4; 
                    color: white; 
                    border: none; 
                    border-radius: 12px; 
                    font-size: 1.1rem; 
                    cursor: pointer; 
                    transition: all 0.3s ease;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                " onmouseover="this.style.background='#3367d6'" onmouseout="this.style.background='#4285f4'">
                    <i class="fab fa-google"></i> Google Calendar
                </button>

                <button onclick="openOutlookCalendar()" style="
                    padding: 18px; 
                    background: #0078d4; 
                    color: white; 
                    border: none; 
                    border-radius: 12px; 
                    font-size: 1.1rem; 
                    cursor: pointer; 
                    transition: all 0.3s ease;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                " onmouseover="this.style.background='#106ebe'" onmouseout="this.style.background='#0078d4'">
                    <i class="fab fa-microsoft"></i> Outlook Calendar
                </button>

                <button onclick="downloadICSFile()" style="
                    padding: 18px; 
                    background: linear-gradient(45deg, #ff6b35, #ffa500); 
                    color: white; 
                    border: none; 
                    border-radius: 12px; 
                    font-size: 1.1rem; 
                    cursor: pointer; 
                    transition: all 0.3s ease;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                " onmouseover="this.style.background='linear-gradient(45deg, #ffa500, #ffd700)'" onmouseout="this.style.background='linear-gradient(45deg, #ff6b35, #ffa500)'">
                    <i class="fas fa-download"></i> Download .ics file
                </button>

                <button onclick="closeCalendarModal()" style="
                    padding: 12px; 
                    background: transparent; 
                    color: #999; 
                    border: 2px solid #555; 
                    border-radius: 12px; 
                    cursor: pointer; 
                    margin-top: 15px;
                    font-size: 1rem;
                    transition: all 0.3s ease;
                " onmouseover="this.style.borderColor='#ff6b35'; this.style.color='#ff6b35'" onmouseout="this.style.borderColor='#555'; this.style.color='#999'">
                    Cancel
                </button>
            </div>
        </div>
    `;

    // Store the URLs and ICS content globally for the button functions
    window.calendarData = {
        googleUrl: googleUrl,
        outlookUrl: outlookUrl,
        icsContent: icsContent
    };

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

// Helper functions to avoid inline onclick issues
function openGoogleCalendar() {
    window.open(window.calendarData.googleUrl, '_blank');
    closeCalendarModal();
}

function openOutlookCalendar() {
    window.open(window.calendarData.outlookUrl, '_blank');
    closeCalendarModal();
}

function downloadICSFile() {
    const blob = new Blob([window.calendarData.icsContent], { 
        type: 'text/calendar;charset=utf-8' 
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'PMW-Fest-2025.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    closeCalendarModal();
}

function closeCalendarModal() {
    const modal = document.querySelector('[style*="z-index: 10000"]');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
        // Clean up global data
        delete window.calendarData;
    }
}

// Close modal on outside click
document.addEventListener('click', function(event) {
    const modal = document.querySelector('[style*="z-index: 10000"]');
    if (modal && event.target === modal) {
        closeCalendarModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeCalendarModal();
    }
});

// Mobile-friendly touch events
document.addEventListener('touchend', function(event) {
    const modal = document.querySelector('[style*="z-index: 10000"]');
    if (modal && event.target === modal) {
        closeCalendarModal();
    }
});



function openModal(imageSrc, caption) {
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');
    const modalCaption = document.getElementById('modalCaption');

    modal.style.display = 'block';
    modalImg.src = imageSrc;
    modalCaption.textContent = caption;

    // Prevent body scroll
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('imageModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Close modal on outside click
window.onclick = function(event) {
    const modal = document.getElementById('imageModal');
    if (event.target === modal) {
        closeModal();
    }
}

// Close modal with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});

// Quantity Controls
function updateQuantity(button, change) {
    const qtyInput = button.parentElement.querySelector(".qty-input");
    const currentQty = parseInt(qtyInput.value);
    const newQty = Math.max(1, Math.min(10, currentQty + change));
    qtyInput.value = newQty;
    updateTotal(button.closest(".checkout-form"));
}

function updateTotal(form) {
    const price = parseFloat(form.dataset.price);
    const quantity = parseInt(form.querySelector(".qty-input").value);
    const total = (price * quantity).toFixed(2);
    form.querySelector(".total-amount").textContent = `CAD ${total}`;
}

// Modal creation function
function createPaymentModal(ticketData, amountInCents) {
    const displayAmount = `$${(amountInCents / 100).toFixed(2)}`;

    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 20px;
        box-sizing: border-box;
    `;

    modal.innerHTML = `
        <div style="
            background: #1a1a1a; 
            padding: 40px; 
            border-radius: 20px; 
            width: 100%; 
            max-width: 600px; 
            border: 2px solid #ff6b35; 
            position: relative;
            max-height: 90vh;
            overflow-y: auto;
        ">
            <span onclick="this.parentElement.parentElement.remove()" style="
                position: absolute; 
                top: 15px; 
                right: 20px; 
                color: #ff6b35; 
                font-size: 2rem; 
                cursor: pointer;
                z-index: 1;
            ">&times;</span>

            <h3 style="color: #ff6b35; text-align: center; margin-bottom: 30px; font-size: 1.8rem;">Secure Checkout</h3>

            <div style="background: rgba(255,107,53,0.1); padding: 20px; border-radius: 15px; margin-bottom: 30px; border: 2px solid rgba(255,107,53,0.3);">
                <h4 style="color: white; margin-bottom: 15px; margin-top: 0;">Order Summary</h4>
                <div style="color: #cccccc;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <span>${ticketData.type} Ticket x${ticketData.quantity}</span>
                        <span>CAD ${displayAmount}</span>
                    </div>
                </div>
            </div>

            <!-- Media Consent Section -->
            <div class="modal-consent-section" style="
                background: rgba(255, 107, 53, 0.1);
                border: 2px solid rgba(255, 107, 53, 0.3);
                border-radius: 15px;
                padding: 25px;
                margin-bottom: 25px;
                transition: all 0.3s ease;
            ">
                <div class="modal-consent-wrapper" style="display: flex; gap: 15px; align-items: flex-start;">
                    <div class="custom-checkbox-container" style="position: relative; margin-top: 3px;">
                        <input type="checkbox" id="modal-media-consent" class="modal-consent-checkbox" style="
                            opacity: 0;
                            position: absolute;
                            cursor: pointer;
                            width: 24px;
                            height: 24px;
                            z-index: 2;
                        ">
                        <div class="custom-checkbox" style="
                            width: 24px;
                            height: 24px;
                            border: 3px solid #ff6b35;
                            border-radius: 6px;
                            background: transparent;
                            position: relative;
                            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                            cursor: pointer;
                        ">
                            <div class="checkbox-checkmark" style="
                                position: absolute;
                                top: 50%;
                                left: 50%;
                                transform: translate(-50%, -50%) scale(0) rotate(45deg);
                                width: 6px;
                                height: 12px;
                                border: solid white;
                                border-width: 0 2px 2px 0;
                                transition: all 0.3s ease;
                            "></div>
                        </div>
                    </div>
                    <label for="modal-media-consent" class="modal-consent-label" style="
                        color: #e0e0e0;
                        font-size: 0.95rem;
                        line-height: 1.5;
                        cursor: pointer;
                        font-family: 'Montserrat', sans-serif;
                    ">
                        <strong style="color: #ff6b35; font-size: 1.1rem; display: block; margin-bottom: 8px;">MEDIA CONSENT & RELEASE</strong>
                        By attending Pour Me Water Fest, I acknowledge that the event will be audio- and visually recorded (photography, videography, livestream). I grant La Connexional, its partners, and media affiliates the irrevocable right to capture my likeness and to use, reproduce, or publish those recordings in any media worldwide, in perpetuity, for promotional and archival purposes, without compensation. I waive any right to inspect or approve the finished product. If I do not wish to be recorded, I understand it is my responsibility to avoid areas where filming is in progress.
                    </label>
                </div>
                <div class="modal-consent-error" style="
                    display: none; 
                    color: #ff4444; 
                    font-size: 0.9rem; 
                    margin-top: 15px;
                    padding: 10px;
                    background: rgba(255, 68, 68, 0.1);
                    border: 1px solid #ff4444;
                    border-radius: 8px;
                    animation: shake 0.5s ease-in-out;
                ">
                    <i class="fas fa-exclamation-triangle" style="margin-right: 8px;"></i>
                    You must agree to the media consent to proceed with your purchase.
                </div>
            </div>

            <div id="payment-element" style="margin-bottom: 20px;"></div>

            <button id="submit-payment" style="
                width: 100%;
                background: linear-gradient(45deg, #ff6b35, #ffa500);
                color: white;
                padding: 18px;
                border: none;
                border-radius: 50px;
                font-size: 1.2rem;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.3s ease;
                text-transform: uppercase;
                letter-spacing: 1px;
            ">
                Complete Payment
            </button>

            <div style="text-align: center; margin-top: 20px; color: #999; font-size: 0.9rem;">
                <i class="fas fa-lock" style="color: #ff6b35; margin-right: 5px;"></i>
                Secured by Stripe. Your payment information is encrypted.
            </div>
        </div>
    `;

    // Add the checkbox animation styles
    const style = document.createElement('style');
    style.textContent = `
        @keyframes checkboxCheck {
            0% { transform: translate(-50%, -50%) scale(0) rotate(45deg); }
            50% { transform: translate(-50%, -50%) scale(1.2) rotate(45deg); }
            100% { transform: translate(-50%, -50%) scale(1) rotate(45deg); }
        }

        @keyframes checkboxUncheck {
            0% { transform: translate(-50%, -50%) scale(1) rotate(45deg); }
            100% { transform: translate(-50%, -50%) scale(0) rotate(45deg); }
        }

        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }

        @keyframes consentError {
            0% { opacity: 0; transform: translateY(-10px); }
            100% { opacity: 1; transform: translateY(0); }
        }

        .modal-consent-checkbox:checked + .custom-checkbox {
            background: #ff6b35;
            border-color: #ff6b35;
            transform: scale(1.05);
        }

        .modal-consent-checkbox:checked + .custom-checkbox .checkbox-checkmark {
            animation: checkboxCheck 0.3s ease-out forwards;
        }

        .modal-consent-checkbox:not(:checked) + .custom-checkbox .checkbox-checkmark {
            animation: checkboxUncheck 0.2s ease-out forwards;
        }

        .custom-checkbox:hover {
            transform: scale(1.05);
            box-shadow: 0 0 15px rgba(255, 107, 53, 0.3);
        }

        .modal-consent-section:has(.modal-consent-checkbox:checked) {
            border-color: #22c562;
            background: rgba(34, 197, 94, 0.1);
        }
    `;
    document.head.appendChild(style);

    return modal;
}

function toggleFAQ(element) {
    const faqItem = element.parentElement;
    const answer = faqItem.querySelector('.faq-answer');
    const isActive = faqItem.classList.contains('active');

    // Close all other FAQs
    document.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
        item.querySelector('.faq-answer').classList.remove('active');
    });

    // Toggle current FAQ
    if (!isActive) {
        faqItem.classList.add('active');
        answer.classList.add('active');
    }
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute("href"));
        if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });
});




// Secure promo code application - server validates
async function applyPromoCode(button) {
    const form = button.closest('.checkout-form');
    const promoInput = form.querySelector('.promo-input');
    const messageDiv = form.querySelector('.promo-message');
    const promoCode = promoInput.value.trim().toUpperCase();

    // Clear previous messages
    messageDiv.className = 'promo-message';
    messageDiv.textContent = '';

    if (!promoCode) {
        showPromoMessage(messageDiv, 'Please enter a promo code', 'error');
        return;
    }

    // Show loading
    button.disabled = true;
    button.textContent = 'Checking...';

    try {
        const response = await fetch('/validate-promo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                promo_code: promoCode,
                ticket_type: form.dataset.ticketType,
                quantity: parseInt(form.querySelector('.qty-input').value)
            })
        });

        const result = await response.json();

        if (result.valid) {
            // Apply discount display
            updatePriceDisplay(form, result);
            showPromoMessage(messageDiv, `Promo code applied! ${result.discount_percentage}% off`, 'success');
            button.textContent = 'Applied';
            button.style.background = '#22c562';
            form.dataset.promoApplied = 'true';
            form.dataset.promoCode = promoCode;
        } else {
            showPromoMessage(messageDiv, result.message || 'Invalid or Expired Promo Code', 'error');
            button.disabled = false;
            button.textContent = 'Apply';
        }
    } catch (error) {
        showPromoMessage(messageDiv, 'Error validating promo code', 'error');
        button.disabled = false;
        button.textContent = 'Apply';
    }
}

function updatePriceDisplay(form, promoResult) {
    const originalPriceDiv = form.querySelector('.original-price');
    const discountDiv = form.querySelector('.discount-info');
    const totalDiv = form.querySelector('.total-amount');

    originalPriceDiv.querySelector('.original-amount').textContent = `CAD $${promoResult.original_total}`;
    discountDiv.querySelector('.discount-amount').textContent = `-CAD $${promoResult.discount_amount}`;
    totalDiv.textContent = `CAD $${promoResult.final_total}`;

    originalPriceDiv.style.display = 'block';
    discountDiv.style.display = 'block';
}

// Stripe Checkout
document.querySelectorAll(".checkout-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const formData = new FormData(form);

        const ticketData = {
            type: form.dataset.ticketType,
            quantity: parseInt(formData.get("quantity")),
            email: formData.get("email"),
            firstName: formData.get("firstName"),
            lastName: formData.get("lastName"),
            promoCode: form.dataset.promoApplied ? form.dataset.promoCode : null,
            mediaConsent: true
        };

        const button = form.querySelector('.purchase-btn');
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {
            const response = await fetch("/create-payment-intent", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ticket_type: ticketData.type,
                    quantity: ticketData.quantity,
                    customer_email: ticketData.email,
                    customer_first_name: ticketData.firstName,
                    customer_last_name: ticketData.lastName,
                    promo_code: ticketData.promoCode,
                    media_consent: ticketData.mediaConsent
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const { client_secret, amount } = await response.json();
            
            const elements = stripe.elements({
                clientSecret: client_secret,
                appearance: {
                    theme: 'night',
                    variables: {
                        colorPrimary: '#ff6b35',
                        colorBackground: '#1a1a1a',
                        colorText: '#ffffff'
                    }
                }
            });

            const paymentElement = elements.create('payment');
            const modal = createPaymentModal(ticketData, amount);
            document.body.appendChild(modal);
            paymentElement.mount('#payment-element');

            // Handle payment submission with proper button disabling
            document.getElementById('submit-payment').addEventListener('click', async () => {
                const submitButton = document.getElementById('submit-payment');
                const consentCheckbox = document.getElementById('modal-media-consent');
                const consentError = document.querySelector('.modal-consent-error');

                // Check if consent is checked
                if (!consentCheckbox.checked) {
                    consentError.style.display = 'block';
                    consentError.style.animation = 'consentError 0.3s ease-out';

                    // Shake the consent section
                    const consentSection = document.querySelector('.modal-consent-section');
                    consentSection.style.animation = 'shake 0.5s ease-in-out';

                    // Scroll to consent if needed
                    consentCheckbox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    return;
                }

                // Hide error if visible
                consentError.style.display = 'none';

                // Disable button immediately
                submitButton.disabled = true;
                submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing Payment...';
                submitButton.style.opacity = '0.6';
                submitButton.style.cursor = 'not-allowed';

                try {
                    const { error } = await stripe.confirmPayment({
                        elements,
                        confirmParams: {
                            return_url: `${window.location.origin}/payment-success`,
                            receipt_email: ticketData.email,
                        },
                    });

                    if (error) {
                        // Re-enable button on error
                        submitButton.disabled = false;
                        submitButton.innerHTML = 'Complete Payment';
                        submitButton.style.opacity = '1';
                        submitButton.style.cursor = 'pointer';
                        alert('Payment failed: ' + error.message);
                    }

                } catch (error) {
                    // Re-enable button on error
                    submitButton.disabled = false;
                    submitButton.innerHTML = 'Complete Payment';
                    submitButton.style.opacity = '1';
                    submitButton.style.cursor = 'pointer';
                    alert('Payment failed. Please try again.');
                }
            });

        } catch (error) {
            console.error('Payment error:', error);
            alert('Payment initialization failed. Please try again.');
        } finally {
            button.disabled = false;
            button.innerHTML = '<i class="fas fa-credit-card"></i> Secure Checkout';
        }
    });
});

function showPromoMessage(element, message, type) {
    element.textContent = message;
    element.className = 'promo-message';
    element.classList.add(`promo-${type}`);
}