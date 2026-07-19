const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');


const app = express();

require('dotenv').config()

app.use(express.static(path.join(__dirname, 'crossFile')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.json());


// Input validation middleware
function validateInput(req, res, next) {
  const userAgent = req.get('User-Agent') || '';

  // Block obvious bots/scanners
  const suspiciousUserAgents = [
    'sqlmap', 'nikto', 'dirb', 'dirbuster', 'nmap', 'masscan',
    'python-requests', 'curl/7', 'wget', 'scanner'
  ];

  if (suspiciousUserAgents.some(bot => userAgent.toLowerCase().includes(bot))) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Basic XSS prevention for JSON bodies
  if (req.body && typeof req.body === 'object') {
    const jsonString = JSON.stringify(req.body);
    if (jsonString.includes('<script') || jsonString.includes('javascript:') || jsonString.includes('onerror=')) {
      return res.status(400).json({ error: 'Invalid input detected' });
    }
  }

  next();
}

// Apply input validation to all routes
app.use(validateInput);

// Security headers
app.use((req, res, next) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Prevent caching of sensitive pages
  if (req.path.startsWith('/admin')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  next();
});







// Serve static files from the directory
app.use('/faq', express.static(path.join(__dirname, 'faqPage')));
app.use('/events', express.static(path.join(__dirname, 'eventsPage')));
app.use('/', express.static(path.join(__dirname, 'homePage')));



// Connect to MongoDB
mongoose.connect(process.env['MongoDB'])
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error:', err));

// Ticket Schema
const ticketSchema = new mongoose.Schema({
  ticketId: { type: String, unique: true, required: true },
  paymentIntentId: { type: String, required: true },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  ticketType: { type: String, required: true },
  quantity: { type: Number, required: true },
  promoCode: { type: String, default: 'none' },
  totalAmount: { type: Number, required: true },
  qrCodeData: { type: String, required: true },
  isUsed: { type: Boolean, default: false },
  usedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});
const Ticket = mongoose.model('Ticket', ticketSchema);

// Survey Response Schema
const surveyResponseSchema = new mongoose.Schema({
  musicType: { type: String, required: true },
  timePreference: { type: String, required: true },
  danceImportance: { type: String, required: true },
  priceRange: { type: String, required: true },
  dreamExperience: { type: String, required: true },
  venuePreference: { type: String, required: true },
  submittedAt: { type: Date, default: Date.now }
});

const SurveyResponse = mongoose.model('SurveyResponse', surveyResponseSchema);

// Giveaway Entry Schema
const giveawayEntrySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  submittedAt: { type: Date, default: Date.now }
});

const GiveawayEntry = mongoose.model('GiveawayEntry', giveawayEntrySchema);

// Email setup (using Gmail - free tier allows 500 emails/day)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env['EMAIL_USER'], // Your Gmail
    pass: process.env['EMAIL_PASS']  // App password (not regular password)
  }
});



const stripe = require('stripe')(process.env['Stripe_Key']);

app.get('/payment-success', async (req, res) => {
  try {
    const { payment_intent } = req.query;

    if (payment_intent) {
      // Verify payment was successful and generate tickets
      await generateTicketsForPayment(payment_intent);
    }

    res.send(`
      <html>
        <head><title>Payment Success</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px; background: #000; color: white;">
          <h1 style="color: #ff6b35;">🎉 Payment Successful!</h1>
          <p>Thank you for purchasing PMW Fest 2.0 tickets!</p>
          <p>You will receive a confirmation email with your QR codes shortly.</p>
          <a href="/" style="color: #ff6b35; text-decoration: none;">← Back to Home</a>
        </body>
      </html>
    `);

  } catch (error) {
    console.error('Success page error:', error);
    res.send(`
      <html>
        <head><title>Payment Success</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px; background: #000; color: white;">
          <h1 style="color: #ff6b35;">🎉 Payment Successful!</h1>
          <p>Thank you for purchasing PMW Fest 2.0 tickets!</p>
          <p>Your tickets are being processed and will arrive via email shortly.</p>
          <a href="/" style="color: #ff6b35; text-decoration: none;">← Back to Home</a>
        </body>
      </html>
    `);
  }
});

