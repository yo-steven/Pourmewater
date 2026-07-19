
// Real-time Countdown Timer
function pmwFestCountdownTimer() {
    // Define the festival start time in Edmonton time zone
    const festivalTimeInEdmonton = new Date('2025-10-11T20:00:00'); // 8:00 PM Edmonton time

    const updateCountdown = setInterval(function() {
        // Get current time in Edmonton
        const now = new Date();
        const edmontonNow = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Edmonton',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        }).formatToParts(now);

        // Rebuild the Edmonton local time from parts
        const parts = {};
        edmontonNow.forEach(({ type, value }) => { if (type !== 'literal') parts[type] = value; });

        const edmontonCurrentDate = new Date(
            `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`
        );

        // Festival date in Edmonton time (fixed)
        const festivalDate = new Date('2025-10-11T20:00:00-06:00'); // Edmonton is UTC-6 in Oct

        const timeLeft = festivalDate - edmontonCurrentDate;

        if (timeLeft > 0) {
            const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
            const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

            document.getElementById('pmw-countdown-days').textContent = days;
            document.getElementById('pmw-countdown-hours').textContent = hours;
            document.getElementById('pmw-countdown-minutes').textContent = minutes;
            document.getElementById('pmw-countdown-seconds').textContent = seconds;

            document.querySelector(".pmw-fest-hero-countdown-container").style.opacity = 1;
        } else {
            clearInterval(updateCountdown);
            document.querySelector('.pmw-fest-hero-countdown-container').innerHTML =
                '<h2 style="color: #ff6b35; font-size: 3rem; text-align: center;">🎉 PMW FEST IS LIVE! 🎉</h2>';
        }
    }, 1000);
}

// Smooth Scroll Down Function
function pmwFestScrollDown() {
    const nextSection = document.querySelector('.pmw-fest-hero-main-container').nextElementSibling;
    if (nextSection) {
        nextSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    } else {
        // If no next section, scroll down by viewport height
        window.scrollBy({
            top: window.innerHeight,
            behavior: 'smooth'
        });
    }
}

