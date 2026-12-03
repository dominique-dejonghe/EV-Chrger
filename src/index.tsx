import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import authRoutes from './auth-routes'
import { authMiddleware, optionalAuthMiddleware, adminMiddleware, requireRole } from './middleware'

type Bindings = {
  DB: D1Database
  JWT_SECRET?: string
  MOLLIE_API_KEY?: string
}

const app = new Hono<{ Bindings: Bindings }>()

// Enable CORS for API with credentials support
app.use('/api/*', cors({
  origin: (origin) => origin || '*', // Allow all origins in development
  credentials: true, // Allow cookies to be sent
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length', 'Content-Type'],
  maxAge: 86400
}))

// Serve static files - Cloudflare Pages automatically serves files from dist/
app.use('/static/*', serveStatic({ root: './' }))

// Mount authentication routes
app.route('/api/auth', authRoutes)

// ============================================
// LANDING PAGE
// ============================================
app.get('/', (c) => {
  return c.html(`
<!DOCTYPE html>
<html lang="nl" class="scroll-smooth" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EV Charge - hoeveel km laad je in 10 minuten?</title>
    <meta name="description" content="Kies je elektrische auto en zie meteen hoeveel kilometer je bijlaadt in 5, 10, 20 of 30 minuten.">
    <meta name="theme-color" content="#2563eb">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>tailwind.config = { darkMode: ['variant', '[data-theme="dark"] &'] }</script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <style>
      :root { --bg:#f6f7f9; --card:#ffffff; --text:#0f172a; --muted:#64748b; --line:#e2e8f0; --accent:#2563eb; --accent-soft:#eaf1ff; --accent-text:#ffffff; }
      [data-theme="dark"] { --bg:#0b0d10; --card:#14181d; --text:#f1f5f9; --muted:#94a3b8; --line:#262c34; --accent:#60a5fa; --accent-soft:#16233a; --accent-text:#0b0d10; }
      html, body { background: var(--bg); color: var(--text); }
      body { font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Arial, sans-serif; -webkit-font-smoothing: antialiased; margin: 0; min-height: 100vh; }
      .ev-wrap { max-width: 560px; margin: 0 auto; padding: 0 16px; }
      .ev-top { position: sticky; top: 0; z-index: 40; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); }
      .ev-top-in { max-width: 560px; margin: 0 auto; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .ev-logo { white-space: nowrap; display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 18px; color: var(--text); text-decoration: none; }
      .ev-logo i { color: var(--accent); }
      .ev-tools { display: flex; align-items: center; gap: 6px; }
      .ev-seg { display: inline-flex; background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 2px; }
      .lang-btn { border: 0; background: transparent; border-radius: 999px; width: 34px; height: 30px; font-size: 16px; cursor: pointer; opacity: .55; }
      .lang-btn.active-lang { background: var(--accent-soft); opacity: 1; }
      .ev-icon { border: 1px solid var(--line); background: var(--card); color: var(--text); width: 36px; height: 34px; border-radius: 999px; cursor: pointer; }
      .ev-link { background: transparent; border: 0; color: var(--accent); font-weight: 600; font-size: 14px; cursor: pointer; padding: 6px 8px; }
      h1.ev-h1 { font-size: 26px; line-height: 1.2; font-weight: 700; margin: 22px 0 6px; letter-spacing: -0.02em; }
      p.ev-sub { color: var(--muted); font-size: 15px; margin: 0 0 16px; }
      .ev-card { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px; margin-bottom: 14px; }
      .ev-label { display: flex; justify-content: space-between; align-items: baseline; font-size: 13px; font-weight: 600; color: var(--muted); margin: 14px 0 6px; }
      .ev-label:first-child { margin-top: 0; }
      .ev-label b { color: var(--text); font-size: 15px; }
      select.ev-select { width: 100%; font-size: 16px; padding: 13px 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--text); }
      input[type=range].ev-range { width: 100%; accent-color: var(--accent); height: 32px; }
      .ev-chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
      .ev-chip { padding: 12px 4px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--text); font-size: 15px; font-weight: 600; cursor: pointer; text-align: center; }
      .ev-chip small { display: block; font-weight: 500; font-size: 11px; color: var(--muted); margin-top: 2px; }
      .ev-chip.on { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
      .ev-chip.on small { color: var(--accent-text); opacity: .85; }
      .ev-result { background: var(--accent); color: var(--accent-text); border-radius: 22px; padding: 22px 18px; text-align: center; margin-bottom: 8px; }
      .ev-big { font-size: 64px; line-height: 1; font-weight: 800; letter-spacing: -0.03em; }
      .ev-big span { font-size: 26px; font-weight: 700; margin-left: 4px; }
      .ev-res-sub { margin-top: 6px; font-size: 16px; font-weight: 600; opacity: .95; }
      .ev-res-det { margin-top: 10px; font-size: 13px; opacity: .85; line-height: 1.5; }
      .ev-note { color: var(--muted); font-size: 12px; margin: 6px 4px 18px; }
      .ev-result { margin-top: 4px; }
      .ev-h2 { font-size: 18px; font-weight: 700; margin: 26px 0 10px; }
      .ev-plans { display: grid; gap: 12px; }
      .ev-plan h3 { margin: 0; font-size: 16px; font-weight: 700; }
      .ev-price { font-size: 26px; font-weight: 800; margin: 4px 0 8px; }
      .ev-price small { font-size: 13px; font-weight: 500; color: var(--muted); }
      .ev-plan ul { list-style: none; padding: 0; margin: 0 0 12px; color: var(--muted); font-size: 14px; }
      .ev-plan li { padding: 3px 0; } .ev-plan li:before { content: "✓"; color: var(--accent); font-weight: 700; margin-right: 8px; }
      .ev-btn { width: 100%; padding: 13px; border-radius: 12px; border: 1px solid var(--accent); background: var(--accent); color: var(--accent-text); font-weight: 700; font-size: 15px; cursor: pointer; }
      .ev-btn.ghost { background: transparent; color: var(--accent); }
      .ev-foot { color: var(--muted); font-size: 12px; text-align: center; padding: 26px 0 36px; }
      .ev-foot a { color: var(--muted); }
      .ev-calc { display: flex; flex-direction: column; min-height: calc(100svh - 58px); }
      .ev-calc .ev-card { padding: 12px 14px; margin-bottom: 10px; }
      .ev-calc .ev-label { margin: 8px 0 2px; }
      .ev-calc input[type=range].ev-range { height: 26px; margin: 0; }
      .ev-calc select.ev-select { padding: 10px 12px; }
      .ev-calc .ev-chips { gap: 6px; margin-top: 2px; }
      .ev-calc .ev-chip { padding: 7px 2px; font-size: 14px; border-radius: 10px; }
      .ev-calc .ev-result { margin: auto 0 10px; position: sticky; bottom: 10px; padding: 12px 14px; border-radius: 18px; box-shadow: 0 6px 24px rgba(0,0,0,.22); }
      .ev-calc .ev-big, .ev-calc .ev-big #evKm { font-size: 46px !important; }
      .ev-calc .ev-big span:last-child { font-size: 20px; }
      .ev-calc .ev-res-sub { margin-top: 2px; font-size: 14px; }
      .ev-calc .ev-res-det { margin-top: 4px; font-size: 12px; }
      h1.ev-h1 { font-size: 20px; margin: 12px 0 8px; }
      p.ev-sub { display: none; }
      @media (max-height: 720px) { .ev-calc .ev-res-det { display: none; } .ev-calc .ev-big, .ev-calc .ev-big #evKm { font-size: 40px !important; } .ev-calc .ev-result { padding: 8px 14px; } h1.ev-h1 { margin: 8px 0 6px; } .ev-calc .ev-label { margin: 4px 0 0; } }
      @media (min-height: 800px) { .ev-calc .ev-card { padding: 16px; } .ev-calc .ev-label { margin: 16px 0 4px; } .ev-calc input[type=range].ev-range { height: 34px; } .ev-calc .ev-chip { padding: 12px 2px; } .ev-calc .ev-big, .ev-calc .ev-big #evKm { font-size: 56px !important; } .ev-calc .ev-res-det { font-size: 13px; } }
      @media (max-width: 380px) { .lang-btn { width: 28px; } .ev-logo { font-size: 16px; } .ev-link { padding: 6px 2px; } .ev-top-in { padding: 8px 10px; gap: 4px; } }
      .ev-art { display: inline-flex; align-items: center; gap: 10px; height: 24px; }
      .ev-logo-s { height: 24px; width: 24px; fill: var(--text); opacity: .85; }
      .ev-sil { height: 22px; width: 62px; fill: var(--accent); }
      .ev-sil circle { fill: var(--text); }
      .ev-chips.six { grid-template-columns: repeat(6, 1fr); gap: 5px; }
      .ev-calc .ev-chips.six .ev-chip { font-size: 14px; padding-left: 0; padding-right: 0; }
      #evError { display: none; color: #b91c1c; font-size: 14px; margin-top: 10px; }
    </style>
</head>
<body>
    <header class="ev-top">
      <div class="ev-top-in">
        <a class="ev-logo" href="/"><i class="fas fa-bolt"></i><span>EV Charge</span></a>
        <div class="ev-tools">
          <div class="ev-seg">
            <button class="lang-btn lang-en" onclick="setLanguage('en')" title="English">🇬🇧</button>
            <button class="lang-btn lang-nl" onclick="setLanguage('nl')" title="Nederlands">🇳🇱</button>
            <button class="lang-btn lang-fr" onclick="setLanguage('fr')" title="Français">🇫🇷</button>
          </div>
          <button class="ev-icon" id="themeToggleBtn" onclick="toggleDarkMode()" title="Toggle Dark Mode"><i class="fas fa-moon dark-mode-icon"></i><i class="fas fa-sun light-mode-icon" style="display:none"></i></button>
          <button class="ev-link" onclick="showLoginModal()" data-i18n="login">Inloggen</button>
        </div>
      </div>
    </header>

    <main class="ev-wrap">
      <h1 class="ev-h1" data-i18n="h1">Hoeveel km laad je bij?</h1>
      <p class="ev-sub" data-i18n="sub">Kies je auto, stel in hoe lang je laadt en zie meteen de kilometers.</p>

      <div class="ev-calc">
      <section class="ev-card">
        <div class="ev-label"><span data-i18n="car">Auto</span><span id="evCarArt" class="ev-art"></span></div>
        <select id="evVehicle" class="ev-select" aria-label="Auto"><option>...</option></select>

        <div class="ev-label"><span data-i18n="battery">Batterij nu</span><b id="evSocVal">20%</b></div>
        <input id="evSoc" class="ev-range" type="range" min="0" max="95" value="20" step="1">

        <div class="ev-label"><span data-i18n="charger">Laadpaal</span><b id="evKwVal">50 kW</b></div>
        <input id="evKwR" class="ev-range" type="range" min="3" max="350" value="50" step="1" aria-label="kW">
        <div class="ev-chips six" id="evKwQ">
          <button class="ev-chip" data-v="7">7</button>
          <button class="ev-chip" data-v="11">11</button>
          <button class="ev-chip" data-v="22">22</button>
          <button class="ev-chip" data-v="50">50</button>
          <button class="ev-chip" data-v="150">150</button>
          <button class="ev-chip" data-v="350">350</button>
        </div>

        <div class="ev-label"><span data-i18n="time">Laadtijd</span><b id="evMinVal">10 min</b></div>
        <input id="evMinR" class="ev-range" type="range" min="1" max="60" value="10" step="1" aria-label="min">
        <div class="ev-chips" id="evMinQ">
          <button class="ev-chip" data-v="5">5 min</button>
          <button class="ev-chip" data-v="10">10 min</button>
          <button class="ev-chip" data-v="20">20 min</button>
          <button class="ev-chip" data-v="30">30 min</button>
        </div>
        <div id="evError" data-i18n="err">De voertuigen konden niet geladen worden. Probeer later opnieuw.</div>
      </section>
      <section class="ev-result" aria-live="polite">
        <div class="ev-big">+<span id="evKm" style="font-size:64px;font-weight:800;margin:0">--</span><span>km</span></div>
        <div class="ev-res-sub"><span data-i18n="in">in</span> <span id="evMin">10</span> <span data-i18n="minutes">minuten</span></div>
        <div class="ev-res-det" id="evDet"></div>
      </section>
      </div>
      <p class="ev-note" data-i18n="note">Schatting op basis van de laadcurve en het gemiddelde verbruik van het model. Echte waarden hangen af van temperatuur, rijstijl en laadpaal.</p>




      <h2 class="ev-h2" data-i18n="more">Meer uit de calculator halen</h2>
      <div class="ev-plans">
        <div class="ev-card ev-plan">
          <h3>Gratis</h3>
          <div class="ev-price">€0</div>
          <ul><li data-i18n="f1">42 populaire EV-modellen</li><li data-i18n="f2">Basiscalculator voor DC en AC laden</li></ul>
          <button class="ev-btn ghost" onclick="showRegisterModal()" data-i18n="startFree">Gratis starten</button>
        </div>
        <div class="ev-card ev-plan">
          <h3>Premium</h3>
          <div class="ev-price"><span id="evPremPrice">€7,99</span> <small data-i18n="once">eenmalig</small></div>
          <p class="ev-note" id="evIntro" data-i18n="intro">Introductieprijs tot en met 31 december 2026. Vanaf 1 januari 2027: €14,99.</p>
          <ul><li data-i18n="p1">Alle 138+ EV-modellen, alle merken en varianten</li><li data-i18n="p2">Nieuwe voertuigen als eerste</li><li data-i18n="p3">Eenmalig betalen, geen abonnement</li></ul>
          <button class="ev-btn" onclick="showRegisterModal()" data-i18n="goPremium">Premium nemen</button>
          <p class="ev-note" style="font-size:12px;margin-top:10px" data-i18n="legal">Bij betaling vraag je directe toegang tot deze digitale dienst en doe je afstand van je herroepingsrecht van 14 dagen.</p>
        </div>
      </div>
      <p class="ev-note" style="text-align:center;margin-top:14px"><a href="/app" style="color:var(--accent)" data-i18n="openApp">Al een account? Open de volledige calculator</a></p>

      <footer class="ev-foot">Pensato · Made in Belgium · <a href="#">Privacy</a> · <a href="#">Terms</a> · <a href="#">Contact</a><br><span style="font-size:11px">Merknamen en logo&#39;s zijn eigendom van hun eigenaars; geen samenwerking of goedkeuring. Logo&#39;s: Simple Icons (CC0).</span></footer>
    </main>

    <!-- Login Modal -->
    <div id="loginModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-md w-full p-8 animate-fade-in shadow-2xl border border-gray-200">
            <div class="text-center mb-6">
                <i class="fas fa-bolt text-5xl text-blue-600 mb-4"></i>
                <h2 class="text-3xl font-semibold mb-2 text-gray-900">Welcome Back</h2>
                <p class="text-gray-600">Login to access your EV calculator</p>
            </div>
            
            <form id="loginForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-semibold mb-2 text-gray-900">Email</label>
                    <input type="email" id="loginEmail" required 
                           class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                </div>
                
                <div>
                    <label class="block text-sm font-semibold mb-2 text-gray-900">Password</label>
                    <input type="password" id="loginPassword" required 
                           class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                </div>
                
                <div id="loginError" class="hidden p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm"></div>
                
                <button type="submit" id="loginButton" 
                        class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors shadow-md hover:shadow-lg">
                    <i class="fas fa-sign-in-alt mr-2"></i>Login
                </button>
            </form>
            
            <div class="mt-6 text-center">
                <p class="text-sm text-gray-600">
                    Don't have an account? 
                    <button onclick="switchToRegister()" class="text-blue-600 hover:text-blue-700 font-semibold">Sign up</button>
                </p>
                <button onclick="closeLoginModal()" class="mt-4 text-sm text-gray-500 hover:text-gray-700">
                    <i class="fas fa-times mr-1"></i>Close
                </button>
            </div>
        </div>
    </div>

    <!-- Register Modal -->
    <div id="registerModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-md w-full p-8 animate-fade-in shadow-2xl border border-gray-200">
            <div class="text-center mb-6">
                <i class="fas fa-user-plus text-5xl text-blue-600 mb-4"></i>
                <h2 class="text-3xl font-semibold mb-2 text-gray-900">Create Account</h2>
                <p class="text-gray-600">Start calculating your EV charging</p>
            </div>
            
            <form id="registerForm" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold mb-2 text-gray-900">First Name</label>
                        <input type="text" id="registerFirstName" required 
                               class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-2 text-gray-900">Name</label>
                        <input type="text" id="registerLastName" required 
                               class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-semibold mb-2 text-gray-900">Email</label>
                    <input type="email" id="registerEmail" required 
                           class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                </div>
                
                <div>
                    <label class="block text-sm font-semibold mb-2 text-gray-900">Password</label>
                    <input type="password" id="registerPassword" required 
                           class="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <p class="text-xs text-gray-500 mt-1">Min 8 characters, 1 uppercase, 1 lowercase, 1 number</p>
                </div>
                
                <div id="registerError" class="hidden p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm"></div>
                
                <button type="submit" id="registerButton" 
                        class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors shadow-md hover:shadow-lg">
                    <i class="fas fa-user-plus mr-2"></i>Create Account
                </button>
            </form>
            
            <div class="mt-6 text-center">
                <p class="text-sm text-gray-600">
                    Already have an account? 
                    <button onclick="switchToLogin()" class="text-blue-600 hover:text-blue-700 font-semibold">Login</button>
                </p>
                <button onclick="closeRegisterModal()" class="mt-4 text-sm text-gray-500 hover:text-gray-700">
                    <i class="fas fa-times mr-1"></i>Close
                </button>
            </div>
        </div>
    </div>

    <!-- Authentication JavaScript -->
    <script>
        // Modal functions
        function showLoginModal() {
            document.getElementById('loginModal').classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }

        function closeLoginModal() {
            document.getElementById('loginModal').classList.add('hidden');
            document.body.style.overflow = 'auto';
        }

        function showRegisterModal() {
            document.getElementById('registerModal').classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }

        function closeRegisterModal() {
            document.getElementById('registerModal').classList.add('hidden');
            document.body.style.overflow = 'auto';
        }

        function switchToRegister() {
            closeLoginModal();
            showRegisterModal();
        }

        function switchToLogin() {
            closeRegisterModal();
            showLoginModal();
        }

        // Login form handler
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const button = document.getElementById('loginButton');
            const errorDiv = document.getElementById('loginError');
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            
            // Client-side validation
            if (!email || !password) {
                errorDiv.innerHTML = '<i class="fas fa-exclamation-circle mr-2"></i>Please fill in all fields';
                errorDiv.classList.remove('hidden');
                return;
            }
            
            if (!email.includes('@')) {
                errorDiv.innerHTML = '<i class="fas fa-exclamation-circle mr-2"></i>Please enter a valid email address';
                errorDiv.classList.remove('hidden');
                return;
            }
            
            button.disabled = true;
            button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Logging in...';
            errorDiv.classList.add('hidden');
            
            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    // Show success message briefly before redirect
                    button.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Success!';
                    button.className = button.className.replace('bg-blue-600', 'bg-green-600');
                    setTimeout(() => {
                        window.location.href = '/app';
                    }, 500);
                } else {
                    // Show specific error messages
                    const errorMsg = data.error || 'Login failed';
                    let icon = 'fa-exclamation-circle';
                    
                    if (errorMsg.toLowerCase().includes('invalid') || errorMsg.toLowerCase().includes('incorrect')) {
                        icon = 'fa-times-circle';
                    }
                    
                    errorDiv.innerHTML = '<i class="fas ' + icon + ' mr-2"></i>' + errorMsg;
                    errorDiv.classList.remove('hidden');
                }
            } catch (error) {
                errorDiv.innerHTML = '<i class="fas fa-wifi mr-2"></i>Network error. Please check your connection and try again.';
                errorDiv.classList.remove('hidden');
            } finally {
                if (!button.innerHTML.includes('Success')) {
                    button.disabled = false;
                    button.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Login';
                }
            }
        });

        // Register form handler
        document.getElementById('registerForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const button = document.getElementById('registerButton');
            const errorDiv = document.getElementById('registerError');
            const firstName = document.getElementById('registerFirstName').value.trim();
            const lastName = document.getElementById('registerLastName').value.trim();
            const email = document.getElementById('registerEmail').value.trim();
            const password = document.getElementById('registerPassword').value;
            
            // Client-side validation
            if (!firstName || !lastName || !email || !password) {
                errorDiv.innerHTML = '<i class="fas fa-exclamation-circle mr-2"></i>Vul alle velden in';
                errorDiv.classList.remove('hidden');
                return;
            }
            
            if (!email.includes('@')) {
                errorDiv.innerHTML = '<i class="fas fa-exclamation-circle mr-2"></i>Voer een geldig e-mailadres in';
                errorDiv.classList.remove('hidden');
                return;
            }
            
            if (password.length < 8) {
                errorDiv.innerHTML = '<i class="fas fa-exclamation-circle mr-2"></i>Wachtwoord moet minstens 8 tekens bevatten';
                errorDiv.classList.remove('hidden');
                return;
            }
            
            button.disabled = true;
            button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating account...';
            errorDiv.classList.add('hidden');
            
            try {
                const response = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ firstName, lastName, email, password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    // Show success message briefly before redirect
                    button.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Account Created!';
                    button.className = button.className.replace('bg-blue-600', 'bg-green-600');
                    setTimeout(() => {
                        window.location.href = '/app';
                    }, 500);
                } else {
                    // Show specific error messages
                    const errorMsg = data.error || 'Registration failed';
                    let icon = 'fa-exclamation-circle';
                    
                    if (errorMsg.toLowerCase().includes('exists') || errorMsg.toLowerCase().includes('already')) {
                        icon = 'fa-user-times';
                    } else if (errorMsg.toLowerCase().includes('invalid')) {
                        icon = 'fa-times-circle';
                    }
                    
                    errorDiv.innerHTML = '<i class="fas ' + icon + ' mr-2"></i>' + errorMsg;
                    errorDiv.classList.remove('hidden');
                }
            } catch (error) {
                errorDiv.innerHTML = '<i class="fas fa-wifi mr-2"></i>Network error. Please check your connection and try again.';
                errorDiv.classList.remove('hidden');
            } finally {
                if (!button.innerHTML.includes('Created')) {
                    button.disabled = false;
                    button.innerHTML = '<i class="fas fa-user-plus mr-2"></i>Create Account';
                }
            }
        });

        // Close modals on outside click
        document.getElementById('loginModal').addEventListener('click', (e) => {
            if (e.target.id === 'loginModal') closeLoginModal();
        });

        document.getElementById('registerModal').addEventListener('click', (e) => {
            if (e.target.id === 'registerModal') closeRegisterModal();
        });
    </script>

    <script>
    (function () {
      var T = {
        nl: { login: "Inloggen", h1: "Hoeveel km laad je bij?", sub: "Kies je auto, stel in hoe lang je laadt en zie meteen de kilometers.", car: "Auto", battery: "Batterij nu", charger: "Laadpaal (kW)", ac: "thuis / AC", fast: "snel", faster: "sneller", ultra: "ultra", time: "Laadtijd", err: "De voertuigen konden niet geladen worden. Probeer later opnieuw.", "in": "in", minutes: "minuten", note: "Schatting op basis van de laadcurve en het gemiddelde verbruik van het model. Echte waarden hangen af van temperatuur, rijstijl en laadpaal.", more: "Meer uit de calculator halen", perMonth: "/ maand", once: "eenmalig", intro: "Introductieprijs tot en met 31 december 2026. Vanaf 1 januari 2027: €14,99.", legal: "Bij betaling vraag je directe toegang tot deze digitale dienst en doe je afstand van je herroepingsrecht van 14 dagen.", f1: "42 populaire EV-modellen", f2: "Basiscalculator voor DC en AC laden", startFree: "Gratis starten", p1: "Alle 138+ EV-modellen, alle merken en varianten", p2: "Nieuwe voertuigen als eerste", p3: "Eenmalig betalen, geen abonnement", goPremium: "Premium nemen", openApp: "Al een account? Open de volledige calculator", perHour: "per uur", battTo: "Batterij", power: "laadvermogen", limitedBy: "begrensd door de auto", more_cars: "Meer auto's met Premium" },
        en: { login: "Log in", h1: "How many km do you add?", sub: "Pick your car, set how long you charge and see the kilometres right away.", car: "Car", battery: "Battery now", charger: "Charger (kW)", ac: "home / AC", fast: "fast", faster: "faster", ultra: "ultra", time: "Charging time", err: "The vehicles could not be loaded. Please try again later.", "in": "in", minutes: "minutes", note: "Estimate based on the model's charging curve and average consumption. Real values depend on temperature, driving style and the charger.", more: "Get more from the calculator", perMonth: "/ month", once: "one-time", intro: "Introductory price until 31 December 2026 inclusive. From 1 January 2027: €14.99.", legal: "By paying you request immediate access to this digital service and waive your 14-day right of withdrawal.", f1: "42 popular EV models", f2: "Basic calculator for DC and AC charging", startFree: "Start free", p1: "All 138+ EV models, all brands and variants", p2: "New vehicles first", p3: "Pay once, no subscription", goPremium: "Go Premium", openApp: "Already have an account? Open the full calculator", perHour: "per hour", battTo: "Battery", power: "charging power", limitedBy: "limited by the car", more_cars: "More cars with Premium" },
        fr: { login: "Connexion", h1: "Combien de km ajoutez-vous ?", sub: "Choisissez votre voiture, la durée de charge et voyez tout de suite les kilomètres.", car: "Voiture", battery: "Batterie actuelle", charger: "Borne (kW)", ac: "maison / AC", fast: "rapide", faster: "plus rapide", ultra: "ultra", time: "Durée de charge", err: "Impossible de charger les véhicules. Réessayez plus tard.", "in": "en", minutes: "minutes", note: "Estimation basée sur la courbe de charge et la consommation moyenne du modèle. Les valeurs réelles dépendent de la température, du style de conduite et de la borne.", more: "Tirer plus de la calculatrice", perMonth: "/ mois", once: "paiement unique", intro: "Prix d'introduction jusqu'au 31 décembre 2026 inclus. Dès le 1er janvier 2027 : 14,99 €.", legal: "En payant, vous demandez l'accès immédiat à ce service numérique et renoncez à votre droit de rétractation de 14 jours.", f1: "42 modèles EV populaires", f2: "Calculatrice de base pour la charge DC et AC", startFree: "Commencer gratuitement", p1: "Plus de 138 modèles EV, toutes marques et variantes", p2: "Nouveaux véhicules en premier", p3: "Paiement unique, sans abonnement", goPremium: "Passer à Premium", openApp: "Déjà un compte ? Ouvrir la calculatrice complète", perHour: "par heure", battTo: "Batterie", power: "puissance de charge", limitedBy: "limitée par la voiture", more_cars: "Plus de voitures avec Premium" }
      };
      var LANGS = ["en", "nl", "fr"], lang = "nl", vehicles = [], sel = null, kw = 50, mins = 10, soc = 20;
      function $(id) { return document.getElementById(id); }
      function tt(k) { return (T[lang] && T[lang][k]) || k; }
      window.setLanguage = function (l) {
        if (LANGS.indexOf(l) < 0) l = "nl";
        lang = l;
        try { localStorage.setItem("language", l); } catch (e) {}
        document.documentElement.setAttribute("lang", l);
        document.querySelectorAll("[data-i18n]").forEach(function (el) { var k = el.getAttribute("data-i18n"); if (T[l][k]) el.textContent = T[l][k]; });
        document.querySelectorAll(".lang-btn").forEach(function (b) { b.classList.remove("active-lang"); });
        var a = document.querySelector(".lang-" + l); if (a) a.classList.add("active-lang");
        render();
      };
      function setTheme(t) {
        document.documentElement.setAttribute("data-theme", t);
        try { localStorage.setItem("theme", t); } catch (e) {}
        var d = document.querySelector(".dark-mode-icon"), s = document.querySelector(".light-mode-icon");
        if (d && s) { d.style.display = t === "dark" ? "none" : ""; s.style.display = t === "dark" ? "" : "none"; }
      }
      window.toggleDarkMode = function () { setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); };

      function curvePower(v, s) {
        var c = null;
        try { c = v.charging_curve_data ? JSON.parse(v.charging_curve_data).curve : null; } catch (e) {}
        var max = v.max_dc_charging_kw || 50;
        if (!c || !c.length) return max;
        if (s <= c[0].soc) return c[0].kw;
        for (var i = 0; i < c.length - 1; i++) {
          if (s >= c[i].soc && s < c[i + 1].soc) { return c[i].kw + (c[i + 1].kw - c[i].kw) * (s - c[i].soc) / (c[i + 1].soc - c[i].soc); }
        }
        return c[c.length - 1].kw;
      }
      function simulate(v, startSoc, chargerKw, minutes) {
        var cap = v.usable_capacity_kwh || v.battery_capacity_kwh || 60, cons = v.avg_consumption_kwh_per_100km || 18;
        var s = startSoc, e = 0, steps = minutes * 4, dt = 1 / 240, first = 0;
        for (var i = 0; i < steps; i++) {
          var p = Math.min(chargerKw, curvePower(v, s));
          if (chargerKw <= 22 && v.max_ac_charging_kw) p = Math.min(p, v.max_ac_charging_kw);
          if (i === 0) first = p;
          var add = p * dt; var room = cap * (100 - s) / 100; if (add > room) add = room;
          e += add; s += add / cap * 100; if (s >= 100) break;
        }
        return { km: e / cons * 100, endSoc: s, kwh: e, firstKw: first, kmPerHour: first / cons * 100 };
      }
      var LOGOS = {"Tesla": "M12 5.362l2.475-3.026s4.245.09 8.471 2.054c-1.082 1.636-3.231 2.438-3.231 2.438-.146-1.439-1.154-1.79-4.354-1.79L12 24 8.619 5.034c-3.18 0-4.188.354-4.335 1.792 0 0-2.146-.795-3.229-2.43C5.28 2.431 9.525 2.34 9.525 2.34L12 5.362l-.004.002H12v-.002zm0-3.899c3.415-.03 7.326.528 11.328 2.28.535-.968.672-1.395.672-1.395C19.625.612 15.528.015 12 0 8.472.015 4.375.61 0 2.349c0 0 .195.525.672 1.396C4.674 1.989 8.585 1.435 12 1.46v.003z", "Audi": "M19.848,7.848c-0.992,0-1.902,0.348-2.616,0.928c-0.714-0.58-1.624-0.928-2.616-0.928 c-0.992,0-1.902,0.348-2.616,0.928c-0.714-0.58-1.624-0.928-2.616-0.928c-0.992,0-1.902,0.348-2.616,0.928 c-0.714-0.58-1.624-0.928-2.616-0.928C1.859,7.848,0,9.707,0,12s1.859,4.152,4.152,4.152c0.992,0,1.902-0.348,2.616-0.928 c0.714,0.58,1.624,0.928,2.616,0.928c0.992,0,1.902-0.348,2.616-0.928c0.714,0.58,1.624,0.928,2.616,0.928 c0.992,0,1.902-0.348,2.616-0.928c0.714,0.58,1.624,0.928,2.616,0.928C22.141,16.152,24,14.293,24,12S22.141,7.848,19.848,7.848z M17.232,13.866c-0.376-0.526-0.598-1.17-0.598-1.866c0-0.696,0.222-1.34,0.598-1.866c0.376,0.526,0.598,1.17,0.598,1.866 C17.83,12.696,17.608,13.34,17.232,13.866z M12,13.866c-0.376-0.526-0.598-1.17-0.598-1.866c0-0.696,0.222-1.34,0.598-1.866 c0.376,0.526,0.598,1.17,0.598,1.866C12.598,12.696,12.376,13.34,12,13.866z M6.768,13.866C6.392,13.34,6.17,12.696,6.17,12 c0-0.696,0.222-1.34,0.598-1.866C7.144,10.66,7.366,11.304,7.366,12C7.366,12.696,7.144,13.34,6.768,13.866z M0.938,12 c0-1.775,1.439-3.214,3.214-3.214c0.736,0,1.414,0.248,1.956,0.665C5.56,10.154,5.232,11.039,5.232,12 c0,0.961,0.328,1.846,0.876,2.549c-0.542,0.416-1.22,0.665-1.956,0.665C2.377,15.214,0.938,13.775,0.938,12z M7.428,14.549 C7.976,13.846,8.304,12.961,8.304,12c0-0.961-0.328-1.846-0.876-2.549c0.542-0.416,1.22-0.665,1.956-0.665 c0.736,0,1.414,0.248,1.956,0.665c-0.549,0.704-0.876,1.588-0.876,2.549c0,0.961,0.328,1.846,0.876,2.549 c-0.542,0.416-1.22,0.665-1.956,0.665C8.648,15.214,7.97,14.966,7.428,14.549z M12.66,14.549c0.549-0.704,0.876-1.588,0.876-2.549 c0-0.961-0.328-1.846-0.876-2.55c0.542-0.416,1.22-0.665,1.956-0.665s1.414,0.248,1.956,0.665 c-0.549,0.704-0.876,1.588-0.876,2.549c0,0.961,0.328,1.846,0.876,2.549c-0.542,0.416-1.22,0.665-1.956,0.665 C13.88,15.214,13.202,14.966,12.66,14.549z M19.848,15.214c-0.736,0-1.414-0.248-1.956-0.665c0.548-0.704,0.876-1.588,0.876-2.549 c0-0.961-0.328-1.846-0.876-2.549c0.542-0.416,1.22-0.665,1.956-0.665c1.775,0,3.214,1.439,3.214,3.214 S21.623,15.214,19.848,15.214z", "BMW": "M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 .78C18.196.78 23.219 5.803 23.219 12c0 6.196-5.022 11.219-11.219 11.219C5.803 23.219.781 18.196.781 12S5.804.78 12 .78zm-.678.63c-.33.014-.66.042-.992.078l-.107 2.944a9.95 9.95 0 0 1 .71-.094l.07-1.988-.013-.137.043.13.664 1.489h.606l.664-1.488.04-.131-.01.137.07 1.988c.232.022.473.054.71.094l-.109-2.944a14.746 14.746 0 0 0-.992-.078l-.653 1.625-.023.12-.023-.12-.655-1.625zm6.696 1.824l-1.543 2.428c.195.15.452.371.617.522l1.453-.754.092-.069-.069.094-.752 1.453c.163.175.398.458.53.63l2.43-1.544a16.135 16.135 0 0 0-.46-.568L18.777 6.44l-.105.092.078-.115.68-1.356-.48-.48-1.356.68-.115.078.091-.106 1.018-1.539c-.18-.152-.351-.291-.57-.46zM5.5 3.785c-.36.037-.638.283-1.393 1.125a18.97 18.97 0 0 0-.757.914l2.074 1.967c.687-.76.966-1.042 1.508-1.613.383-.405.6-.87.216-1.317-.208-.242-.558-.295-.85-.175l-.028.01.01-.026a.7.7 0 0 0-.243-.734.724.724 0 0 0-.537-.15zm.006.615c.136-.037.277.06.308.2.032.14-.056.272-.154.382-.22.25-1.031 1.098-1.031 1.098l-.402-.383c.417-.51.861-.974 1.062-1.158a.55.55 0 0 1 .217-.139zM12 4.883a7.114 7.114 0 0 0-7.08 6.388v.002a7.122 7.122 0 0 0 8.516 7.697 7.112 7.112 0 0 0 5.68-6.97A7.122 7.122 0 0 0 12 4.885v-.002zm-5.537.242c.047 0 .096.013.14.043.088.059.128.16.106.26-.026.119-.125.231-.205.318l-1.045 1.12-.42-.4s.787-.832 1.045-1.099c.102-.106.168-.17.238-.205a.331.331 0 0 1 .14-.037zM12 5.818A6.175 6.175 0 0 1 18.182 12H12v6.182A6.175 6.175 0 0 1 5.818 12H12V5.818Z", "Kia": "M13.923 14.175c0 .046.015.072.041.072a.123.123 0 0 0 .058-.024l7.48-4.854a.72.72 0 0 1 .432-.13h1.644c.252 0 .422.168.422.42v3.139c0 .38-.084.6-.42.801l-1.994 1.2a.137.137 0 0 1-.067.024c-.024 0-.048-.019-.048-.088v-3.663c0-.043-.012-.071-.041-.071a.113.113 0 0 0-.058.024l-5.466 3.551a.733.733 0 0 1-.42.127h-3.624c-.254 0-.422-.168-.422-.422V9.757c0-.033-.015-.064-.044-.064a.118.118 0 0 0-.057.024L7.732 11.88c-.036.024-.046.041-.046.058 0 .014.008.029.032.055l2.577 2.575c.034.034.058.06.058.089 0 .024-.039.043-.084.043H7.94c-.183 0-.324-.026-.423-.125l-1.562-1.56a.067.067 0 0 0-.048-.024.103.103 0 0 0-.048.015l-2.61 1.57a.72.72 0 0 1-.423.122H.425C.168 14.7 0 14.53 0 14.279v-3.08c0-.38.084-.6.422-.8L2.43 9.192a.103.103 0 0 1 .052-.016c.032 0 .048.03.048.1V13.4c0 .043.01.063.041.063a.144.144 0 0 0 .06-.024L9.407 9.36a.733.733 0 0 1 .446-.124h3.648c.252 0 .422.168.422.42l-.002 4.518z", "Mercedes-Benz": "M12 0c6.623 0 12 5.377 12 12s-5.377 12-12 12S0 18.623 0 12 5.377 0 12 0zM3.245 17.539A10.357 10.357 0 0012 22.36c3.681 0 6.917-1.924 8.755-4.821L12 14.203zm10.663-6.641l7.267 5.915A10.306 10.306 0 0022.36 12c0-5.577-4.417-10.131-9.94-10.352zm-2.328-9.25C6.057 1.869 1.64 6.423 1.64 12c0 1.737.428 3.374 1.185 4.813l7.267-5.915z", "Hyundai": "M12 18.1622c-6.6275 0-12-2.7586-12-6.163 0-3.4028 5.3725-6.1614 12-6.1614 6.6278 0 12 2.7586 12 6.1614 0 3.4044-5.3722 6.163-12 6.163zM7.6023 7.17C3.701 7.9784.973 9.8302.973 11.9844c0 1.1929.8382 2.2932 2.248 3.1757.1174.0724.1941.0862.251.0826.1019-.006.1593-.0698.201-.146.028-.0485.0631-.1225.0972-.1968.4601-1.0834 2.0776-4.8333 4.2023-7.3758a1.1775 1.1775 0 0 0 .1048-.1461c.046-.084.0356-.1513.0006-.192-.0593-.0647-.2247-.065-.4756-.016zM9.742 8.8995c-1.1728 2.8492 1.0473 2.4961 1.6478 2.3637 1.0203-.2258 1.9944-.6128 2.7746-.925 2.2216-.8887 3.4012-1.7804 3.7925-2.123a1.9839 1.9839 0 0 0 .1076-.0988c.0557-.058.0976-.1192.0976-.2002 0-.0936-.081-.1687-.2374-.2231-.012-.0049-.0517-.021-.0641-.025-1.698-.5415-3.724-.8563-5.9016-.8563-.0168 0-.0586-.0022-.1169 0-.2608.0078-.5509.0664-.787.1888-.7777.4049-1.1163 1.4235-1.313 1.899zm10.5851.0037c-.0268.0487-.0612.1224-.0962.1974-.4599 1.0826-2.0774 4.831-4.2018 7.3733-.0515.063-.0796.1031-.1042.1467-.0492.0846-.0388.1535 0 .1935.0572.0641.2235.0654.474.0157 3.8998-.81 6.628-2.6606 6.628-4.8149 0-1.1925-.836-2.2928-2.2472-3.1745-.1161-.073-.1934-.0871-.25-.083-.1028.0067-.16.0699-.2026.1458zM14.258 15.099c1.173-2.849-1.0483-2.494-1.6467-2.3622-1.0218.225-1.996.613-2.7757.924-2.2226.8883-3.4017 1.782-3.7944 2.1234-.0468.0428-.0833.0742-.1066.0995-.0564.0573-.0967.1178-.0967.2007 0 .0923.08.1688.2362.2229.012.0048.0511.0213.0657.0255 1.696.54 3.722.8557 5.9.8557.0177 0 .0592.0016.1178 0 .2609-.0081.5522-.0677.7871-.1888.7781-.4052 1.1169-1.4234 1.3133-1.9007z", "Renault": "M17.463 11.99l-4.097-7.692-.924 1.707 3.213 5.985-5.483 10.283L4.69 11.99 11.096 0H9.27L2.882 11.99 9.269 24h1.807zm3.655 0L14.711 0h-1.807L6.517 11.99l4.117 7.712.904-1.707-3.193-6.005 5.463-10.263L19.29 11.99 12.904 24h1.807Z", "Ford": "M12 8.236C5.872 8.236.905 9.93.905 12.002S5.872 15.767 12 15.767c6.127 0 11.094-1.693 11.094-3.765 0-2.073-4.967-3.766-11.094-3.766zm-5.698 6.24c-.656.005-1.233-.4-1.3-1.101a1.415 1.415 0 0 1 .294-1.02c.195-.254.525-.465.804-.517.09-.017.213-.006.264.054.079.093.056.194-.023.234-.213.109-.47.295-.597.55a.675.675 0 0 0 .034.696c.263.397.997.408 1.679-.225.169-.156.32-.304.473-.48.3-.344.4-.47.8-1.024.005-.006.006-.014.004-.018-.003-.007-.009-.01-.02-.01-.267.007-.5.087-.725.255-.065.048-.159.041-.2-.021-.046-.07-.013-.163.062-.215.363-.253.76-.298 1.166-.367 0 0 .028.002.051-.03.167-.213.292-.405.47-.621.178-.22.41-.42.586-.572.246-.212.404-.283.564-.37.043-.022-.005-.049-.018-.049-.896-.168-1.827-.386-2.717-.056-.616.23-.887.718-.757 1.045.093.231.397.27.683.13a1.55 1.55 0 0 0 .611-.544c.087-.134.27-.038.171.195-.26.611-.757 1.097-1.363 1.118-.516.016-.849-.363-.848-.831.002-.924 1.03-1.532 2.11-1.622 1.301-.108 2.533.239 3.825.395.989.12 1.938.123 2.932-.106.118-.025.2.05.193.168-.01.172-.143.337-.47.516-.373.204-.763.266-1.17.27-.984.008-1.901-.376-2.85-.582.002.041.012.091-.023.117-.525.388-1 .782-1.318 1.334-.011.013-.005.025.013.024.277-.015.525-.022.783-.042.045-.004.047-.015.043-.048a.64.64 0 0 1 .2-.558c.172-.153.387-.17.53-.06.16.126.147.353.058.523a.63.63 0 0 1-.382.31s-.03.006-.026.034c.006.043.2.151.217.18.017.027.008.07-.021.102a.123.123 0 0 1-.095.045c-.033 0-.053-.012-.096-.035a.92.92 0 0 1-.27-.217c-.024-.031-.037-.032-.099-.029-.279.017-.714.059-1.009.096-.071.008-.082.022-.096.047-.47.775-.972 1.61-1.523 2.17-.592.6-1.083.758-1.604.762zM19.05 10.71c-.091.158-1.849 2.834-1.96 3.11-.035.088-.04.155-.004.204.092.124.297.051.425-.038.381-.262.645-.58.937-.858.017-.013.046-.018.065 0 .043.04.106.091.15.137a.04.04 0 0 1 .002.057 5.873 5.873 0 0 1-.904.911c-.47.364-.939.457-1.172.224a.508.508 0 0 1-.14-.316c-.002-.057-.031-.06-.058-.034-.278.275-.76.579-1.198.362-.366-.18-.451-.618-.383-.986.001-.008-.006-.06-.051-.03a1.28 1.28 0 0 1-.3.162.853.853 0 0 1-.366.077.518.518 0 0 1-.451-.253.759.759 0 0 1-.095-.347c-.001-.011-.017-.032-.033-.005-.3.457-.579.899-.875 1.363-.016.022-.03.036-.06.037l-.587.001c-.036 0-.053-.028-.034-.063.104-.2.674-1.03 1.06-1.736.107-.194.085-.294.019-.337-.083-.054-.248.027-.387.133-.379.287-.697.735-.859.935-.095.117-.185.291-.433.56-.391.425-.91.669-1.408.5a.848.848 0 0 1-.546-.58c-.015-.052-.044-.066-.073-.032-.08.1-.245.249-.383.342-.015.011-.052.033-.084.017a.851.851 0 0 1-.152-.199.07.07 0 0 1 .016-.08c.197-.173.305-.271.391-.38.064-.08.113-.17.17-.315.12-.302.393-.866.938-1.158a1.81 1.81 0 0 1 .652-.219c.1-.01.183.002.213.08.011.033.039.105.056.158.011.032.003.057-.035.071-.32.122-.643.311-.865.61-.253.338-.321.746-.152.98.123.17.322.2.514.139.29-.092.538-.363.666-.663.138-.329.16-.717.058-1.059-.016-.059-.001-.104.037-.136.077-.063.184-.112.215-.128a.14.14 0 0 1 .182.045c.106.157.163.378.17.607.006.049.026.05.05.025.19-.202.366-.418.568-.58.185-.147.422-.267.643-.262.286.006.428.2.419.546-.001.044.03.04.051.011a1.19 1.19 0 0 1 .24-.264c.198-.163.4-.236.611-.222.26.02.468.257.425.527a.53.53 0 0 1-.281.406.362.362 0 0 1-.405-.044.336.336 0 0 1-.096-.322c.005-.025-.027-.048-.054-.02-.254.264-.273.606-.107.76.183.17.458.056.658-.075.366-.239.65-.563.979-.813.218-.166.467-.314.746-.351a.87.87 0 0 1 .454.052c.2.081.326.25.342.396.004.043.036.048.063.01.158-.246 1.005-1.517 1.075-1.65.02-.041.044-.047.089-.047h.606c.035 0 .051.02.036.047zm-2.32 2.204a.053.053 0 0 0-.003.04c.003.02.03.04.056.05.01.003.015.01.004.032-.075.16-.143.252-.237.391a1.472 1.472 0 0 1-.3.325c-.178.147-.424.307-.628.2-.09-.047-.13-.174-.127-.276.004-.288.132-.584.369-.875.288-.355.607-.539.816-.438.216.103.148.354.05.55zm-5.949-1.881a.398.398 0 0 1 .132-.345c.057-.05.133-.062.18-.022.052.045.027.157-.026.234a.43.43 0 0 1-.245.177c-.018.004-.034-.004-.041-.044zM12 7.5C5.34 7.5 0 9.497 0 12c0 2.488 5.383 4.5 12 4.5s12-2.02 12-4.5-5.383-4.5-12-4.5zm0 8.608C5.649 16.108.5 14.27.5 12.002.5 9.733 5.65 7.895 12 7.895s11.498 1.838 11.498 4.107c0 2.268-5.148 4.106-11.498 4.106z", "Volkswagen": "M12 0C5.36 0 0 5.36 0 12S5.36 24 12 24 24 18.64 24 12 18.64 0 12 0M12 1.41C13.2 1.41 14.36 1.63 15.43 2L12.13 9.13C12.09 9.17 12.09 9.26 12 9.26S11.91 9.17 11.87 9.13L8.57 2C9.64 1.63 10.8 1.42 12 1.42M6.9 2.74L10.72 10.97C10.8 11.14 10.89 11.19 11 11.19H13C13.12 11.19 13.2 11.14 13.29 10.97L17.06 2.74C18.64 3.64 20 4.93 20.96 6.47L15.6 16.84C15.56 16.93 15.5 16.97 15.47 16.97C15.39 16.97 15.39 16.89 15.34 16.84L13.29 12.3C13.2 12.13 13.12 12.09 13 12.09H11C10.89 12.09 10.8 12.13 10.71 12.3L8.66 16.84C8.61 16.89 8.62 16.97 8.53 16.97C8.44 16.97 8.44 16.89 8.4 16.84L3 6.47C3.94 4.93 5.32 3.64 6.9 2.74M2.06 8.53L8.23 20.53C8.31 20.7 8.4 20.83 8.62 20.83C8.83 20.83 8.91 20.7 9 20.53L11.87 14.14C11.91 14.06 11.96 14 12 14C12.09 14 12.09 14.1 12.13 14.14L15.04 20.53C15.13 20.7 15.21 20.83 15.43 20.83C15.64 20.83 15.73 20.7 15.81 20.53L22 8.53C22.37 9.6 22.59 10.76 22.59 12C22.54 17.79 17.79 22.59 12 22.59C6.21 22.59 1.46 17.79 1.46 12C1.46 10.8 1.67 9.65 2.06 8.53Z", "Volvo": "M10.873 12.584h.49l-.001-1.452h-.489v-.322h1.94v.322h-.483v1.451h.449c.415 0 .687-.274.687-.646h.32v.972h-2.913v-.325zm4.313.327h1.134l.962-1.779h.482v-.322h-1.45v.322h.419l-.701 1.295-.71-1.295h.51l-.002-.322h-2.104v.322h.482l.978 1.779zM5.073 10.81H2.968v.322h.481l.98 1.779h1.133l.962-1.779h.482v-.322h-1.45v.322h.418l-.7 1.295-.71-1.295h.509v-.322zm3.707-.044c.975 0 1.498.486 1.498 1.096 0 .618-.494 1.111-1.493 1.111-.999 0-1.497-.493-1.497-1.111 0-.61.517-1.096 1.492-1.096zm.017.33c-.333-.005-.527.348-.534.753-.006.39.15.784.506.79.366.007.524-.39.53-.772.008-.405-.168-.764-.502-.77zm10.738-.33c.974 0 1.497.486 1.497 1.096 0 .618-.493 1.111-1.492 1.111-1 0-1.498-.493-1.498-1.111 0-.61.518-1.096 1.493-1.096zm-.517 1.083c-.007.39.15.784.506.79.366.007.524-.39.53-.772.008-.405-.168-.764-.502-.77-.333-.006-.527.347-.534.752zm2.857-6.667L20.656 6.4A10.26 10.26 0 0 1 22.308 12c0 5.693-4.615 10.308-10.308 10.308S1.692 17.693 1.692 12 6.307 1.692 12 1.692c2.07 0 3.996.61 5.611 1.66l1.219-1.219A11.944 11.944 0 0 0 12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12c0-2.533-.785-4.882-2.125-6.818zM18.036.472v.337c.728.394 1.413.859 2.047 1.382l-1.71 1.71a10.29 10.29 0 0 1 1.735 1.732l1.708-1.708c.524.636.989 1.322 1.384 2.038h.328V.473h-5.492z", "Polestar": "m12.549 0-.457.555v11.191h11.19l.554-.457-9.4-1.89zM.719 12.26l-.555.457L9.563 14.6l1.886 9.4.457-.555V12.26Z", "MG": "M23.835 8.428c-.015-.184-.034-.368-.053-.552-.016-.138-.034-.274-.052-.411a.592.592 0 0 0-.104-.243c-.087-.11-.175-.217-.266-.323l-.365-.429a42.198 42.198 0 0 0-2.509-2.638A42.774 42.774 0 0 0 17.3 1.064c-.11-.088-.222-.174-.336-.257a.664.664 0 0 0-.252-.1 21.852 21.852 0 0 0-1-.102 45.346 45.346 0 0 0-3.71-.158 45.291 45.291 0 0 0-4.286.211c-.142.015-.284.03-.426.048a.664.664 0 0 0-.253.1c-.113.085-.225.17-.337.258a42.775 42.775 0 0 0-3.185 2.768A42.467 42.467 0 0 0 .641 6.898c-.09.107-.18.215-.267.324a.609.609 0 0 0-.105.243c-.019.137-.035.273-.05.41-.02.185-.038.37-.056.553A41.387 41.387 0 0 0 0 12.001a41.35 41.35 0 0 0 .163 3.574l.057.552c.014.138.03.274.05.41.015.087.052.17.104.244a24.04 24.04 0 0 0 .633.753 42.577 42.577 0 0 0 2.507 2.636A42.394 42.394 0 0 0 6.7 22.938c.112.087.224.172.337.255a.663.663 0 0 0 .253.102l.426.048c.19.018.383.037.574.053 1.234.103 2.473.157 3.712.157 1.237 0 2.476-.054 3.71-.157.193-.016.384-.035.573-.053.144-.015.287-.031.427-.048a.66.66 0 0 0 .252-.102c.115-.083.227-.168.336-.255a42.392 42.392 0 0 0 3.187-2.767 42.424 42.424 0 0 0 2.509-2.637l.365-.43c.09-.106.18-.215.266-.323a.596.596 0 0 0 .104-.243c.018-.137.036-.273.052-.411A39.963 39.963 0 0 0 24 12c0-1.191-.058-2.384-.165-3.573m-1.805 6.601c-.013.156-.029.313-.044.469l-.044.348a.499.499 0 0 1-.089.205c-.073.092-.148.185-.225.276l-.31.363a35.829 35.829 0 0 1-2.126 2.234c-.86.827-1.762 1.61-2.7 2.346a7.787 7.787 0 0 1-.285.216.551.551 0 0 1-.214.087l-.362.04a38.171 38.171 0 0 1-3.63.178c-1.05 0-2.1-.045-3.146-.132l-.486-.045-.362-.041a.547.547 0 0 1-.214-.087 9.555 9.555 0 0 1-.285-.216c-.127-.099-.251-.2-.376-.3a35.855 35.855 0 0 1-2.324-2.046 36.03 36.03 0 0 1-2.125-2.234c-.182-.21-.361-.423-.536-.639a.515.515 0 0 1-.089-.205 33.972 33.972 0 0 1-.09-.817 34.723 34.723 0 0 1-.138-3.028c.003-1.01.047-2.02.138-3.029.015-.155.03-.311.048-.467.012-.118.026-.232.042-.348a.506.506 0 0 1 .089-.206 21.379 21.379 0 0 1 .536-.638 36.255 36.255 0 0 1 2.125-2.236 36.3 36.3 0 0 1 2.7-2.346c.094-.073.189-.146.285-.218a.553.553 0 0 1 .214-.084c.282-.035.565-.063.848-.086a38.642 38.642 0 0 1 3.146-.135 38.792 38.792 0 0 1 3.63.18c.122.012.243.026.362.04a.56.56 0 0 1 .214.085 26.752 26.752 0 0 1 .662.517 36.24 36.24 0 0 1 2.323 2.047c.74.715 1.45 1.46 2.126 2.236l.31.364c.077.09.152.181.225.274a.5.5 0 0 1 .089.205l.044.349c.015.155.031.312.044.467.091 1.009.14 2.019.14 3.029 0 1.01-.048 2.021-.14 3.028m-1.225-3c-.098-.01-.981-.012-1.456-.017-.622-.005-1.042 0-1.246-.001-.06 0-.068-.003-.135 0-.003.047-.003.071-.005.13-.002.043-.01.19-.018.384-.012.326-.026.787-.018 1.116l.001.114c.036.002.616.002 1.007.005.053 0 .057.001.11.003-.001.027 0 .052.001.097 0 .048-.055.74-.088.94-.1.149-.163.23-.367.456-.217.24-.256.3-.934.984-.704.712-2.035 1.867-2.513 2.263a9.84 9.84 0 0 0-.303.257s.007-.243-.002-.361c.018-4.565.013-7.807-.004-12.84.008-.114-.005-.209 0-.347.15.117.156.123.259.208.7.594 1.438 1.203 2.024 1.79.81.815 1.156 1.174 1.74 1.863.058.073.069.088.108.15.01.064.01.076.021.157.023.193.062.588.068.696.002.062.009.091.007.151.06.006.1 0 .16.004.352.006.77.008 1.167.006.133-.001.265-.003.39-.006.068 0 .072.002.128 0a1.427 1.427 0 0 0 0-.17 12.32 12.32 0 0 0-.097-1.292 2.536 2.536 0 0 0-.032-.267c-.05-.068-.081-.1-.128-.155A28.182 28.182 0 0 0 18.5 6.02c-1.795-1.721-2.75-2.375-2.75-2.375s-.077-.057-.134-.095c-.075-.014-.058-.01-.13-.02a31.483 31.483 0 0 0-2.608-.168c-.124-.004-.16-.007-.293-.001.006.15.002.153-.002.267.014 6.216-.02 10.641-.009 16.813v.188s.088.008.203.004c.734 0 2.167-.08 2.534-.14.142-.022.219-.027.319-.056.075-.043.115-.074.176-.126a36.5 36.5 0 0 0 2.616-2.267c.983-.941 1.876-1.96 2.09-2.2.09-.099.15-.176.256-.315.045-.166.034-.215.054-.347.093-1.076.167-1.752.167-2.977-.004-.064-.002-.095-.007-.169-.089-.005-.128-.004-.177-.008m-9.539-8.672c-.152.006-.43-.003-.942.026-.537.031-.85.064-.977.075-.073.007-.117.007-.17.013-.022.048-.019.042-.042.103-.779 1.95-1.788 4.655-2.627 6.666-.042.085-.128.3-.128.3s-.039-.064-.139-.267A85.298 85.298 0 0 0 4.67 7.276c-.046-.077-.128-.246-.128-.246s-.123.132-.204.204c-.173.155-.805.878-.93 1.046-.064.083-.085.107-.157.21-.03.117-.036.187-.058.316-.045.257-.153 1.364-.18 2.852.004 1.21.076 2.292.186 3.498l.031.322s.137.186.166.219c.605.71 1.046 1.217 1.463 1.643l.358.365s-.018-.257-.025-.39l-.024-.413c-.082-1.297-.244-3.484-.29-4.621-.008-.144.018-.824.018-.824l1.742 3.508s.13-.315.188-.447c.7-1.754 1.366-3.327 2.05-5.081.047-.11.294-.77.294-.77s.007.712 0 .866c-.034 4.924-.019 7.741-.012 10.444l.001.249c0 .138-.003.156-.003.247.181.03.163.03.261.042.317.04.313.051.686.075.385.024.806.035 1.142.043.086-.004.133-.004.175-.006.003-.08.003-.118.003-.193-.029-6.302.044-16.917.044-16.917s.003-.057 0-.162a2.544 2.544 0 0 0-.2.001", "Porsche": "M11.972 0A25.68 25.68 0 0 0 9.93.091a27.858 27.858 0 0 0-4.248.685 23.565 23.565 0 0 0-2.975.966l-.06.022s.118 7.243.21 10.831a9.934 9.934 0 0 0 .569 3.098 14.899 14.899 0 0 0 1.622 3.214A12.884 12.884 0 0 0 7.56 21.66a11.234 11.234 0 0 0 1.192.873 15.214 15.214 0 0 0 2.038 1.031c.233.098.436.192.62.255A4.58 4.58 0 0 0 12 24a4.58 4.58 0 0 0 .59-.182c.182-.063.387-.156.62-.255a15.22 15.22 0 0 0 2.037-1.031 11.25 11.25 0 0 0 1.194-.873 12.88 12.88 0 0 0 2.511-2.752 14.889 14.889 0 0 0 1.622-3.214 9.934 9.934 0 0 0 .57-3.098c.091-3.588.21-10.827.21-10.827a.635.635 0 0 0-.057-.026 23.564 23.564 0 0 0-2.976-.966 27.856 27.856 0 0 0-4.248-.684A26.068 26.068 0 0 0 12.031 0zm0 .361h.057c.679.008 1.288.03 1.963.09a26.585 26.585 0 0 1 4.084.663 22.53 22.53 0 0 1 2.861.937.619.619 0 0 1 .057.025l-.038 2.274a.113.113 0 0 0-.019-.01 22.55 22.55 0 0 0-2.86-.937 26.61 26.61 0 0 0-4.085-.662c-.675-.06-1.281-.1-1.96-.108h-.058c-.679.009-1.29.048-1.965.108a26.608 26.608 0 0 0-4.084.665 22.547 22.547 0 0 0-2.861.938.116.116 0 0 0-.02.01l-.038-2.281.058-.022a22.527 22.527 0 0 1 2.86-.937A26.581 26.581 0 0 1 10.01.45c.675-.06 1.284-.08 1.963-.089zm.288.216a16.633 16.633 0 0 0-.902.008c-.121.005-.288.109-.29.23l-.007.648c-.002.132.172.236.305.239.462.01.87.002 1.318.03.033.003.062.023.062.056l-.003.13a.042.042 0 0 1-.045.046c-.521 0-1.066-.025-1.593.017-.028.002-.027-.005-.028.023l-.024.384-.002.03a16.318 16.318 0 0 1 1.882 0 .32.32 0 0 0 .305-.262l.006-.627c0-.129-.158-.224-.261-.23-.442-.028-.945-.013-1.394-.025a.046.046 0 0 1-.044-.05l.009-.145c0-.028.019-.036.047-.037.444-.016 1.107.005 1.562.019a.072.072 0 0 0 .06-.07V.674c0-.017-.032-.067-.063-.068V.605a33.113 33.113 0 0 0-.9-.028zm-1.88.064c-.423.008-1.341.125-1.862.19L8.515 2.64v.023l.47-.06a.014.014 0 0 0 .01-.006.014.014 0 0 0 .003-.01v-.523l.947-.102c.083-.015.18.046.256.169a.88.88 0 0 1 .114.339l.467-.035c.01 0 .03 0 .028-.01a.988.988 0 0 0-.307-.663.316.316 0 0 0 .197-.31 4.34 4.34 0 0 0-.022-.564.32.32 0 0 0-.3-.247zm3.59.019a.404.404 0 0 0-.413.332l-.01 1.195a.312.312 0 0 0 .24.289c.61.057 1.21.112 1.89.215.011 0 .032-.007.032-.017v-.416c0-.009-.02-.028-.027-.03-.454-.057-1.053-.137-1.589-.193a.076.076 0 0 1-.058-.07v-.812c0-.034.05-.052.084-.05.529.044 1.056.14 1.584.197.014.002.036-.007.037-.021l.01-.382a.037.037 0 0 0-.029-.033 36.382 36.382 0 0 0-1.75-.204zm1.98.237c-.012 0-.022.014-.022.025-.006.274-.045 1.457-.053 1.772v.027c.155.027.326.048.453.074.014.002.035-.008.035-.022-.002-.207 0-.448-.004-.636 0-.013.006-.014.02-.012a31.392 31.392 0 0 1 1.102.22c.008 0 .052.007.052.03-.003.217-.007.4-.013.617a.041.041 0 0 0 .027.04c.145.033.283.067.42.1.037.008.043.001.044-.012.022-.451.03-1.174.036-1.784 0-.008-.003-.02-.01-.022-.153-.035-.297-.072-.453-.105-.014-.003-.022.02-.023.035-.015.223-.009.43-.026.652 0 .008 0 .012-.009.01-.37-.076-.765-.158-1.132-.227-.01-.002-.006-.02-.005-.031l.003-.653a.033.033 0 0 0-.026-.03 23.196 23.196 0 0 0-.417-.068zM7.934.92a.303.303 0 0 0-.037 0c-.543.086-1.089.201-1.64.32a.5.5 0 0 0-.23.143.322.322 0 0 0-.102.205l.004 1.118a.434.434 0 0 0 .106.266.24.24 0 0 0 .204.11 38.518 38.518 0 0 1 1.633-.323.497.497 0 0 0 .268-.166.362.362 0 0 0 .098-.23L8.236 1.2a.28.28 0 0 0-.11-.198.303.303 0 0 0-.191-.08zm2.157.197a.076.076 0 0 1 .08.069l.003.189a.172.172 0 0 1-.14.166l-1.062.104-.009-.008V1.23l.009-.004 1.111-.108a.076.076 0 0 1 .008 0zm-2.52.29a.167.167 0 0 1 .078.022.117.117 0 0 1 .054.106l-.009.704a.125.125 0 0 1-.049.105.291.291 0 0 1-.12.047 61.16 61.16 0 0 1-.997.19.106.106 0 0 1-.088-.017.133.133 0 0 1-.03-.1v-.726a.143.143 0 0 1 .04-.097.243.243 0 0 1 .12-.06c.29-.054.67-.129.968-.172a.167.167 0 0 1 .033-.002zm10.81 0l-.001.001c-.008 0-.008.012-.008.019-.014.606-.03 1.167-.035 1.773 0 .013.006.03.018.033a22.245 22.245 0 0 1 2.158.7c.032.011.031-.013.031-.022.003-.138.01-.278.003-.416a.041.041 0 0 0-.025-.033 16.602 16.602 0 0 0-1.66-.541.028.028 0 0 1-.019-.026l.008-.18c0-.008.014-.01.022-.008a21.848 21.848 0 0 1 1.67.542c.01.003.01-.01.01-.019a5.121 5.121 0 0 0 0-.468.029.029 0 0 0-.02-.026 21.457 21.457 0 0 0-1.638-.523c-.008-.002-.018-.01-.018-.018v-.192c0-.008.013-.013.021-.01.564.144 1.184.36 1.615.519.038.014.06.008.06-.027 0-.157.006-.168-.002-.324-.002-.02-.004-.04-.022-.047a21.383 21.383 0 0 0-2.169-.707zm-12.97.064a.365.365 0 0 0-.084.009c-.65.166-1.303.414-1.956.652a.063.063 0 0 0-.03.052V3.65l.003.33s.471-.177.573-.21c.013-.004.013-.017.013-.031l-.01-.52c0-.015.002-.037.016-.04l1.625-.502a.306.306 0 0 0 .138-.101.237.237 0 0 0 .052-.156l-.017-.683a.272.272 0 0 0-.119-.197.365.365 0 0 0-.204-.068zm-.286.496c.036-.01.07.031.072.063a1.86 1.86 0 0 1 .012.25c-.001.045-.066.097-.11.11l-1.184.386c-.011.004-.031 0-.031-.012l.002-.358c0-.017.02-.031.036-.036a10.796 10.796 0 0 1 1.203-.403zm6.967.981c.653.01 1.246.03 1.9.088a26.591 26.591 0 0 1 4.083.663 22.501 22.501 0 0 1 2.861.937.107.107 0 0 1 .014.007 89.441 89.441 0 0 0-.007.448h-8.851zm-.317.002l-.001 4.618H8.827c-.043-.004-.015-.023.015-.052a1.71 1.71 0 0 1 .715-.312c.022-.002.028-.014-.003-.054a.898.898 0 0 0-.93-.212.985.985 0 0 0-.624.603.04.04 0 0 1-.04.031 6.734 6.734 0 0 1-.47.013c-.025 0-.037-.032-.035-.056a.737.737 0 0 1 .343-.484 1.1 1.1 0 0 1 .519-.178.04.04 0 0 0 .02-.063.515.515 0 0 0-.105-.093.758.758 0 0 0-.504-.077 1.053 1.053 0 0 0-.948.964c-.01.06.006.074-.053.094-.112.038-.322.064-.434.088-.02.003-.05-.043-.045-.063a1.309 1.309 0 0 1 .244-.522 1.006 1.006 0 0 1 .342-.291c.026-.013.05-.044.026-.064-.253-.22-.771.012-.98.241a1.37 1.37 0 0 0-.275.91c0 .016.014.041 0 .047a4.942 4.942 0 0 1-.4.15c-.012.003-.014-.028-.016-.04a.93.93 0 0 1 .147-.677.661.661 0 0 1 .244-.241c.01-.006.008-.018 0-.028-.115-.149-.569-.042-.708.094-.32.312-.297.615-.312 1.097-.001.023-.03.111-.056.123a.57.57 0 0 1-.184.07c-.021.006-.023.014-.028-.007a.39.39 0 0 0-.57-.222.356.356 0 0 0-.077.532c.015.017.02.034-.003.041a.42.42 0 0 0-.275.534.336.336 0 0 0 .296.21.628.628 0 0 0 .37-.108.043.043 0 0 1 .06.01.386.386 0 0 0 .531.124c.162-.107.234-.273.114-.559-.007-.016.02-.046.034-.054a6.615 6.615 0 0 1 3.144-.88 1.78 1.78 0 0 1 .456.101.094.094 0 0 1 .023.008l.002.941a.19.19 0 0 1-.034.025 1.005 1.005 0 0 0-.432.55c-.004.017-.006.021-.035.024-.193.019-.399.047-.591.062-.011.002-.032-.019-.028-.03a1.87 1.87 0 0 1 .725-.908.057.057 0 0 0 .01-.067.375.375 0 0 0-.168-.093 1.087 1.087 0 0 0-.895.362 1.418 1.418 0 0 0-.312.875c-.001.022.003.058-.019.065-.124.039-.261.074-.39.11-.015.004-.035-.011-.038-.027a1.006 1.006 0 0 1 .486-1.03c.051-.04-.038-.102-.102-.102a.963.963 0 0 0-.913.53 1.301 1.301 0 0 0-.03.793c.003.023.019.063-.006.069-.079.019-.265.09-.323.108-.021.007-.035-.003-.047-.03a1.041 1.041 0 0 1-.021-.488 1.102 1.102 0 0 1 .268-.493c.008-.01.011-.032 0-.037a.54.54 0 0 0-.378-.025.74.74 0 0 0-.477.38c-.159.297-.118.583.051 1.005.008.02.018.058 0 .07l-.137.08c-.017.013-.032.002-.044-.015-.055-.078-.124-.202-.21-.24a.415.415 0 0 0-.428.035.406.406 0 0 0-.12.431.875.875 0 0 0 .1.152c.01.014-.001.036-.013.047-.059.052-.14.09-.188.14a.395.395 0 0 0-.01.471.365.365 0 0 0 .45.123 1.624 1.624 0 0 0 .232-.122c.027-.018.045-.051.07-.025a.546.546 0 0 0 .224.153.427.427 0 0 0 .354-.062.305.305 0 0 0 .168-.338.875.875 0 0 0-.143-.27c-.033-.035-.035-.033 0-.054a7.435 7.435 0 0 1 1.66-.724 5.024 5.024 0 0 1 1.69-.207h.046l.003 1.949H3.206c-.054-2.133-.116-5.51-.156-7.836a.113.113 0 0 1 .014-.007 22.499 22.499 0 0 1 2.86-.937 26.59 26.59 0 0 1 4.084-.663 23.38 23.38 0 0 1 1.768-.086zm-3.088.816a1.237 1.237 0 0 0-.693.232c-.286.188-.456.773-.49.982a.044.044 0 0 1-.04.036 5.998 5.998 0 0 0-.676.125c-.007.001-.012-.01-.012-.017a.983.983 0 0 1 .258-.59 3.506 3.506 0 0 1 .493-.396c.013-.011.004-.045-.012-.051a1.035 1.035 0 0 0-.797.012 1.129 1.129 0 0 0-.675.867 2.062 2.062 0 0 0-.029.41c.002.017-.03.018-.045.023-.246.077-.504.167-.71.236-.01.004-.039.002-.039-.01a1.168 1.168 0 0 1 .175-.655c.12-.195.343-.305.505-.469.011-.012.028-.044.011-.051-.41-.165-.797.004-1.124.375a1.395 1.395 0 0 0-.2 1.124c.009.036 0 .075-.019.083a1.805 1.805 0 0 1-.23.089.025.025 0 0 1-.033-.02c-.093-.296-.44-.238-.597-.148a.361.361 0 0 0-.139.489.031.031 0 0 1-.01.044.442.442 0 0 0-.205.596.352.352 0 0 0 .428.137 1.208 1.208 0 0 0 .246-.129.027.027 0 0 1 .03.004.393.393 0 0 0 .566.08c.115-.082.16-.096.204-.244a.39.39 0 0 0-.09-.3c-.012-.01-.001-.04.013-.047A9.692 9.692 0 0 1 8.947 5.51a2.35 2.35 0 0 1 1.446.553.072.072 0 0 0 .062.031.098.098 0 0 0 .054-.056.66.66 0 0 0-.204-.678 1.21 1.21 0 0 0-.612-.344c-.012-.003-.02-.029-.01-.037a.968.968 0 0 1 .335-.22 3.587 3.587 0 0 1 .605-.05c.014-.001.035-.015.03-.028a.606.606 0 0 0-.527-.4 1.325 1.325 0 0 0-.693.1 1.118 1.118 0 0 0-.5.553.036.036 0 0 1-.032.02 12.139 12.139 0 0 0-.594-.007c-.014 0-.035 0-.035-.014a.943.943 0 0 1 .255-.517 1.989 1.989 0 0 1 .68-.386c.019-.006.04-.036.029-.051a.549.549 0 0 0-.201-.17 1.237 1.237 0 0 0-.347-.041zm3.405 1.607h8.845c-.012.686-.025 1.433-.04 2.195h-8.805zM8.681 7.801l6.666.003a.016.016 0 0 1 .017.013l-.002 5.138a2.354 2.354 0 0 1-.143.764 3.327 3.327 0 0 1-1.44 1.725 3.468 3.468 0 0 1-1.74.491 3.512 3.512 0 0 1-2.26-.86 3.078 3.078 0 0 1-1.105-2.31L8.667 7.82c0-.013.001-.019.014-.019zm6.994.086h5.217c-.012.645-.025 1.296-.034 1.926h-5.183V8.318zm-6.839.071c-.013 0-.014.005-.014.018l.007 4.753a2.97 2.97 0 0 0 1.054 2.225 3.333 3.333 0 0 0 2.153.827 3.284 3.284 0 0 0 1.66-.473 3.193 3.193 0 0 0 1.374-1.66 2.28 2.28 0 0 0 .136-.734l.002-4.94a.015.015 0 0 0-.016-.014zm4.436.304a.101.101 0 0 1 .001 0 .11.11 0 0 1 .087.071l.242.715a.079.079 0 0 1-.003.07.066.066 0 0 1-.054.024.065.065 0 0 1-.063-.044l-.038-.125h-.33l-.036.128c-.01.04-.04.044-.071.044a.063.063 0 0 1-.044-.028.057.057 0 0 1-.01-.052l.232-.728a.101.101 0 0 1 .087-.075zm-.763.007a.226.226 0 0 1 .023 0 .232.232 0 0 1 .235.157.046.046 0 0 1-.031.059.053.053 0 0 1-.07-.02.166.166 0 0 0-.132-.09.151.151 0 0 0-.133.1.498.498 0 0 0-.055.222.524.524 0 0 0 .046.228.159.159 0 0 0 .154.102.233.233 0 0 0 .166-.243v-.039h-.135a.057.057 0 0 1-.059-.063c0-.023.007-.05.059-.05h.192c.064 0 .073.048.073.09a.792.792 0 0 1-.011.152.399.399 0 0 1-.15.236.301.301 0 0 1-.15.043.257.257 0 0 1-.227-.145.618.618 0 0 1-.073-.31.577.577 0 0 1 .08-.304.226.226 0 0 1 .198-.125zm-2.988.002a.318.318 0 0 1 .004 0c.183.002.243.111.243.15 0 .035-.061.08-.095.039a.2.2 0 0 0-.157-.068.143.143 0 0 0-.15.096.114.114 0 0 0 .094.135.61.61 0 0 1 .267.08h-.001a.202.202 0 0 1 .081.18.247.247 0 0 1-.067.175.327.327 0 0 1-.247.088.297.297 0 0 1-.263-.14c-.004-.01-.01-.063.034-.078a.084.084 0 0 1 .082.026.239.239 0 0 0 .156.063.223.223 0 0 0 .148-.05.105.105 0 0 0 .024-.116.219.219 0 0 0-.193-.098.25.25 0 0 1-.172-.07.25.25 0 0 1-.069-.196.219.219 0 0 1 .1-.163.318.318 0 0 1 .181-.053zm1.649 0a.06.06 0 0 1 .001 0 .06.06 0 0 1 .006 0h.355a.06.06 0 1 1 0 .12l-.114.002v.682a.063.063 0 0 1-.125 0v-.683h-.116a.06.06 0 0 1-.007-.12zm.56 0a.06.06 0 0 1 .001 0 .06.06 0 0 1 .006 0h.354a.06.06 0 1 1 0 .12l-.114.002v.682a.063.063 0 0 1-.125 0v-.683h-.115a.06.06 0 0 1-.007-.12zm2.74 0a.06.06 0 0 1 .002 0 .06.06 0 0 1 .006 0h.353a.06.06 0 1 1 0 .12l-.112.002v.682a.063.063 0 0 1-.125 0v-.683h-.116a.06.06 0 0 1-.007-.12zm-.677.004a.063.063 0 0 1 .012 0h.19a.364.364 0 0 1 .208.058.278.278 0 0 1 .108.206.235.235 0 0 1-.071.198.305.305 0 0 1-.117.075l-.02.007.158.2a.086.086 0 0 1 .023.056c-.002.032-.023.05-.06.05a.066.066 0 0 1-.056-.027l-.187-.258h-.117v.23a.059.059 0 0 1-.063.067.06.06 0 0 1-.062-.067v-.726a.073.073 0 0 1 .016-.05.063.063 0 0 1 .038-.019zm-3.87.002a.06.06 0 0 1 .003 0h.357a.06.06 0 0 1 0 .121h-.116v.684a.063.063 0 0 1-.125 0v-.684h-.116a.06.06 0 0 1-.003-.12zm.583 0a.063.063 0 0 1 .002 0 .063.063 0 0 1 .065.064v.471a.258.258 0 0 0 .037.151.146.146 0 0 0 .127.056.138.138 0 0 0 .125-.056.265.265 0 0 0 .035-.15V8.34h.001a.063.063 0 0 1 .125 0v.432a.474.474 0 0 1-.056.262.25.25 0 0 1-.228.104.26.26 0 0 1-.23-.104.456.456 0 0 1-.061-.262V8.34a.063.063 0 0 1 .058-.063zm3.354.115v.328h.13a.18.18 0 0 0 .2-.174.15.15 0 0 0-.051-.109.178.178 0 0 0-.13-.045zm-.584.015l-.136.469h.278zm-1.14 1.005c.011 0 .021.002.022.011.002.018-.016.029-.042.042a.206.206 0 0 0-.094.08.31.31 0 0 0-.039.163.115.115 0 0 0 .063.079.298.298 0 0 0 .142.028.502.502 0 0 0 .215-.063.581.581 0 0 1 .276-.02.341.341 0 0 1 .194.063c.024.017.02.038.011.04-.014.005-.029-.012-.044-.01a.674.674 0 0 0-.142.03c-.06.027-.087.037-.116.09a.099.099 0 0 0-.007.073c.01.024.035.04.04.057a.446.446 0 0 0 .064.125.205.205 0 0 0 .03.023 2.668 2.668 0 0 1 .282.243.26.26 0 0 1 .04.093c.003.012-.007.03-.018.025a.255.255 0 0 1-.036-.029.178.178 0 0 0-.053-.039.368.368 0 0 0-.176-.025c-.027 0-.081.024-.05.036a.357.357 0 0 1 .132.116.43.43 0 0 1 .107.31c0 .006-.012.01-.015.006a.359.359 0 0 0-.102-.109.324.324 0 0 0-.21-.062c-.015.001-.06 0-.055.014a1.19 1.19 0 0 1 .123.191.562.562 0 0 1 .039.276c-.001.005-.02.01-.023.005a.61.61 0 0 0-.077-.076.349.349 0 0 0-.094-.06.29.29 0 0 0-.204.028.325.325 0 0 0-.13.132.492.492 0 0 0-.062.205.46.46 0 0 0 .042.257.368.368 0 0 0 .19.164.955.955 0 0 0 .334.044c.139.005.278-.016.417-.02a1.943 1.943 0 0 1 .396.003.88.88 0 0 1 .3.12 2.64 2.64 0 0 1 .215.183c.008.006.026-.003.035-.009a.462.462 0 0 0 .131-.233.346.346 0 0 0-.056-.246c-.047-.085-.116-.18-.17-.27a2.962 2.962 0 0 1-.202-.296.305.305 0 0 1-.017-.221.238.238 0 0 1 .107-.128c.011-.007.022.006.017.021a.184.184 0 0 0-.008.112.32.32 0 0 0 .089.14c.013.01.047-.005.055-.021.018-.043.007-.11.023-.154a.619.619 0 0 1 .108-.226 1.47 1.47 0 0 1 .36-.196c.033-.019.054-.105.091-.091.037.013.017.1-.011.142-.04.062-.087.1-.131.156a1.536 1.536 0 0 0-.157.247.222.222 0 0 0-.029.137.14.14 0 0 0 .073.094c.022.01.05-.01.07-.025a.385.385 0 0 0 .097-.103c.023-.038.01-.089.032-.128.006-.009.03-.007.037 0a.139.139 0 0 1 .044.084.393.393 0 0 1-.01.113c-.003.008-.024.027-.031.045a.244.244 0 0 1-.02.04c-.036.063-.078.116-.125.126-.01.001-.017.021-.01.03a.391.391 0 0 0 .113.132.198.198 0 0 0 .152.01c.027-.008.048-.027.079-.037.013-.004.005.004.005.017a.27.27 0 0 1-.015.086.19.19 0 0 1-.075.083.395.395 0 0 1-.166.05c-.027.005-.068.025-.058.051a.256.256 0 0 0 .042.085.122.122 0 0 0 .08.039.205.205 0 0 0 .125-.036c.04-.026.061-.074.096-.108.007-.006.026 0 .026.01a.36.36 0 0 1-.041.158.497.497 0 0 1-.128.138c-.015.013-.033.029-.033.049a.2.2 0 0 0 .044.084.134.134 0 0 0 .083.054.269.269 0 0 0 .1 0c.013 0 .01.023-.001.031a.253.253 0 0 1-.117.068.25.25 0 0 1-.128.008c-.081-.02-.134-.05-.214-.073a.23.23 0 0 0-.135-.009.227.227 0 0 0-.106.083.133.133 0 0 0-.03.064c-.006.063.025.13.005.192a1.415 1.415 0 0 1-.081.234 1.314 1.314 0 0 1-.115.165c-.04.054-.093.074-.12.133a.638.638 0 0 1-.038.063.515.515 0 0 0-.058.229.452.452 0 0 0 .085.209l.153.237a.149.149 0 0 1 .009.083.088.088 0 0 1-.044.07.893.893 0 0 0-.419.527l-.002.013v.004a.106.106 0 0 1-.021.042.334.334 0 0 1-.19.096c-.055.015-.11.029-.165.046a.077.077 0 0 0-.044.031.08.08 0 0 0 .009.097.137.137 0 0 1 .03.071.063.063 0 0 1-.013.042.108.108 0 0 1-.028.022.865.865 0 0 1-.216.087c-.05.011-.086-.002-.07-.059a3.075 3.075 0 0 1 .098-.293.42.42 0 0 1 .133-.14 2.289 2.289 0 0 1 .212-.162.411.411 0 0 0 .119-.126 3.299 3.299 0 0 1 .19-.275.163.163 0 0 0 .029-.129.246.246 0 0 0-.142-.185 1.052 1.052 0 0 0-.085-.034.534.534 0 0 1-.246-.175.09.09 0 0 0-.062-.04c-.063.002-.081.09-.083.138a1.17 1.17 0 0 0 .004.212.18.18 0 0 1 .004.072.055.055 0 0 1-.039.034 2.74 2.74 0 0 0-.565.279.24.24 0 0 0-.063.07l-.017.029a.187.187 0 0 1-.223.08.5.5 0 0 0-.044-.011.094.094 0 0 0-.064.017.162.162 0 0 0-.041.036.06.06 0 0 0-.01.019v.006a.057.057 0 0 0 0 .008.07.07 0 0 0 .004.017l.022.06a.066.066 0 0 1-.038.096.881.881 0 0 1-.203.055c-.04.005-.075-.01-.065-.057a1.1 1.1 0 0 1 .07-.237.094.094 0 0 1 .057-.06.79.79 0 0 0 .179-.14.266.266 0 0 1 .169-.073.512.512 0 0 0 .262-.1 1.73 1.73 0 0 0 .225-.186.37.37 0 0 0-.006-.46l-.02-.035c-.019-.03-.03-.073-.046-.104a.24.24 0 0 1-.039-.104c0-.068.027-.133.031-.201a.024.024 0 0 0-.016-.025.488.488 0 0 0-.137-.03 2.677 2.677 0 0 1-.56.006 1.423 1.423 0 0 1-.39-.18c-.053-.033-.085-.07-.139-.101-.014-.008-.015-.005-.028.006a.672.672 0 0 1-.459.125h-.002a1.766 1.766 0 0 1-.294-.077c-.073-.027-.19-.074-.26-.015-.029.025-.022.06-.022.093a1.244 1.244 0 0 1-.01.305.038.038 0 0 0 .003.032.044.044 0 0 0 .006.006.136.136 0 0 0 .036.02l.01.004c.028.01.033.023.05.058a.196.196 0 0 1 .016.062.159.159 0 0 1-.003.062.544.544 0 0 1-.009.039.207.207 0 0 0 .008.135.115.115 0 0 0 .042.053.073.073 0 0 0 .01.004.063.063 0 0 0 .01.003.068.068 0 0 0 .01 0h.01a.074.074 0 0 0 .02-.008l.004-.002a.05.05 0 0 1 .035-.012.046.046 0 0 1 .01.003.08.08 0 0 1 .063.074.484.484 0 0 1-.046.221.058.058 0 0 1-.077.03l-.018-.007a.445.445 0 0 1-.14-.117.19.19 0 0 1-.049-.112.12.12 0 0 0-.028-.082.09.09 0 0 0-.032-.016.144.144 0 0 1-.07-.046.268.268 0 0 1-.052-.219 1.5 1.5 0 0 0-.046-.64.149.149 0 0 1 .002-.108l.016-.043a.148.148 0 0 1 .007-.016.06.06 0 0 1 .042-.032.167.167 0 0 1 .029-.003 1.516 1.516 0 0 0 .45-.07.152.152 0 0 1 .062-.01.89.89 0 0 0 .073.002c.03 0 .06-.027.024-.05a.847.847 0 0 1-.084-.087.046.046 0 0 0-.052-.022.072.072 0 0 0-.01.005l-.009.005a.098.098 0 0 1-.152-.029.824.824 0 0 1-.087-.202.555.555 0 0 0-.109-.238.235.235 0 0 0-.19-.063.216.216 0 0 0-.13.098l-.063.088a.144.144 0 0 0-.031.067.107.107 0 0 0 0 .016.14.14 0 0 0 .008.032.133.133 0 0 1-.039.154l-.094.075a.087.087 0 0 0-.03.06.527.527 0 0 1-.012.06.13.13 0 0 0-.003.045.088.088 0 0 0 .002.012.081.081 0 0 0 .031.04.156.156 0 0 1 .013.012.074.074 0 0 1 .012.017.06.06 0 0 1-.012.07.219.219 0 0 1-.024.021.753.753 0 0 1-.19.108.098.098 0 0 1-.026.006c-.038.003-.05-.026-.052-.06-.003-.044-.003-.089-.003-.134a.207.207 0 0 1 .057-.137.36.36 0 0 0 .072-.225.197.197 0 0 1 .04-.13.305.305 0 0 0 .057-.09.257.257 0 0 1 .039-.066 3.861 3.861 0 0 0 .281-.384c.054-.086.155-.192.237-.073a.357.357 0 0 0 .078.084 2.395 2.395 0 0 0 .259.164c.094.053.109-.042.125-.121v-.003a.331.331 0 0 1 .038-.092 1.26 1.26 0 0 1 .202-.247c.043-.038.105-.076.15-.113.018-.016.023-.018.03-.04.009-.022.024-.05.034-.078.01-.027.015-.055.024-.076a.344.344 0 0 0 .044-.098v-.003a.023.023 0 0 0 0-.005v-.007l-.003-.007a.05.05 0 0 0-.021-.024.18.18 0 0 0-.102-.026h-.003a.384.384 0 0 0-.148.031.106.106 0 0 0-.054.054.226.226 0 0 1-.042.063.098.098 0 0 1-.13.006c-.024-.016-.014-.043 0-.063a.414.414 0 0 0 .035-.05.042.042 0 0 0 .005-.025v-.004l-.002-.005a.031.031 0 0 0-.005-.006.046.046 0 0 0-.045-.007.98.98 0 0 0-.083.027.064.064 0 0 1-.094-.047.174.174 0 0 1-.003-.055.055.055 0 0 1 .04-.05c.02-.006.05-.017.046-.042a.079.079 0 0 1 0-.023.052.052 0 0 1 .012-.024.14.14 0 0 1 .03-.025 3.869 3.869 0 0 0 .32-.234.05.05 0 0 1 .064-.01l.01.006a.223.223 0 0 0 .151.02.046.046 0 0 0 .041-.03.025.025 0 0 0 0-.005v-.005l-.002-.006-.003-.004a.071.071 0 0 0-.035-.021l-.058-.021a.269.269 0 0 1-.052-.025.053.053 0 0 1-.025-.059c.023-.113.147-.114.241-.105h.004a.505.505 0 0 0 .14-.022c.06-.021.106-.067.163-.094.057-.027.117-.057.176-.08.018-.006.033-.002.049-.009a.091.091 0 0 0 .035-.025.965.965 0 0 1 .142-.163.822.822 0 0 1 .236-.092.107.107 0 0 1 .03-.006zm-.425.557a.219.219 0 0 0-.105.026c-.009.005-.015.016-.008.024.018.021.049.03.07.05a.16.16 0 0 1 .035.046c.009.019.024.04.033.06a1.296 1.296 0 0 1 .045.123 1.227 1.227 0 0 1 .05.209c.01.057.007.117.01.175v.081c-.001.023-.001.047-.003.07a1.143 1.143 0 0 0-.004.098v.08c.002.07.013.12.044.12a.18.18 0 0 0 .084-.019.175.175 0 0 0 .085-.148 2.026 2.026 0 0 0-.003-.576.51.51 0 0 0-.188-.362.219.219 0 0 0-.144-.057zm3.96.161h5.177c-.017.825-.034 1.6-.05 2.263h-5.13l.004-1.862zm-.006 2.544h5.123a9.697 9.697 0 0 1-.545 2.911 14.495 14.495 0 0 1-1.56 3.118 12.45 12.45 0 0 1-2.415 2.669 10.809 10.809 0 0 1-1.147.848 14.592 14.592 0 0 1-1.96.999c-.224.096-.418.186-.596.247-.193.065-.358.125-.474.156v-.115l.003-7.295a3.552 3.552 0 0 0 .316-.023c.005.015.016.057.031.1a.333.333 0 0 0 .219.166.317.317 0 0 0 .306-.107.373.373 0 0 0 .388.067.235.235 0 0 0 .175-.227.43.43 0 0 0-.033-.208l-.036-.066a3.925 3.925 0 0 0 .744-.41l.02-.006c.373-.094 1.872-.631 2.791-.643a3.28 3.28 0 0 1 1.627.39 2.792 2.792 0 0 1 .682.56c.006.009.013.028.037.032a.036.036 0 0 0 .034-.022 1.139 1.139 0 0 0 .079-.516c-.02-.282-.3-.486-.383-.57-.003-.003-.01-.021.02-.041a.674.674 0 0 1 .105-.085.983.983 0 0 1 .562-.212c.03.003.02-.04.012-.076-.058-.25-.415-.412-.79-.354a.963.963 0 0 0-.613.417c-.007.011-.042.027-.056.013a2.926 2.926 0 0 0-.369-.107c-.045-.01-.021-.044-.019-.05a1.003 1.003 0 0 1 .304-.337 1.125 1.125 0 0 1 .494-.224c.022 0 .022-.03.016-.04a.55.55 0 0 0-.375-.302.844.844 0 0 0-.78.14 1.397 1.397 0 0 0-.445.673c-.014.02-.018.036-.036.032-.099-.02-.345-.007-.367-.022-.015-.007-.012-.03-.009-.045a.91.91 0 0 1 .222-.38.882.882 0 0 1 .364-.286.055.055 0 0 0 .01-.094.98.98 0 0 0-1.22.263 2.192 2.192 0 0 0-.304.696c-.002.009-.017.036-.036.036l-.508.112-.083.019-.022.023a3.29 3.29 0 0 0 .497-1.65zm-12.45.085h5.19v.09a3.145 3.145 0 0 0 .837 2.098H3.556a9.74 9.74 0 0 1-.342-2.188zm.415 2.443h5.863a2.566 2.566 0 0 0 .112.1 3.897 3.897 0 0 0 2.17.898v1.21h-7.22a13.789 13.789 0 0 1-.8-1.827 10.401 10.401 0 0 1-.125-.38zm10.584.29l-.01.012h-.002l-.002-.002a3.29 3.29 0 0 0 .015-.01zm1.738.185a.911.911 0 0 0-.507.155.934.934 0 0 0-.392.41 2.65 2.65 0 0 0-.172.775.063.063 0 0 1-.038.035 2.897 2.897 0 0 0-.335.087.026.026 0 0 1-.023-.02 1.105 1.105 0 0 1 .15-.727.886.886 0 0 1 .218-.263.037.037 0 0 0-.017-.068.98.98 0 0 0-.648.114.888.888 0 0 0-.452.667 1.589 1.589 0 0 0 .042.594c0 .006.006.027-.016.031-.076.037-.282.145-.355.18-.005.002-.019.005-.022-.006a.58.58 0 0 0-.268-.358.526.526 0 0 0-.446.022.548.548 0 0 0-.216.224.375.375 0 0 0 .127.455c.006.006.017.02 0 .025-.09.049-.092.06-.16.161a.428.428 0 0 0 .052.45.465.465 0 0 0 .7.082c.004-.003.018.005.025.02a.548.548 0 0 0 .143.151.463.463 0 0 0 .455 0 .413.413 0 0 0 .21-.415.378.378 0 0 0-.111-.262c-.013-.016 0-.024.034-.046a5.404 5.404 0 0 1 1.96-.666 3.121 3.121 0 0 1 1.076.022 1.504 1.504 0 0 1 .629.312 2.841 2.841 0 0 1 .406.402.164.164 0 0 0 .117-.025.66.66 0 0 0 .014-.517 1.604 1.604 0 0 0-.384-.59c-.003-.002-.003-.013-.003-.02-.004-.03.015-.045.052-.079a1.211 1.211 0 0 1 .562-.297c.027-.002.038-.022.02-.053a.656.656 0 0 0-.808-.298h-.001a.916.916 0 0 0-.454.416c-.006.011-.022.05-.037.038-.09-.008-.242-.032-.331-.04-.041-.002-.025-.039-.024-.045a.744.744 0 0 1 .194-.316 1.176 1.176 0 0 1 .444-.318.021.021 0 0 0 .016-.031.627.627 0 0 0-.465-.229.81.81 0 0 0-.617.238 1.255 1.255 0 0 0-.337.74c-.009.023-.02.035-.037.035a2 2 0 0 1-.278.025c-.015-.004-.014-.02-.014-.036a.91.91 0 0 1 .101-.406 1.491 1.491 0 0 1 .55-.582c.036-.025.038-.076.026-.082a.911.911 0 0 0-.355-.071zM4.707 17.692h7.069v2.19H6.213a11.237 11.237 0 0 1-.898-1.181 16.446 16.446 0 0 1-.609-1.01zm10.076 1.176a.497.497 0 0 0-.273.069.982.982 0 0 0-.475.56 1.09 1.09 0 0 0 .012.571c.003.007.012.024-.002.03-.078.03-.136.065-.213.096-.004 0-.024.005-.028-.005a.631.631 0 0 1 .088-.736c.017-.015.027-.035-.008-.047a.588.588 0 0 0-.531.193.677.677 0 0 0-.117.659.922.922 0 0 0 .099.261c.003.005.03.021.014.028l-.15.115c-.003.003-.014.008-.019 0a.486.486 0 0 0-.29-.238.341.341 0 0 0-.317.088.361.361 0 0 0 .147.602c.007.003.017.012.005.02a.587.587 0 0 0-.19.212.377.377 0 0 0 .085.406.37.37 0 0 0 .29.089.605.605 0 0 0 .357-.313c.002-.003.021-.017.031-.006a.531.531 0 0 0 .264.2.324.324 0 0 0 .323-.065.35.35 0 0 0 .111-.4.61.61 0 0 0-.201-.216c-.013-.01-.003-.035.023-.055a2.972 2.972 0 0 1 1.402-.62 1.801 1.801 0 0 1 1.025.166 1.547 1.547 0 0 1 .337.267c.013.007.05.02.063.008a.397.397 0 0 0 .035-.548.654.654 0 0 0-.206-.165.043.043 0 0 1-.007-.015.906.906 0 0 1 .301-.393 1.382 1.382 0 0 1 .295-.143c.022-.006.018-.02.007-.047-.128-.293-.635-.304-.874-.15a1.088 1.088 0 0 0-.346.396c-.005.01-.012.04-.025.031l-.213-.064c-.004 0-.004-.024-.002-.028a1.115 1.115 0 0 1 .696-.565c.015-.006.01-.02.007-.028-.11-.268-.661-.245-.93-.074a1.167 1.167 0 0 0-.493.714c-.003.02.006.037-.007.04a1.239 1.239 0 0 1-.23.055.024.024 0 0 1-.022-.023.642.642 0 0 1 .067-.392 2 2 0 0 1 .324-.408.043.043 0 0 0-.003-.063.497.497 0 0 0-.236-.07zm-3.006 1.296v3.417c-.098-.032-.214-.074-.342-.117-.178-.06-.373-.151-.597-.247a14.587 14.587 0 0 1-1.96-1 10.816 10.816 0 0 1-1.147-.847 12.861 12.861 0 0 1-1.266-1.206h5.31z", "Škoda": "M12 0C5.3726 0 0 5.3726 0 12s5.3726 12 12 12 12-5.3726 12-12S18.6274 0 12 0Zm0 22.9636C5.945 22.9636 1.0364 18.055 1.0364 12 1.0364 5.945 5.945 1.0364 12 1.0364S22.9636 5.945 22.9636 12 18.055 22.9636 12 22.9636Zm5.189-7.2325-.269.7263h-.984c.263-.7089 3.5783-8.6177-2.9362-13.9819a9.5254 9.5254 0 0 0-4.0531.4483c.2172.175 2.474 2.0276 3.5373 4.315l-.312.084c-.5861-.6387-2.7156-2.9833-4.7448-3.7379a9.6184 9.6184 0 0 0-2.8448 2.3597c.953.4875 3.4432 1.9748 4.3896 3.1302-.0542.0244-.267.139-.267.139-1.736-1.3195-4.8199-2.0043-4.9775-2.0383a9.5126 9.5126 0 0 0-1.2267 3.6098c4.7759.9613 6.0618 3.1715 6.2818 5.6721H7.878l-1.5545-.6776a.8563.8563 0 0 0-.2524-.0531H3.1767a9.587 9.587 0 0 0 1.9267 2.9155h1.2334c.1063 0 .1993-.0133.2923-.0664l1.2489-.6378h9.042l.269.7264a4.8386 4.8386 0 0 0 2.9466-1.4667 4.839 4.839 0 0 0-2.9467-1.4666zm-4.14-.5786a1.1863 1.1863 0 0 1-.5038-1.2162 1.1862 1.1862 0 0 1 .931-.9309 1.1863 1.1863 0 0 1 1.2161.5038c.3098.4636.2563 1.0924-.1473 1.496-.4032.4032-1.0318.4574-1.496.1473z", "Peugeot": "M12.0001 0c3.499 0 7.1308.2987 10.8171.9349.055 1.4778.1175 3.762.0126 5.7004-.2349 4.3217-1.1861 7.676-2.9943 10.5564-1.8026 2.872-4.5938 5.3416-7.8354 6.8083-3.2416-1.4667-6.0331-3.9362-7.8356-6.8083-1.808-2.8804-2.7594-6.2348-2.9941-10.5564-.1053-1.9383-.0427-4.2226.0124-5.7004C4.8691.2987 8.5011 0 12.0001 0zm0 .4163c-3.4494 0-6.9514.2933-10.4139.8722-.076 2.1923-.076 3.9367-.0005 5.3243.2305 4.248 1.1619 7.5394 2.9309 10.3575 1.7688 2.8179 4.421 5.1457 7.4835 6.5718 3.0622-1.4261 5.7147-3.7539 7.4835-6.5718 1.769-2.8182 2.7001-6.1095 2.9309-10.3575.0755-1.3876.0755-3.132-.0005-5.3243C18.9515.7096 15.4493.4163 12.0001.4163zM11.97 13.0361s.0681.4045.0888.5218c.0116.0665.0141.0843-.0027.1495-.0477.1695-.3633 1.59-.5385 2.6258-.0822.4767-.1533.9498-.1947 1.3546-.0234.23-.0158.2851.0449.4892.172.5767.8082 2.0834.9304 2.3581a.3288.3288 0 0 1 .0257.0951l.0459.3553c-.2038-.3081-1.3115-2.3458-1.7465-3.4742-.0513-.1329-.0612-.1984-.0044-.4428.3025-1.2962 1.1211-3.4992 1.3511-4.0324zm-1.6153-3.1317c.0312.0913.2909.9805.3107 1.1919.016.1174.0133.149-.0284.2614-.2276.606-.9159 2.1129-1.1814 2.6161-.059.1107-.1145.1828-.2256.2958-.2535.2582-.7386.7462-1.039 1.0192-.1091.0993-.1385.1841-.1607.3126-.0358.2063-.0713.5584-.0812.7402-.0086.1599.0173.2347.1064.3931.5294.9451 2.2966 3.1194 2.8001 3.576.0365.0331.0632.0553.1402.1065.074.0494.3154.2061.3154.2061a.085.085 0 0 1 .0239.0257l.0874.1539c-.2256-.1123-.5874-.2928-.7742-.3929a.7527.7527 0 0 1-.1249-.0845c-.5896-.4902-2.3963-2.6064-2.9277-3.49-.1325-.2206-.1461-.292-.1283-.5008.0333-.3887.0849-.8774.1301-1.0916.0274-.1292.0558-.2051.1547-.3192.7533-.8648 2.2059-2.7743 2.6293-3.5908.0471-.0924.0511-.1245.0521-.2117.0027-.253-.078-.7457-.0992-.8702a.2385.2385 0 0 1-.0025-.0591l.0228-.2877zm4.931-.4748c.0812.0377.2137.0801.2732.1502.9366.9784 1.6856 1.9929 1.8356 2.2603.0289.0514.0486.1028.0558.1616.1683 1.4269.0237 2.9385-.3201 4.2535-.0311.1186-.0659.1794-.1799.2651-.7607.5713-2.5689 2.0716-3.176 2.6297a.996.996 0 0 0-.1718.2088c-.153.2511-.3419.6012-.462.825-.1234-.2696-.3924-.9273-.4847-1.1931-.0301-.0867-.0355-.1322-.0037-.2483.1505-.5512.862-2.1538 1.0005-2.4436-.0018.0372.0063.1347-.0079.1693-.0624.1895-.445 1.4526-.5227 2.0003-.0173.1218-.0158.1547 0 .2743.0341.2557.1868.7247.1868.7247.0174-.0414.1887-.3836.309-.4774.7089-.6984 2.1971-1.9725 3.0499-2.6638.0958-.0776.1315-.1295.1528-.2767.1056-.7254.1362-2.0275.0726-2.9751a1.012 1.012 0 0 0-.1708-.5003c-.231-.3417-.5072-.6651-.926-1.0805a.4152.4152 0 0 1-.1157-.2187c-.1222-.6524-.3949-1.8453-.3949-1.8453zm-7.9201 1.5091a.3306.3306 0 0 1 .1794-.0067c.267.0642.8322.2029 1.2594.3123.06.0153.1347.0714.1666.1245l.093.1549a.1822.1822 0 0 1 .0059.1774 21.7947 21.7947 0 0 1-.3055.5651l-.0886.1583c-.1631.2896-.3254.5691-.4176.7161-.0607.0971-.0945.1401-.2026.1784-.4203.148-.9423.3249-1.2525.4255-.0634.0205-.0849.0591-.0726.1295.0222.1282.0938.5636.1212.6906.0101.0469.0476.0843.1172.0709.1834-.0348.6715-.1544.6715-.1544s-.1439.1332-.23.2117a.1456.1456 0 0 1-.0545.0324c-.133.0445-.4578.1356-.559.1579-.079.017-.1293-.0141-.1496-.1035 0 0-.1385-.59-.1885-.7907a1.552 1.552 0 0 0-.0254-.0872c-.0375-.1161-.1276-.3444-.1784-.464a.108.108 0 0 1-.0087-.044c.0015-.1366.0267-.4415.0267-.4415s.2989.2804.4435.3817c.0326.023.0521.0277.0921.0175.1987-.0511.6555-.2024.9062-.2962a.3475.3475 0 0 0 .1463-.1048c.2594-.3135.5846-.8013.7725-1.1692a.2194.2194 0 0 0 .0146-.1631l-.0405-.1334c-.0118-.039-.0531-.083-.0911-.0976a34.0249 34.0249 0 0 0-1.1999-.4329l.0489-.0155zm8.7416-3.7975a.407.407 0 0 1 .2994.0069c.7409.3113 1.9867 1.0437 2.6792 1.5596.0669.0499.0935.0843.1111.1648.1626.7402.2243 1.8845.1219 2.8478-.0074.0692-.0212.1107-.0573.1846-.4388.8981-.9326 1.7434-1.4524 2.3954.0078-.0807.0446-.4617.0471-.6834a.0765.0765 0 0 1 .0304-.0605 9.0576 9.0576 0 0 0 .304-.2468c.0365-.0316.0568-.0553.0758-.086.2117-.3425.5903-1.0595.7428-1.4909a.787.787 0 0 0 .0429-.3281c-.0489-.6011-.1431-1.434-.2836-1.9776a.3337.3337 0 0 0-.1703-.2147c-.1212-.0623-.3588-.1707-.9-.3879a.7631.7631 0 0 1-.2068-.1238c-.3549-.2985-.9097-.7459-1.2549-1.0034a.4301.4301 0 0 0-.3527-.0749 21.4993 21.4993 0 0 0-.7517.1856c-.0612.0166-.0854.018-.1486.0106-.1009-.0117-.3007-.0275-.382-.0336.5871-.2761 1.152-.5142 1.5057-.6437zM8.274 12.0001c-.1836.3024-.403.6236-.5689.8243a.1988.1988 0 0 1-.0834.0588 14.1489 14.1489 0 0 1-.7063.2382l1.3586-1.1213zm-2.4267-.397l-.1083.7484-.3685-.4329c.0671-.1455.2633-.2829.4768-.3155zm-.6866-1.6986l-.133.0838c-.0333.0212-.0424.0304-.0563.0595a2.6968 2.6968 0 0 1-.0856.1616c-.0091.0158-.0336.0403-.0466.0504a16.6112 16.6112 0 0 1-.4773.3533c-.0089.0062-.0202.0035-.0279-.004-.0165-.0166-.0859-.0954-.0982-.1139a.0823.0823 0 0 1-.0151-.0489 2.0329 2.0329 0 0 1 .0062-.1337c.0039-.0509.0185-.0751.0805-.1394.0693-.0719.1449-.1475.2243-.2251.1947-.1641.6863-.5633 1.5642-1.1904a.1927.1927 0 0 0 .0437-.0423c.0921-.1244.354-.4644.4186-.5452a.1928.1928 0 0 1 .0308-.0311 2.4849 2.4849 0 0 1 .2595-.1833c.2445-.1542.7181-.4354.9834-.5898l-.1007.124c-.0056.0055-.0111.0106-.0167.0163a42.2875 42.2875 0 0 0-.5625.4314c-.0286.0227-.04.0425-.0466.0783-.0227.1266-.0605.367-.0716.5001-.0032.039-.02.0583-.0597.0744-.173.0704-.3781.1445-.5439.211-.0356.0141-.0454.0195-.0664.0356-.0166.0128-.2369.2098-.2369.2098s.479-.1181.6547-.1579c.042-.0094.06-.0069.0987.0114.0363.0168.0967.0408.1286.0524.0489.018.0748.0172.1288.0054.1979-.0442.5308-.1233.708-.1695.0921-.024.1424-.0489.2204-.1035.0849-.0591.2999-.2205.2999-.2205s-.004.0285-.0069.0443a.0591.0591 0 0 1-.0161.0318 3.986 3.986 0 0 1-.1581.1777c-.0871.0902-.1392.1223-.2485.168-.5035.21-1.3638.5362-2.0091.7598-.0423.0148-.0606.0269-.0919.059-.0341.0346-.0795.085-.0795.085s.5262.0383.6868.0568c.0521.0059.0893.023.1291.0573.132.1137.5691.5641.6999.7205 0 0-1.2426.2068-1.8184.3499-.0711.0175-.1066.0628-.1227.1198-.0476.1675-.1599.7062-.1599.7062s-.04-.0128-.0958-.045c-.0383-.022-.0577-.0403-.0997-.0847-.1362-.144-.3601-.4198-.4677-.5796-.0316-.0472-.0449-.1072-.0054-.1554.1167-.1438.3512-.4062.4805-.5411.0138-.0146.0313-.04.0499-.0766.0498-.1032.1038-.3175.1282-.4139zm8.0217-2.8166a.1805.1805 0 0 1 .1083.0148l.2564.1228a.0935.0935 0 0 1 .0503.0628c.0348.1468.0775.3412.1061.5065a.2993.2993 0 0 1-.036.1994c-.1061.1846-.324.5166-.446.695-.0271.04-.0304.0885-.022.1361.0553.3059.2858 1.374.2858 1.374l-.1451-.1322a.2102.2102 0 0 1-.0602-.0917c-.1032-.3022-.2962-.9335-.385-1.2406a.1588.1588 0 0 1 .0299-.145c.1513-.1838.3717-.4778.5005-.6641.036-.0524.0479-.1102.0267-.1534a4.6142 4.6142 0 0 0-.1273-.2369.1058.1058 0 0 0-.0597-.0489l-.174-.0558a.1452.1452 0 0 0-.093.0017c-.3791.1376-.8889.336-1.2009.4655-.0457.019-.0644.0205-.1197.0121-.0903-.0133-.3534-.0605-.4825-.0847a.0344.0344 0 0 1-.023-.0511l.153-.2654a.1474.1474 0 0 1 .0955-.0704c.4922-.1123 1.143-.2413 1.7619-.3505zM7.7369 8.3065a.0544.0544 0 0 1 .0548.0326c.0309.072.0225.1523-.0074.2209-.0116.028-.0474.0551-.0767.0616l-.2456.0546a.0227.0227 0 0 1-.0274-.0237l.023-.2886a.04.04 0 0 1 .0365-.0366l.2428-.0208zm2.7941-1.8543a.0366.0366 0 0 1 .0321.0549l-.5987 1.032a.2643.2643 0 0 1-.1552.126l-1.1227.3516a1.6503 1.6503 0 0 1-.3761.0712c-.249.0188-.9886.042-.9886.042l.0162-.0351a.0741.0741 0 0 1 .038-.0368l.35-.1487a.169.169 0 0 0 .0666-.0502l.5405-.6661c.0289-.0356.0666-.0697.1069-.0909.357-.1881.992-.4705 1.4368-.6192a.5085.5085 0 0 1 .1426-.0235l.5116-.0072zm-.6002-1.1984c1.2389-.109 2.9153-.1386 4.5168-.0173a.837.837 0 0 1 .2638.064c.5247.2209 1.4556.7042 2.4906 1.2969a.7764.7764 0 0 1 .1281.0917c.2742.2419.9689.9535.9689.9535l-.2167-.043a.2282.2282 0 0 1-.0844-.0351c-.4383-.2948-1.0782-.6785-1.6145-.949a.5915.5915 0 0 0-.2034-.0598 14.6895 14.6895 0 0 0-.8443-.0618c-.1138-.0047-.1913-.0237-.3026-.0803-.2127-.108-.728-.342-.9847-.44-.1098-.042-.1658-.0519-.2734-.0502-.441.0064-1.4457.0385-1.9588.0704a.2445.2445 0 0 1-.0521-.0025l-.2445-.0383c.6935-.1196 2.4077-.2725 3.1172-.3098l-.2887-.0966a.596.596 0 0 0-.1728-.0299c-.9698-.0218-2.3036-.0178-3.4321.067a.6098.6098 0 0 0-.2021.0504c-.3228.1419-1.11.5692-1.8994 1.0081-.2546.1416-.529.2952-.7731.4326 0 0 .0985-.1268.1175-.1515.0168-.0215.0219-.0255.0447-.0403.1018-.0684.4109-.2678.5343-.3585.2377-.1794.6128-.4956.8364-.6916a.6677.6677 0 0 0 .1288-.1529c.0723-.1171.1513-.2441.1999-.3145.0414-.0611.1123-.1038.2006-.1117zM4.655 2.404c.306-.0316.477.0875.477.3975v.1715c0 .3172-.171.4455-.477.4774a71.2552 71.2552 0 0 0-1.269.144v.4687c-.0886.0109-.1774.0218-.266.0331V2.5814a70.6625 70.6625 0 0 1 1.535-.1774zm14.2032-.0491a71.245 71.245 0 0 1 2.022.2263v.2444a68.7666 68.7666 0 0 0-.8741-.105v1.2707a94.0383 94.0383 0 0 0-.2663-.0299V2.6906a68.3322 68.3322 0 0 0-.8815-.0914v-.2443zM7.6494 2.1558v.2441a71.8527 71.8527 0 0 0-1.6641.1223v.3731a68.5725 68.5725 0 0 1 1.48-.1107v.2444a70.5409 70.5409 0 0 0-1.48.1104v.4094a69.7002 69.7002 0 0 1 1.6641-.1223v.2441a70.9377 70.9377 0 0 0-1.9245.145v-1.515a70.5346 70.5346 0 0 1 1.9245-.1448zm8.6326.4149c0-.3397.1683-.4097.5476-.384.3332.023.6658.0479.9988.0756.3295.0272.5469.1198.5469.4665v.6765c0 .3402-.1878.4015-.5469.3719a72.5525 72.5525 0 0 0-.9988-.0754c-.3628-.0245-.5476-.0946-.5476-.4546v-.6765zm-2.5812-.5284c.6426.0153 1.285.0395 1.9274.0726v.2441a70.7366 70.7366 0 0 0-1.6666-.0657v.3728c.4943.0139.9884.0327 1.4823.0567v.2444a70.4407 70.4407 0 0 0-1.4822-.0566v.4092a69.1564 69.1564 0 0 1 1.6666.066v.2441a71.29 71.29 0 0 0-1.9274-.0726v-1.515zm-3.344-.0013v1.0958c0 .3467-.1819.4228-.5484.4341a68.0289 68.0289 0 0 0-.9573.0361c-.3401.0153-.5479-.0494-.5479-.3926V2.1186l.2606-.0133v1.142c0 .0694.0595.126.1385.1223a70.1195 70.1195 0 0 1 1.2547-.0475c.0795-.0022.1323-.063.1323-.1324v-1.142c.089-.0025.1781-.0047.2675-.0067zm6.3245.3802c-.0792-.0054-.1387.0502-.1387.1295v.7491c0 .0694.0595.1423.1387.1478.4321.0287.8638.0613 1.2954.0978.0691.0059.1382-.0576.1382-.1268v-.7493c0-.0791-.0691-.1445-.1382-.1505a70.1864 70.1864 0 0 0-1.2954-.0976zm-5.1721-.3976c.479-.0035.958-.0017 1.4368.0047v.2441a72.1473 72.1473 0 0 0-1.536-.004c-.0693.0007-.1387.0608-.1387.1302v.759c0 .0694.0693.1381.1387.1374.4593-.004.9183-.0032 1.3776.002v-.4094a66.592 66.592 0 0 0-.7994-.0042v-.2443c.3534 0 .7068.0027 1.0602.0079v.8976a71.1228 71.1228 0 0 0-1.4896-.0064c-.3635.0025-.5484-.0603-.5484-.4136v-.6602c0-.3299.1651-.4383.4988-.4408zm-6.7546.6162l-.0206.0004a70.2289 70.2289 0 0 0-1.348.1522V3.35a71.0344 71.0344 0 0 1 1.348-.152c.0689-.0074.138-.0704.138-.1364v-.3068c0-.0694-.0691-.1218-.138-.1146l.0206-.0004z", "Citroën": "M12 0C6.684 0 2.292 5.38 2.292 12S6.652 24 12 24c5.347 0 9.708-5.38 9.708-12S17.316 0 12 0zM4.106 16.233c-.19-.604-.35-1.241-.414-1.878L12 8.18l8.371 6.175a12.334 12.334 0 0 1-.413 1.878v.032h-.032L12 10.345zm.923 2.101-.032-.032L12 13.114l7.003 5.188v.032c-1.655 2.897-4.202 4.616-6.987 4.616s-5.363-1.751-6.987-4.616zM12 5.347l-8.53 6.335v-.032c.063-2.674.954-5.284 2.61-7.385C7.67 2.324 9.772 1.21 12 1.21c2.228 0 4.36 1.114 5.92 3.055 1.56 1.942 2.515 4.616 2.61 7.417v.032l-.031-.032z", "Nissan": "M20.576 14.955l-.01.028c-1.247 3.643-4.685 6.086-8.561 6.086-3.876 0-7.32-2.448-8.562-6.09l-.01-.029H.71v.329l1.133.133c.7.08.847.39 1.038.78l.048.096c1.638 3.495 5.204 5.752 9.08 5.752 3.877 0 7.443-2.257 9.081-5.747l.048-.095c.19-.39.338-.7 1.038-.781l1.134-.134v-.328zM3.443 9.012c1.247-3.643 4.686-6.09 8.562-6.09 3.876 0 7.319 2.447 8.562 6.09l.01.028h2.728v-.328l-1.134-.133c-.7-.081-.847-.39-1.038-.781l-.047-.096C19.448 4.217 15.88 1.96 12.005 1.96c-3.881 0-7.443 2.257-9.081 5.752l-.048.095c-.19.39-.338.7-1.038.781l-1.133.133v.329h2.724zm13.862 1.586l-1.743 2.795h.752l.31-.5h2.033l.31.5h.747l-1.743-2.795zm1.033 1.766h-1.395l.7-1.124zm2.81-1.066l2.071 2.095H24v-2.795h-.614v2.085l-2.062-2.085h-.795v2.795h.619zM0 13.393h.619v-2.095l2.076 2.095h.781v-2.795h-.619v2.085L.795 10.598H0zm4.843-2.795h.619v2.795h-.62zm4.486 2.204c-.02.005-.096.005-.124.005H6.743v.572h2.5c.019 0 .167 0 .195-.005.51-.048.743-.472.743-.843 0-.381-.243-.79-.705-.833-.09-.01-.166-.01-.2-.01H7.643a.83.83 0 0 1-.181-.014c-.129-.034-.176-.148-.176-.243 0-.086.047-.2.18-.238a.68.68 0 0 1 .172-.014h2.357v-.562H7.6c-.1 0-.176.004-.238.014a.792.792 0 0 0-.695.805c0 .343.214.743.685.81.086.009.205.009.258.009H9.2c.029 0 .1 0 .114.005.181.023.243.157.243.276a.262.262 0 0 1-.228.266zm4.657 0c-.02.005-.096.005-.129.005H11.4v.572h2.5c.019 0 .167 0 .195-.005.51-.048.743-.472.743-.843 0-.381-.243-.79-.705-.833-.09-.01-.166-.01-.2-.01H12.3a.83.83 0 0 1-.181-.014c-.129-.034-.176-.148-.176-.243 0-.086.047-.2.18-.238a.68.68 0 0 1 .172-.014h2.357v-.562h-2.395c-.1 0-.176.004-.238.014a.792.792 0 0 0-.695.805c0 .343.214.743.686.81.085.009.204.009.257.009h1.59c.029 0 .1 0 .114.005.181.023.243.157.243.276a.267.267 0 0 1-.228.266Z", "Toyota": "M12 3.848C5.223 3.848 0 7.298 0 12c0 4.702 5.224 8.152 12 8.152S24 16.702 24 12c0-4.702-5.223-8.152-12-8.152zm7.334 3.839c0 1.08-1.725 1.913-4.488 2.246-.26-2.58-1.005-4.279-1.963-4.913 2.948.184 6.45 1.227 6.45 2.667zM12 16.401c-.96 0-1.746-1.5-1.808-4.389.577.047 1.18.072 1.808.072.628 0 1.23-.025 1.807-.072-.061 2.89-.847 4.389-1.807 4.389zm0-6.308c-.59 0-1.155-.019-1.69-.054.261-1.728.92-3.15 1.69-3.15.77 0 1.428 1.422 1.689 3.15-.535.034-1.099.054-1.689.054zm-.882-5.075c-.956.633-1.706 2.333-1.964 4.915C6.391 9.6 4.665 8.767 4.665 7.687c0-1.44 3.504-2.49 6.453-2.669zM2.037 11.68a5.265 5.265 0 011.048-3.164c.27 1.547 2.522 2.881 5.972 3.37V12c0 3.772.879 6.203 2.087 6.97-5.107-.321-9.107-3.48-9.107-7.29zm10.823 7.29c1.207-.767 2.087-3.198 2.087-6.97v-.115c3.447-.488 5.704-1.826 5.972-3.37a5.26 5.26 0 011.049 3.165c-.004 3.81-4.008 6.969-9.109 7.29z", "Fiat": "M21.175 6.25c.489 1.148.726 2.442.726 3.956 0 .818-.068 1.69-.206 2.666-.286 2.01-1.048 4.11-1.75 5.494-.114.223-.205.371-.388.533-.32.282-.602.352-.706.291-.084-.05-.131-.302-.114-.673.014-.316.089-.55.204-.924a36.261 36.261 0 0 0 1.2-5.416c.385-2.664.37-5.06-.201-6.52a2.224 2.224 0 0 0-.22-.427c-.062-.09-.106-.136-.106-.136-1.181-1.183-4.37-1.776-7.56-1.776-3.19 0-6.378.593-7.558 1.776 0 0-.045.045-.106.136a2.122 2.122 0 0 0-.221.426c-.572 1.46-.586 3.857-.201 6.521.26 1.807.672 3.72 1.227 5.504.096.307.158.516.173.84.016.369-.03.62-.114.67-.104.06-.389-.01-.71-.295-.23-.205-.345-.405-.49-.701-.68-1.385-1.393-3.397-1.667-5.323a18.884 18.884 0 0 1-.206-2.666c0-1.514.238-2.807.726-3.954.367-.86.983-1.58 1.782-2.083a13.892 13.892 0 0 1 6.526-2.122 13.9 13.9 0 0 1 .815-.026h.02c.274 0 .548.01.818.026 2.282.138 4.539.873 6.525 2.122a4.583 4.583 0 0 1 1.782 2.082zm-4.763 14.526c-.088.019-.361.083-.632.157-.243.067-.483.12-.597.143a16.51 16.51 0 0 1-3.115.285h-.028c-1.117 0-2.177-.103-3.114-.285a9.23 9.23 0 0 1-.56-.133 14.987 14.987 0 0 0-.604-.148c-.418-.095-.796-.163-.817-.083-.025.093.162.288.401.472.056.042.195.14.357.22.15.073.32.128.386.15 1.098.355 2.346.502 3.941.502h.022c1.563 0 2.794-.142 3.877-.483.371-.117.59-.211.853-.42.22-.174.385-.353.361-.44-.02-.075-.348-.021-.731.063zm-2.508-10.313c-.145-.81-.32-1.432-.518-1.85l-.002-.004h-.021l-.682-.006h-.01l-.027 2.998h1.426l-.001-.01c0-.005-.056-.522-.165-1.128zm5.76 1.687c-.322 2.228-.88 4.623-1.66 6.701-.13.35-.248.48-.53.7a6.23 6.23 0 0 1-2.431 1.028c-.897.175-1.908.272-2.974.272h-.029a15.66 15.66 0 0 1-2.973-.272 6.23 6.23 0 0 1-2.433-1.028c-.282-.22-.399-.35-.527-.7-.782-2.078-1.34-4.473-1.661-6.701-.373-2.577-.35-4.847.18-6.202.067-.17.138-.292.19-.369.046-.065.078-.1.078-.1 1.068-1.07 4.06-1.652 7.16-1.652 3.101 0 6.093.582 7.16 1.653 0 0 .032.033.078.1.052.076.124.197.19.368.531 1.355.554 3.625.182 6.202zM8.904 7.565L6.222 7.55l.267 9.337 1.122.012-.016-4.25h1.014v-1.097H7.595V8.66h1.31V7.564zm1.876-.02l-1.365.003.181 9.35h1.157l.027-9.352zm3.448.014h-2.732l.108 9.334h1.092l.009-4.222h1.418l.002.007c.128.797.138 4.171.138 4.205v.015h1.063l.009-.479c.048-2.42.13-6.469-1.107-8.86zm4.32-.013l-3.344.013v1.077h.998v.01l-.042 8.252h1.132l.275-8.262h.981v-1.09zM23.975 12c0 6.617-5.372 12-11.976 12C5.397 24 .025 18.617.025 12S5.397 0 12 0c6.604 0 11.976 5.383 11.976 12zm-.33-.008C23.64 5.561 18.418.33 11.998.33 5.642.33.46 5.463.358 11.811a1.71 1.71 0 0 1 .684-.78c.655-.388.834-1.385.893-1.981l.012-.062c-.039.395-.07.79-.07 1.218 0 .832.07 1.718.21 2.708.412 2.9 1.813 6.007 2.637 6.958l.046.05.192.202.007.006c2.01 1.647 3.857 2.23 7.061 2.23h.022c3.203 0 5.05-.583 7.06-2.23l.009-.006.185-.197.052-.056c.826-.954 2.226-4.057 2.638-6.957.14-.99.209-1.876.209-2.708 0-.454-.021-.89-.064-1.309l.006.006c.06.597.379 2.141.995 2.586.21.152.375.317.503.503z", "Opel": "M12.291 4.57a7.46 7.46 0 0 0-7.338 5.006h.568a6.926 6.926 0 0 1 6.483-4.494 6.922 6.922 0 0 1 6.922 6.924c0 .116 0 .234-.01.351l.533.059c0-.134.01-.273.01-.4a7.46 7.46 0 0 0-7.168-7.446zM.869 10.113 0 10.566l13.25 1.44 3.63-1.893H.87zm3.682 1.483v.41a7.46 7.46 0 0 0 14.498 2.441h-.57a6.924 6.924 0 0 1-6.475 4.487 6.928 6.928 0 0 1-6.92-6.928v-.352l-.533-.058zm6.193.414-3.63 1.898h16.011l.873-.453v-.006l-13.254-1.44zm13.254 1.44H24l-.002-.007v.006z", "Lucid": "M12 0 3.694 4.8V24L12 19.2Zm0 19.2v4.502h8.305V14.4Z", "Honda": "M23.902 6.87c-.33-3.218-2.47-3.895-4.354-4.204-.946-.16-2.63-.3-3.716-.34-.946-.06-3.168-.09-3.835-.09-.657 0-2.89.03-3.835.09-1.076.04-2.77.18-3.716.34C2.563 2.985.42 3.66.092 6.87c-.08.877-.1 2.023-.09 3.248.03 2.031.2 3.406.3 4.363.07.657.338 2.62.687 3.636.478 1.395.916 1.803 1.424 2.222.937.757 2.471.996 2.79 1.056 1.733.31 5.24.368 6.784.368 1.544 0 5.05-.05 6.784-.368.329-.06 1.863-.29 2.79-1.056.508-.419.946-.827 1.424-2.222.35-1.016.628-2.979.698-3.636.1-.957.279-2.332.299-4.363.04-1.225.01-2.371-.08-3.248m-1.176 5.4c-.19 2.57-.418 4.104-.747 5.22-.29.976-.637 1.623-1.165 2.092-.867.787-2.063.956-2.76 1.056-1.514.23-4.055.3-6.057.3-2.002 0-4.543-.08-6.057-.3-.697-.1-1.893-.269-2.76-1.056-.518-.469-.876-1.126-1.155-2.093-.329-1.105-.558-2.65-.747-5.22-.11-1.543-.09-4.054.08-5.4.258-2.011 1.255-3.018 3.387-3.396.996-.18 2.34-.31 3.606-.37 1.016-.07 2.7-.1 3.636-.09.936-.01 2.62.03 3.636.09 1.275.06 2.61.19 3.606.37 2.142.378 3.139 1.395 3.388 3.397.199 1.345.229 3.856.11 5.4m-5.202-8.39c-.548 2.462-.767 3.588-1.216 5.37-.428 1.715-.767 3.298-1.335 4.065-.587.777-1.365.947-1.893 1.006-.279.03-.478.04-1.066.05-.596 0-.796-.02-1.075-.05-.528-.06-1.315-.229-1.892-1.006-.578-.767-.907-2.35-1.335-4.064-.47-1.773-.678-2.91-1.236-5.37 0 0-.548.02-.797.04-.329.02-.588.05-.867.09.343 5.372.692 11.079 1.126 16.13a21.983 21.983 0 002.39.169c.33-1.266.748-3.02 1.207-3.767.378-.608.966-.677 1.295-.717.518-.07.956-.08 1.165-.08.2-.01.637 0 1.165.08.33.05.917.11 1.295.717.47.747.877 2.5 1.206 3.766 0 0 .358-.01 1.165-.05.41-.018.82-.058 1.226-.12.458-5.39.785-10.728 1.126-16.128-.28-.04-.538-.07-.867-.09-.23-.02-.787-.04-.787-.04z", "Mazda": "M11.999 12.876c-.036 0-.105-.046-.222-.26a7.531 7.531 0 00-1.975-2.353A8.255 8.255 0 007.7 9.065a17.945 17.945 0 00-.345-.136c-1.012-.4-2.061-.813-3.035-1.377A8.982 8.982 0 014 7.362c.194-.34.42-.665.67-.962a6.055 6.055 0 011.253-1.131 7.126 7.126 0 011.618-.806c1.218-.434 2.677-.647 4.458-.649 1.783.002 3.241.215 4.459.65a7.097 7.097 0 011.619.805c.471.319.892.699 1.253 1.13.25.298.475.623.67.963-.103.064-.212.129-.32.192-.976.564-2.023.977-3.037 1.376l-.345.136a8.26 8.26 0 00-2.1 1.198 7.519 7.519 0 00-1.975 2.354c-.117.213-.187.259-.224.259m0 7.072c-1.544-.002-2.798-.129-3.83-.387-1.013-.252-1.855-.64-2.576-1.188a5.792 5.792 0 01-1.392-1.537 7.607 7.607 0 01-.81-1.768 10.298 10.298 0 01-.467-2.983c0-.674.047-1.313.135-1.901 1.106.596 2.153.895 3.08 1.16l.215.06c1.29.371 2.314.857 3.135 1.488.475.368.89.793 1.23 1.264.369.508.663 1.088.877 1.725.096.289.2.468.403.468.207 0 .308-.18.405-.468a6.124 6.124 0 012.107-2.988c.82-.632 1.845-1.118 3.135-1.489l.216-.06c.926-.265 1.973-.564 3.078-1.16.09.589.136 1.227.136 1.9 0 .458-.046 1.664-.465 2.984a7.626 7.626 0 01-.809 1.768 5.789 5.789 0 01-1.396 1.537c-.723.548-1.565.936-2.574 1.188-1.035.258-2.288.385-3.833.387m9.692-14.556c-1.909-2.05-4.99-2.99-9.692-2.995-4.7.005-7.781.944-9.69 2.994C.89 6.913 0 9.018 0 11.874c0 1.579.39 5.6 3.564 7.676 1.9 1.242 4.354 2.046 8.435 2.052 4.083-.006 6.536-.81 8.437-2.052C23.609 17.474 24 13.452 24 11.874c0-2.848-.897-4.968-2.31-6.483Z", "Subaru": "M12 4.983c3.004 0 6.224.612 8.786 2.239C22.451 8.286 24 9.9 24 12.002c0 2.456-2.097 4.242-4.106 5.287-2.391 1.238-5.216 1.728-7.894 1.728-3.003 0-6.217-.605-8.78-2.238C1.556 15.714 0 14.101 0 12.003 0 9.536 2.092 7.757 4.106 6.71 6.504 5.474 9.323 4.983 12 4.983zm-.025.746c-2.793 0-5.802.523-8.225 1.983-1.524.912-3.03 2.347-3.03 4.253 0 2.239 2.04 3.806 3.864 4.706 2.258 1.102 4.897 1.53 7.391 1.53 2.798 0 5.809-.523 8.232-1.983 1.517-.918 3.029-2.346 3.029-4.253 0-2.243-2.035-3.813-3.864-4.705-2.258-1.104-4.898-1.53-7.397-1.53zm-10.54 4.686l4.597-.784 1.384-3.003L8.794 9.63l4.596.784-4.596.792-1.378 3.01-1.384-3.01zm10.106 2.289l2.028-.356.605-1.359.606 1.359 2.028.356-2.028.35-.606 1.36-.605-1.36zm4.196-3.621l2.028-.35.605-1.365.606 1.364 2.028.35-2.028.357-.606 1.36-.606-1.36zM13.57 15.51l2.02-.35.607-1.365.612 1.365 2.027.35-2.027.357-.612 1.36-.606-1.36zm-6.23.491l2.028-.35.612-1.366.605 1.366 2.028.35-2.028.357-.605 1.359-.612-1.359zm10.196-3.353l2.022-.357.605-1.359.612 1.359 2.028.357-2.028.35-.612 1.357-.606-1.357Z", "Jaguar": "M5.241 6.609a6.93 6.93 0 0 0-.293.01s-1.6.072-2.1.798c0 0-.085.098-.037.203 0 0 .01.03-.01.05 0 0-.27.24-.406.455-.048.078-.102.209 0 .3 0 0 .045.035.063.065.039.064.075.159.123.215.07.084.211.228.41.193.073-.013.09-.04.09-.04.1.099.26.096.26.096-.02-.064-.09-.188-.1-.263a.421.421 0 0 1 .015-.162.701.701 0 0 1 .145-.271c.054-.054.192-.115.303-.038.088.063.194.268.106.56 0 .022-.1.23-.205.26 0 0-.01.004-.03.004-.07 0-.2-.073-.2-.073s0 .018.015.094c.012.043.027.09.04.127 0 0-.025.046-.042.072-.025.045-.046.131.01.17 0 0 .23.157.455.171.154.01.212-.095.212-.095.114-.156.2-.29.32-.399.327-.3.786-.38.786-.38.03-.004.533-.144 1.386.539-.244.02-.534.078-.756.117-.632.113-1.037.71-1.155.952-.307.633.32.851.32.851.01-.006.6-.052.886-.683 0 0 .104-.279.383-.188.182.059 1.79.62 2.152.716 0 0 1.077.28 1.482-.215.649.213 1.257.316 2.85.11.277-.036.495-.027.495-.027.372.027.712.278.815.442.42.671.95 2.003 2.796 1.841l.835-.076c.51-.03.924-.05 1.345.172.183.096.285.131.596.428.425.404.816.842 1.336.603.185-.085.393-.415.393-.415a.598.598 0 0 0-.253-.419c.473.113 1.54.185 1.952-.536.107-.168.118-.318.078-.408-.113-.253-.426-.17-.426-.17-.148.03-.317.2-.568.274-.538.16-.968-.026-.968-.026-.829-.359-3.493-1.884-4.848-2.55 0 0-1.555-.78-3.839-1.684 0 0-4.148-1.823-7.212-1.77zm0 .136c3-.051 7.113 1.739 7.154 1.758v.001c.368.146.716.289 1.043.425l-.475-.188a43.23 43.23 0 0 0-1.828-.645c-1.544-.533-2.22-.627-2.267-.633a5.54 5.54 0 0 0-.256-.038l-.278-.032.154.249c-1.09-.771-2.395-.81-2.459-.812-.263 0-.492.075-.67.16l.089-.165-.216-.01a6.333 6.333 0 0 0-.901.018 5.1 5.1 0 0 1 .908-.088zm-.319.198c.095 0 .197.003.307.008l-.036.067c-.077.146-.385.448-.892.336 0 0 0 .226.555.307 0 0 .497.088 1.341.767 0 0-.403-.802-1.088-1.01 0 0-.086-.018-.044-.072 0 0 .404-.38.967-.38 0 0 1.754.038 2.869 1.204 0 0-.05-.203-.225-.49l-.073-.12s.067.008.25.038c0 0 .67.083 2.243.626 0 0 1.179.388 1.824.643.97.387 3.398 1.327 4.947 2.172.276.15 3.077 1.61 3.077 1.61.775.349 1.312.137 1.312.137.175-.066.492-.31.63-.172.071.071.081.167.047.26-.04.14-.24.328-.483.435-.255.114-.787.144-1.094.094 0 0-.596-.06-1.117-.605-.165-.172-.367-.367-.554-.559a1.038 1.038 0 0 0-.62-.333c-.35-.047-1.205-.07-1.526-.177-.215-.072-.474-.217-.819-.728-.166-.244-.283-.311-.509-.455 0 0 .173.138.271.312.142.252.213.435.29.57.077.135.164.254.295.36.164.131.266.156.443.185.17.028.742.023 1.232.016.483-.008.699.148.857.282.147.124.4.477.554.632.184.184.32.372.684.556.127.064.334.222.323.374-.164.164-.367.207-.855.076.035.034.29.303.727.176a.558.558 0 0 1-.396.15c-.458-.026-.906-.59-1.158-.798-.19-.158-.213-.197-.537-.422-.493-.341-1.598-.245-1.598-.245l-.812.042c-1.58.12-2.244-1.28-2.419-1.572a2.422 2.422 0 0 0-.168-.25c-.08-.108-.512-.668-.949-.852 0 0 .43.37.404.614 0 0-.178-.083-.662-.014-2.081.297-2.79-.224-2.79-.224.097-.417-.194-.845-.194-.845.16.05 1.184.396 2.155.2 0 0-1.581.008-2.69-.877 0 0 .69.865.526 1.431 0 0-.113.603-1.316.36-.129-.025-.28-.068-2.08-.568-.424-.127-.57.075-.647.197 0 .178-.213.386-.318.45-.558-.1-.336-.617-.336-.617-.35.502.017.724.133.74-.07.033-.135.058-.19.078 0 0-.457-.271-.202-.715.355-.62.717-.819 1.38-.88.29-.027.531-.048.715-.022.48.066.782.338 1.502.407-1.528-.45-1.532-1.335-1.537-1.352V8.5c-.085.292-.038.538.037.746-.02-.008-.355-.228-.483-.305-.548-.335-.982-.394-.982-.394-.182-.023-.266-.244-.266-.244-.01-.011-.013-.022-.02-.032-.252-.432-.502-.44-.502-.44a.836.836 0 0 1 .136.372c.01.055.014.157.014.187 0 .462-.54.607-.54.607-.372.473-.353.483-.436.495-.083.012-.265-.08-.265-.08-.014-.008-.018-.029-.016-.042 0-.029.028-.047.028-.047.07-.055.127-.11.127-.11.394-.403.441-.6.393-.861-.1-.524-.474-.463-.474-.463-.182.018-.256.168-.256.168a4.576 4.576 0 0 0-.195.392c-.08.176-.164.215-.207.223a.396.396 0 0 1-.065.003c-.127-.005-.223-.121-.223-.121-.01-.006-.01-.013-.016-.018-.116-.124-.032-.287-.032-.287.156-.363.46-.416.5-.421l.182-.026c.385-.065.567-.466.567-.466a2.99 2.99 0 0 0-.386.014c-.256.045-.343.346-.343.345-.216.05-.21-.136-.172-.193.034-.052.16-.275.991-.467 0 0 .314-.095.978-.092zm-.159.12c-.2 0-.305.112-.305.123 0 .006.027.009.07.01l.07.003a.79.79 0 0 0 .32-.083.422.422 0 0 0 .092-.052l-.245-.002zm.164.363v.004c.03.081.108.11.143.12v-.001c.163.05.309.138.437.241-.39-.218-.613-.261-.628-.264a1.609 1.609 0 0 1-.157-.032.987.987 0 0 0 .208-.068zm-1.364.05s-.05.16-.247.194c0 0-.077.018-.108.019l.021-.06c0-.012.051-.138.165-.15 0 0 .066-.004.169-.004zm-.683.233a.213.213 0 0 0 .056.047c-.135.057-.485.432-.485.432.177-.262.408-.458.41-.46 0-.003.01-.006.01-.009 0-.003.01-.007.01-.01zm.737.315c.038-.005.217-.012.3.27a.433.433 0 0 0-.14-.185.339.339 0 0 0-.254-.055.2.2 0 0 1 .094-.03zm-1.282 7.398v.873c0 .255-.056.426-.18.55-.165.162-.437.228-.84.228H0v.256h1.428c.677 0 1.156-.092 1.405-.347.143-.146.212-.329.212-.63v-.93zm2.688 0L3.37 17.33h.412l.348-.406h2.104l.35.406h.796l-1.656-1.907zm4.086 0c-.483 0-.772.056-1.03.2a.831.831 0 0 0-.432.75c0 .385.175.666.557.82.229.093.532.137.917.137h2.055v-.875h-.707v.62H9.336c-.366 0-.58-.053-.737-.173-.15-.115-.229-.289-.229-.525 0-.229.075-.4.215-.513.158-.128.365-.186.745-.186h1.774v-.255zm5.656 0v.924c0 .24-.03.393-.122.52-.154.217-.397.295-.896.295h-.06c-.476 0-.741-.078-.895-.294-.091-.128-.122-.273-.122-.521v-.923h-.71v.95c0 .246.027.44.15.603.202.264.574.416 1.6.416h.011c1.032 0 1.402-.152 1.604-.416.124-.163.15-.357.15-.603v-.95zm2.677 0l-1.654 1.907h.412l.349-.406h2.103l.35.406h.796l-1.656-1.907zm2.986 0v1.908h.71v-.661h.933l1.064.66H24l-1.117-.673c.266-.009.493-.05.667-.143a.52.52 0 0 0 .267-.472c0-.255-.114-.418-.321-.51-.185-.08-.413-.108-.866-.108zm.71.24h1.399c.266 0 .384.026.465.086.077.058.105.146.105.283v.036c0 .123-.03.223-.12.286-.09.062-.214.075-.441.075h-1.408zM5.18 15.7l.84.977H4.342zm12.419 0l.84.977h-1.68z", "Smart": "M10.85.846A11.138 11.138 0 0 0 0 11.979v.04a11.136 11.136 0 0 0 10.844 11.135h.283a10.983 10.983 0 0 0 4.041-.758.395.395 0 0 0 .256-.369v-5.564a.21.21 0 0 0-.274-.195c-1.202.489-2.215.957-3.96.957a5.222 5.222 0 0 1-5.22-5.22 5.22 5.22 0 0 1 5.22-5.22c1.745 0 2.758.467 3.96.955a.21.21 0 0 0 .274-.193V1.979a.395.395 0 0 0-.256-.37 10.983 10.983 0 0 0-4.037-.763Zm5.863 1.82v18.67a.238.238 0 0 0 .377.19c3.413-2.122 6.91-8.16 6.91-9.52 0-1.36-3.497-7.396-6.91-9.522a.238.238 0 0 0-.377.182Z", "Dacia": "M0 8.646v2.23h8.252v2.248H0v2.23h9.112a.62.62 0 00.489-.201L12 12.819l2.399 2.334a.62.62 0 00.49.201H24v-2.23h-8.252v-2.248H24v-2.23h-9.112a.62.62 0 00-.489.201L12 11.181 9.601 8.847a.62.62 0 00-.49-.201Z", "Cadillac": "M2.787 9.414h2.104l-.398-.719h7.139v.717h.238v-.965H2.135l.652.967zm.202.948h8.879v-.719H2.874l.115.719zm2.255 1.204h-2.06l-.16-.981h8.846v.981h-.239v-.751H5.169l.075.751zm3.299.692h3.326v.515H8.543v-.515zm3.589-3.811h3.357v1.444h-3.357V8.447zm-8.469 5.569c.054.086.155.186.49.281.146.037.305.074.515.122l.08.019H8.31v-.51H3.616c.013.03.028.06.046.088h.001zm4.647-.779H3.459l-.238-1.44H8.31v1.44zm.232 2.021c1.243.253 2.457.488 3.329.63V13.47H8.542V15.258zm12.276-3.692h-5.1v-1.445h5.333l-.233 1.445zm-5.1-2.66v.513l5.485-.002.344-.511h-5.829zM0 7.306l1.616 2.369c.177 1.006.64 3.599.693 3.85l.006.032c.148.706.239 1.139 1.59 1.473 1.825.45 5.997 1.323 8.094 1.664 2.097-.341 6.271-1.215 8.097-1.664 1.35-.334 1.44-.767 1.589-1.473l.006-.032c.053-.253.516-2.844.693-3.85L24 7.306H0zm21.454 2.335-.277 1.717c-.16.994-.267 1.657-.32 1.951l-.007.035-.012.07c-.127.692-.183 1.002-.91 1.205-1.516.373-5.908 1.31-7.927 1.626-2.018-.316-6.41-1.254-7.925-1.626-.727-.203-.783-.513-.91-1.206l-.019-.104c-.053-.288-.156-.93-.31-1.89v-.001L2.55 9.64 1.276 7.75h21.45l-1.272 1.89v.001zm-9.084 3.132h-.238v-.976h8.65l-.16.978h-2.004c.031-.171.09-.659.099-.73H12.37v.728zm-.238.942h8.322l.134-.716h-8.456v.716zm0-3.129h3.358v.516h-3.358v-.516zm0 3.342v1.959c2.115-.36 6.223-1.205 7.718-1.592.338-.087.438-.193.492-.279a.448.448 0 0 0 .045-.088h-8.255zm2.296 1.282-.415.082c-.21.042-.665.125-1.065.199l-.577.106v-1.422h5.88c-.27.33-.812.437-3.823 1.035z", "Chevrolet": "M23.905 9.784H15.92V8.246a.157.157 0 00-.157-.158H8.238a.157.157 0 00-.157.158v1.538H2.358c-.087 0-.193.07-.237.158L.02 14.058c-.045.088-.011.157.077.157H8.08v1.54c0 .086.07.157.157.157h7.525c.087 0 .157-.07.157-.157v-1.54h5.723c.087 0 .193-.07.238-.157l2.1-4.116c.045-.087.011-.158-.076-.158m-2.494.996l-1.244 2.437h-5.232v1.708H9.07v-1.708H2.595L3.84 10.78h5.232V9.073h5.864v1.707z", "Maserati": "M9.678 21.213h4.67v.909h-4.67v-.909zm.87 2.787h2.93v-1.409h-2.93V24zm-.844-5.313c.575.523.881 1.28.83 2.056h2.944a2.575 2.575 0 0 1 .818-2.056H9.704zm-3.052-2.17v.683h10.696v-.683H6.652zm.478 3.087a3.833 3.833 0 0 0 1.74-.917H7.009l.121.917zm9.74 0l.121-.917h-1.86c.49.451 1.089.768 1.739.917zm-8.666-4.556A73.645 73.645 0 0 0 5.913 8.63c.644.102 1.283.237 1.913.405A18.885 18.885 0 0 0 3.51 5.583c1.226 2.378 2.378 5.987 2.965 9.465h1.73zm9.326 0c.587-3.478 1.74-7.087 2.961-9.465a18.877 18.877 0 0 0-4.308 3.452c.63-.169 1.268-.304 1.913-.405a65.966 65.966 0 0 0-2.292 6.418h1.726zM6.087 16.17h11.83v-.679H6.087v.679zm5.135-1.144c.312-.74.569-1.5.77-2.278.203.777.462 1.538.773 2.278h2.052c-1.743-2.87-2.234-6.665-2.343-10-.009-.343.13-.43.46-.283l1.053.474A15.501 15.501 0 0 1 11.991 0 15.494 15.494 0 0 1 10 5.217l1.052-.474c.33-.152.457-.06.457.283-.109 3.313-.6 7.109-2.34 10h2.053zm-5.135 3.191h11.83v-.678H6.087v.678z"};
      var BODY = {"Audi Q4 e-tron": "suv", "Audi Q6 e-tron": "suv", "Audi Q8 e-tron": "suv", "BMW iX": "suv", "BMW iX1": "suv", "BYD Atto 3": "suv", "BYD Tang": "suv", "Cadillac Lyriq": "suv", "Chevrolet Blazer EV": "suv", "Cupra Tavascan": "suv", "Fisker Ocean": "suv", "Genesis Electrified GV70": "suv", "Genesis GV60": "suv", "Honda e:Ny1": "suv", "Hyundai Ioniq 5": "suv", "Hyundai Ioniq 9": "suv", "Hyundai Kona Electric": "suv", "Jaguar I-Pace": "suv", "Kia EV6": "suv", "Kia EV9": "suv", "Kia Niro EV": "suv", "Lexus RZ": "suv", "Lotus Eletre": "suv", "Lucid Gravity": "suv", "MG ZS EV": "suv", "Maserati Grecale": "suv", "Mazda MX-30": "suv", "Mercedes-Benz EQA": "suv", "Mercedes-Benz EQB": "suv", "Mercedes-Benz EQE SUV": "suv", "Mercedes-Benz EQS SUV": "suv", "Nissan Ariya": "suv", "Peugeot e-2008": "suv", "Polestar 3": "suv", "Polestar 4": "suv", "Porsche Macan": "suv", "Rivian R1S": "suv", "Smart #1": "suv", "Subaru Solterra": "suv", "Tesla Model X": "suv", "Tesla Model Y": "suv", "Toyota bZ4X": "suv", "Volkswagen ID.4": "suv", "Volkswagen ID.5": "suv", "Volvo EX30": "suv", "Volvo EX40": "suv", "Volvo EX90": "suv", "XPeng G9": "suv", "Škoda Enyaq iV": "suv", "Škoda Enyaq Coupé iV": "suv", "Ford Mustang Mach-E": "suv", "Audi A6 e-tron": "sedan", "Audi e-tron GT": "sedan", "BMW i4": "sedan", "BMW i5": "sedan", "BMW i7": "sedan", "BYD Han": "sedan", "BYD Seal": "sedan", "Genesis G80": "sedan", "Hyundai Ioniq 6": "sedan", "Lucid Air": "sedan", "Mercedes-Benz EQE": "sedan", "Mercedes-Benz EQS": "sedan", "Polestar 2": "sedan", "Porsche Taycan": "sedan", "Tesla Model 3": "sedan", "Tesla Model S": "sedan", "Volkswagen ID.7": "sedan", "XPeng P7": "sedan", "Citroën ë-C4": "hatchback", "Cupra Born": "hatchback", "Dacia Spring": "hatchback", "Fiat 500e": "hatchback", "MG MG4 Electric": "hatchback", "Nissan Leaf": "hatchback", "Opel Corsa Electric": "hatchback", "Peugeot e-208": "hatchback", "Renault Megane E-Tech": "hatchback", "Renault Zoe": "hatchback", "Volkswagen ID.3": "hatchback", "Ford F-150 Lightning": "pickup", "Tesla Cybertruck": "pickup", "Rivian R1T": "pickup", "GMC Hummer EV": "pickup", "Volkswagen ID.Buzz": "van", "Volvo EM90": "van"};
      var SIL = {"sedan": "M3 22V14.5Q3 13 5 13H23L29 6Q30 5 32.5 5H46Q49 5 51 7L58 13L72 14.5Q77 15.5 77 19V22Q77 24 75 24H5Q3 24 3 22Z", "hatchback": "M6 22V17Q6 15 8 14.5L12 13.5L16 7.5Q17 6 19 6H48Q51 6 53 8L59 13.5L70 15Q74 16 74 19.5V22Q74 24 72 24H8Q6 24 6 22Z", "suv": "M3 22V13Q3 11 5.5 11L10 10.5L14 4Q15 3 17 3H52Q55 3 56.5 5L62 11L72 12.5Q77 13.5 77 17V22Q77 24 75 24H5Q3 24 3 22Z", "break": "M3 22V15Q3 13.5 5 13.5L8 13L11 6Q12 5 14 5H56Q59 5 60.5 7L65 13.5L72 14.5Q77 15.5 77 19V22Q77 24 75 24H5Q3 24 3 22Z", "pickup": "M3 22V17Q3 15 6 14.5L18 13.5L25 6.5Q26.5 5.5 28.5 5.5H42Q44 5.5 45 7.5L48 13.5H74Q77 13.5 77 16V22Q77 24 75 24H5Q3 24 3 22Z", "van": "M3 22V10Q3 6 7 6H60Q63 6 65 9L72 16Q77 17 77 20V22Q77 24 75 24H5Q3 24 3 22Z"};
      function art() {
        var el = $("evCarArt"); if (!el || !sel) return;
        var t = BODY[sel.make + " " + sel.model];
        if (sel.make === "Porsche" && /Cross Turismo|Sport Turismo/.test(sel.variant || "")) t = "break";
        var h = "";
        if (LOGOS[sel.make]) h += '<svg class="ev-logo-s" viewBox="0 0 24 24" aria-hidden="true"><path d="' + LOGOS[sel.make] + '"/></svg>';
        if (t) h += '<svg class="ev-sil" viewBox="0 0 80 28" aria-hidden="true"><path d="' + SIL[t] + '"/><circle cx="20" cy="23" r="5.2" stroke="var(--card)" stroke-width="2"/><circle cx="60" cy="23" r="5.2" stroke="var(--card)" stroke-width="2"/></svg>';
        el.innerHTML = h;
      }
      function render() {
        if (!sel) return;
        art();
        var r = simulate(sel, soc, kw, mins);
        $("evKm").textContent = Math.round(r.km);
        $("evMin").textContent = mins;
        $("evSocVal").textContent = soc + "%";
        syncQuick();
        $("evKwVal").textContent = kw + " kW";
        $("evMinVal").textContent = mins + " min";
        $("evDet").textContent = tt("battTo") + " " + soc + "% → " + Math.round(r.endSoc) + "% · " + tt("power") + " " + Math.round(r.firstKw) + " kW" + (r.firstKw + 0.5 < kw ? " (" + tt("limitedBy") + ")" : "") + " · ≈ " + Math.round(r.kmPerHour) + " km " + tt("perHour");
      }
      function fillVehicles() {
        var s = $("evVehicle"), by = {};
        vehicles.forEach(function (v) { (by[v.make] = by[v.make] || []).push(v); });
        s.innerHTML = "";
        Object.keys(by).sort().forEach(function (m) {
          var g = document.createElement("optgroup"); g.label = m;
          by[m].sort(function (a, b) { return (a.model + a.variant).localeCompare(b.model + b.variant); }).forEach(function (v) {
            var o = document.createElement("option"); o.value = v.id;
            o.textContent = m + " " + v.model + (v.variant ? " " + v.variant : "") + (v.year ? " (" + v.year + ")" : "");
            g.appendChild(o);
          });
          s.appendChild(g);
        });
        var saved = null; try { saved = localStorage.getItem("evVehicle"); } catch (e) {}
        var pick = vehicles.filter(function (v) { return String(v.id) === saved; })[0] || vehicles.filter(function (v) { return /tesla/i.test(v.make) && /model 3/i.test(v.model); })[0] || vehicles[0];
        if (pick) { s.value = pick.id; sel = pick; }
        render();
      }
      $("evVehicle").addEventListener("change", function (e) {
        sel = vehicles.filter(function (v) { return String(v.id) === e.target.value; })[0];
        try { localStorage.setItem("evVehicle", e.target.value); } catch (x) {}
        render();
      });
      $("evSoc").addEventListener("input", function (e) { soc = parseInt(e.target.value, 10); render(); });
      function chips(id, attr, cb) {
        $(id).addEventListener("click", function (e) {
          var b = e.target.closest(".ev-chip"); if (!b) return;
          $(id).querySelectorAll(".ev-chip").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on"); cb(parseInt(b.getAttribute(attr), 10)); render();
        });
      }
      $("evKwR").addEventListener("input", function (e) { kw = parseInt(e.target.value, 10); render(); });
      $("evMinR").addEventListener("input", function (e) { mins = parseInt(e.target.value, 10); render(); });
      function quick(qid, rid, set) {
        $(qid).addEventListener("click", function (e) {
          var b = e.target.closest(".ev-chip"); if (!b) return;
          var v = parseInt(b.getAttribute("data-v"), 10); $(rid).value = v; set(v); render();
        });
      }
      quick("evKwQ", "evKwR", function (v) { kw = v; });
      quick("evMinQ", "evMinR", function (v) { mins = v; });
      function syncQuick() {
        [["evKwQ", kw], ["evMinQ", mins]].forEach(function (p) {
          $(p[0]).querySelectorAll(".ev-chip").forEach(function (c) { c.classList.toggle("on", parseInt(c.getAttribute("data-v"), 10) === p[1]); });
        });
      }

      if (Date.now() >= Date.parse("2027-01-01T00:00:00+01:00")) { $("evPremPrice").textContent = "€14,99"; $("evIntro").style.display = "none"; }
      var th = "light", lg = "nl";
      try { th = localStorage.getItem("theme") || "light"; lg = localStorage.getItem("language") || "nl"; } catch (e) {}
      setTheme(th); window.setLanguage(lg);
      fetch("/api/vehicles", { credentials: "include" }).then(function (r) { return r.json(); }).then(function (d) {
        var all = (d && d.vehicles) || [];
        vehicles = all.filter(function (v) { return !v.is_premium; });
        if (!vehicles.length) vehicles = all;
        if (!vehicles.length) throw new Error("empty");
        fillVehicles();
      }).catch(function () { $("evError").style.display = "block"; });
    })();
    </script>
</body>
</html>
  `)
})
// ============================================
// API ROUTES
// ============================================

