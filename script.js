// ===== GLOBAL VARIABLES =====
const packageStock = {
  'panel-1': true,
  'panel-2': true,
  'panel-3': true,
  'panel-4': true,
  'panel-5': true,
  'panel-6': true,
  'panel-7': true,
  'vps-1': true,
  'vps-2': true,
  'vps-3': true,
};

// Admin credentials
const ADMIN_CREDENTIALS = {
  username: 'dapsz121',
  password: 'dapsz082'
};

let currentPackage = null;
let orders = [];
let isAdminAuthenticated = false;

// ===== DOM ELEMENTS =====
const elements = {
  preloader: document.getElementById('preloader'),
  navbar: document.getElementById('navbar'),
  hamburger: document.getElementById('hamburger'),
  navMenu: document.getElementById('nav-menu'),
  navLinks: document.querySelectorAll('.nav-link'),
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.querySelector('#theme-toggle i'),
  backToTop: document.getElementById('backToTop'),
  paymentModal: document.getElementById('paymentModal'),
  modalClose: document.getElementById('modalClose'),
  modalTitle: document.getElementById('modalTitle'),
  modalBody: document.getElementById('modalBody'),
  adminLoginTrigger: document.getElementById('adminLoginTrigger'),
  adminLoginModal: document.getElementById('adminLoginModal'),
  adminLoginClose: document.getElementById('adminLoginClose'),
  adminLoginForm: document.getElementById('adminLoginForm'),
  adminPanel: document.getElementById('adminPanel'),
  adminClose: document.getElementById('adminClose'),
  adminLogout: document.getElementById('adminLogout'),
  adminOrders: document.getElementById('adminOrders'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toastMessage')
};

// ===== UTILITY FUNCTIONS =====
function showToast(message, type = 'success') {
  elements.toastMessage.textContent = message;
  elements.toast.className = `toast show ${type}`;
  
  if (type === 'error') {
    elements.toast.style.background = 'var(--error)';
  } else if (type === 'warning') {
    elements.toast.style.background = 'var(--warning)';
  } else {
    elements.toast.style.background = 'var(--success)';
  }
  
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!');
  }).catch(() => {
    showToast('Failed to copy', 'error');
  });
}