async function generateTicketsForPayment(paymentIntentId) {
  try {
    // Check if tickets already exist (prevent duplicates)
    const existingTickets = await Ticket.findOne({ paymentIntentId });
    if (existingTickets) {
      console.log('Tickets already generated for this payment');
      return;
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      console.log('Payment not succeeded, skipping ticket generation');
      return;
    }

    const metadata = paymentIntent.metadata;
    const quantity = parseInt(metadata['03_quantity']);
    const tickets = [];

    for (let i = 0; i < quantity; i++) {
      const ticketId = uuidv4();
      const qrData = JSON.stringify({
        ticketId: ticketId,
        event: 'PMW Fest 2.0',
        customerName: metadata['04_customer_full_name'],
        ticketType: metadata['02_ticket_type'],
        ticketNumber: i + 1,
        totalTickets: quantity
      });

      const qrCodeDataURL = await QRCode.toDataURL(qrData, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });

      const ticket = new Ticket({
        ticketId: ticketId,
        paymentIntentId: paymentIntentId,
        customerName: metadata['04_customer_full_name'],
        customerEmail: paymentIntent.receipt_email,
        ticketType: metadata['02_ticket_type'],
        quantity: quantity,
        promoCode: metadata['07_promo_code'],
        totalAmount: parseFloat(metadata['09_total_amount']),
        qrCodeData: qrData
      });

      await ticket.save();
      tickets.push({ ticket, qrCodeDataURL });
    }

    await sendTicketEmail(tickets, paymentIntent.receipt_email, metadata['04_customer_full_name']);
    console.log(`Generated ${tickets.length} tickets for ${metadata['04_customer_full_name']}`);

  } catch (error) {
    console.error('Ticket generation error:', error);
  }
}