// Get all vehicles (always return ALL vehicles, frontend will handle premium restrictions)
app.get('/api/vehicles', optionalAuthMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  
  try {
    // TEASER MARKETING: ALWAYS return ALL vehicles (138 total)
    // Frontend will show locked/crown icons for premium vehicles if user is free tier
    const query = `
      SELECT id, make, model, variant, year, battery_capacity_kwh, usable_capacity_kwh,
             avg_consumption_kwh_per_100km, max_dc_charging_kw, max_ac_charging_kw,
             is_premium, charging_curve_data
      FROM vehicles
      ORDER BY make, model, variant
    `
    
    const { results } = await DB.prepare(query).all()
    
    // Check if user can ACCESS premium vehicles (calculate, not just view)
    const canAccessPremium = user && (user.role === 'premium' || user.role === 'admin')
    
    return c.json({
      success: true,
      vehicles: results,
      total: results.length,
      userTier: canAccessPremium ? 'premium' : 'free',
      canAccessPremium: canAccessPremium
    })
  } catch (error) {
    return c.json({ success: false, error: 'Failed to fetch vehicles' }, 500)
  }
})

// Get vehicle by ID
app.get('/api/vehicles/:id', async (c) => {
  const { DB } = c.env
  const id = c.req.param('id')
  
  try {
    const result = await DB.prepare(`
      SELECT * FROM vehicles WHERE id = ?
    `).bind(id).first()
    
    if (!result) {
      return c.json({ success: false, error: 'Vehicle not found' }, 404)
    }
    
    return c.json({ success: true, vehicle: result })
  } catch (error) {
    return c.json({ success: false, error: 'Failed to fetch vehicle' }, 500)
  }
})

