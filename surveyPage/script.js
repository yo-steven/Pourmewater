document.addEventListener('DOMContentLoaded', function() {
    const surveyForm = document.getElementById('survey-form');
    const giveawayForm = document.getElementById('giveaway-form');
    const thankYouSection = document.getElementById('thank-you-section');
    const finalThankYou = document.getElementById('final-thank-you');

    // Handle "Other" price range input
    setupOtherPriceInput();

    // Handle survey form submission
    surveyForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const submitBtn = surveyForm.querySelector('.survey-submit-btn');
        const originalText = submitBtn.innerHTML;

        // Show loading
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

        try {
            const formData = new FormData(surveyForm);

            // Handle "other" price range
            let priceRange = formData.get('priceRange');
            if (priceRange === 'other') {
                const otherValue = document.querySelector('.other-input').value.trim();
                if (otherValue) {
                    priceRange = `Other: ${otherValue}`;
                } else {
                    throw new Error('Please specify the other price range');
                }
            }

            const surveyData = {
                musicType: formData.get('musicType'),
                timePreference: formData.get('timePreference'),
                danceImportance: formData.get('danceImportance'),
                priceRange: priceRange,
                dreamExperience: formData.get('dreamExperience'),
                venuePreference: formData.get('venuePreference')
            };

            const response = await fetch('/submit-survey', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(surveyData)
            });

            const result = await response.json();

            if (result.success) {
                // Hide survey form and show thank you
                surveyForm.style.display = 'none';
                thankYouSection.classList.remove('hidden');

                // Scroll to thank you section
                thankYouSection.scrollIntoView({ behavior: 'smooth' });
            } else {
                throw new Error('Failed to submit survey');
            }

        } catch (error) {
            console.error('Survey submission error:', error);
            alert('There was an error submitting your survey. Please try again.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    });

    // Handle giveaway form submission
    giveawayForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const submitBtn = giveawayForm.querySelector('.giveaway-submit-btn');
        const originalText = submitBtn.innerHTML;

        // Show loading
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entering...';

        try {
            const formData = new FormData(giveawayForm);

            const giveawayData = {
                name: formData.get('name'),
                email: formData.get('email')
           };

           const response = await fetch('/submit-giveaway', {
               method: 'POST',
               headers: {
                   'Content-Type': 'application/json'
               },
               body: JSON.stringify(giveawayData)
           });

           const result = await response.json();

           if (result.success) {
               // Hide thank you section and show final thank you
               thankYouSection.classList.add('hidden');
               finalThankYou.classList.remove('hidden');

               // Scroll to final section
               finalThankYou.scrollIntoView({ behavior: 'smooth' });
           } else {
               alert(result.message || 'There was an error entering the giveaway. Please try again.');
           }

       } catch (error) {
           console.error('Giveaway submission error:', error);
           alert('There was an error entering the giveaway. Please try again.');
       } finally {
           submitBtn.disabled = false;
           submitBtn.innerHTML = originalText;
       }
   });

   function setupOtherPriceInput() {
       const otherRadio = document.querySelector('input[value="other"]');
       const otherInput = document.querySelector('.other-input');

       // Focus other input when other radio is selected
       otherRadio.addEventListener('change', function() {
           if (this.checked) {
               otherInput.focus();
           }
       });

       // Auto-select other radio when typing in other input
       otherInput.addEventListener('input', function() {
           if (this.value.trim()) {
               otherRadio.checked = true;
           }
       });

       // Prevent form submission if other is selected but no value entered
       otherInput.addEventListener('blur', function() {
           if (otherRadio.checked && !this.value.trim()) {
               this.style.borderColor = '#ef4444';
               this.placeholder = 'Please enter an amount';
           } else {
               this.style.borderColor = '';
               this.placeholder = 'Enter amount';
           }
       });
   }

   // Add smooth scroll animation for form navigation
   function addScrollToView() {
       const questionGroups = document.querySelectorAll('.question-group');

       questionGroups.forEach((group, index) => {
           group.style.opacity = '0';
           group.style.transform = 'translateY(30px)';
           group.style.transition = 'all 0.6s ease';

           setTimeout(() => {
               group.style.opacity = '1';
               group.style.transform = 'translateY(0)';
           }, index * 100);
       });
   }

   // Initialize animations
   addScrollToView();

   // Add interactive feedback for radio buttons
   const radioOptions = document.querySelectorAll('.radio-option');
   radioOptions.forEach(option => {
       option.addEventListener('click', function() {
           // Add selected animation
           this.style.transform = 'scale(1.02)';
           setTimeout(() => {
               this.style.transform = '';
           }, 200);
       });
   });

   // Add character count for textareas
   const textareas = document.querySelectorAll('.survey-textarea');
   textareas.forEach(textarea => {
       const counter = document.createElement('div');
       counter.className = 'char-counter';
       counter.style.cssText = `
           text-align: right;
           font-size: 0.8rem;
           color: #999;
           margin-top: 5px;
       `;
       textarea.parentNode.appendChild(counter);

       textarea.addEventListener('input', function() {
           const length = this.value.length;
           counter.textContent = `${length} characters`;

           if (length > 500) {
               counter.style.color = '#ffa500';
           } else {
               counter.style.color = '#999';
           }
       });

       // Initial count
       textarea.dispatchEvent(new Event('input'));
   });
});