// Interactive Card Hover Effects with Sound Wave Simulation
function pmwFestEnhanceCardInteractions() {
    const infoCards = document.querySelectorAll('.pmw-fest-hero-info-card');

    infoCards.forEach((card, index) => {
        card.addEventListener('mouseenter', function() {
            // Add ripple effect
            const ripple = document.createElement('div');
            ripple.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                width: 0;
                height: 0;
                background: rgba(255, 107, 53, 0.3);
                border-radius: 50%;
                transform: translate(-50%, -50%);
                animation: pmw-fest-ripple-effect 0.6s ease-out;
                pointer-events: none;
                z-index: 1;
            `;

            // Add ripple keyframe if not exists
            if (!document.getElementById('pmw-fest-ripple-styles')) {
                const style = document.createElement('style');
                style.id = 'pmw-fest-ripple-styles';
                style.textContent = `
                    @keyframes pmw-fest-ripple-effect {
                        to {
                            width: 200px;
                            height: 200px;
                            opacity: 0;
                        }
                    }
                `;
                document.head.appendChild(style);
            }

            this.appendChild(ripple);

            // Remove ripple after animation
            setTimeout(() => {
                if (ripple.parentNode) {
                    ripple.parentNode.removeChild(ripple);
                }
            }, 600);

            // Add subtle card bounce
            this.style.transform = 'translateY(-12px) scale(1.06) rotate(1deg)';
        });

        card.addEventListener('mouseleave', function() {
            this.style.transform = '';
        });

        // Add click interaction for mobile
        card.addEventListener('click', function() {
            this.style.transform = 'scale(0.98)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    });
}

// Enhanced Countdown Animation Effects
function pmwFestEnhanceCountdownDisplay() {
    const countdownNumbers = document.querySelectorAll('.pmw-fest-hero-countdown-number');

    // Add number flip animation when values change
    countdownNumbers.forEach(number => {
        let previousValue = number.textContent;

        // Observer for value changes
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'childList' || mutation.type === 'characterData') {
                    const newValue = number.textContent;
                    if (newValue !== previousValue) {
                        // Trigger flip animation
                        number.style.transform = 'rotateX(90deg)';
                        setTimeout(() => {
                            number.style.transform = 'rotateX(0deg)';
                        }, 100);
                        previousValue = newValue;
                    }
                }
            });
        });

        observer.observe(number, {
            childList: true,
            characterData: true,
            subtree: true
        });
    });

    // Add pulsing effect on countdown container click
    const countdownContainer = document.querySelector('.pmw-fest-hero-countdown-container');
    countdownContainer.addEventListener('click', function() {
        this.style.animation = 'none';
        setTimeout(() => {
            this.style.animation = 'pmw-fest-countdown-pulse 5s ease-in-out infinite';
        }, 100);
    });
}

// Water Flow Animation Enhancement
function pmwFestEnhanceWaterEffects() {
    const waterWaves = document.querySelectorAll('.pmw-fest-hero-water-wave-one, .pmw-fest-hero-water-wave-two');
    const waterSpews = document.querySelectorAll('.pmw-fest-hero-water-spew-left, .pmw-fest-hero-water-spew-right');

    // Add mouse interaction to water waves
    document.addEventListener('mousemove', function(e) {
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;

        waterWaves.forEach((wave, index) => {
            const intensity = (index + 1) * 0.5;
            const translateX = (mouseX - 0.5) * 30 * intensity;
            const translateY = (mouseY - 0.5) * 15 * intensity;

            wave.style.transform = `translateX(${translateX}px) translateY(${translateY}px)`;
        });
    });

    // Enhance water spew effects on scroll
    window.addEventListener('scroll', function() {
        const scrollPercent = window.pageYOffset / (document.documentElement.scrollHeight - window.innerHeight);

        waterSpews.forEach((spew, index) => {
            const intensity = 1 + (scrollPercent * 0.5);
            spew.style.transform = `scaleY(${intensity})`;
        });
    });
}

// Attendance Counter Animation
function pmwFestAnimateAttendanceCounter() {
    const attendanceElement = document.querySelector('.pmw-fest-hero-attendance-highlight span');
    let currentCount = 0;
    const targetCount = 1500;

    const countUpAnimation = setInterval(() => {
        if (currentCount < targetCount) {
            currentCount += Math.ceil(targetCount / 150);
            if (currentCount > targetCount) currentCount = targetCount;
            attendanceElement.textContent = `Expecting ${currentCount}+ People!`;
        } else {
            clearInterval(countUpAnimation);
        }
    }, 30);
}

// Button Interaction Enhancements
function pmwFestEnhanceButtonInteractions() {
    const ticketsButton = document.querySelector('.pmw-fest-hero-tickets-button');
    const scrollButton = document.querySelector('.pmw-fest-hero-scroll-button');

    // Enhanced tickets button interaction
    ticketsButton.addEventListener('mouseenter', function() {
        this.style.animation = 'none';
        this.style.transform = 'translateY(-8px) scale(1.08)';
    });

    ticketsButton.addEventListener('mouseleave', function() {
        this.style.transform = '';
    });

    // Enhanced scroll button interaction  
    scrollButton.addEventListener('mouseenter', function() {
        const icon = this.querySelector('i');
        icon.style.animation = 'pmw-fest-scroll-bounce 1s ease-in-out infinite';
    });

    scrollButton.addEventListener('mouseleave', function() {
        const icon = this.querySelector('i');
        icon.style.animation = 'pmw-fest-scroll-bounce 2s ease-in-out infinite';
    });
}

// Parallax Effect for Hero Elements
function pmwFestParallaxEffects() {
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const parallaxElements = document.querySelectorAll('.pmw-fest-hero-water-flow-layer, .pmw-fest-hero-logo-placeholder');

        parallaxElements.forEach((element, index) => {
            const speed = (index + 1) * 0.3;
            element.style.transform = `translateY(${scrolled * speed}px)`;
        });
    });
}

// Performance Optimization for Mobile
function pmwFestOptimizeForMobile() {
    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
        // Disable some heavy animations on mobile
        const waterEffects = document.querySelectorAll('.pmw-fest-hero-water-spew-left, .pmw-fest-hero-water-spew-right');
        waterEffects.forEach(effect => {
            effect.style.display = 'none';
        });

        // Simplify countdown animations
        const countdownNumbers = document.querySelectorAll('.pmw-fest-hero-countdown-number');
        countdownNumbers.forEach(number => {
            number.style.animation = 'none';
        });
    }
}

// Initialize All Functions
document.addEventListener('DOMContentLoaded', function() {
    pmwFestCountdownTimer();
    pmwFestEnhanceCardInteractions();
    pmwFestEnhanceCountdownDisplay();
    pmwFestEnhanceWaterEffects();
    pmwFestAnimateAttendanceCounter();
    pmwFestEnhanceButtonInteractions();
    pmwFestParallaxEffects();
    pmwFestOptimizeForMobile();
});

// Resize handler for responsive adjustments
window.addEventListener('resize', function() {
    pmwFestOptimizeForMobile();
});



// PMW Fest About Section JavaScript

// Reviews Carousel Auto-rotation
function pmwFestAboutReviewsCarousel() {
    const reviewCards = document.querySelectorAll('.pmw-fest-about-review-card');
    let currentReviewIndex = 0;

    function showNextReview() {
        // Remove active class from current review
        reviewCards[currentReviewIndex].classList.remove('pmw-fest-about-review-active');

        // Move to next review
        currentReviewIndex = (currentReviewIndex + 1) % reviewCards.length;

        // Add active class to new review
        reviewCards[currentReviewIndex].classList.add('pmw-fest-about-review-active');
    }

    // Auto-rotate every 5 seconds
    setInterval(showNextReview, 5000);

    // Add click handlers for manual navigation
    reviewCards.forEach((card, index) => {
        card.addEventListener('click', function() {
            if (!this.classList.contains('pmw-fest-about-review-active')) {
                reviewCards[currentReviewIndex].classList.remove('pmw-fest-about-review-active');
                currentReviewIndex = index;
                this.classList.add('pmw-fest-about-review-active');
            }
        });
    });
}

// Animated Counter for Attendance
function pmwFestAboutAnimateAttendanceCounter() {
    const attendanceNumber = document.querySelector('.pmw-fest-about-attendance-number');
    const targetNumber = 1500;
    let currentNumber = 0;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const countUpAnimation = setInterval(() => {
                    if (currentNumber < targetNumber) {
                        currentNumber += Math.ceil(targetNumber / 100);
                        if (currentNumber > targetNumber) currentNumber = targetNumber;
                        attendanceNumber.textContent = currentNumber + '+';
                    } else {
                        clearInterval(countUpAnimation);
                    }
                }, 50);

                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    if (attendanceNumber) {
        observer.observe(attendanceNumber);
    }
}

// Interactive Story Paragraph Animations
function pmwFestAboutEnhanceStoryInteractions() {
    const storyParagraphs = document.querySelectorAll('.pmw-fest-about-story-paragraph');

    storyParagraphs.forEach((paragraph, index) => {
        // Add scroll-triggered animations
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        entry.target.style.transform = 'translateX(0)';
                        entry.target.style.opacity = '1';
                    }, index * 200);
                }
            });
        }, { threshold: 0.3 });

        // Initial state
        paragraph.style.transform = 'translateX(-50px)';
        paragraph.style.opacity = '0';
        paragraph.style.transition = 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)';

        observer.observe(paragraph);

        // Add click interaction for mobile
        paragraph.addEventListener('click', function() {
            this.style.transform = 'translateX(20px) scale(1.02)';
            setTimeout(() => {
                this.style.transform = 'translateX(15px)';
            }, 200);
        });
    });
}

// Experience Item Hover Sound Effects (Visual)
function pmwFestAboutExperienceInteractions() {
    const experienceItems = document.querySelectorAll('.pmw-fest-about-experience-item');

    experienceItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            // Add ripple effect
            const ripple = document.createElement('div');
            ripple.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                width: 0;
                height: 0;
                background: rgba(255, 165, 0, 0.3);
                border-radius: 50%;
                transform: translate(-50%, -50%);
                animation: pmw-fest-about-experience-ripple 0.8s ease-out;
                pointer-events: none;
                z-index: 1;
            `;

            // Add ripple animation if not exists
            if (!document.getElementById('pmw-fest-about-experience-ripple-styles')) {
                const style = document.createElement('style');
                style.id = 'pmw-fest-about-experience-ripple-styles';
                style.textContent = `
                    @keyframes pmw-fest-about-experience-ripple {
                        to {
                            width: 300px;
                            height: 300px;
                            opacity: 0;
                        }
                    }
                `;
                document.head.appendChild(style);
            }

            this.appendChild(ripple);

            setTimeout(() => {
                if (ripple.parentNode) {
                    ripple.parentNode.removeChild(ripple);
                }
            }, 800);
        });
    });
}

