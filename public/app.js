const translations = {
    en: {
        welcome_back: "Welcome Back",
        enter_details: "Enter your details to access your account",
        email: "Email",
        password: "Password",
        sign_in: "Sign In",
        no_account: "Don't have an account?",
        sign_up: "Sign up",
        create_account: "Create Account",
        start_managing: "Start managing your finances today",
        full_name: "Full Name",
        create_account_btn: "Create Account",
        has_account: "Already have an account?",
        sign_in_link: "Sign in",
        sign_out: "Sign Out",
        dashboard: "Dashboard",
        overview: "Overview of your finances",
        total_balance: "Total Balance",
        total_income: "Total Income",
        total_expenses: "Total Expenses",
        add_transaction: "Add New Exchange",
        type: "Type",
        expense: "Expense",
        income: "Income",
        amount: "Amount",
        description: "Description",
        date: "Date",
        add_btn: "Add Transaction",
        recent_transactions: "Recent Transactions",
        no_transactions: "No transactions found.",
        desc_placeholder: "e.g. Groceries, Salary...",
        email_placeholder: "name@example.com",
        name_placeholder: "Jane Doe",
        hello_user: "Hello",
        invalid_login: "Invalid email or password.",
        email_exists: "Email already registered."
    },
    az: {
        welcome_back: "Yenidən Xoş Gəlmisiniz",
        enter_details: "Hesabınıza daxil olmaq üçün məlumatlarınızı doldurun",
        email: "E-poçt",
        password: "Şifrə",
        sign_in: "Daxil ol",
        no_account: "Hesabınız yoxdur?",
        sign_up: "Qeydiyyatdan keçin",
        create_account: "Hesab Yarat",
        start_managing: "Bu gün maliyyənizi idarə etməyə başlayın",
        full_name: "Tam Ad",
        create_account_btn: "Hesab Yarat",
        has_account: "Artıq hesabınız var?",
        sign_in_link: "Daxil ol",
        sign_out: "Çıxış",
        dashboard: "İdarə Paneli",
        overview: "Maliyyənizin icmalı",
        total_balance: "Ümumi Balans",
        total_income: "Ümumi Gəlir",
        total_expenses: "Ümumi Xərc",
        add_transaction: "Yeni Əməliyyat",
        type: "Növ",
        expense: "Xərc",
        income: "Gəlir",
        amount: "Məbləğ",
        description: "Təsvir",
        date: "Tarix",
        add_btn: "Əlavə Et",
        recent_transactions: "Son Əməliyyatlar",
        no_transactions: "Heç bir əməliyyat tapılmadı.",
        desc_placeholder: "məs. Ərzaq, Maaş...",
        email_placeholder: "ad@numune.com",
        name_placeholder: "Əli Əliyev",
        hello_user: "Salam",
        invalid_login: "Yanlış e-poçt və ya şifrə.",
        email_exists: "Bu e-poçt artıq mövcuddur."
    }
};

// The IP where the actual backend server is hosted
const isFile = window.location.protocol === 'file:';
const API_URL = isFile || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : `http://${window.location.hostname}:3000/api`;

// State Management
let STATE = {
    users: [], // Can deprecate but keeping for compatibility
    currentUser: JSON.parse(localStorage.getItem('trackflow_currentUser')) || null,
    transactions: [],
    currentDate: new Date(),
    language: localStorage.getItem('trackflow_lang') || 'en',
    currency: localStorage.getItem('trackflow_currency') || 'USD',
    listFilter: 'all' // can be 'all', 'income', or 'expense'
};

// DOM Elements
const views = {
    auth: document.getElementById('auth-section'),
    dashboard: document.getElementById('dashboard-section')
};

const authForms = {
    login: document.getElementById('login-form'),
    register: document.getElementById('register-form')
};

// Toggles & Selection Elements
const langSelects = document.querySelectorAll('.lang-select');
const currencySelect = document.getElementById('currency-select');
const currencySymbol = document.getElementById('currency-symbol');

const toRegisterBtn = document.getElementById('to-register');
const toLoginBtn = document.getElementById('to-login');
const logoutBtn = document.getElementById('logout-btn');
const userGreeting = document.getElementById('user-greeting');

const dashboardElements = {
    totalBalance: document.getElementById('total-balance'),
    totalIncome: document.getElementById('total-income'),
    totalExpense: document.getElementById('total-expense'),
    transactionList: document.getElementById('transaction-list'),
    transactionForm: document.getElementById('transaction-form'),
    transTypeToggles: document.querySelectorAll('.btn-toggle'),
    transTypeInput: document.getElementById('trans-type'),
    datePicker: document.getElementById('date-picker'),
    prevDateBtn: document.getElementById('prev-date'),
    nextDateBtn: document.getElementById('next-date'),
    filterCards: {
        'all': document.getElementById('filter-all'),
        'income': document.getElementById('filter-income'),
        'expense': document.getElementById('filter-expense')
    }
};

// I18N String translation function
const t = (key) => translations[STATE.language][key] || key;