// Submit vehicle suggestion (optional auth - captures user email if logged in)
app.post('/api/vehicle-suggestions', optionalAuthMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  
  try {
    const { brand, model, year, batteryCapacity, additionalInfo } = await c.req.json()
    
    // Validation
    if (!brand || !model) {
      return c.json({ success: false, error: 'Brand and model are required' }, 400)
    }
    
    // Insert suggestion
    const result = await DB.prepare(`
      INSERT INTO vehicle_suggestions 
      (user_id, user_email, vehicle_brand, vehicle_model, vehicle_year, battery_capacity, additional_info, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    `).bind(
      user?.id || null,
      user?.email || null,
      brand.trim(),
      model.trim(),
      year || null,
      batteryCapacity || null,
      additionalInfo || null
    ).run()
    
    return c.json({
      success: true,
      message: 'Vehicle suggestion submitted successfully! We will review it and add it to our database.',
      suggestionId: result.meta.last_row_id
    })
  } catch (error) {
    console.error('Vehicle suggestion error:', error)
    return c.json({ success: false, error: 'Failed to submit suggestion' }, 500)
  }
})

// ===== FAVORITES API ENDPOINTS (PREMIUM ONLY) =====

// Get user's favorite vehicles
app.get('/api/favorites', authMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  
  try {
    // Get favorites with full vehicle details
    const { results } = await DB.prepare(`
      SELECT 
        v.*,
        f.created_at as favorited_at
      FROM favorites f
      JOIN vehicles v ON f.vehicle_id = v.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `).bind(user.userId).all()
    
    return c.json({
      success: true,
      favorites: results,
      count: results.length
    })
  } catch (error) {
    console.error('Get favorites error:', error)
    return c.json({ success: false, error: 'Failed to fetch favorites' }, 500)
  }
})