function generateOrderId() {
  return 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

function formatPrice(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(price);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// ===== LOCAL STORAGE MANAGEMENT =====
function loadOrders() {
  try {
    const saved = localStorage.getItem('dapsz_orders');
    orders = saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error('Error loading orders:', error);
    orders = [];
  }
}

function saveOrders() {
  try {
    localStorage.setItem('dapsz_orders', JSON.stringify(orders));
  } catch (error) {
    console.error('Error saving orders:', error);
    showToast('Failed to save orders', 'error');
  }
}

// ===== ADMIN AUTHENTICATION =====
function checkAdminAuth() {
  const savedAuth = localStorage.getItem('dapsz_admin_auth');
  if (savedAuth) {
    try {
      const authData = JSON.parse(savedAuth);
      const now = Date.now();
      // Check if session is still valid (24 hours)
      if (now - authData.timestamp < 24 * 60 * 60 * 1000) {
        isAdminAuthenticated = true;
        return true;
      } else {
        // Session expired
        localStorage.removeItem('dapsz_admin_auth');
        isAdminAuthenticated = false;
        return false;
      }
    } catch (error) {
      console.error('Error checking admin auth:', error);
      isAdminAuthenticated = false;
      return false;
    }
  }
  return false;
}

function saveAdminAuth(rememberMe = false) {
  const authData = {
    timestamp: Date.now(),
    rememberMe: rememberMe
  };
  localStorage.setItem('dapsz_admin_auth', JSON.stringify(authData));
  isAdminAuthenticated = true;
}

function clearAdminAuth() {
  localStorage.removeItem('dapsz_admin_auth');
  isAdminAuthenticated = false;
}

function hashPassword(password) {
  // Simple hash function for demo purposes
  // In production, use proper crypto libraries
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash.toString(16);
}

function validateAdminCredentials(username, password) {
  const hashedPassword = hashPassword(password);
  return username === ADMIN_CREDENTIALS.username && 
         hashedPassword === hashPassword(ADMIN_CREDENTIALS.password);
}

// ===== THEME MANAGEMENT =====
function applyTheme(theme) {
  if (theme === 'light') {
    document.body.classList.add('light-theme');
    elements.themeIcon.className = 'fas fa-sun';
  } else {
    document.body.classList.remove('light-theme');
    elements.themeIcon.className = 'fas fa-moon';
  }
  localStorage.setItem('theme', theme);
}

// ===== PAYMENT MODAL FUNCTIONS =====
function openPaymentModal(packageData) {
  currentPackage = packageData;
  elements.modalTitle.textContent = 'Informasi Pembayaran';
  elements.modalBody.innerHTML = getPaymentFormHTML();
  elements.paymentModal.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Setup form submission
  const form = elements.modalBody.querySelector('#paymentForm');
  if (form) {
    form.onsubmit = handlePaymentSubmit;
  }
}

function closePaymentModal() {
  elements.paymentModal.classList.remove('active');
  document.body.style.overflow = 'auto';
  currentPackage = null;
}

function getPaymentFormHTML() {
  return `
    <form id="paymentForm">
      <div class="package-info">
        <h3>${currentPackage.name}</h3>
        <p>${currentPackage.description}</p>
        <ul class="package-specs-modal">
          ${currentPackage.specs.map(spec => `<li>${spec}</li>`).join('')}
        </ul>
        <div style="text-align: center; margin-top: 1rem;">
          <span style="font-size: 1.5rem; font-weight: bold; color: var(--primary);">${formatPrice(currentPackage.price)}</span>
        </div>
      </div>

      <div class="form-group">
        <label for="customerName">Nama Lengkap *</label>
        <input type="text" id="customerName" name="customerName" required placeholder="Masukkan nama lengkap">
      </div>

      <div class="form-group">
        <label for="customerEmail">Email *</label>
        <input type="email" id="customerEmail" name="customerEmail" required placeholder="Masukkan email">
      </div>

      <div class="form-group">
        <label for="customerPhone">Nomor WhatsApp *</label>
        <input type="tel" id="customerPhone" name="customerPhone" required placeholder="Masukkan nomor WhatsApp">
      </div>

      <div class="btn-group">
        <button type="button" class="btn btn-secondary" onclick="closePaymentModal()">Batal</button>
        <button type="submit" class="btn btn-primary">Buat Pesanan</button>
      </div>
    </form>
  `;
}

async function handlePaymentSubmit(e) {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const customerData = {
    name: formData.get('customerName').trim(),
    email: formData.get('customerEmail').trim(),
    phone: formData.get('customerPhone').trim()
  };

  // Validate form
  if (!customerData.name || !customerData.email || !customerData.phone) {
    showToast('Semua field harus diisi', 'error');
    return;
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(customerData.email)) {
    showToast('Format email tidak valid', 'error');
    return;
  }

  // Validate phone format (basic check for Indonesian numbers)
  const phoneRegex = /^(\+62|62|0)[0-9]{8,15}$/;
  if (!phoneRegex.test(customerData.phone.replace(/[\s-]/g, ''))) {
    showToast('Format nomor WhatsApp tidak valid', 'error');
    return;
  }

  // Show loading state
  showLoading();

  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Create order
  const order = {
    id: generateOrderId(),
    customerName: customerData.name,
    customerEmail: customerData.email,
    customerPhone: customerData.phone,
    packageData: currentPackage,
    amount: currentPackage.price,
    status: 'pending',
    createdAt: new Date().toISOString(),
    paymentUrl: ''
  };

  // Generate payment URL
  order.paymentUrl = generatePaymentUrl(order);

  // Save to localStorage
  orders.push(order);
  saveOrders();

  // Show success state with QR code
  showPaymentSuccess(order);
}

function showLoading() {
  elements.modalTitle.textContent = 'Memproses Pembayaran';
  elements.modalBody.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <p>Membuat pesanan...</p>
      <p style="color: var(--text-light); font-size: 0.9rem; margin-top: 0.5rem;">Mohon tunggu sebentar</p>
    </div>
  `;
}

async function showPaymentSuccess(order) {
  elements.modalTitle.textContent = 'Pembayaran Berhasil Dibuat!';
  
  // Generate QR Code
  let qrCodeHTML = '';
  try {
    const canvas = document.createElement('canvas');
    await QRCode.toCanvas(canvas, order.paymentUrl, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    qrCodeHTML = `<img src="${canvas.toDataURL()}" alt="Payment QR Code">`;
  } catch (error) {
    console.error('Failed to generate QR code:', error);
    qrCodeHTML = `<div style="width: 200px; height: 200px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; border-radius: 8px; margin: 0 auto; color: #666;">QR Code Error</div>`;
  }

  elements.modalBody.innerHTML = `
    <div class="success-state">
      <div class="success-icon">
        <i class="fas fa-check"></i>
      </div>
      <h3 style="color: var(--success); margin-bottom: 0.5rem;">Pesanan Berhasil Dibuat!</h3>
      <p style="color: var(--text-light); margin-bottom: 2rem; font-size: 0.9rem;">ID Pesanan: <strong>${order.id}</strong></p>

      <div class="qr-code-container">
        <h4 style="margin-bottom: 1rem; color: var(--text);">Scan QR Code untuk Pembayaran</h4>
        ${qrCodeHTML}
        <div style="margin-top: 1rem;">
          <button class="btn btn-secondary btn-small" onclick="downloadQRCode('${order.id}')">
            <i class="fas fa-download"></i> Download QR Code
          </button>
        </div>
      </div>

      <div class="instructions">
        <h4>Cara Pembayaran:</h4>
        <ol>
          <li>Scan QR Code di atas dengan aplikasi e-wallet Anda</li>
          <li>Pastikan jumlah pembayaran sesuai: ${formatPrice(order.amount)}</li>
          <li>Konfirmasi pembayaran di aplikasi e-wallet</li>
          <li>Tunggu notifikasi pembayaran berhasil</li>
        </ol>
      </div>

      <div class="order-details">
        <h4>
          Informasi Pesanan
          <button class="copy-btn" onclick="copyToClipboard('${order.id}')">
            <i class="fas fa-copy"></i> Copy ID
          </button>
        </h4>
        <div class="order-details-grid">
          <div>
            <span class="label">ID Pesanan:</span>
            <span class="value">${order.id}</span>
          </div>
          <div>
            <span class="label">Nama:</span>
            <span class="value">${order.customerName}</span>
          </div>
          <div>
            <span class="label">Email:</span>
            <span class="value">${order.customerEmail}</span>
          </div>
          <div>
            <span class="label">Phone:</span>
            <span class="value">${order.customerPhone}</span>
          </div>
          <div>
            <span class="label">Paket:</span>
            <span class="value">${order.packageData.name}</span>
          </div>
          <div>
            <span class="label">Total:</span>
            <span class="value" style="color: var(--primary);">${formatPrice(order.amount)}</span>
          </div>
        </div>
      </div>

      <div class="btn-group">
        <button class="btn btn-secondary" onclick="closePaymentModal()">Tutup</button>
        <button class="btn btn-primary" onclick="openPaymentLink('${order.paymentUrl}')">
          <i class="fas fa-external-link-alt"></i> Bayar di Browser
        </button>
      </div>
    </div>
  `;
}

function generatePaymentUrl(order) {
  const params = new URLSearchParams({
    amount: order.amount,
    name: order.customerName,
    email: order.customerEmail,
    phone: order.customerPhone,
    package: order.packageData.name,
    order_id: order.id
  });
  
  return `https://app.pakasir.com/api/transactioncreate/qris?api_key=jUp5Z5xlkujeYAJ3sRhmvPIoBsNlXUG3&${params.toString()}`;
}

function downloadQRCode(orderId) {
  const qrImg = elements.modalBody.querySelector('.qr-code-container img');
  if (qrImg) {
    const link = document.createElement('a');
    link.download = `qrcode-${orderId}.png`;
    link.href = qrImg.src;
    link.click();
    showToast('QR Code downloaded!');
  }
}

function openPaymentLink(url) {
  window.open(url, '_blank');
}

// ===== ADMIN PANEL FUNCTIONS =====
function openAdminLogin() {
  elements.adminLoginModal.classList.add('active');
  document.body.style.overflow = 'hidden';
  
  // Focus on username field
  setTimeout(() => {
    const usernameField = document.getElementById('adminUsername');
    if (usernameField) {
      usernameField.focus();
    }
  }, 100);
}

function closeAdminLogin() {
  elements.adminLoginModal.classList.remove('active');
  document.body.style.overflow = 'auto';
  
  // Reset form
  if (elements.adminLoginForm) {
    elements.adminLoginForm.reset();
  }
}

function handleAdminLogin(e) {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const username = formData.get('username').trim();
  const password = formData.get('password').trim();
  const rememberMe = formData.get('rememberMe') === 'on';
  
  // Validate inputs
  if (!username || !password) {
    showToast('Username dan password harus diisi', 'error');
    return;
  }
  
  // Validate credentials
  if (validateAdminCredentials(username, password)) {
    saveAdminAuth(rememberMe);
    closeAdminLogin();
    openAdminPanel();
    showToast('Login berhasil! Selamat datang, Admin!', 'success');
  } else {
    showToast('Username atau password salah', 'error');
    
    // Shake the form to indicate error
    const form = e.target;
    form.style.animation = 'shake 0.5s';
    setTimeout(() => {
      form.style.animation = '';
    }, 500);
  }
}

function handleAdminLogout() {
  if (confirm('Apakah Anda yakin ingin logout dari admin panel?')) {
    clearAdminAuth();
    closeAdminPanel();
    showToast('Logout berhasil', 'success');
  }
}

function toggleAdminPanel() {
  if (isAdminAuthenticated || checkAdminAuth()) {
    openAdminPanel();
  } else {
    openAdminLogin();
  }
}

function openAdminPanel() {
  elements.adminPanel.classList.add('active');
  document.body.style.overflow = 'hidden';
  loadAdminOrders();
}

function closeAdminPanel() {
  elements.adminPanel.classList.remove('active');
  document.body.style.overflow = 'auto';
}

function loadAdminOrders() {
  if (orders.length === 0) {
    elements.adminOrders.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
        <p>Belum ada pesanan</p>
      </div>
    `;
    return;
  }

  elements.adminOrders.innerHTML = orders.map(order => `
    <div class="order-item">
      <div class="order-header">
        <div class="order-info">
          <h3>${order.packageData.name}</h3>
          <p>${order.customerName}</p>
          <p class="order-id">ID: ${order.id}</p>
        </div>
        <div class="order-status">
          <span class="status-badge status-${order.status}">
            ${order.status === 'paid' ? 'Lunas' : order.status === 'failed' ? 'Gagal' : 'Pending'}
          </span>
          <button class="copy-btn" onclick="copyToClipboard('${order.id}')" title="Copy ID">
            <i class="fas fa-copy"></i>
          </button>
          <button class="copy-btn" onclick="deleteOrder('${order.id}')" title="Delete Order" style="background: var(--error); border-color: var(--error); color: white;">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
      
      <div class="order-details-admin">
        <div class="order-detail-item">
          <span class="label">Email</span>
          <span class="value">${order.customerEmail}</span>
        </div>
        <div class="order-detail-item">
          <span class="label">Phone</span>
          <span class="value">${order.customerPhone}</span>
        </div>
        <div class="order-detail-item">
          <span class="label">Amount</span>
          <span class="value">${formatPrice(order.amount)}</span>
        </div>
        <div class="order-detail-item">
          <span class="label">Date</span>
          <span class="value">${formatDate(order.createdAt)}</span>
        </div>
      </div>
      
      <div class="order-actions">
        ${order.status === 'pending' ? `
          <button class="btn btn-small btn-success" onclick="updateOrderStatus('${order.id}', 'paid')">
            <i class="fas fa-check"></i> Tandai Lunas
          </button>
          <button class="btn btn-small btn-danger" onclick="updateOrderStatus('${order.id}', 'failed')">
            <i class="fas fa-times"></i> Tandai Gagal
          </button>
        ` : ''}
        ${order.status === 'paid' ? `
          <button class="btn btn-small btn-warning" onclick="updateOrderStatus('${order.id}', 'pending')">
            <i class="fas fa-undo"></i> Kembali ke Pending
          </button>
        ` : ''}
        ${order.status === 'failed' ? `
          <button class="btn btn-small btn-warning" onclick="updateOrderStatus('${order.id}', 'pending')">
            <i class="fas fa-undo"></i> Kembali ke Pending
          </button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

function updateOrderStatus(orderId, newStatus) {
  const orderIndex = orders.findIndex(order => order.id === orderId);
  if (orderIndex !== -1) {
    orders[orderIndex].status = newStatus;
    saveOrders();
    loadAdminOrders();
    showToast(`Order status updated to ${newStatus}`, 'success');
  }
}

function deleteOrder(orderId) {
  if (confirm('Apakah Anda yakin ingin menghapus pesanan ini?')) {
    orders = orders.filter(order => order.id !== orderId);
    saveOrders();
    loadAdminOrders();
    showToast('Order deleted successfully', 'success');
  }
}

// ===== ANIMATION SETUP =====
function setupAnimations() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = entry.target.dataset.delay || 0;
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, parseFloat(delay) * 1000);
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.fade-in').forEach(el => {
    observer.observe(el);
  });
}

// ===== EVENT LISTENERS SETUP =====
function setupEventListeners() {
  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    elements.navbar.classList.toggle('scrolled', window.scrollY > 50);
    elements.backToTop.classList.toggle('visible', window.scrollY > 300);
  });

  // Mobile menu toggle
  elements.hamburger.addEventListener('click', () => {
    elements.navMenu.classList.toggle('active');
    const icon = elements.navMenu.classList.contains('active') ? 'fa-times' : 'fa-bars';
    elements.hamburger.innerHTML = `<i class="fas ${icon}"></i>`;
  });

  // Close mobile menu on link click
  elements.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }
      elements.navMenu.classList.remove('active');
      elements.hamburger.innerHTML = '<i class="fas fa-bars"></i>';
    });
  });

  // Theme toggle
  elements.themeToggle.addEventListener('click', () => {
    const currentTheme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
  });

  // Package toggle
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.package-container').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const packageType = btn.dataset.package;
      document.getElementById(`${packageType}-package`).classList.add('active');
    });
  });

  // FAQ toggle
  document.querySelectorAll('.faq-question').forEach(question => {
    question.addEventListener('click', () => {
      const faqItem = question.parentElement;
      const isActive = faqItem.classList.contains('active');
      
      document.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
      });
      
      if (!isActive) {
        faqItem.classList.add('active');
      }
    });
  });

  // Buy buttons
  document.querySelectorAll('.buy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const packageId = btn.dataset.paketId;
      const packageName = btn.dataset.paketName;
      const packagePrice = parseInt(btn.dataset.paketPrice);
      
      if (packageStock[packageId]) {
        const packageCard = btn.closest('.package-card');
        const packageData = {
          id: packageId,
          name: packageName,
          price: packagePrice,
          description: packageCard.querySelector('.package-description').textContent,
          specs: Array.from(packageCard.querySelectorAll('.package-specs li'))
            .map(li => li.textContent.trim())
        };
        openPaymentModal(packageData);
      } else {
        showToast('Stok habis', 'warning');
      }
    });
  });

  // Back to top
  elements.backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Modal close events
  elements.modalClose.addEventListener('click', closePaymentModal);
  elements.paymentModal.addEventListener('click', (e) => {
    if (e.target === elements.paymentModal) {
      closePaymentModal();
    }
  });

  // Admin login trigger
  if (elements.adminLoginTrigger) {
    elements.adminLoginTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      toggleAdminPanel();
    });
  }

  // Admin login form
  if (elements.adminLoginForm) {
    elements.adminLoginForm.addEventListener('submit', handleAdminLogin);
  }

  // Admin login modal close
  if (elements.adminLoginClose) {
    elements.adminLoginClose.addEventListener('click', closeAdminLogin);
  }

  // Admin login modal overlay click
  if (elements.adminLoginModal) {
    elements.adminLoginModal.addEventListener('click', (e) => {
      if (e.target === elements.adminLoginModal) {
        closeAdminLogin();
      }
    });
  }

  // Admin logout
  if (elements.adminLogout) {
    elements.adminLogout.addEventListener('click', handleAdminLogout);
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+A for admin panel (legacy shortcut)
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
      e.preventDefault();
      toggleAdminPanel();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
      if (elements.paymentModal.classList.contains('active')) {
        closePaymentModal();
      }
      if (elements.adminLoginModal.classList.contains('active')) {
        closeAdminLogin();
      }
      if (elements.adminPanel.classList.contains('active')) {
        closeAdminPanel();
      }
    }
    
    // Enter to submit login form
    if (e.key === 'Enter' && elements.adminLoginModal.classList.contains('active')) {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.id === 'adminUsername' || activeElement.id === 'adminPassword')) {
        e.preventDefault();
        if (elements.adminLoginForm) {
          elements.adminLoginForm.dispatchEvent(new Event('submit'));
        }
      }
    }
  });

  // Admin panel events
  if (elements.adminClose) {
    elements.adminClose.addEventListener('click', closeAdminPanel);
  }
  
  if (elements.adminPanel) {
    elements.adminPanel.addEventListener('click', (e) => {
      if (e.target === elements.adminPanel) {
        closeAdminPanel();
      }
    });
  }

  // Prevent form submission on enter in modal
  elements.paymentModal.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  });
}

// ===== INITIALIZATION =====
function init() {
  // Hide preloader after a short delay
  setTimeout(() => {
    elements.preloader.classList.add('hidden');
    document.body.style.overflow = 'auto';
    
    // Remove preloader from DOM after transition
    elements.preloader.addEventListener('transitionend', () => {
      elements.preloader.remove();
    });
  }, 1500);

  // Load saved theme
  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyTheme(savedTheme);

  // Check for existing admin session
  checkAdminAuth();

  // Load orders from localStorage
  loadOrders();

  // Setup all event listeners
  setupEventListeners();

  // Setup animations
  setupAnimations();

  // Setup smooth scrolling for all anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href').substring(1);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  console.log('🚀 Dapsz Store initialized successfully!');
  console.log('👤 Admin Login: Username: dapsz121, Password: dapsz082');
  console.log('🔑 Admin panel accessible via login button in footer');
  console.log('💡 Legacy shortcut Ctrl+Shift+A still works for desktop users');
}

// ===== MAKE FUNCTIONS GLOBALLY AVAILABLE =====
window.closePaymentModal = closePaymentModal;
window.downloadQRCode = downloadQRCode;
window.copyToClipboard = copyToClipboard;
window.openPaymentLink = openPaymentLink;
window.updateOrderStatus = updateOrderStatus;
window.deleteOrder = deleteOrder;

// ===== START THE APPLICATION =====
document.addEventListener('DOMContentLoaded', init);

// ===== ERROR HANDLING =====
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  showToast('An error occurred', 'error');
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
  showToast('An error occurred', 'error');
});