const applyTranslations = () => {
    // Translate text nodes
    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    // Translate placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });

    // Sync Selects
    langSelects.forEach(select => select.value = STATE.language);

    // Greeting
    if (STATE.currentUser) {
        userGreeting.textContent = `${t('hello_user')}, ${STATE.currentUser.name.split(' ')[0]}`;
    }
};

const saveStateLocally = () => {
    localStorage.setItem('trackflow_currentUser', JSON.stringify(STATE.currentUser));
    localStorage.setItem('trackflow_lang', STATE.language);
    localStorage.setItem('trackflow_currency', STATE.currency);
};

const fetchTransactions = async () => {
    if (!STATE.currentUser) return;
    try {
        const response = await fetch(`${API_URL}/transactions/${STATE.currentUser.id}`);
        if (response.ok) {
            STATE.transactions = await response.json();
            updateDashboardUI();
        }
    } catch (e) {
        console.error("Could not fetch transactions: ", e);
    }
};

const generateId = () => Math.random().toString(36).substr(2, 9);

const formatCurrency = (amount) => {
    return new Intl.NumberFormat(STATE.language === 'az' ? 'az-AZ' : 'en-US', {
        style: 'currency',
        currency: STATE.currency,
        minimumFractionDigits: 2
    }).format(amount);
};

// Update Symbol
const updateCurrencySymbol = () => {
    currencySymbol.textContent = STATE.currency === 'USD' ? '$' : '₼';
};

// Language & Currency Listeners
langSelects.forEach(select => {
    select.addEventListener('change', (e) => {
        STATE.language = e.target.value;
        saveStateLocally();
        applyTranslations();
        if (STATE.currentUser) updateDashboardUI();
    });
});

currencySelect.value = STATE.currency;
currencySelect.addEventListener('change', (e) => {
    STATE.currency = e.target.value;
    saveStateLocally();
    updateCurrencySymbol();
    if (STATE.currentUser) updateDashboardUI();
});

// View Management
const showView = (viewName) => {
    Object.values(views).forEach(v => v.classList.remove('section-active'));
    views[viewName].classList.add('section-active');

    if (viewName === 'dashboard') {
        initDashboard();
    }
};

const switchAuthForm = (formName) => {
    Object.values(authForms).forEach(f => f.classList.remove('active'));
    authForms[formName].classList.add('active');
};

// Auth Actions
toRegisterBtn.addEventListener('click', (e) => { e.preventDefault(); switchAuthForm('register'); });
toLoginBtn.addEventListener('click', (e) => { e.preventDefault(); switchAuthForm('login'); });

authForms.register.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        if (response.ok) {
            const newUser = await response.json();
            STATE.currentUser = newUser;
            saveStateLocally();
            e.target.reset();
            showView('dashboard');
        } else {
            const errorData = await response.json();
            alert(t(errorData.message) || errorData.message);
        }
    } catch (error) {
        console.error('Registration failed:', error);
        alert('Registration failed. Please try again.');
    }
});

authForms.login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const user = await response.json();
            STATE.currentUser = user;
            saveStateLocally();
            e.target.reset();
            showView('dashboard');
        } else {
            const errorData = await response.json();
            alert(t(errorData.message) || errorData.message);
        }
    } catch (error) {
        console.error('Login failed:', error);
        alert('Login failed. Please try again.');
    }
});

logoutBtn.addEventListener('click', () => {
    STATE.currentUser = null;
    saveStateLocally();
    showView('auth');
});


// Dashboard Logic
const initDashboard = async () => {
    applyTranslations();
    updateCurrencySymbol();
    document.getElementById('trans-date').valueAsDate = new Date(); // default trans form date to today
    await fetchTransactions(); // Fetch active data directly from another PC's server backend!
    updateDashboardUI();
};

// Filter Cards Listeners
Object.keys(dashboardElements.filterCards).forEach(key => {
    dashboardElements.filterCards[key].addEventListener('click', () => {
        STATE.listFilter = key;
        updateDashboardUI();
    });
});