// Add vehicle to favorites (Premium only)
app.post('/api/favorites/:vehicleId', authMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  const vehicleId = parseInt(c.req.param('vehicleId'))
  
  // Premium gate: Only premium/admin users can save favorites
  if (user.role !== 'premium' && user.role !== 'admin') {
    return c.json({ 
      success: false, 
      error: 'Favorites are a Premium feature',
      requiresPremium: true 
    }, 403)
  }
  
  try {
    // Verify vehicle exists
    const vehicle = await DB.prepare(`
      SELECT id FROM vehicles WHERE id = ?
    `).bind(vehicleId).first()
    
    if (!vehicle) {
      return c.json({ success: false, error: 'Vehicle not found' }, 404)
    }
    
    // Add to favorites (UNIQUE constraint prevents duplicates)
    await DB.prepare(`
      INSERT INTO favorites (user_id, vehicle_id)
      VALUES (?, ?)
    `).bind(user.userId, vehicleId).run()
    
    return c.json({
      success: true,
      message: 'Vehicle added to favorites'
    })
  } catch (error: any) {
    // Handle duplicate (already favorited)
    if (error?.message?.includes('UNIQUE constraint')) {
      return c.json({ 
        success: false, 
        error: 'Vehicle already in favorites' 
      }, 400)
    }
    
    console.error('Add favorite error:', error)
    return c.json({ success: false, error: 'Failed to add favorite' }, 500)
  }
})