// Email function
async function sendTicketEmail(tickets, email, customerName) {
  const attachments = tickets.map((ticketData, index) => ({
    filename: `PMW-Fest-Ticket-${index + 1}.png`,
    content: ticketData.qrCodeDataURL.split(',')[1],
    encoding: 'base64'
  }));

  const ticketDetails = tickets.map((ticketData, index) => `
    <div style="border: 2px solid #ff6b35; border-radius: 15px; padding: 20px; margin: 20px 0; background: #f9f9f9;">
      <h3 style="color: #ff6b35;">Ticket ${index + 1}</h3>
      <p><strong>Ticket ID:</strong> ${ticketData.ticket.ticketId}</p>
      <p><strong>Type:</strong> ${ticketData.ticket.ticketType}</p>
      <p><strong>Event:</strong> PMW Fest 2.0</p>
      <p><strong>Date:</strong> October 11th, 2025 at 8:00 PM</p>
      <p><strong>Location:</strong> World Waterpark, Edmonton</p>
    </div>
  `).join('');

  const mailOptions = {
    from: process.env['EMAIL_USER'],
    to: email,
    subject: '🎉 Your PMW Fest 2.0 Tickets Are Ready!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(45deg, #ff6b35, #ffa500); padding: 30px; text-align: center; color: white;">
          <h1>🎉 PMW Fest 2.0 Tickets</h1>
          <p>Thank you for your purchase, ${customerName}!</p>
        </div>

        <div style="padding: 30px;">
          <h2 style="color: #ff6b35;">Your Tickets</h2>
          ${ticketDetails}

          <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 10px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #856404;">📱 Important Instructions:</h3>
            <ul style="color: #856404;">
              <li>Download and save your QR codes to your phone</li>
              <li>Bring your QR codes (digital or printed) to the event</li>
              <li>Each ticket can only be used once</li>
              <li>Doors open at 7:30 PM on October 11th, 2025</li>
            </ul>
          </div>

          <div style="text-align: center; margin-top: 30px;">
            <p style="color: #666;">See you at the waterpark! 🏊‍♂️🎵</p>
            <p style="color: #ff6b35; font-weight: bold;">La Connexional Team</p>
          </div>
        </div>
      </div>
    `,
    attachments: attachments
  };

  await transporter.sendMail(mailOptions);
}






app.post('/validate-promo', async (req, res) => {
  try {
    const { promo_code, ticket_type, quantity } = req.body;

    // SERVER-SIDE PROMO CODES (SECURE)
    const VALID_PROMO_CODES = {
      'YEGMOMENTS': {
        discount: 0.10, // 10%
        active: true,
        description: '10% off'
      }
    };

    const TICKET_PRICES = {
      'early-bird': 89.99,
      'general': 111.99,
      'late': 129.00
    };

    if (!promo_code || !VALID_PROMO_CODES[promo_code.toUpperCase()]) {
      return res.json({ 
        valid: false, 
        message: 'Invalid promo code' 
      });
    }

    const promo = VALID_PROMO_CODES[promo_code.toUpperCase()];

    if (!promo.active) {
      return res.json({ 
        valid: false, 
        message: 'This promo code has expired' 
      });
    }

    const basePrice = TICKET_PRICES[ticket_type];
    const originalTotal = (basePrice * quantity).toFixed(2);
    const discountAmount = (basePrice * promo.discount * quantity).toFixed(2);
    const finalTotal = (originalTotal - discountAmount).toFixed(2);

    res.json({
      valid: true,
      discount_percentage: Math.round(promo.discount * 100),
      original_total: originalTotal,
      discount_amount: discountAmount,
      final_total: finalTotal,
      promo_code: promo_code.toUpperCase()
    });

  } catch (error) {
    console.error('Promo validation error:', error);
    res.status(500).json({ valid: false, message: 'Server error' });
  }
});

// Update the payment intent endpoint
app.post('/create-payment-intent', async (req, res) => {
  try {
    const { 
      ticket_type, 
      quantity, 
      customer_email, 
      customer_first_name, 
      customer_last_name,
      promo_code,
      media_consent
    } = req.body;

    // Validate required fields
    if (!ticket_type || !quantity || !customer_email || !customer_first_name || !customer_last_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // BACKEND VALIDATION: Media consent must be true
    if (media_consent !== true) {
      return res.status(400).json({ error: 'Media consent is required' });
    }

    // SERVER-SIDE PRICING (SECURE)
    const TICKET_PRICES = {
      'early-bird': 89.99,
      'general': 111.99,
      'late': 129.00
    };

    // SERVER-SIDE PROMO CODES (SECURE)
    const VALID_PROMO_CODES = {
      'YEGMOMENTS': {
        discount: 0.10, // 10%
        active: true
      }
    };

    // Validate ticket type
    if (!TICKET_PRICES[ticket_type]) {
      return res.status(400).json({ error: 'Invalid ticket type' });
    }

    // Validate quantity
    if (quantity < 1 || quantity > 10 || !Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }

    // Calculate final price with server-side promo validation
    let unitPrice = TICKET_PRICES[ticket_type];
    let discountAmount = 0;
    let promoValid = false;

    if (promo_code && VALID_PROMO_CODES[promo_code.toUpperCase()]) {
      const promo = VALID_PROMO_CODES[promo_code.toUpperCase()];
      if (promo.active) {
        discountAmount = unitPrice * promo.discount;
        unitPrice = unitPrice - discountAmount;
        promoValid = true;
      }
    }

    const totalAmount = unitPrice * quantity;
    const amountInCents = Math.round(totalAmount * 100);

    console.log('Creating payment intent for:', {
      ticket_type,
      quantity,
      originalPrice: TICKET_PRICES[ticket_type],
      discountAmount,
      finalUnitPrice: unitPrice,
      totalAmount,
      amountInCents,
      customer_email,
      customer_name: `${customer_first_name} ${customer_last_name}`,
      promo_code: promo_code || 'none',
      promo_valid: promoValid,
      media_consent
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'cad',
      metadata: {
        '01_event': 'PMW Fest 2.0',
        '02_ticket_type': ticket_type,
        '03_quantity': quantity.toString(),
        '04_customer_full_name': `${customer_first_name} ${customer_last_name}`,
        '05_customer_first_name': customer_first_name,
        '06_customer_last_name': customer_last_name,
        '07_promo_code': promoValid ? promo_code.toUpperCase() : 'none',
        '08_total_discount': (discountAmount * quantity).toString(),
        '09_total_amount': totalAmount.toString(),
        '10_media_consent_agreed': 'true'
      },
      receipt_email: customer_email,
      description: `PMW Fest 2.0 - ${ticket_type} x${quantity}${promoValid ? ` (${promo_code})` : ''}`
    });

    res.json({
      client_secret: paymentIntent.client_secret,
      amount: amountInCents
    });

  } catch (error) {
    console.error('Stripe error:', error);
    res.status(400).json({ error: error.message });
  }
});





// Serve survey static files
app.use('/survey', express.static(path.join(__dirname, 'surveyPage')));

// Submit survey response
app.post('/submit-survey', async (req, res) => {
  try {
    const { musicType, timePreference, danceImportance, priceRange, dreamExperience, venuePreference } = req.body;

    const surveyResponse = new SurveyResponse({
      musicType,
      timePreference,
      danceImportance,
      priceRange,
      dreamExperience,
      venuePreference
    });

    await surveyResponse.save();
    res.json({ success: true });

  } catch (error) {
    console.error('Survey submission error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Submit giveaway entry
app.post('/submit-giveaway', async (req, res) => {
  try {
    const { name, email } = req.body;

    // Check if email already exists
    const existingEntry = await GiveawayEntry.findOne({ email });
    if (existingEntry) {
      return res.json({ success: false, message: 'Email already entered in giveaway' });
    }

    const giveawayEntry = new GiveawayEntry({
      name,
      email
    });

    await giveawayEntry.save();
    res.json({ success: true });

  } catch (error) {
    console.error('Giveaway submission error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});






/////////////////////////////////
// Security!
/////////////////////////////////


// Session configuration
app.use(session({
  secret: process.env['SESSION_SECRET'],
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Rate limiting for admin login attempts
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many login attempts, please try again in 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Only apply to admin login route
  skip: (req) => req.path !== '/admin/login' || req.method !== 'POST'
});


// Apply rate limiters
app.use('/admin/login', adminLoginLimiter);


// Admin credentials
const ADMIN_CREDENTIALS = {
  username: process.env['ADMIN_USERNAME'],
  passwordHash: process.env['ADMIN_PASSWORD_HASH']
};

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  } else {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

// Middleware to check auth for admin pages (HTML)
function requireAuthPage(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  } else {
    return res.redirect('/admin/login');
  }
}

// Admin login endpoint
app.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Basic input validation
    if (!username || !password) {
      return res.json({ success: false, message: 'Username and password required' });
    }

    // Check for obvious injection attempts
    if (username.includes('<') || username.includes('>') || password.includes('<') || password.includes('>')) {
      return res.json({ success: false, message: 'Invalid characters in credentials' });
    }

    // Artificial delay to prevent timing attacks
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    if (username === ADMIN_CREDENTIALS.username && 
        await bcrypt.compare(password, ADMIN_CREDENTIALS.passwordHash)) {
      req.session.isAdmin = true;

      // Log successful login (for monitoring)
      console.log(`Admin login successful at ${new Date().toISOString()}`);

      res.json({ success: true });
    } else {
      // Log failed attempts (for monitoring)
      console.log(`Failed admin login attempt - Username: ${username}, IP: ${req.ip} at ${new Date().toISOString()}`);

      res.json({ success: false, message: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin logout endpoint
app.post('/admin/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false });
    }
    res.json({ success: true });
  });
});

// Serve admin static files (CSS/JS) WITHOUT protection
app.use('/admin', express.static(path.join(__dirname, 'adminPage')));

// Serve admin login page
app.get('/admin/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'adminPage', 'login.html'));
});

// Serve admin dashboard (protected)
app.get('/admin/dashboard', requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'adminPage', 'index.html'));
});

// Protected admin API endpoints
app.post('/admin/verify-ticket', requireAuth, async (req, res) => {
  try {
    const { ticketId } = req.body;

    const ticket = await Ticket.findOne({ ticketId });

    if (!ticket) {
      return res.json({ success: false, message: 'Ticket not found' });
    }

    if (ticket.isUsed) {
      return res.json({ 
        success: false, 
        message: `Ticket already used on ${ticket.usedAt.toLocaleString()}` 
      });
    }

    res.json({ success: true, ticket });

  } catch (error) {
    console.error('Verify ticket error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/admin/mark-used', requireAuth, async (req, res) => {
  try {
    const { ticketId } = req.body;

    const ticket = await Ticket.findOneAndUpdate(
      { ticketId, isUsed: false },
      { isUsed: true, usedAt: new Date() },
      { new: true }
    );

    if (!ticket) {
      return res.json({ success: false, message: 'Ticket not found or already used' });
    }

    res.json({ success: true });

  } catch (error) {
    console.error('Mark used error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/admin/stats', requireAuth, async (req, res) => {
  try {
    // Total people who have shown up (ever)
    const totalScanned = await Ticket.countDocuments({
      isUsed: true
    });

    // Total tickets sold
    const totalSold = await Ticket.countDocuments();

    res.json({ 
      scannedToday: totalScanned,
      totalSold 
    });

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ scannedToday: 0, totalSold: 0 });
  }
});


// Get survey responses (protected)
app.get('/admin/survey-responses', requireAuth, async (req, res) => {
  try {
    const responses = await SurveyResponse.find().sort({ submittedAt: -1 });
    res.json({ responses });
  } catch (error) {
    console.error('Get survey responses error:', error);
    res.status(500).json({ responses: [] });
  }
});

// Get giveaway entries (protected)
app.get('/admin/giveaway-entries', requireAuth, async (req, res) => {
  try {
    const entries = await GiveawayEntry.find().sort({ submittedAt: -1 });
    res.json({ entries });
  } catch (error) {
    console.error('Get giveaway entries error:', error);
    res.status(500).json({ entries: [] });
  }
});

// Download email list (protected)
app.get('/admin/download-emails', requireAuth, async (req, res) => {
  try {
    const type = req.query.type; // 'emails-only' or 'names-emails'
    const entries = await GiveawayEntry.find().sort({ submittedAt: -1 });

    let csvContent = '';
    if (type === 'emails-only') {
      csvContent = 'Email\n';
      csvContent += entries.map(entry => entry.email).join('\n');
    } else {
      csvContent = 'Name,Email,Submitted At\n';
      csvContent += entries.map(entry => 
        `"${entry.name}","${entry.email}","${entry.submittedAt.toISOString()}"`
      ).join('\n');
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="giveaway-${type}-${Date.now()}.csv"`);
    res.send(csvContent);

  } catch (error) {
    console.error('Download emails error:', error);
    res.status(500).send('Error generating download');
  }
});