const updateDatePickerUI = () => {
    const year = STATE.currentDate.getFullYear();
    const month = String(STATE.currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(STATE.currentDate.getDate()).padStart(2, '0');
    dashboardElements.datePicker.value = `${year}-${month}-${day}`;
};

const getAllDailyTransactions = () => {
    const year = STATE.currentDate.getFullYear();
    const month = STATE.currentDate.getMonth();
    const day = STATE.currentDate.getDate();

    return STATE.transactions.filter(t => {
        const tDate = new Date(t.date);
        return t.userId === STATE.currentUser.id &&
            tDate.getFullYear() === year &&
            tDate.getMonth() === month &&
            tDate.getDate() === day;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
};

const updateDashboardUI = () => {
    updateDatePickerUI();

    // 1. Calculate and update summary cards for the specific day
    const allDailyTrans = getAllDailyTransactions();
    let income = 0;
    let expense = 0;

    allDailyTrans.forEach(trans => {
        if (trans.type === 'income') income += trans.amount;
        else expense += trans.amount;
    });

    const balance = income - expense;

    dashboardElements.totalBalance.textContent = formatCurrency(balance);
    dashboardElements.totalIncome.textContent = "+" + formatCurrency(income);
    dashboardElements.totalExpense.textContent = "-" + formatCurrency(expense);

    // 2. Apply active styling based on filter
    Object.keys(dashboardElements.filterCards).forEach(key => {
        dashboardElements.filterCards[key].classList.remove('active-filter');
    });
    dashboardElements.filterCards[STATE.listFilter].classList.add('active-filter');

    // 3. Filter history list based on active filter state
    let filteredTrans = allDailyTrans;
    if (STATE.listFilter === 'income') {
        filteredTrans = allDailyTrans.filter(t => t.type === 'income');
    } else if (STATE.listFilter === 'expense') {
        filteredTrans = allDailyTrans.filter(t => t.type === 'expense');
    }

    renderTransactionList(filteredTrans);
};

const renderTransactionList = (transactions) => {
    const listEl = dashboardElements.transactionList;
    listEl.innerHTML = '';

    if (transactions.length === 0) {
        listEl.innerHTML = `<div class="empty-state">${t('no_transactions')}</div>`;
        return;
    }

    transactions.forEach(trans => {
        const item = document.createElement('div');
        item.className = 'transaction-item';

        const langCode = STATE.language === 'az' ? 'az-AZ' : 'en-US';
        const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
        // Adding timezone offset to avoid JS date parsing off-by-one errors natively if needed, 
        // passing yyyy-mm-dd works mostly fine but new Date(string) uses UTC.
        // Let's just create dates properly:
        const tDateObj = new Date(trans.date);
        const fixedDateObj = new Date(tDateObj.getFullYear(), tDateObj.getMonth(), tDateObj.getDate());

        const formattedDate = fixedDateObj.toLocaleDateString(langCode, dateOptions);

        const icon = trans.type === 'expense' ? '−' : '+';
        const amountPrefix = trans.type === 'expense' ? '-' : '+';

        item.innerHTML = `
            <div class="trans-info">
                <div class="trans-icon ${trans.type}">${icon}</div>
                <div class="trans-details">
                    <p>${trans.description}</p>
                    <span class="trans-date">${formattedDate}</span>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 1rem;">
                <div class="trans-amount ${trans.type}">
                    ${amountPrefix}${formatCurrency(trans.amount)}
                </div>
                <button class="delete-btn" onclick="deleteTransaction('${trans.id}')">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                    </svg>
                </button>
            </div>
        `;
        listEl.appendChild(item);
    });
};

window.deleteTransaction = async (id) => {
    try {
        const response = await fetch(`${API_URL}/transactions/${id}`, { method: 'DELETE' });
        if (response.ok) {
            STATE.transactions = STATE.transactions.filter(t => t.id !== id);
            // Don't need to saveStateLocally because the transactions are fetched from the server!
            updateDashboardUI();
        }
    } catch (e) {
        console.error("Delete failed: ", e);
    }
};

dashboardElements.transTypeToggles.forEach(btn => {
    btn.addEventListener('click', (e) => {
        dashboardElements.transTypeToggles.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        dashboardElements.transTypeInput.value = e.target.dataset.type;
    });
});

dashboardElements.transactionForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const type = dashboardElements.transTypeInput.value;
    const amount = parseFloat(document.getElementById('trans-amount').value);
    const description = document.getElementById('trans-desc').value;
    const date = document.getElementById('trans-date').value;

    const newTrans = {
        userId: STATE.currentUser.id,
        type,
        amount,
        description,
        date
    };

    try {
        const response = await fetch(`${API_URL}/transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTrans)
        });

        if (response.ok) {
            const addedTrans = await response.json();
            STATE.transactions.push(addedTrans);

            // Jump to the transaction's specific date so user sees it added
            const transDate = new Date(date);
            STATE.currentDate = new Date(transDate.getFullYear(), transDate.getMonth(), transDate.getDate());

            updateDashboardUI();
            e.target.reset();
            document.getElementById('trans-date').valueAsDate = new Date();
        }
    } catch (err) {
        console.error("Failed to add transaction:", err);
    }
});

// Date navigation Logic
dashboardElements.datePicker.addEventListener('change', (e) => {
    if (!e.target.value) return;
    const [year, month, day] = e.target.value.split('-');
    STATE.currentDate = new Date(year, parseInt(month) - 1, parseInt(day));
    updateDashboardUI();
});

dashboardElements.prevDateBtn.addEventListener('click', () => {
    STATE.currentDate.setDate(STATE.currentDate.getDate() - 1);
    updateDashboardUI();
});

dashboardElements.nextDateBtn.addEventListener('click', () => {
    STATE.currentDate.setDate(STATE.currentDate.getDate() + 1);
    updateDashboardUI();
});

// Boot Initialize
applyTranslations();
if (STATE.currentUser) {
    showView('dashboard');
} else {
    showView('auth');
}