// Remove vehicle from favorites
app.delete('/api/favorites/:vehicleId', authMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  const vehicleId = parseInt(c.req.param('vehicleId'))
  
  try {
    const result = await DB.prepare(`
      DELETE FROM favorites 
      WHERE user_id = ? AND vehicle_id = ?
    `).bind(user.userId, vehicleId).run()
    
    if (result.meta.changes === 0) {
      return c.json({ success: false, error: 'Favorite not found' }, 404)
    }
    
    return c.json({
      success: true,
      message: 'Vehicle removed from favorites'
    })
  } catch (error) {
    console.error('Remove favorite error:', error)
    return c.json({ success: false, error: 'Failed to remove favorite' }, 500)
  }
})

// ===== ADMIN API ENDPOINTS =====

// Get all vehicle suggestions (admin only)
app.get('/api/admin/suggestions', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  
  try {
    const { results } = await DB.prepare(`
      SELECT * FROM vehicle_suggestions 
      ORDER BY created_at DESC
    `).all()
    
    return c.json({ success: true, suggestions: results })
  } catch (error) {
    return c.json({ success: false, error: 'Failed to fetch suggestions' }, 500)
  }
})

// Approve vehicle suggestion
app.post('/api/admin/suggestions/:id/approve', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const id = c.req.param('id')
  
  try {
    console.log('[APPROVE SUGGESTION] ID:', id)
    
    // Get the suggestion details
    const suggestion = await DB.prepare(`
      SELECT * FROM vehicle_suggestions WHERE id = ?
    `).bind(id).first()
    
    if (!suggestion) {
      return c.json({ success: false, error: 'Suggestion not found' }, 404)
    }
    
    console.log('[APPROVE SUGGESTION] Suggestion:', suggestion)
    
    // Check if vehicle already exists (avoid duplicates)
    const existingVehicle = await DB.prepare(`
      SELECT id FROM vehicles 
      WHERE make = ? AND model = ? AND year = ?
    `).bind(suggestion.vehicle_brand, suggestion.vehicle_model, suggestion.vehicle_year || 2024).first()
    
    if (existingVehicle) {
      console.log('[APPROVE SUGGESTION] Vehicle already exists:', existingVehicle.id)
      
      // Just update suggestion status
      await DB.prepare(`
        UPDATE vehicle_suggestions SET status = 'added', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(id).run()
      
      return c.json({ 
        success: true, 
        message: 'Suggestion approved (vehicle already in database)',
        vehicle_id: existingVehicle.id
      })
    }
    
    // Insert new vehicle with default values for missing fields
    const insertResult = await DB.prepare(`
      INSERT INTO vehicles (
        make, 
        model, 
        variant,
        year, 
        battery_capacity_kwh, 
        usable_capacity_kwh,
        avg_consumption_kwh_per_100km,
        max_dc_charging_kw,
        max_ac_charging_kw,
        is_premium
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      suggestion.vehicle_brand,
      suggestion.vehicle_model,
      null, // variant - not provided in suggestion
      suggestion.vehicle_year || new Date().getFullYear(),
      suggestion.battery_capacity || 50.0, // default 50 kWh if not provided
      (suggestion.battery_capacity || 50.0) * 0.9, // usable capacity (90% of total)
      18.0, // default consumption - admin can edit later
      100.0, // default DC charging - admin can edit later
      11.0, // default AC charging - admin can edit later
      0 // not premium by default
    ).run()
    
    console.log('[APPROVE SUGGESTION] Vehicle inserted:', insertResult)
    
    // Update suggestion status
    await DB.prepare(`
      UPDATE vehicle_suggestions SET status = 'added', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(id).run()
    
    return c.json({ 
      success: true, 
      message: 'Suggestion approved and vehicle added to database',
      vehicle_id: insertResult.meta.last_row_id,
      note: 'Default values used for missing specs - please update vehicle details if needed'
    })
  } catch (error) {
    console.error('[APPROVE SUGGESTION] Error:', error)
    return c.json({ success: false, error: 'Failed to approve suggestion: ' + (error instanceof Error ? error.message : 'Unknown error') }, 500)
  }
})

// Reject vehicle suggestion
app.post('/api/admin/suggestions/:id/reject', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const id = c.req.param('id')
  
  try {
    console.log('[REJECT SUGGESTION] ID:', id)
    
    const result = await DB.prepare(`
      UPDATE vehicle_suggestions SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(id).run()
    
    console.log('[REJECT SUGGESTION] Result:', result)
    
    return c.json({ success: true, message: 'Suggestion rejected' })
  } catch (error) {
    console.error('[REJECT SUGGESTION] Error:', error)
    return c.json({ success: false, error: 'Failed to reject suggestion: ' + (error instanceof Error ? error.message : 'Unknown error') }, 500)
  }
})

// Get all users (admin only)
app.get('/api/admin/users', authMiddleware, authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  
  try {
    const { results } = await DB.prepare(`
      SELECT id, email, first_name, last_name, role, created_at 
      FROM users 
      ORDER BY created_at DESC
    `).all()
    
    return c.json({ success: true, users: results })
  } catch (error) {
    return c.json({ success: false, error: 'Failed to fetch users' }, 500)
  }
})

// Get user detail (admin only)
app.get('/api/admin/users/:id/detail', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB, MOLLIE_API_KEY } = c.env
  const userId = c.req.param('id')
  
  try {
    // Get user basic info
    const user = await DB.prepare(`
      SELECT id, email, first_name, last_name, role, created_at, updated_at,
             mollie_customer_id, mollie_subscription_id, subscription_status, subscription_end_date
      FROM users WHERE id = ?
    `).bind(userId).first()
    
    if (!user) {
      return c.json({ success: false, error: 'User not found' }, 404)
    }
    
    // Get usage statistics
    const stats = {
      totalCalculations: 0,
      totalComparisons: 0,
      totalFavorites: 0,
      totalSuggestions: 0,
      lastActivity: null
    }
    
    // Count calculations
    const calcCount = await DB.prepare(`
      SELECT COUNT(*) as count FROM calculation_history WHERE user_id = ?
    `).bind(userId).first()
    stats.totalCalculations = calcCount?.count || 0
    
    // Count comparisons
    const compCount = await DB.prepare(`
      SELECT COUNT(*) as count FROM comparisons WHERE user_id = ?
    `).bind(userId).first()
    stats.totalComparisons = compCount?.count || 0
    
    // Count favorites
    const favCount = await DB.prepare(`
      SELECT COUNT(*) as count FROM favorites WHERE user_id = ?
    `).bind(userId).first()
    stats.totalFavorites = favCount?.count || 0
    
    // Count vehicle suggestions
    const suggCount = await DB.prepare(`
      SELECT COUNT(*) as count FROM vehicle_suggestions WHERE user_id = ?
    `).bind(userId).first()
    stats.totalSuggestions = suggCount?.count || 0
    
    // Get last activity (most recent calculation or comparison)
    const lastCalc = await DB.prepare(`
      SELECT created_at FROM calculation_history 
      WHERE user_id = ? 
      ORDER BY created_at DESC LIMIT 1
    `).bind(userId).first()
    
    const lastComp = await DB.prepare(`
      SELECT created_at FROM comparisons 
      WHERE user_id = ? 
      ORDER BY created_at DESC LIMIT 1
    `).bind(userId).first()
    
    if (lastCalc || lastComp) {
      const calcDate = lastCalc?.created_at ? new Date(lastCalc.created_at).getTime() : 0
      const compDate = lastComp?.created_at ? new Date(lastComp.created_at).getTime() : 0
      stats.lastActivity = calcDate > compDate ? lastCalc.created_at : lastComp?.created_at
    }
    
    // Get favorite vehicles (top 5)
    const favoriteVehicles = await DB.prepare(`
      SELECT v.id, v.make, v.model, v.variant, v.year, f.created_at
      FROM favorites f
      JOIN vehicles v ON f.vehicle_id = v.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
      LIMIT 5
    `).bind(userId).all()
    
    // Get vehicle suggestions submitted by user
    const userSuggestions = await DB.prepare(`
      SELECT id, vehicle_brand, vehicle_model, vehicle_year, status, created_at, updated_at
      FROM vehicle_suggestions
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `).bind(userId).all()
    
    // Get payment history from Mollie (if customer exists)
    let paymentHistory = []
    
    if (user.mollie_customer_id && MOLLIE_API_KEY) {
      try {
        const paymentsResponse = await fetch(
          `https://api.mollie.com/v2/customers/${user.mollie_customer_id}/payments?limit=50`,
          {
            headers: {
              'Authorization': `Bearer ${MOLLIE_API_KEY}`,
              'Content-Type': 'application/json'
            }
          }
        )
        
        if (paymentsResponse.ok) {
          const paymentsData = await paymentsResponse.json()
          paymentHistory = paymentsData._embedded?.payments || []
          
          // Format payment history
          paymentHistory = paymentHistory.map((payment: any) => ({
            id: payment.id,
            amount: payment.amount.value,
            currency: payment.amount.currency,
            status: payment.status,
            description: payment.description,
            method: payment.method,
            createdAt: payment.createdAt,
            paidAt: payment.paidAt,
            failedAt: payment.failedAt,
            checkoutUrl: payment._links?.checkout?.href
          }))
        }
      } catch (mollieError) {
        console.error('[USER DETAIL] Mollie API error:', mollieError)
        // Don't fail the whole request if Mollie fails
      }
    }
    
    return c.json({ 
      success: true, 
      user,
      stats,
      favoriteVehicles: favoriteVehicles.results || [],
      userSuggestions: userSuggestions.results || [],
      paymentHistory
    })
  } catch (error) {
    console.error('[USER DETAIL] Error:', error)
    return c.json({ success: false, error: 'Failed to fetch user detail' }, 500)
  }
})