// Welcome Features Interactive Grid
function pmwFestAboutWelcomeFeaturesInteractions() {
    const welcomeFeatures = document.querySelectorAll('.pmw-fest-about-welcome-feature');

    welcomeFeatures.forEach((feature, index) => {
        // Stagger entrance animations
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        entry.target.style.transform = 'translateY(0) scale(1)';
                        entry.target.style.opacity = '1';
                    }, index * 150);
                }
            });
        }, { threshold: 0.3 });

        // Initial state
        feature.style.transform = 'translateY(50px) scale(0.8)';
        feature.style.opacity = '0';
        feature.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';

        observer.observe(feature);

        // Add interactive click effect
        feature.addEventListener('click', function() {
            const icon = this.querySelector('.pmw-fest-about-feature-icon');
            icon.style.animation = 'none';
            setTimeout(() => {
                icon.style.animation = '';
            }, 100);

            // Create floating particles
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    createFloatingParticle(this);
                }, i * 100);
            }
        });
    });
}

// Create Floating Particle Effect
function createFloatingParticle(element) {
    const particle = document.createElement('div');
    particle.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        width: 8px;
        height: 8px;
        background: linear-gradient(45deg, #ff6b35, #ffa500);
        border-radius: 50%;
        pointer-events: none;
        z-index: 100;
        animation: pmw-fest-about-float-particle 2s ease-out forwards;
    `;

    // Add float animation if not exists
    if (!document.getElementById('pmw-fest-about-float-particle-styles')) {
        const style = document.createElement('style');
        style.id = 'pmw-fest-about-float-particle-styles';
        style.textContent = `
            @keyframes pmw-fest-about-float-particle {
                0% {
                    transform: translate(-50%, -50%) scale(1);
                    opacity: 1;
                }
                100% {
                    transform: translate(-50%, -150px) scale(0);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    element.appendChild(particle);

    setTimeout(() => {
        if (particle.parentNode) {
            particle.parentNode.removeChild(particle);
        }
    }, 2000);
}

// Star Rating Interactive Animation
function pmwFestAboutStarRatingInteraction() {
    const starIcons = document.querySelectorAll('.pmw-fest-about-star-icon');

    starIcons.forEach((star, index) => {
        star.addEventListener('mouseenter', function() {
            // Light up stars progressively
            for (let i = 0; i <= index; i++) {
                starIcons[i].style.transform = 'scale(1.3)';
                starIcons[i].style.color = '#ffd700';
                starIcons[i].style.filter = 'drop-shadow(0 0 10px #ffd700)';
            }
        });

        star.addEventListener('mouseleave', function() {
            // Reset all stars
            starIcons.forEach(s => {
                s.style.transform = '';
                s.style.color = '';
                s.style.filter = '';
            });
        });
    });
}

// Palm Tree Swaying Enhancement
function pmwFestAboutEnhancePalmTrees() {
    const palmTrees = document.querySelectorAll('.pmw-fest-about-palm-tree-element');

    // Add mouse interaction
    document.addEventListener('mousemove', function(e) {
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;

        palmTrees.forEach((palm, index) => {
            const intensity = (index + 1) * 0.3;
            const translateX = (mouseX - 0.5) * 20 * intensity;
            const translateY = (mouseY - 0.5) * 10 * intensity;
            const rotation = (mouseX - 0.5) * 5 * intensity;

            palm.style.transform = `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotation}deg)`;
        });
    });
}

// Performance Optimizations
function pmwFestAboutOptimizePerformance() {
    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
        // Reduce animation complexity on mobile
        const complexAnimations = document.querySelectorAll('.pmw-fest-about-palm-tree-element, .pmw-fest-about-caribbean-elements');
        complexAnimations.forEach(element => {
            element.style.display = 'none';
        });

        // Simplify gradient animations
        const gradientElements = document.querySelectorAll('.pmw-fest-about-section-title, .pmw-fest-about-welcome-title');
        gradientElements.forEach(element => {
            element.style.animation = 'none';
        });
    }
}

// Scroll-triggered Wave Animation
function pmwFestAboutScrollWaveEffect() {
    const waveElement = document.querySelector('.pmw-fest-about-wave-svg');

    window.addEventListener('scroll', function() {
        const scrollPercent = window.pageYOffset / (document.documentElement.scrollHeight - window.innerHeight);
        const waveIntensity = Math.sin(scrollPercent * Math.PI * 4) * 20;

        if (waveElement) {
            waveElement.style.transform = `translateX(${waveIntensity}px)`;
        }
    });
}

// Initialize All About Section Functions
document.addEventListener('DOMContentLoaded', function() {
    pmwFestAboutReviewsCarousel();
    pmwFestAboutAnimateAttendanceCounter();
    pmwFestAboutEnhanceStoryInteractions();
    pmwFestAboutExperienceInteractions();
    pmwFestAboutWelcomeFeaturesInteractions();
    pmwFestAboutStarRatingInteraction();
    pmwFestAboutEnhancePalmTrees();
    pmwFestAboutScrollWaveEffect();
    pmwFestAboutOptimizePerformance();
});

// Resize handler
window.addEventListener('resize', function() {
    pmwFestAboutOptimizePerformance();
});