// Download survey responses (protected)
app.get('/admin/download-surveys', requireAuth, async (req, res) => {
  try {
    const responses = await SurveyResponse.find().sort({ submittedAt: -1 });

    let csvContent = 'Submitted At,Music Type,Time Preference,Dance Importance,Price Range,Dream Experience,Venue Preference\n';
    csvContent += responses.map(response => 
      `"${response.submittedAt.toISOString()}","${response.musicType.replace(/"/g, '""')}","${response.timePreference}","${response.danceImportance.replace(/"/g, '""')}","${response.priceRange}","${response.dreamExperience.replace(/"/g, '""')}","${response.venuePreference}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="survey-responses-${Date.now()}.csv"`);
    res.send(csvContent);

  } catch (error) {
    console.error('Download surveys error:', error);
    res.status(500).send('Error generating download');
  }
});

// Get survey analytics (protected)
app.get('/admin/survey-analytics', requireAuth, async (req, res) => {
  try {
    const responses = await SurveyResponse.find();

    // Analyze time preferences
    const timePreferences = {};
    responses.forEach(r => {
      timePreferences[r.timePreference] = (timePreferences[r.timePreference] || 0) + 1;
    });

    // Analyze price ranges
    const priceRanges = {};
    responses.forEach(r => {
      priceRanges[r.priceRange] = (priceRanges[r.priceRange] || 0) + 1;
    });

    // Analyze venue preferences
    const venuePreferences = {};
    responses.forEach(r => {
      venuePreferences[r.venuePreference] = (venuePreferences[r.venuePreference] || 0) + 1;
    });

    // Music type analysis - split only on commas and periods, keep phrases intact
    const musicKeywords = {};
    responses.forEach(r => {
      // Split on commas, periods, semicolons, and other punctuation but preserve spaces within phrases
      const phrases = r.musicType
        .toLowerCase()
        .split(/[,.;!?&+\n\r]+/)
        .map(phrase => phrase.trim())
        .filter(phrase => phrase.length > 2); // Filter out very short phrases

      // Remove duplicates within this single response
      const uniquePhrases = [...new Set(phrases.map(phrase => {
        // Clean up the phrase but keep spaces
        return phrase.replace(/[^\w\s]/g, '').trim();
      }))].filter(phrase => phrase.length > 2);

      // Count each unique phrase only once per response
      uniquePhrases.forEach(phrase => {
        musicKeywords[phrase] = (musicKeywords[phrase] || 0) + 1;
      });
    });

    // Get top 10 music keywords
    const topMusicKeywords = Object.entries(musicKeywords)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .reduce((obj, [key, val]) => ({ ...obj, [key]: val }), {});

    res.json({
      totalResponses: responses.length,
      timePreferences,
      priceRanges,
      venuePreferences,
      musicKeywords: topMusicKeywords
    });

  } catch (error) {
    console.error('Survey analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});



// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});