// Create new user (admin only)
app.post('/api/admin/users', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  
  try {
    const { email, password, firstName, lastName, role } = await c.req.json()
    
    // Validate required fields
    if (!email || !password || !firstName || !lastName) {
      return c.json({ success: false, error: 'All fields are required' }, 400)
    }
    
    // Validate role
    const userRole = role || 'free'
    if (!['free', 'premium', 'admin'].includes(userRole)) {
      return c.json({ success: false, error: 'Invalid role' }, 400)
    }
    
    // Check if user already exists
    const existingUser = await DB.prepare(`
      SELECT id FROM users WHERE email = ?
    `).bind(email).first()
    
    if (existingUser) {
      return c.json({ success: false, error: 'User with this email already exists' }, 409)
    }
    
    // Hash password
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    
    // Create user
    const result = await DB.prepare(`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES (?, ?, ?, ?, ?)
    `).bind(email, passwordHash, firstName, lastName, userRole).run()
    
    console.log('[CREATE USER] Created new user:', email, 'with role:', userRole)
    
    return c.json({ 
      success: true, 
      message: 'User created successfully',
      userId: result.meta.last_row_id
    })
  } catch (error) {
    console.error('[CREATE USER] Error:', error)
    return c.json({ success: false, error: 'Failed to create user' }, 500)
  }
})

// Change user role (admin only)
app.post('/api/admin/users/:id/role', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const userId = c.req.param('id')
  const { role } = await c.req.json()
  
  if (!['free', 'premium', 'admin'].includes(role)) {
    return c.json({ success: false, error: 'Invalid role' }, 400)
  }
  
  try {
    await DB.prepare(`
      UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(role, userId).run()
    
    console.log('[USER ROLE] Changed user', userId, 'to role', role)
    
    return c.json({ success: true, message: 'User role updated' })
  } catch (error) {
    console.error('[USER ROLE] Error:', error)
    return c.json({ success: false, error: 'Failed to update user role' }, 500)
  }
})

// Delete user (admin only)
app.delete('/api/admin/users/:id', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const userId = c.req.param('id')
  
  try {
    // Check if user is admin
    const user = await DB.prepare('SELECT role FROM users WHERE id = ?').bind(userId).first()
    
    if (!user) {
      return c.json({ success: false, error: 'User not found' }, 404)
    }
    
    if (user.role === 'admin') {
      return c.json({ success: false, error: 'Cannot delete admin users' }, 403)
    }
    
    // Delete user
    await DB.prepare('DELETE FROM users WHERE id = ?').bind(userId).run()
    
    console.log('[USER DELETE] Deleted user', userId)
    
    return c.json({ success: true, message: 'User deleted successfully' })
  } catch (error) {
    console.error('[USER DELETE] Error:', error)
    return c.json({ success: false, error: 'Failed to delete user' }, 500)
  }
})

// Update vehicle (admin only)
app.put('/api/admin/vehicles/:id', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const id = c.req.param('id')
  
  try {
    const body = await c.req.json()
    
    console.log('[UPDATE VEHICLE] ID:', id, 'Data:', body)
    
    // Validate required fields
    if (!body.make || !body.model || !body.year || !body.battery_capacity_kwh || 
        !body.usable_capacity_kwh || !body.avg_consumption_kwh_per_100km || 
        !body.max_dc_charging_kw || !body.max_ac_charging_kw) {
      return c.json({ success: false, error: 'Missing required fields' }, 400)
    }
    
    const result = await DB.prepare(`
      UPDATE vehicles SET
        make = ?,
        model = ?,
        variant = ?,
        year = ?,
        battery_capacity_kwh = ?,
        usable_capacity_kwh = ?,
        avg_consumption_kwh_per_100km = ?,
        max_dc_charging_kw = ?,
        max_ac_charging_kw = ?,
        is_premium = ?
      WHERE id = ?
    `).bind(
      body.make,
      body.model,
      body.variant || null,
      body.year,
      body.battery_capacity_kwh,
      body.usable_capacity_kwh,
      body.avg_consumption_kwh_per_100km,
      body.max_dc_charging_kw,
      body.max_ac_charging_kw,
      body.is_premium || 0,
      id
    ).run()
    
    console.log('[UPDATE VEHICLE] Result:', result)
    
    if (result.meta.changes === 0) {
      return c.json({ success: false, error: 'Vehicle not found' }, 404)
    }
    
    return c.json({ success: true, message: 'Vehicle updated successfully' })
  } catch (error) {
    console.error('[UPDATE VEHICLE] Error:', error)
    return c.json({ success: false, error: 'Failed to update vehicle: ' + (error instanceof Error ? error.message : 'Unknown error') }, 500)
  }
})

// Delete vehicle (admin only)
app.delete('/api/admin/vehicles/:id', authMiddleware, requireRole(['admin']), async (c) => {
  const { DB } = c.env
  const id = c.req.param('id')
  
  try {
    await DB.prepare('DELETE FROM vehicles WHERE id = ?').bind(id).run()
    return c.json({ success: true, message: 'Vehicle deleted' })
  } catch (error) {
    return c.json({ success: false, error: 'Failed to delete vehicle' }, 500)
  }
})

// ===== MOLLIE PAYMENT ENDPOINTS =====

// Create Mollie payment (requires authentication)
// One-time Premium price: introductory EUR 7.99 until 31 Dec 2026 (Brussels), EUR 14.99 from 1 Jan 2027
const PRICE_CHANGE_AT = Date.parse('2027-01-01T00:00:00+01:00')
function premiumPrice(): string {
  return Date.now() < PRICE_CHANGE_AT ? '7.99' : '14.99'
}

app.post('/api/mollie/create-payment', authMiddleware, async (c) => {
  const { DB, MOLLIE_API_KEY } = c.env
  const user = c.get('user')
  
  try {
    // Get user data
    const userData = await DB.prepare(`
      SELECT id, email, first_name, last_name, role, mollie_customer_id
      FROM users WHERE id = ?
    `).bind(user.userId).first()
    
    if (!userData) {
      return c.json({ success: false, error: 'User not found' }, 404)
    }
    
    // Check if already premium
    if (userData.role === 'premium') {
      return c.json({ success: false, error: 'Already premium subscriber' }, 400)
    }
    
    // Create or get Mollie customer
    let customerId = userData.mollie_customer_id
    
    if (!customerId) {
      // Create new Mollie customer
      const customerResponse = await fetch('https://api.mollie.com/v2/customers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${MOLLIE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: `${userData.first_name} ${userData.last_name}`,
          email: userData.email,
          metadata: {
            userId: userData.id.toString()
          }
        })
      })
      
      if (!customerResponse.ok) {
        const error = await customerResponse.text()
        console.error('Mollie customer creation failed:', error)
        return c.json({ success: false, error: 'Failed to create customer' }, 500)
      }
      
      const customerData = await customerResponse.json()
      customerId = customerData.id
      
      // Save customer ID to database
      await DB.prepare(`
        UPDATE users SET mollie_customer_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(customerId, userData.id).run()
    }
    
    if (userData.role === 'premium' || userData.role === 'admin') {
      return c.json({ success: false, error: 'Account already has Premium access' }, 400)
    }

    // Create one-time payment (no subscription)
    const paymentResponse = await fetch('https://api.mollie.com/v2/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MOLLIE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: {
          currency: 'EUR',
          value: premiumPrice()
        },
        description: 'EV Charge Calculator - Premium (eenmalige betaling)',
        redirectUrl: `${new URL(c.req.url).origin}/account?payment=success`,
        webhookUrl: `${new URL(c.req.url).origin}/api/mollie/webhook`,
        metadata: {
          userId: userData.id.toString(),
          customerId: customerId,
          type: 'lifetime'
        },
        customerId: customerId
      })
    })
    
    if (!paymentResponse.ok) {
      const error = await paymentResponse.text()
      console.error('Mollie payment creation failed:', error)
      return c.json({ success: false, error: 'Failed to create payment' }, 500)
    }
    
    const paymentData = await paymentResponse.json()
    
    return c.json({ 
      success: true, 
      checkoutUrl: paymentData._links.checkout.href,
      paymentId: paymentData.id
    })
    
  } catch (error) {
    console.error('Create payment error:', error)
    return c.json({ success: false, error: 'Internal server error' }, 500)
  }
})

// Mollie webhook handler
app.post('/api/mollie/webhook', async (c) => {
  const { DB, MOLLIE_API_KEY } = c.env
  
  try {
    // Get payment ID from webhook
    const body = await c.req.json()
    const paymentId = body.id
    
    console.log('[MOLLIE WEBHOOK] Received webhook for payment:', paymentId)
    
    if (!paymentId) {
      console.error('[MOLLIE WEBHOOK] No payment ID in request body')
      return c.json({ success: false, error: 'No payment ID provided' }, 400)
    }
    
    if (!MOLLIE_API_KEY) {
      console.error('[MOLLIE WEBHOOK] MOLLIE_API_KEY not configured!')
      return c.json({ success: false, error: 'Server configuration error' }, 500)
    }
    
    // Fetch payment details from Mollie
    const paymentResponse = await fetch(`https://api.mollie.com/v2/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${MOLLIE_API_KEY}`
      }
    })
    
    if (!paymentResponse.ok) {
      const errorText = await paymentResponse.text()
      console.error('[MOLLIE WEBHOOK] Failed to fetch payment from Mollie:', errorText)
      return c.json({ success: false, error: 'Failed to fetch payment' }, 500)
    }
    
    const payment = await paymentResponse.json()
    const userId = payment.metadata?.userId
    
    console.log('[MOLLIE WEBHOOK] Payment status:', payment.status, 'for user:', userId)
    
    if (!userId) {
      console.error('[MOLLIE WEBHOOK] No userId in payment metadata:', JSON.stringify(payment.metadata))
      return c.json({ success: false, error: 'No user ID in metadata' }, 400)
    }
    
    // Handle payment status
    if (payment.status === 'paid') {
      console.log('[MOLLIE WEBHOOK] Processing paid payment for user:', userId)
      // One-time payment: grant Premium permanently (no subscription, no renewal)
      const paidValue = payment.amount && payment.amount.value
      if (payment.metadata?.type !== 'lifetime' || (paidValue !== '7.99' && paidValue !== '14.99')) {
        console.error('[MOLLIE WEBHOOK] Unexpected payment type/amount, not upgrading:', payment.metadata?.type, paidValue)
        return c.text('OK', 200)
      }
      const updateResult = await DB.prepare(`
        UPDATE users 
        SET role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'premium' END,
            mollie_subscription_id = NULL,
            subscription_status = 'lifetime',
            subscription_end_date = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND (? = 'live' OR role = 'admin')
      `).bind(userId, payment.mode).run()
      if (payment.mode !== 'live') {
        console.error('[MOLLIE WEBHOOK] Non-live payment: Premium only granted to admin accounts')
      }
      const subscriptionId = null
      console.log(`[MOLLIE WEBHOOK] User ${userId} upgraded to premium with subscription ${subscriptionId}. Rows affected: ${updateResult.meta?.changes || 0}`)
    } else if (payment.status === 'failed' || payment.status === 'expired' || payment.status === 'canceled') {
      console.log(`Payment ${paymentId} ${payment.status} for user ${userId}`)
    }
    
    return c.text('OK', 200)
    
  } catch (error) {
    console.error('Webhook error:', error)
    return c.json({ success: false, error: 'Webhook processing failed' }, 500)
  }
})

// Cancel subscription endpoint (requires authentication)
app.post('/api/mollie/cancel-subscription', authMiddleware, async (c) => {
  const { DB, MOLLIE_API_KEY } = c.env
  const user = c.get('user')
  
  try {
    // Get user data with subscription
    const userData = await DB.prepare(`
      SELECT id, mollie_customer_id, mollie_subscription_id, subscription_status
      FROM users WHERE id = ?
    `).bind(user.userId).first()
    
    if (!userData || !userData.mollie_subscription_id) {
      return c.json({ success: false, error: 'No active subscription found' }, 404)
    }
    
    // Cancel subscription in Mollie
    const cancelResponse = await fetch(
      `https://api.mollie.com/v2/customers/${userData.mollie_customer_id}/subscriptions/${userData.mollie_subscription_id}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${MOLLIE_API_KEY}`
        }
      }
    )
    
    if (!cancelResponse.ok) {
      const error = await cancelResponse.text()
      console.error('Failed to cancel Mollie subscription:', error)
      return c.json({ success: false, error: 'Failed to cancel subscription' }, 500)
    }
    
    // Update database - keep premium until end date
    await DB.prepare(`
      UPDATE users 
      SET subscription_status = 'canceled',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(userData.id).run()
    
    return c.json({ 
      success: true, 
      message: 'Subscription canceled. Premium access remains until end of billing period.' 
    })
    
  } catch (error) {
    console.error('Cancel subscription error:', error)
    return c.json({ success: false, error: 'Internal server error' }, 500)
  }
})

// Downgrade admin/premium account to free
app.post('/api/account/downgrade-to-free', authMiddleware, async (c) => {
  const { DB } = c.env
  const user = c.get('user')
  
  try {
    // Update user role to free and clear subscription data
    await DB.prepare(`
      UPDATE users 
      SET role = 'free',
          mollie_customer_id = NULL,
          mollie_subscription_id = NULL,
          subscription_status = NULL,
          subscription_end_date = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(user.userId).run()
    
    console.log('[DOWNGRADE] User', user.userId, 'downgraded to free account')
    
    return c.json({ 
      success: true, 
      message: 'Account downgraded to free successfully' 
    })
  } catch (error) {
    console.error('[DOWNGRADE] Error:', error)
    return c.json({ success: false, error: 'Failed to downgrade account' }, 500)
  }
})

// Calculate charging speed
app.post('/api/calculate', optionalAuthMiddleware, async (c) => {
  const { DB } = c.env
  const { vehicleId, chargerPowerKw, startSoc = 20, endSoc = 80, electricityPrice = 0.30 } = await c.req.json()
  
  try {
    // Free accounts get 3 calculations in total (each successful /api/calculate call counts as one).
    // Premium and admin are unlimited. Anonymous API calls are not allowed.
    const FREE_LIMIT = 3
    const authUser = c.get('user')
    if (!authUser?.userId) {
      return c.json({ success: false, error: 'login_required' }, 401)
    }
    const roleRow = await DB.prepare(`SELECT role FROM users WHERE id = ?`).bind(authUser.userId).first()
    let freeUsed: number | null = null
    if (roleRow?.role === 'free') {
      const usedRow = await DB.prepare(`SELECT COUNT(*) as count FROM calculation_history WHERE user_id = ?`).bind(authUser.userId).first()
      freeUsed = Number(usedRow?.count || 0)
      if (freeUsed >= FREE_LIMIT) {
        return c.json({ success: false, error: 'free_limit_reached', limit: FREE_LIMIT, used: freeUsed }, 403)
      }
    }

    // Get vehicle data
    const vehicle = await DB.prepare(`
      SELECT * FROM vehicles WHERE id = ?
    `).bind(vehicleId).first()
    
    if (!vehicle) {
      return c.json({ success: false, error: 'Vehicle not found' }, 404)
    }
    
    // Calculate charging speed in km/h
    const consumption = vehicle.avg_consumption_kwh_per_100km
    const effectiveChargerPower = Math.min(
      chargerPowerKw,
      vehicle.max_dc_charging_kw || chargerPowerKw
    )
    
    // Use middle SOC for curve calculation if charging curve available
    const middleSoc = (startSoc + endSoc) / 2
    let effectivePower = effectiveChargerPower
    
    if (vehicle.charging_curve_data) {
      try {
        const curveData = JSON.parse(vehicle.charging_curve_data)
        if (curveData.curve && Array.isArray(curveData.curve)) {
          // Find the appropriate power based on middle SOC
          for (let i = 0; i < curveData.curve.length - 1; i++) {
            const current = curveData.curve[i]
            const next = curveData.curve[i + 1]
            if (middleSoc >= current.soc && middleSoc < next.soc) {
              // Linear interpolation
              const socRange = next.soc - current.soc
              const powerRange = next.kw - current.kw
              const socOffset = middleSoc - current.soc
              const interpolatedPower = current.kw + (powerRange * socOffset / socRange)
              effectivePower = Math.min(effectiveChargerPower, interpolatedPower)
              break
            }
          }
        }
      } catch (e) {
        console.error('Error parsing charging curve:', e)
      }
    }
    
    // Calculate km/h: (kW / (kWh/100km)) * 100
    const chargingSpeedKmh = (effectivePower / consumption) * 100
    
    // Calculate time to charge from startSoc to endSoc
    const batteryCapacity = vehicle.usable_capacity_kwh
    const socDelta = (endSoc - startSoc) / 100
    const chargeAmount = batteryCapacity * socDelta
    const chargingTimeHours = chargeAmount / effectivePower
    const chargingTimeMinutes = Math.round(chargingTimeHours * 60)
    
    // Format charging time as "Xh Ym" or "Xm"
    const hours = Math.floor(chargingTimeMinutes / 60)
    const minutes = chargingTimeMinutes % 60
    const chargingTimeFormatted = hours > 0 
      ? `${hours}h ${minutes}m` 
      : `${minutes}m`
    
    // Calculate range added per hour
    const rangePerHour = chargingSpeedKmh
    
    // Cost calculations
    const energyUsed = parseFloat(chargeAmount.toFixed(2))
    const totalCost = (energyUsed * electricityPrice).toFixed(2)
    const costPerHour = (effectivePower * electricityPrice).toFixed(2)
    const costPer100km = (consumption * electricityPrice).toFixed(2)
    
    const result = {
      success: true,
      calculation: {
        vehicleMake: vehicle.make,
        vehicleModel: vehicle.model,
        chargerPowerKw: chargerPowerKw,
        effectivePowerKw: parseFloat(effectivePower.toFixed(1)),
        chargingSpeedKmh: Math.round(chargingSpeedKmh),
        consumption: consumption,
        batteryCapacity: batteryCapacity,
        chargingTime: chargingTimeFormatted,
        chargingTimeMinutes: chargingTimeMinutes,
        rangePerHour: Math.round(rangePerHour),
        startSoc: startSoc,
        endSoc: endSoc,
        energyUsed: energyUsed,
        totalCost: `€${totalCost}`,
        costPerHour: `€${costPerHour}/h`,
        costPer100km: `€${costPer100km}`,
        electricityPrice: electricityPrice
      }
    }
    
    // Track calculation in history (for logged-in users)
    try {
      const user = c.get('user')
      if (user?.userId) {
        await DB.prepare(`
          INSERT INTO calculation_history (user_id, vehicle_id, charger_power_kw, charging_speed_kmh, calculation_data)
          VALUES (?, ?, ?, ?, ?)
        `).bind(
          user.userId,
          vehicleId,
          chargerPowerKw,
          Math.round(chargingSpeedKmh),
          JSON.stringify(result.calculation)
        ).run()
      }
    } catch (trackError) {
      console.error('Failed to track calculation:', trackError)
      // Don't fail the request if tracking fails
    }
    
    if (freeUsed !== null) {
      return c.json({ ...result, usage: { used: freeUsed + 1, limit: FREE_LIMIT } })
    }
    return c.json(result)
  } catch (error) {
    console.error('Calculation error:', error)
    return c.json({ success: false, error: 'Calculation failed' }, 500)
  }
})

// Compare multiple vehicles
app.post('/api/compare', optionalAuthMiddleware, async (c) => {
  const { DB } = c.env
  const { vehicleIds, chargerPowerKw, startSoc = 20, endSoc = 80, electricityPrice = 0.30 } = await c.req.json()
  
  if (!Array.isArray(vehicleIds) || vehicleIds.length < 2) {
    return c.json({ success: false, error: 'At least 2 vehicles required for comparison' }, 400)
  }
  
  try {
    const placeholders = vehicleIds.map(() => '?').join(',')
    const query = `SELECT * FROM vehicles WHERE id IN (${placeholders})`
    
    const { results } = await DB.prepare(query).bind(...vehicleIds).all()
    
    const comparisons = results.map((vehicle: any) => {
      const consumption = vehicle.avg_consumption_kwh_per_100km
      const effectivePower = Math.min(
        chargerPowerKw,
        vehicle.max_dc_charging_kw || chargerPowerKw
      )
      const chargingSpeedKmh = (effectivePower / consumption) * 100
      
      // Calculate charging time based on SOC range
      const batteryCapacity = vehicle.usable_capacity_kwh
      const socDelta = (endSoc - startSoc) / 100
      const chargeAmount = batteryCapacity * socDelta
      const chargingTimeHours = chargeAmount / effectivePower
      const chargingTimeMinutes = Math.round(chargingTimeHours * 60)
      
      // Format charging time
      const hours = Math.floor(chargingTimeMinutes / 60)
      const minutes = chargingTimeMinutes % 60
      const chargingTimeFormatted = hours > 0 
        ? `${hours}h ${minutes}m` 
        : `${minutes}m`
      
      // Calculate range added per hour
      const rangePerHour = chargingSpeedKmh
      
      // Cost calculations
      const energyUsed = parseFloat(chargeAmount.toFixed(2))
      const totalCost = (energyUsed * electricityPrice).toFixed(2)
      const costPer100km = (consumption * electricityPrice).toFixed(2)
      
      return {
        vehicleId: vehicle.id,
        make: vehicle.make,
        model: vehicle.model,
        variant: vehicle.variant,
        chargingSpeedKmh: Math.round(chargingSpeedKmh),
        effectivePowerKw: parseFloat(effectivePower.toFixed(1)),
        consumption: consumption,
        batteryCapacity: batteryCapacity,
        chargingTime: chargingTimeFormatted,
        chargingTimeMinutes: chargingTimeMinutes,
        rangePerHour: Math.round(rangePerHour),
        energyUsed: energyUsed,
        totalCost: `€${totalCost}`,
        costPer100km: `€${costPer100km}`
      }
    })
    
    // Sort by charging speed descending
    comparisons.sort((a, b) => b.chargingSpeedKmh - a.chargingSpeedKmh)
    
    // Track comparison in history (for logged-in users)
    try {
      const user = c.get('user')
      if (user?.userId) {
        await DB.prepare(`
          INSERT INTO comparisons (user_id, vehicle_ids, comparison_data)
          VALUES (?, ?, ?)
        `).bind(
          user.userId,
          JSON.stringify(vehicleIds),
          JSON.stringify(comparisons)
        ).run()
      }
    } catch (trackError) {
      console.error('Failed to track comparison:', trackError)
      // Don't fail the request if tracking fails
    }
    
    return c.json({
      success: true,
      comparisons,
      chargerPowerKw,
      startSoc,
      endSoc,
      electricityPrice
    })
  } catch (error) {
    return c.json({ success: false, error: 'Comparison failed' }, 500)
  }
})

// Get subscription tiers info
app.get('/api/subscription-tiers', (c) => {
  return c.json({
    success: true,
    tiers: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        features: [
          '39 popular EV models',
          'Basic charging calculator',
          'DC & AC charging support',
          'Real-world verbruiksdata'
        ]
      },
      {
        id: 'premium',
        name: 'Premium',
        price: Date.now() < PRICE_CHANGE_AT ? 7.99 : 14.99,
        period: 'one-time',
        note: Date.now() < PRICE_CHANGE_AT ? 'Introductieprijs tot en met 31 december 2026, daarna €14,99' : '',
        features: [
          'Alle Free features',
          '137+ EV modellen (alle merken)',
          'Access to premium vehicles',
          'All brands and variants',
          'New vehicles available first',
          'Priority support'
        ],
        popular: true,
        badge: 'POPULAIRSTE KEUZE'
      }
    ]
  })
})

// ============================================
// MAIN APP ROUTES
// ============================================
// Account settings page
app.get('/account', authMiddleware, async (c) => {
  const user = c.get('user')
  const { DB } = c.env
  
  // Fetch full user data including subscription details
  const userData = await DB.prepare(`
    SELECT id, email, first_name, last_name, role, created_at, 
           mollie_customer_id, mollie_subscription_id, subscription_status, subscription_end_date
    FROM users WHERE id = ?
  `).bind(user.userId).first()
  
  return c.html(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Settings - EV Charge</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
</head>
<body class="bg-gray-50">
    <!-- Navigation -->
    <nav class="bg-white shadow-sm border-b border-gray-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-14">
                <a href="/app" class="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
                    <i class="fas fa-bolt text-2xl text-blue-600"></i>
                    <span class="text-lg font-semibold text-gray-900">EV Charge</span>
                </a>
                <a href="/app" class="text-sm text-gray-600 hover:text-gray-900">
                    <i class="fas fa-arrow-left mr-2"></i>Back to Calculator
                </a>
            </div>
        </div>
    </nav>
    
    <!-- Content -->
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 class="text-3xl font-semibold text-gray-900 mb-8">Account Settings</h1>
        
        <!-- Account Info Card -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 class="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <i class="fas fa-user-circle mr-3 text-blue-600"></i>
                Account Information
            </h2>
            <div class="space-y-3">
                <div class="flex justify-between items-center py-3 border-b border-gray-100">
                    <span class="text-sm text-gray-600">First Name</span>
                    <span class="text-sm font-medium text-gray-900">${userData?.first_name || 'Niet ingesteld'}</span>
                </div>
                <div class="flex justify-between items-center py-3 border-b border-gray-100">
                    <span class="text-sm text-gray-600">Name</span>
                    <span class="text-sm font-medium text-gray-900">${userData?.last_name || 'Niet ingesteld'}</span>
                </div>
                <div class="flex justify-between items-center py-3 border-b border-gray-100">
                    <span class="text-sm text-gray-600">Email</span>
                    <span class="text-sm font-medium text-gray-900">${userData?.email}</span>
                </div>
                <div class="flex justify-between items-center py-3">
                    <span class="text-sm text-gray-600">Account Created</span>
                    <span class="text-sm font-medium text-gray-900">${userData?.created_at ? new Date(userData.created_at).toLocaleDateString('nl-NL', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Onbekend'}</span>
                </div>
            </div>
        </div>
        
        <!-- Subscription Card -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 class="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <i class="fas fa-crown mr-3 text-yellow-600"></i>
                Subscription
            </h2>
            <div class="space-y-4">
                <div class="flex items-center justify-between py-4 px-4 bg-${userData?.role === 'free' ? 'blue' : userData?.role === 'premium' ? 'yellow' : 'purple'}-50 rounded-lg border border-${userData?.role === 'free' ? 'blue' : userData?.role === 'premium' ? 'yellow' : 'purple'}-200">
                    <div>
                        <div class="text-sm font-medium text-gray-900">Huidig Subscription</div>
                        <div class="text-2xl font-semibold text-gray-900 mt-1">
                          ${userData?.role === 'free' ? 'Free' : userData?.role === 'premium' ? 'Premium' : 'Admin'}
                        </div>
                        ${userData?.role === 'premium' && userData?.subscription_end_date ? `
                          <div class="text-xs text-gray-600 mt-1">
                            ${userData?.subscription_status === 'canceled' ? 'Expires on' : 'Renews on'}: ${new Date(userData.subscription_end_date).toLocaleDateString('nl-NL')}
                          </div>
                        ` : ''}
                    </div>
                    ${userData?.role === 'free' ? `
                    <button onclick="window.location.href='/app'" class="px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full font-semibold hover:opacity-90 transition-opacity">
                        <i class="fas fa-arrow-up mr-2"></i>Upgrade
                    </button>
                    ` : userData?.role === 'premium' ? `
                    <div class="text-sm">
                        <i class="fas fa-check-circle text-green-600 mr-2"></i>
                        ${userData?.subscription_status === 'canceled' ? 'Canceled' : 'Active'}
                    </div>
                    ` : ''}
                </div>
                
                ${userData?.role === 'premium' ? `
                <div class="flex flex-col space-y-3 mt-4">
                  <div class="flex justify-between items-center py-2 border-b border-gray-100">
                    <span class="text-sm text-gray-600">Price</span>
                    <span class="text-sm font-medium text-gray-900">${userData?.subscription_status === 'lifetime' ? 'Eenmalig betaald' : '€4.99 / month'}</span>
                  </div>
                  <div class="flex justify-between items-center py-2 border-b border-gray-100">
                    <span class="text-sm text-gray-600">Payment Method</span>
                    <span class="text-sm font-medium text-gray-900">
                      <i class="fab fa-cc-visa mr-1"></i>Via Mollie
                    </span>
                  </div>
                  <div class="flex justify-between items-center py-2">
                    <span class="text-sm text-gray-600">Status</span>
                    <span class="text-sm font-medium ${userData?.subscription_status === 'canceled' ? 'text-orange-600' : 'text-green-600'}">
                      ${userData?.subscription_status === 'lifetime' ? 'Premium - blijvend, geen abonnement' : userData?.subscription_status === 'active' ? 'Active - Auto-renewing' : 'Canceled - Access until end of period'}
                    </span>
                  </div>
                </div>
                
                ${userData?.subscription_status === 'active' && userData?.mollie_subscription_id ? `
                <button onclick="cancelSubscription()" id="cancelSubBtn" class="w-full mt-4 px-4 py-2 bg-white border-2 border-orange-500 text-orange-600 rounded-lg font-semibold hover:bg-orange-50 transition-colors">
                    <i class="fas fa-times-circle mr-2"></i>Subscription Opzeggen
                </button>
                ` : ''}
                ` : userData?.role === 'admin' ? `
                <div class="flex flex-col space-y-3 mt-4">
                  <div class="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <p class="text-sm text-purple-900 font-medium mb-2">
                      <i class="fas fa-shield-alt mr-2"></i>Admin Privileges
                    </p>
                    <p class="text-xs text-purple-700">
                      Je hebt volledige admin access tot alle features, users en vehicles.
                    </p>
                  </div>
                  <button onclick="downgradeToFree()" id="downgradeBtn" class="w-full mt-4 px-4 py-2 bg-white border-2 border-gray-500 text-gray-600 rounded-lg font-semibold hover:bg-gray-50 transition-colors">
                    <i class="fas fa-arrow-down mr-2"></i>Downgrade to Free Account
                  </button>
                </div>
                ` : ''}
                
                <p class="text-sm text-gray-600 mt-4">
                    <i class="fas fa-info-circle mr-2"></i>
                    ${userData?.role === 'free' ? 'Upgrade to Premium voor access tot 137+ vehicles en alle merken.' : userData?.role === 'premium' ? 'Je premium subscription geeft je access tot alle vehicles en features.' : 'Als admin heb je volledige access tot alle functies.'}
                </p>
            </div>
        </div>
        
        <!-- Danger Zone -->
        <div class="bg-white rounded-xl shadow-sm border border-red-200 p-6">
            <h2 class="text-xl font-semibold text-red-600 mb-4 flex items-center">
                <i class="fas fa-exclamation-triangle mr-3"></i>
                Danger Zone
            </h2>
            <div class="space-y-3">
                <button onclick="logout()" class="w-full px-4 py-3 bg-white border-2 border-red-600 text-red-600 rounded-lg font-semibold hover:bg-red-50 transition-colors">
                    <i class="fas fa-sign-out-alt mr-2"></i>Logout
                </button>
            </div>
        </div>
    </div>
    
    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
    <script>
        // Configure axios to send cookies
        axios.defaults.withCredentials = true;
        
        async function logout() {
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            window.location.href = '/';
        }
        
        async function downgradeToFree() {
            if (!confirm('Are you sure you want to give up your admin rights and downgrade to a free account? You will need to log in again.')) {
                return;
            }
            
            const btn = document.getElementById('downgradeBtn');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Downgraden...';
            
            try {
                const response = await axios.post('/api/account/downgrade-to-free');
                
                if (response.data.success) {
                    alert('Account succesvol gedowngrade naar Free. Je wordt uitgelogd.');
                    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
                    window.location.href = '/';
                } else {
                    alert('Er ging iets mis: ' + (response.data.error || 'Onbekende fout'));
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-arrow-down mr-2"></i>Downgrade to Free Account';
                }
            } catch (error) {
                console.error('Downgrade error:', error);
                alert('Er ging iets mis bij het downgraden van je account');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-arrow-down mr-2"></i>Downgrade to Free Account';
            }
        }
        
        async function cancelSubscription() {
            if (!confirm('Weet je zeker dat je je Premium subscription wilt opzeggen? Je behoudt access tot het einde van de huidige periode.')) {
                return;
            }
            
            const btn = document.getElementById('cancelSubBtn');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Opzeggen...';
            
            try {
                const response = await axios.post('/api/mollie/cancel-subscription');
                
                if (response.data.success) {
                    alert('Subscription canceled successfully. Je behoudt Premium access tot het einde van de periode.');
                    window.location.reload();
                } else {
                    alert('Er ging iets mis: ' + (response.data.error || 'Onbekende fout'));
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-times-circle mr-2"></i>Subscription Opzeggen';
                }
            } catch (error) {
                console.error('Cancel subscription error:', error);
                alert('Er ging iets mis bij het opzeggen van je subscription');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-times-circle mr-2"></i>Subscription Opzeggen';
            }
        }
    </script>
</body>
</html>
  `)
})

// Token Refresh Page - Simple page to refresh JWT token with latest DB role
app.get('/refresh-token', (c) => {
  return c.html(`
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Token Refresh</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
</head>
<body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div class="text-center mb-6">
            <i class="fas fa-sync-alt text-6xl text-blue-600 mb-4 animate-pulse"></i>
            <h1 class="text-3xl font-bold text-gray-900 mb-2">Admin Token Refresh</h1>
            <p class="text-gray-600">Update je JWT token met je nieuwe admin role</p>
        </div>

        <div id="status" class="mb-6 p-4 rounded-lg hidden">
            <div id="statusIcon" class="text-4xl mb-2"></div>
            <div id="statusMessage" class="font-semibold"></div>
            <div id="statusDetails" class="text-sm mt-2"></div>
        </div>

        <button 
            id="refreshBtn" 
            onclick="refreshToken()"
            class="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg transition-all shadow-lg hover:shadow-xl transform hover:scale-105">
            <i class="fas fa-sync-alt mr-2"></i>
            Refresh Token Refresh Token & Get Admin Access Get Admin Access
        </button>

        <div class="mt-6 text-center text-sm text-gray-600">
            <p>⚠️ Je moet ingelogd zijn op deze site</p>
            <p class="mt-2">Na refresh krijg je direct access tot <code>/admin</code></p>
        </div>
    </div>

    <script>
        axios.defaults.withCredentials = true;

        async function refreshToken() {
            const btn = document.getElementById('refreshBtn');
            const status = document.getElementById('status');
            const statusIcon = document.getElementById('statusIcon');
            const statusMessage = document.getElementById('statusMessage');
            const statusDetails = document.getElementById('statusDetails');

            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Token wordt vernieuwd...';

            status.classList.remove('hidden', 'bg-green-50', 'bg-red-50', 'bg-yellow-50');
            status.classList.add('bg-blue-50');
            statusIcon.innerHTML = '<i class="fas fa-spinner fa-spin text-blue-600"></i>';
            statusMessage.textContent = 'Even geduld...';
            statusMessage.className = 'font-semibold text-blue-900';
            statusDetails.textContent = 'Je token wordt vernieuwd met de laatste database role';

            try {
                const response = await axios.post('/api/auth/refresh-token');

                if (response.data.success) {
                    status.classList.remove('bg-blue-50');
                    status.classList.add('bg-green-50');
                    statusIcon.innerHTML = '<i class="fas fa-check-circle text-green-600"></i>';
                    statusMessage.textContent = '✅ Token succesvol vernieuwd!';
                    statusMessage.className = 'font-semibold text-green-900';
                    
                    const user = response.data.user;
                    statusDetails.innerHTML = \`
                        <strong>Name:</strong> \${user.firstName} \${user.lastName}<br>
                        <strong>Email:</strong> \${user.email}<br>
                        <strong>Role:</strong> <span class="font-bold text-green-700">\${user.role}</span><br>
                        <br>
                        <strong>✨ Je hebt nu \${user.role} access!</strong>
                    \`;

                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-shield-alt mr-2"></i>To Admin Dashboard';
                    btn.onclick = () => {
                        window.location.href = '/admin';
                    };

                } else {
                    throw new Error(response.data.error || 'Unknown error');
                }

            } catch (error) {
                console.error('Refresh error:', error);
                
                status.classList.remove('bg-blue-50');
                status.classList.add('bg-red-50');
                statusIcon.innerHTML = '<i class="fas fa-times-circle text-red-600"></i>';
                statusMessage.textContent = '❌ Token refresh mislukt';
                statusMessage.className = 'font-semibold text-red-900';

                if (error.response?.status === 401) {
                    statusDetails.innerHTML = \`
                        <strong>Je bent niet ingelogd</strong><br>
                        Log eerst in op <a href="/" class="text-blue-600 hover:underline">de homepage</a>
                    \`;
                } else {
                    statusDetails.textContent = error.response?.data?.error || error.message || 'Er ging iets mis';
                }

                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-sync-alt mr-2"></i>Probeer Opnieuw';
            }
        }
    </script>
</body>
</html>
  `)
})

// Debug endpoint to check token and role
app.get('/debug-token', authMiddleware, async (c) => {
  const user = c.get('user')
  const { DB } = c.env
  
  // Fetch full user data from DB
  const dbUser = await DB.prepare(
    'SELECT id, email, first_name, last_name, role, created_at, updated_at FROM users WHERE id = ?'
  ).bind(user.userId).first()
  
  return c.json({
    jwtPayload: user,
    databaseUser: dbUser,
    match: user.role === dbUser?.role,
    issue: user.role !== dbUser?.role ? `JWT has '${user.role}' but DB has '${dbUser?.role}'` : 'Everything matches!'
  })
})

// Admin Dashboard
app.get('/admin', adminMiddleware, async (c) => {
  const user = c.get('user')
  const { DB } = c.env
  
  // Fetch stats
  const stats = {
    totalUsers: await DB.prepare('SELECT COUNT(*) as count FROM users').first(),
    premiumUsers: await DB.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').bind('premium').first(),
    pendingSuggestions: await DB.prepare('SELECT COUNT(*) as count FROM vehicle_suggestions WHERE status = ?').bind('pending').first(),
    totalVehicles: await DB.prepare('SELECT COUNT(*) as count FROM vehicles').first()
  }
  
  console.log('[ADMIN DASHBOARD] Stats:', JSON.stringify(stats))
  
  return c.html(`
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Dashboard - EV Charge</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
</head>
<body class="bg-gray-50">
    <!-- Navigation -->
    <nav class="bg-white shadow-sm border-b border-gray-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-14">
                <a href="/" class="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
                    <i class="fas fa-bolt text-2xl text-blue-600"></i>
                    <span class="text-lg font-semibold text-gray-900">EV Charge</span>
                    <span class="px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">ADMIN</span>
                </a>
                <div class="flex items-center space-x-4">
                    <a href="/app" class="text-sm text-gray-600 hover:text-gray-900">
                        <i class="fas fa-calculator mr-2"></i>Calculator
                    </a>
                    <button onclick="logout()" class="text-sm text-red-600 hover:text-red-700">
                        <i class="fas fa-sign-out-alt mr-2"></i>Logout
                    </button>
                </div>
            </div>
        </div>
    </nav>
    
    <!-- Content -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 class="text-3xl font-semibold text-gray-900 mb-8">Admin Dashboard</h1>
        
        <!-- Stats Cards - KLIKBAAR -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div onclick="switchTab('users')" class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm text-gray-600 mb-1">Total Users</p>
                        <p class="text-3xl font-semibold text-gray-900">${stats.totalUsers?.count || 0}</p>
                    </div>
                    <i class="fas fa-users text-3xl text-blue-600"></i>
                </div>
            </div>
            
            <div onclick="switchTab('users')" class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md hover:border-yellow-300 transition-all">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm text-gray-600 mb-1">Premium Users</p>
                        <p class="text-3xl font-semibold text-gray-900">${stats.premiumUsers?.count || 0}</p>
                    </div>
                    <i class="fas fa-crown text-3xl text-yellow-600"></i>
                </div>
            </div>
            
            <div onclick="switchTab('suggestions')" class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md hover:border-orange-300 transition-all">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm text-gray-600 mb-1">Pending Suggestions</p>
                        <p class="text-3xl font-semibold text-gray-900">${stats.pendingSuggestions?.count || 0}</p>
                    </div>
                    <i class="fas fa-clock text-3xl text-orange-600"></i>
                </div>
            </div>
            
            <div onclick="switchTab('vehicles')" class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md hover:border-green-300 transition-all">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm text-gray-600 mb-1">Total Vehicles</p>
                        <p class="text-3xl font-semibold text-gray-900">${stats.totalVehicles?.count || 0}</p>
                    </div>
                    <i class="fas fa-car text-3xl text-green-600"></i>
                </div>
            </div>
        </div>
        
        <!-- Tabs Navigation -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
            <div class="border-b border-gray-200">
                <nav class="flex space-x-8 px-6" aria-label="Tabs">
                    <button onclick="switchTab('suggestions')" id="tab-suggestions" class="tab-button border-b-2 border-blue-600 py-4 px-1 text-sm font-medium text-blue-600">
                        <i class="fas fa-inbox mr-2"></i>Vehicle Suggestions
                    </button>
                    <button onclick="switchTab('vehicles')" id="tab-vehicles" class="tab-button border-b-2 border-transparent py-4 px-1 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300">
                        <i class="fas fa-car mr-2"></i>Manage Vehicles
                    </button>
                    <button onclick="switchTab('users')" id="tab-users" class="tab-button border-b-2 border-transparent py-4 px-1 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300">
                        <i class="fas fa-users mr-2"></i>User Management
                    </button>
                </nav>
            </div>
        </div>
        
        <!-- Tab Content: Vehicle Suggestions -->
        <div id="content-suggestions" class="tab-content">
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-xl font-semibold text-gray-900">Vehicle Suggestions</h2>
                    <button onclick="loadSuggestions()" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        <i class="fas fa-sync-alt mr-2"></i>Refresh
                    </button>
                </div>
                <div id="suggestions-list" class="space-y-4">
                    <div class="text-center text-gray-500 py-8">
                        <i class="fas fa-spinner fa-spin text-3xl mb-2"></i>
                        <p>Loading...</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Tab Content: Vehicles Management -->
        <div id="content-vehicles" class="tab-content hidden">
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-xl font-semibold text-gray-900">Manage Vehicles</h2>
                    <button onclick="showAddVehicleModal()" class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                        <i class="fas fa-plus mr-2"></i>New Vehicle
                    </button>
                </div>
                
                <!-- Vehicle Search -->
                <div class="mb-6">
                    <div class="relative">
                        <input 
                            type="text" 
                            id="vehicleSearchInput" 
                            placeholder="Search by make, model, variant..." 
                            oninput="filterVehicles(this.value)"
                            class="w-full px-4 py-3 pl-11 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <i class="fas fa-search absolute left-4 top-4 text-gray-400"></i>
                    </div>
                </div>
                
                <div id="vehicles-list" class="space-y-4">
                    <div class="text-center text-gray-500 py-8">
                        <i class="fas fa-spinner fa-spin text-3xl mb-2"></i>
                        <p>Loading...</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Tab Content: User Management -->
        <div id="content-users" class="tab-content hidden">
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-xl font-semibold text-gray-900">User Management</h2>
                    <div class="flex gap-3">
                        <button onclick="showAddUserModal()" class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                            <i class="fas fa-user-plus mr-2"></i>Add User
                        </button>
                        <button onclick="loadUsers()" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                            <i class="fas fa-sync-alt mr-2"></i>Refresh
                        </button>
                    </div>
                </div>
                
                <!-- User Search -->
                <div class="mb-6">
                    <div class="relative">
                        <input 
                            type="text" 
                            id="userSearchInput" 
                            placeholder="Search by name or email..." 
                            oninput="filterUsers(this.value)"
                            class="w-full px-4 py-3 pl-11 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <i class="fas fa-search absolute left-4 top-4 text-gray-400"></i>
                    </div>
                </div>
                
                <div id="users-list" class="space-y-4">
                    <div class="text-center text-gray-500 py-8">
                        <i class="fas fa-spinner fa-spin text-3xl mb-2"></i>
                        <p>Loading...</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
    <script src="/static/admin.js"></script>
    <script>
        async function logout() {
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            window.location.href = '/';
        }
        
        function switchTab(tabName) {
            // Update tab buttons
            document.querySelectorAll('.tab-button').forEach(btn => {
                btn.classList.remove('border-blue-600', 'text-blue-600');
                btn.classList.add('border-transparent', 'text-gray-500');
            });
            document.getElementById('tab-' + tabName).classList.remove('border-transparent', 'text-gray-500');
            document.getElementById('tab-' + tabName).classList.add('border-blue-600', 'text-blue-600');
            
            // Update content
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.add('hidden');
            });
            document.getElementById('content-' + tabName).classList.remove('hidden');
            
            // Load data for tab
            if (tabName === 'suggestions') loadSuggestions();
            if (tabName === 'vehicles') loadVehicles();
            if (tabName === 'users') loadUsers();
        }
        
        // Load initial data
        document.addEventListener('DOMContentLoaded', () => {
            loadSuggestions();
        });
    </script>
</body>
</html>
  `)
})

// Main calculator app
app.get('/app', optionalAuthMiddleware, (c) => {
  const user = c.get('user')
  return c.html(`
<!DOCTYPE html>
<html lang="nl" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EV Charge Calculator - Apple-style Clean Experience</title>
    <meta name="description" content="Calculate your EV charging speed and range. Clean calculator with 129 electric vehicles.">
    
    <!-- PWA Meta Tags -->
    <meta name="theme-color" content="#667eea">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="EV Charge">
    <link rel="manifest" href="/manifest.json">
    
    <!-- App Icons -->
    <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-180x180.png">
    <link rel="apple-touch-icon" sizes="152x152" href="/icons/icon-152x152.png">
    <link rel="apple-touch-icon" sizes="144x144" href="/icons/icon-144x144.png">
    <link rel="apple-touch-icon" sizes="120x120" href="/icons/icon-120x120.png">
    
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script>
      tailwind.config = {
        darkMode: 'class',
        theme: {
          extend: {
            colors: {
              tesla: {
                50: '#f5f5f5',
                100: '#e5e5e5',
                200: '#cccccc',
                300: '#b3b3b3',
                400: '#999999',
                500: '#808080',
                600: '#666666',
                700: '#4d4d4d',
                800: '#333333',
                900: '#1a1a1a',
                950: '#0d0d0d'
              }
            },
            fontFamily: {
              sans: ['Inter', 'system-ui', 'sans-serif']
            }
          }
        }
      }
    </script>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
      
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        background: #f5f5f7 !important;
      }
      
      .tesla-gradient {
        background: linear-gradient(135deg, #007AFF 0%, #5856D6 100%);
      }
      
      .glass {
        background: rgba(255, 255, 255, 0.8);
        backdrop-filter: blur(20px) saturate(180%);
        border: 1px solid rgba(0, 0, 0, 0.06);
        box-shadow: 0 1px 3px rgba(0,0,0,0.05), 0 20px 40px rgba(0,0,0,0.08);
      }
      
      .premium-badge {
        background: linear-gradient(135deg, #FF2D55 0%, #FF6B35 100%);
      }
      
      .animate-fade-in {
        animation: fadeIn 0.5s ease-in;
      }
      
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      
      .animate-slide-up {
        animation: slideUp 0.6s ease-out;
      }
      
      @keyframes slideUp {
        from { opacity: 0; transform: translateY(30px); }
        to { opacity: 1; transform: translateY(0); }
      }
      
      .result-card {
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }
      
      .result-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
      }
      
      .premium-blur {
        filter: blur(4px);
        pointer-events: none;
      }
      
      /* Apple iOS-style Range Sliders - Clean & Minimalist */
      input[type="range"] {
        -webkit-appearance: none !important;
        appearance: none !important;
        background: #E5E7EB !important;
        width: 100%;
        height: 6px !important;
        border-radius: 3px !important;
        cursor: pointer;
        outline: none !important;
      }
      
      input[type="range"]::-webkit-slider-track {
        background: transparent !important;
        height: 6px !important;
        border: none !important;
      }
      
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none !important;
        appearance: none !important;
        width: 28px !important;
        height: 28px !important;
        border-radius: 50% !important;
        background: #FFFFFF !important;
        cursor: grab !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15),
                    0 1px 2px rgba(0, 0, 0, 0.1) !important;
        transition: all 0.15s ease !important;
      }
      
      input[type="range"]::-webkit-slider-thumb:hover {
        transform: scale(1.1) !important;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2),
                    0 1px 3px rgba(0, 0, 0, 0.12) !important;
      }
      
      input[type="range"]::-webkit-slider-thumb:active {
        cursor: grabbing !important;
        transform: scale(1.05) !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2) !important;
      }
      
      /* Firefox */
      input[type="range"]::-moz-range-track {
        background: #E5E7EB !important;
        height: 6px !important;
        border-radius: 3px !important;
      }
      
      input[type="range"]::-moz-range-thumb {
        width: 28px !important;
        height: 28px !important;
        border-radius: 50% !important;
        background: #FFFFFF !important;
        cursor: grab !important;
        border: none !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15),
                    0 1px 2px rgba(0, 0, 0, 0.1) !important;
        transition: all 0.15s ease !important;
      }
      
      input[type="range"]::-moz-range-thumb:hover {
        transform: scale(1.1) !important;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2),
                    0 1px 3px rgba(0, 0, 0, 0.12) !important;
      }
      
      input[type="range"]::-moz-range-thumb:active {
        cursor: grabbing !important;
        transform: scale(1.05) !important;
      }
      
      /* Focus state */
      input[type="range"]:focus {
        outline: none !important;
      }
      
      input[type="range"]:focus::-webkit-slider-thumb {
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2),
                    0 1px 3px rgba(0, 0, 0, 0.12),
                    0 0 0 4px rgba(59, 130, 246, 0.1) !important;
      }
      
      input[type="range"]:focus::-moz-range-thumb {
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2),
                    0 1px 3px rgba(0, 0, 0, 0.12),
                    0 0 0 4px rgba(59, 130, 246, 0.1) !important;
      }
      
      .charging-curve {
        position: relative;
        height: 200px;
        background: rgba(15, 23, 42, 0.5);
        border-radius: 12px;
        padding: 20px;
      }
      
      /* Autocomplete dropdown styles */
      .autocomplete-item {
        padding: 12px 16px;
        cursor: pointer;
        transition: all 0.2s;
        border-bottom: 1px solid #e5e7eb;
      }
      
      .autocomplete-item:last-child {
        border-bottom: none;
      }
      
      .autocomplete-item:hover,
      .autocomplete-item.active {
        background: #f3f4f6;
      }
      
      .autocomplete-item.premium {
        background: rgba(59, 130, 246, 0.05);
      }
      
      .autocomplete-item.premium:hover {
        background: rgba(59, 130, 246, 0.1);
      }
      
      .autocomplete-item.locked {
        cursor: not-allowed;
        position: relative;
      }
      
      .autocomplete-item.locked:hover {
        background: rgba(234, 179, 8, 0.05);
      }
      
      .animate-fade-in-up {
        animation: fadeInUp 0.3s ease-out forwards;
      }
      
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      
      /* Custom scrollbar for autocomplete */
      #autocompleteDropdown::-webkit-scrollbar {
        width: 8px;
      }
      
      #autocompleteDropdown::-webkit-scrollbar-track {
        background: rgba(15, 23, 42, 0.5);
        border-radius: 0 12px 12px 0;
      }
      
      #autocompleteDropdown::-webkit-scrollbar-thumb {
        background: #475569;
        border-radius: 4px;
      }
      
      #autocompleteDropdown::-webkit-scrollbar-thumb:hover {
        background: #64748b;
      }
    </style>
</head>
<body class="bg-gray-50 text-gray-900 min-h-screen">
    <!-- Navigation - Apple Style -->
    <nav class="fixed top-0 left-0 right-0 z-50 glass border-b border-gray-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-14">
                <a href="/" class="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
                    <i class="fas fa-bolt text-2xl text-blue-600"></i>
                    <span class="text-lg font-semibold text-gray-900">EV Charge</span>
                </a>
                <div class="flex items-center space-x-3">
                    <button id="compareBtn" class="hidden px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-full transition-colors">
                        <i class="fas fa-exchange-alt mr-2"></i>Compare
                    </button>
                    <button id="upgradeBtnNav" class="px-4 py-2 premium-badge text-white text-sm rounded-full hover:opacity-90 transition-opacity">
                        <i class="fas fa-crown mr-2"></i>Upgrade
                    </button>
                    <!-- User Profile (shown when logged in) -->
                    <div id="userProfile" class="hidden flex items-center space-x-3 relative">
                        <button id="userMenuBtn" class="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors cursor-pointer">
                            <i class="fas fa-user-circle text-blue-600"></i>
                            <span id="userName" class="text-sm font-medium text-gray-900"></span>
                            <span id="userTier" class="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full"></span>
                            <i class="fas fa-chevron-down text-xs text-gray-500"></i>
                        </button>
                        <!-- Dropdown Menu -->
                        <div id="userDropdown" class="hidden absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                            <div class="py-2">
                                <div class="px-4 py-3 border-b border-gray-100">
                                    <div class="text-sm font-semibold text-gray-900" id="dropdownUserName"></div>
                                    <div class="text-xs text-gray-500" id="dropdownUserEmail"></div>
                                </div>
                                <a href="/account" class="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                                    <i class="fas fa-cog mr-3 text-gray-400"></i>
                                    Account Settings
                                </a>
                                <a href="/account#subscription" class="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                                    <i class="fas fa-crown mr-3 text-yellow-500"></i>
                                    Manage Subscription
                                </a>
                                <a href="/admin" id="adminLink" class="hidden flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100">
                                    <i class="fas fa-shield-alt mr-3"></i>
                                    Admin Dashboard
                                </a>
                                <button id="logoutBtn" class="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100">
                                    <i class="fas fa-sign-out-alt mr-3"></i>
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </nav>

    <!-- Hero Section - Apple Style -->
    <div class="pt-20 pb-8 px-6">
        <div class="max-w-4xl mx-auto text-center">
            <h1 class="text-4xl md:text-5xl font-semibold mb-4 text-gray-900" style="letter-spacing: -0.02em;">
                Calculate your charging speed<br>
                <span class="tesla-gradient bg-clip-text text-transparent">in seconds</span>
            </h1>
            <p class="text-lg text-gray-600 mb-8 font-light">
                Choose your vehicle and discover how many km you can charge per hour
            </p>
            <div class="flex justify-center items-center space-x-6 text-sm text-gray-500">
                <div class="flex items-center">
                    <i class="fas fa-check-circle text-blue-600 mr-2"></i>
                    <span id="vehicleCount">129</span> Vehicles
                </div>
                <div class="flex items-center">
                    <i class="fas fa-check-circle text-blue-600 mr-2"></i>
                    Real-time data
                </div>
                <div class="flex items-center">
                    <i class="fas fa-check-circle text-blue-600 mr-2"></i>
                    Fast calculations
                </div>
            </div>
        </div>
    </div>

    <!-- Calculator Section - Apple Style -->
    <div class="max-w-4xl mx-auto px-6 pb-12 relative">
        <!-- Subtle charging station background pattern -->
        <div class="absolute inset-0 opacity-5 pointer-events-none" style="background-image: url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%234F46E5\' fill-opacity=\'1\'%3E%3Cpath d=\'M30 25 L30 15 L35 15 L35 25 L40 25 L40 35 L20 35 L20 25 Z M28 30 L32 30 L32 33 L28 33 Z\'/%3E%3C/g%3E%3C/svg%3E'); background-size: 60px 60px;"></div>
        <div class="glass rounded-3xl p-6 md:p-10 shadow-xl relative z-10">
            <!-- Subscription Tier Indicator -->
            <div class="mb-8 flex justify-between items-center">
                <div>
                    <span class="text-sm text-gray-500">Current subscription:</span>
                    <span id="currentTier" class="ml-2 px-3 py-1 bg-gray-100 border border-gray-200 rounded-full text-sm font-medium text-gray-700">Free</span>
                </div>
                <div class="flex gap-3">
                    <a 
                        href="/demo" 
                        target="_blank"
                        class="text-sm bg-green-50 text-green-700 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-colors font-semibold flex items-center gap-1.5 border border-green-200"
                        title="Quick Start Guide - Learn in 5 minutes"
                    >
                        <i class="fas fa-graduation-cap"></i>
                        <span class="hidden sm:inline">Quick Start</span>
                    </a>
                    <button id="upgradeBtnCalc" class="text-sm text-blue-600 hover:text-blue-700 transition-colors font-medium">
                        <i class="fas fa-arrow-up mr-1"></i>Upgrade
                    </button>
                </div>
            </div>

            <!-- Vehicle Selection with Search -->
            <div class="mb-8">
                <div class="flex items-center justify-between mb-3">
                    <label class="block text-sm font-semibold text-gray-900">
                        <i class="fas fa-car mr-2 text-blue-600"></i>Choose your vehicle
                    </label>
                    <button 
                        id="myVehiclesBtn" 
                        onclick="toggleMyVehiclesFilter()" 
                        class="hidden px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-yellow-50 hover:text-yellow-700 rounded-lg transition-all border border-transparent hover:border-yellow-300"
                        title="Show only your saved vehicles (Premium feature)"
                    >
                        <i class="far fa-star mr-2"></i>My Vehicles
                    </button>
                </div>
                
                <!-- Quick Select from My Vehicles (Premium Only) -->
                <div id="quickSelectContainer" class="hidden mb-4">
                    <div class="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-4">
                        <div class="flex items-center justify-between mb-3">
                            <label class="text-sm font-semibold text-gray-900">
                                <i class="fas fa-star text-yellow-600 mr-2"></i>Quick Select from My Vehicles
                            </label>
                            <span class="text-xs text-gray-600"><span id="favoritesCount">0</span> saved</span>
                        </div>
                        <div id="quickSelectList" class="space-y-2 max-h-48 overflow-y-auto">
                            <!-- Favorites will be populated here -->
                        </div>
                        <div id="quickSelectEmpty" class="text-center py-4 text-gray-500 text-sm">
                            <i class="fas fa-star text-gray-400 mb-2 text-2xl"></i>
                            <p>No saved vehicles yet. Search and click the ⭐ star to save your favorites!</p>
                        </div>
                    </div>
                </div>
                
                <div class="relative">
                    <input 
                        type="text" 
                        id="vehicleSearch" 
                        placeholder="Search your vehicle (e.g. Tesla Model 3, Dacia Spring)" 
                        class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-4 pr-12 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        autocomplete="off"
                    >
                    <i class="fas fa-search absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
                    
                    <!-- Autocomplete Dropdown -->
                    <div id="autocompleteDropdown" class="hidden absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-96 overflow-y-auto">
                        <div id="autocompleteResults" class="py-2">
                            <!-- Results will be populated here -->
                        </div>
                    </div>
                </div>
                
                <!-- Selected Vehicle Display -->
                <div id="selectedVehicleDisplay" class="hidden mt-3 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-xl">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                            <i class="fas fa-check-circle text-green-400"></i>
                            <div>
                                <div class="font-semibold" id="selectedVehicleName">-</div>
                                <div class="text-xs text-gray-400" id="selectedVehicleSpecs">-</div>
                            </div>
                        </div>
                        <button id="clearVehicleBtn" class="text-gray-500 hover:text-gray-700 transition-colors">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
                
                <div id="premiumVehicleNotice" class="hidden mt-2 p-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg">
                    <i class="fas fa-crown text-yellow-400 mr-2"></i>
                    <span class="text-sm">Want access to premium vehicles? <button class="text-blue-400 hover:text-blue-300 font-medium">Upgrade now</button></span>
                </div>
            </div>

            <!-- Step 1: Charger Power Input - Apple Style -->
            <div class="mb-6">
                <label class="block text-base font-semibold mb-3 flex items-center text-gray-900">
                    <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-3">1</span>
                    <i class="fas fa-charging-station text-blue-600 mr-2"></i>
                    <span>Charging Power</span>
                </label>
                <div class="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <div class="flex items-center space-x-4 mb-2">
                        <!-- Slider Container - Apple Style -->
                        <div class="flex-1 px-2 py-6">
                            <input type="range" id="chargerPowerRange" min="1" max="350" value="50" class="w-full">
                        </div>
                        <div class="flex items-center bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl px-5 py-4 min-w-[140px] shadow-md">
                            <input type="number" id="chargerPowerInput" value="50" min="1" max="350" 
                                   class="bg-transparent border-none outline-none text-white text-right w-full text-2xl font-bold">
                            <span class="text-white ml-2 text-lg font-semibold">kW</span>
                        </div>
                    </div>
                    <div class="mt-4 flex justify-between text-xs font-medium">
                        <span class="text-gray-500">
                            <i class="fas fa-plug mr-1"></i>Slow (7 kW)
                        </span>
                        <span class="text-blue-600">
                            <i class="fas fa-bolt mr-1"></i>Fast (50 kW)
                        </span>
                        <span class="text-purple-600">
                            <i class="fas fa-rocket mr-1"></i>Ultra (350 kW)
                        </span>
                    </div>
                </div>
            </div>

            <!-- Step 2: Battery State of Charge (SOC) Range -->
            <div class="mb-6">
                <label class="block text-base font-semibold mb-3 flex items-center text-gray-900">
                    <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white text-sm font-bold mr-3">2</span>
                    <i class="fas fa-battery-three-quarters text-green-600 mr-2"></i>
                    <span>Battery Charge Range</span>
                    <span class="ml-3 text-xs text-gray-400 font-normal">(Affects charging speed)</span>
                </label>
                <div class="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <!-- Start SOC -->
                    <div class="mb-4">
                        <div class="flex items-center justify-between mb-2">
                            <label class="text-sm font-medium text-gray-700">Start Battery Level</label>
                            <div class="flex items-center bg-gradient-to-r from-red-500 to-orange-500 rounded-xl px-4 py-2 min-w-[80px] shadow-md">
                                <input type="number" id="startSocInput" value="20" min="0" max="100" 
                                       class="bg-transparent border-none outline-none text-white text-right w-full text-xl font-bold">
                                <span class="text-white ml-1 text-sm font-semibold">%</span>
                            </div>
                        </div>
                        <input type="range" id="startSocRange" min="0" max="100" value="20" class="w-full">
                    </div>
                    
                    <!-- End SOC -->
                    <div class="mb-2">
                        <div class="flex items-center justify-between mb-2">
                            <label class="text-sm font-medium text-gray-700">Target Battery Level</label>
                            <div class="flex items-center bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl px-4 py-2 min-w-[80px] shadow-md">
                                <input type="number" id="endSocInput" value="80" min="0" max="100" 
                                       class="bg-transparent border-none outline-none text-white text-right w-full text-xl font-bold">
                                <span class="text-white ml-1 text-sm font-semibold">%</span>
                            </div>
                        </div>
                        <input type="range" id="endSocRange" min="0" max="100" value="80" class="w-full">
                    </div>
                    
                    <div class="mt-4 flex justify-between text-xs font-medium">
                        <span class="text-gray-500">
                            <i class="fas fa-battery-empty mr-1"></i>Empty (0%)
                        </span>
                        <span class="text-blue-600">
                            <i class="fas fa-battery-half mr-1"></i>Optimal (20-80%)
                        </span>
                        <span class="text-green-600">
                            <i class="fas fa-battery-full mr-1"></i>Full (100%)
                        </span>
                    </div>
                    <div class="mt-3 text-xs text-gray-400 text-center">
                        <i class="fas fa-lightbulb mr-1"></i>Tip: 20-80% is fastest (peak charging power)
                    </div>
                </div>
            </div>

            <!-- Step 3: Available Charging Time Input - Apple Style -->
            <div class="mb-6">
                <label class="block text-base font-semibold mb-3 flex items-center text-gray-900">
                    <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-cyan-600 text-white text-sm font-bold mr-3">3</span>
                    <i class="fas fa-clock text-cyan-600 mr-2"></i>
                    <span>Available charging time</span>
                    <span class="ml-3 text-xs text-gray-400 font-normal">(Optional - for range calculation)</span>
                </label>
                <div class="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <div class="flex items-center space-x-4 mb-2">
                        <!-- Slider Container - Apple Style -->
                        <div class="flex-1 px-2 py-6">
                            <input type="range" id="chargingTimeRange" min="5" max="120" step="5" value="30" class="w-full">
                        </div>
                        <div class="flex items-center bg-gradient-to-r from-cyan-600 to-blue-700 rounded-2xl px-5 py-4 min-w-[140px] shadow-md">
                            <input type="number" id="chargingTimeInput" value="30" min="5" max="120" step="5" 
                                   class="bg-transparent border-none outline-none text-white text-right w-full text-2xl font-bold">
                            <span class="text-white ml-2 text-lg font-semibold">min</span>
                        </div>
                    </div>
                    <div class="mt-4 flex justify-between text-xs font-medium">
                        <span class="text-gray-500">
                            <i class="fas fa-coffee mr-1"></i>Quick (5 min)
                        </span>
                        <span class="text-cyan-600">
                            <i class="fas fa-shopping-cart mr-1"></i>Shopping (30 min)
                        </span>
                        <span class="text-blue-600">
                            <i class="fas fa-utensils mr-1"></i>Lunch (120 min)
                        </span>
                    </div>
                    <div class="mt-3 text-xs text-gray-400 text-center">
                        How much time do you have to charge?
                    </div>
                </div>
            </div>

            <!-- Step 4: Electricity Price Input - Apple Style -->
            <div class="mb-6">
                <label class="block text-base font-semibold mb-3 flex items-center text-gray-900">
                    <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-yellow-600 text-white text-sm font-bold mr-3">4</span>
                    <i class="fas fa-euro-sign text-yellow-600 mr-2"></i>
                    <span>Electricity Price</span>
                </label>
                <div class="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <div class="flex items-center space-x-4 mb-2">
                        <!-- Slider Container - Apple Style -->
                        <div class="flex-1 px-2 py-6">
                            <input type="range" id="electricityPriceRange" min="0.10" max="1.00" step="0.01" value="0.30" class="w-full">
                        </div>
                        <div class="flex items-center bg-gradient-to-r from-yellow-600 to-orange-600 rounded-xl px-5 py-4 min-w-[140px] shadow-lg">
                            <span class="text-white mr-1 text-lg font-semibold">€</span>
                            <input type="number" id="electricityPriceInput" value="0.30" min="0.10" max="1.00" step="0.01" 
                                   class="bg-transparent border-none outline-none text-white text-right w-full text-2xl font-bold">
                        </div>
                    </div>
                    <div class="mt-4 flex justify-between text-xs font-medium">
                        <span class="text-gray-500">
                            <i class="fas fa-home mr-1"></i>Home (€0.10)
                        </span>
                        <span class="text-yellow-600">
                            <i class="fas fa-plug mr-1"></i>Average (€0.30)
                        </span>
                        <span class="text-orange-600">
                            <i class="fas fa-bolt mr-1"></i>Fast (€0.70)
                        </span>
                    </div>
                    <div class="mt-3 text-xs text-gray-400 text-center">
                        Price per kWh (incl. VAT and costs)
                    </div>
                </div>
            </div>

            <!-- Step 5: Calculate Button -->
            <div class="relative">
                <div class="absolute -left-10 top-1/2 -translate-y-1/2">
                    <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold">5</span>
                </div>
                <button id="calculateBtn" class="w-full tesla-gradient text-white font-semibold py-4 rounded-xl hover:opacity-90 transition-all transform hover:scale-[1.02] active:scale-[0.98]">
                    <i class="fas fa-calculator mr-2"></i>Calculate Charging Speed & Range
                </button>
            </div>
        </div>

        <!-- Results Section - Apple Style -->
        <div id="resultsSection" class="hidden mt-8 animate-fade-in">
            <div class="bg-white rounded-3xl p-8 md:p-12 shadow-lg border border-gray-200">
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-semibold mb-2 text-gray-900">Charging Speed</h2>
                    <p class="text-gray-600 text-lg" id="vehicleName">-</p>
                </div>

                <!-- Main Result -->
                <div class="text-center mb-12">
                    <div class="inline-block">
                        <div class="text-7xl md:text-8xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2" id="speedResult">
                            -
                        </div>
                        <div class="text-2xl text-gray-600 font-medium">km/h</div>
                    </div>
                </div>

                <!-- Details Grid - Apple Style Cards -->
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div class="bg-gray-50 rounded-2xl p-6 text-center border border-gray-200 shadow-sm">
                        <i class="fas fa-bolt text-3xl text-yellow-600 mb-3"></i>
                        <div class="text-2xl font-semibold text-gray-900" id="effectivePower">-</div>
                        <div class="text-sm text-gray-600 mt-1">Effective Power (kW)</div>
                    </div>
                    <div class="bg-gray-50 rounded-2xl p-6 text-center border border-gray-200 shadow-sm">
                        <i class="fas fa-clock text-3xl text-blue-600 mb-3"></i>
                        <div class="text-2xl font-semibold text-gray-900" id="chargingTime">-</div>
                        <div class="text-sm text-gray-600 mt-1">Charging Time</div>
                    </div>
                    <div class="bg-gray-50 rounded-2xl p-6 text-center border border-gray-200 shadow-sm">
                        <i class="fas fa-road text-3xl text-green-600 mb-3"></i>
                        <div class="text-2xl font-semibold text-gray-900" id="rangePerHour">-</div>
                        <div class="text-sm text-gray-600 mt-1">Range/hour (km)</div>
                    </div>
                    <div class="bg-gray-50 rounded-2xl p-6 text-center border border-gray-200 shadow-sm">
                        <i class="fas fa-euro-sign text-3xl text-orange-600 mb-3"></i>
                        <div class="text-2xl font-semibold text-gray-900" id="chargingCost">-</div>
                        <div class="text-sm text-gray-600 mt-1">Charging Cost</div>
                    </div>
                </div>
                
                <!-- Estimated Range with Available Time - Apple Style -->
                <div id="rangeEstimate" class="mb-8 p-8 bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-200 rounded-2xl shadow-sm">
                    <div class="text-center">
                        <h3 class="text-xl font-semibold mb-4 flex items-center justify-center text-gray-900">
                            <i class="fas fa-route text-cyan-600 mr-2"></i>
                            Estimated range with available time
                        </h3>
                        <div class="text-center mb-4">
                            <div class="inline-block">
                                <div class="text-6xl md:text-7xl font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent mb-2" id="estimatedRange">
                                    -
                                </div>
                                <div class="text-2xl text-gray-600 font-medium">kilometers</div>
                            </div>
                        </div>
                        <div class="text-sm text-gray-600">
                            Based on <span class="text-cyan-700 font-semibold" id="displayChargingTime">-</span> minutes of charging
                        </div>
                        <div class="mt-4 grid grid-cols-2 gap-4">
                            <div class="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                                <div class="text-sm text-gray-600 mb-1 font-medium">Energy Added</div>
                                <div class="text-xl font-semibold text-cyan-700" id="energyAdded">-</div>
                            </div>
                            <div class="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                                <div class="text-sm text-gray-600 mb-1 font-medium">Final SOC</div>
                                <div class="text-xl font-semibold text-green-700" id="finalSOC">-</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Additional Cost Details - Apple Style -->
                <div id="costDetails" class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 p-6 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-2xl shadow-sm">
                    <div class="text-center">
                        <div class="text-sm text-gray-600 mb-1 font-medium">Energy Used</div>
                        <div class="text-xl font-semibold text-gray-900" id="energyUsed">-</div>
                    </div>
                    <div class="text-center">
                        <div class="text-sm text-gray-600 mb-1 font-medium">Cost per Hour</div>
                        <div class="text-xl font-semibold text-gray-900" id="costPerHour">-</div>
                    </div>
                    <div class="text-center">
                        <div class="text-sm text-gray-600 mb-1 font-medium">Cost per 100km</div>
                        <div class="text-xl font-semibold text-gray-900" id="costPer100km">-</div>
                    </div>
                </div>

                <!-- Action Buttons - Apple Style -->
                <div class="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
                    <!-- Save to My Vehicles (Premium only, hidden if already favorited) -->
                    <button 
                        id="saveToFavoritesBtn" 
                        onclick="saveCurrentVehicleToFavorites()" 
                        class="hidden px-6 py-3 sm:px-8 sm:py-4 bg-gradient-to-r from-yellow-500 to-orange-500 hover:opacity-90 text-white rounded-full transition-all transform hover:scale-105 font-semibold text-base sm:text-lg shadow-md hover:shadow-lg"
                    >
                        <i class="fas fa-star mr-2"></i>Save to My Vehicles
                    </button>
                    <button id="compareFromResult" class="px-6 py-3 sm:px-8 sm:py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-all transform hover:scale-105 font-semibold text-base sm:text-lg shadow-md hover:shadow-lg">
                        <i class="fas fa-exchange-alt mr-2"></i>Compare Vehicles
                    </button>
                </div>
            </div>
        </div>

        <!-- Vehicle Suggestion Form - Bottom of Page -->
        <div class="mt-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-3xl p-8 md:p-12 shadow-lg border border-gray-200">
            <div class="max-w-3xl mx-auto">
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-semibold mb-3 text-gray-900 flex items-center justify-center">
                        <i class="fas fa-plus-circle text-blue-600 mr-3"></i>
                        Vehicle Not Found?
                    </h2>
                    <p class="text-gray-600 text-lg">
                        Staat je elektrische vehicle niet in onze database? Laat het ons weten en we voegen het toe!
                    </p>
                </div>

                <form id="vehicleSuggestionForm" class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-sm font-semibold mb-2 text-gray-900">
                                <i class="fas fa-car mr-2 text-blue-600"></i>Merk *
                            </label>
                            <input 
                                type="text" 
                                id="suggestBrand" 
                                required
                                placeholder="bijv. Tesla, BMW, Volkswagen" 
                                class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-2 text-gray-900">
                                <i class="fas fa-id-card mr-2 text-blue-600"></i>Model *
                            </label>
                            <input 
                                type="text" 
                                id="suggestModel" 
                                required
                                placeholder="bijv. Model 3, iX3, ID.4" 
                                class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            />
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-sm font-semibold mb-2 text-gray-900">
                                <i class="fas fa-calendar mr-2 text-blue-600"></i>Jaar (optioneel)
                            </label>
                            <input 
                                type="number" 
                                id="suggestYear" 
                                min="2010"
                                max="2030"
                                placeholder="bijv. 2024" 
                                class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-2 text-gray-900">
                                <i class="fas fa-battery-full mr-2 text-blue-600"></i>Batterijcapaciteit (kWh, optioneel)
                            </label>
                            <input 
                                type="number" 
                                id="suggestBatteryCapacity" 
                                step="0.1"
                                min="10"
                                max="200"
                                placeholder="bijv. 75.0" 
                                class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            />
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-semibold mb-2 text-gray-900">
                            <i class="fas fa-info-circle mr-2 text-blue-600"></i>Extra informatie (optioneel)
                        </label>
                        <textarea 
                            id="suggestAdditionalInfo" 
                            rows="3"
                            placeholder="Eventuele extra details zoals variant, laadsnelheid, etc." 
                            class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                        ></textarea>
                    </div>

                    <div class="flex justify-center">
                        <button 
                            type="submit" 
                            class="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full transition-all transform hover:scale-105 font-semibold text-lg shadow-md hover:shadow-lg"
                        >
                            <i class="fas fa-paper-plane mr-2"></i>Verstuur Suggestie
                        </button>
                    </div>

                    <p class="text-sm text-gray-500 text-center mt-4">
                        <i class="fas fa-lock mr-1"></i>Je gegevens worden veilig opgeslagen. We nemen contact op als we meer informatie nodig hebben.
                    </p>
                </form>
            </div>
        </div>
    </div>

    <!-- Compare Vehicles Modal - Apple Style -->
    <div id="compareModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 animate-fade-in shadow-2xl border border-gray-200">
            <div class="flex justify-between items-start mb-6">
                <div>
                    <h2 class="text-3xl font-semibold mb-2 text-gray-900">Compare Vehicles</h2>
                    <p class="text-gray-600">Select vehicles to compare charging performance</p>
                </div>
                <button id="closeCompareModal" class="text-gray-500 hover:text-gray-700 text-2xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>

            <!-- Current Settings Display - Apple Style -->
            <div class="mb-6 p-4 bg-gray-50 rounded-2xl border border-gray-200 shadow-sm">
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                        <span class="text-gray-600">Charger:</span>
                        <span class="ml-2 font-semibold text-gray-900" id="compareChargerPower">50 kW</span>
                    </div>
                    <div>
                        <span class="text-gray-600">SOC:</span>
                        <span class="ml-2 font-semibold text-gray-900" id="compareSOCRange">20-80%</span>
                    </div>
                    <div>
                        <span class="text-gray-600">Price:</span>
                        <span class="ml-2 font-semibold text-gray-900" id="compareElectricityPrice">€0.30/kWh</span>
                    </div>
                    <div>
                        <span class="text-gray-600">Selected:</span>
                        <span class="ml-2 font-semibold text-blue-600" id="compareVehicleCount">0 vehicles</span>
                    </div>
                </div>
            </div>

            <!-- Vehicle Search for Comparison - Apple Style -->
            <div class="mb-6">
                <label class="block text-sm font-semibold mb-3 text-gray-900">
                    <i class="fas fa-search mr-2 text-blue-600"></i>Search vehicles to compare (max 4)
                </label>
                <div class="relative">
                    <input 
                        type="text" 
                        id="compareVehicleSearch" 
                        placeholder="Type to search..." 
                        class="w-full bg-white border border-gray-300 rounded-2xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        autocomplete="off"
                    >
                    <i class="fas fa-search absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
                    
                    <!-- Autocomplete Dropdown for Comparison - Apple Style -->
                    <div id="compareAutocompleteDropdown" class="hidden absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto">
                        <div id="compareAutocompleteResults" class="py-2">
                            <!-- Results will be populated here -->
                        </div>
                    </div>
                </div>
            </div>

            <!-- Selected Vehicles for Comparison - Apple Style -->
            <div id="selectedCompareVehicles" class="mb-6">
                <h3 class="text-sm font-semibold mb-3 text-gray-900">Selected vehicles:</h3>
                <div id="selectedCompareVehiclesList" class="space-y-2">
                    <div class="text-sm text-gray-600 text-center py-4 bg-gray-50 rounded-2xl border border-gray-200">No vehicles selected yet</div>
                </div>
            </div>

            <!-- Compare Button - Apple Style -->
            <button id="startCompareBtn" disabled class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-full shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                <i class="fas fa-exchange-alt mr-2"></i>Compare selected vehicles
            </button>
        </div>
    </div>

    <!-- Comparison Results Section - Apple Style -->
    <div id="comparisonResults" class="hidden max-w-6xl mx-auto px-4 pb-12 mt-8">
        <div class="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-gray-200">
            <div class="text-center mb-8">
                <h2 class="text-3xl font-semibold mb-2 text-gray-900">Vehicle Comparison</h2>
                <p class="text-gray-600">Charging performance side by side</p>
            </div>

            <!-- Comparison Table -->
            <div class="overflow-x-auto">
                <table class="w-full" id="comparisonTable">
                    <!-- Table will be populated by JavaScript -->
                </table>
            </div>

            <!-- Back Button - Apple Style -->
            <div class="mt-8 text-center">
                <button id="closeComparisonResults" class="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium rounded-full transition-colors shadow-sm">
                    <i class="fas fa-arrow-left mr-2"></i>Back to calculator
                </button>
            </div>
        </div>
    </div>

    <!-- Pricing Modal - Apple Style -->
    <div id="pricingModal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto p-8 md:p-12 animate-fade-in shadow-2xl border border-gray-200">
            <div class="flex justify-between items-start mb-8">
                <div>
                    <h2 class="text-3xl font-semibold mb-2 text-gray-900">Choose your subscription</h2>
                    <p class="text-gray-600">Unlock premium features and get access to all vehicles</p>
                </div>
                <button id="closePricingModal" class="text-gray-500 hover:text-gray-700 text-2xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>

            <div id="pricingTiers" class="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                <!-- Pricing tiers will be loaded here -->
            </div>
        </div>
    </div>

    <!-- Footer - Pensato Branding -->
    <footer class="mt-12 py-8 border-t border-gray-200 bg-gradient-to-b from-white to-gray-50">
        <div class="max-w-7xl mx-auto px-4">
            <div class="text-center mb-4">
                <div class="flex items-center justify-center mb-2">
                    <i class="fas fa-brain text-2xl text-blue-600 mr-2"></i>
                    <h3 class="text-2xl font-bold text-gray-900">Pensato</h3>
                </div>
                <p class="text-sm text-gray-600 mb-3">AI-Powered Solutions</p>
                <div class="flex items-center justify-center space-x-2 text-xs text-gray-600">
                    <span>Made in Belgium with</span>
                    <span class="text-lg" style="color: #000000;">🖤</span>
                    <span class="text-lg" style="color: #FFD700;">💛</span>
                    <span class="text-lg" style="color: #EF3340;">❤️</span>
                </div>
            </div>
            <div class="flex justify-center space-x-6 text-xs">
                <a href="#" class="text-gray-600 hover:text-blue-600 transition-colors">Privacy</a>
                <a href="#" class="text-gray-600 hover:text-blue-600 transition-colors">Terms</a>
                <a href="#" class="text-gray-600 hover:text-blue-600 transition-colors">Contact</a>
            </div>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
    
    <!-- Authentication Check Script -->
    <script>
        // Check if user is authenticated on page load
        async function checkAuth() {
            try {
                const response = await fetch('/api/auth/me', { credentials: 'include' });
                const data = await response.json();
                
                if (data.success && data.user) {
                    // User is authenticated
                    const user = data.user;
                    
                    // Show user profile
                    document.getElementById('userProfile').classList.remove('hidden');
                    const displayName = user.firstName ? (user.firstName + ' ' + (user.lastName || '')).trim() : user.email.split('@')[0];
                    document.getElementById('userName').textContent = displayName;
                    document.getElementById('userTier').textContent = user.role.toUpperCase();
                    
                    // Update dropdown info
                    document.getElementById('dropdownUserName').textContent = displayName;
                    document.getElementById('dropdownUserEmail').textContent = user.email;
                    
                    // Store user in global state for app.js
                    window.currentUser = user;
                    
                    // Update tier badge color
                    const tierBadge = document.getElementById('userTier');
                    if (user.role === 'admin') {
                        tierBadge.className = 'text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded-full';
                        // Show admin link in dropdown
                        document.getElementById('adminLink')?.classList.remove('hidden');
                    } else if (user.role === 'premium') {
                        tierBadge.className = 'text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full';
                    }
                    // Default (free) keeps blue badge
                    
                    // Dispatch event to notify app.js that auth is complete
                    window.dispatchEvent(new CustomEvent('authReady', { detail: { user } }));
                    
                    return true;
                } else {
                    // User not authenticated - redirect to landing page
                    window.location.href = '/';
                    return false;
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                // On error, redirect to landing page
                window.location.href = '/';
                return false;
            }
        }
        
        // Logout function
        async function logout() {
            try {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
                window.location.href = '/';
            } catch (error) {
                console.error('Logout failed:', error);
                window.location.href = '/';
            }
        }
        
        // Setup logout button
        document.getElementById('logoutBtn')?.addEventListener('click', logout);
        
        // Setup user dropdown toggle
        document.getElementById('userMenuBtn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            const dropdown = document.getElementById('userDropdown');
            dropdown?.classList.toggle('hidden');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('userDropdown');
            const menuBtn = document.getElementById('userMenuBtn');
            if (dropdown && !dropdown.contains(e.target) && !menuBtn?.contains(e.target)) {
                dropdown.classList.add('hidden');
            }
        });
        
        // Vehicle suggestion form handler
        document.getElementById('vehicleSuggestionForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const submitBtn = e.target.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            
            try {
                // Disable button and show loading
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Versturen...';
                
                const formData = {
                    brand: document.getElementById('suggestBrand').value,
                    model: document.getElementById('suggestModel').value,
                    year: document.getElementById('suggestYear').value || null,
                    batteryCapacity: document.getElementById('suggestBatteryCapacity').value || null,
                    additionalInfo: document.getElementById('suggestAdditionalInfo').value || null
                };
                
                const response = await fetch('/api/vehicle-suggestions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });
                
                const result = await response.json();
                
                if (result.success) {
                    // Show success message
                    alert('✅ Bedankt voor je suggestie! We bekijken je vehicle en voegen het toe aan onze database.');
                    
                    // Reset form
                    document.getElementById('vehicleSuggestionForm').reset();
                } else {
                    alert('❌ Er ging iets mis: ' + (result.error || 'Probeer het later opnieuw'));
                }
            } catch (error) {
                console.error('Suggestion submission error:', error);
                alert('❌ Netwerk fout. Controleer je verbinding en probeer opnieuw.');
            } finally {
                // Re-enable button
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
        });
        
        // Run auth check immediately
        checkAuth();
    </script>
    
    
    <script src="/static/app.js"></script>
    <script src="/static/app-theme.js"></script>
</body>
</html>
  `)
})

// Demo Walkthrough - redirect to simple guide (no iframe issues)
app.get('/demo', async (c) => {
  return c.redirect('/static/demo-simple')
})

// Old demo (with iframe) - keep for reference
app.get('/demo-old', async (c) => {
  return c.redirect('/static/demo')
})

export default app
