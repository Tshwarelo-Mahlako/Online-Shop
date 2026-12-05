const role = sessionStorage.getItem('eliteDemoRole');
const email = sessionStorage.getItem('eliteDemoEmail');

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    window.setTimeout(() => toast.classList.remove('show'), 2200);
}

function parseOptions(value) {
    return [...new Set(value.split(',').map(option => option.trim()).filter(Boolean))];
}

const colorPalette = [
    { name: 'Black', hex: '#202020' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Charcoal', hex: '#4a4a4a' },
    { name: 'Gray', hex: '#858585' },
    { name: 'Red', hex: '#c83e4d' },
    { name: 'Orange', hex: '#ed8a3b' },
    { name: 'Yellow', hex: '#f2cf55' },
    { name: 'Pink', hex: '#e99bb5' },
    { name: 'Purple', hex: '#8055a0' },
    { name: 'Blue', hex: '#4a78c2' },
    { name: 'Navy', hex: '#253b65' },
    { name: 'Teal', hex: '#428f8c' },
    { name: 'Green', hex: '#4d7946' },
    { name: 'Sage', hex: '#9aaa85' },
    { name: 'Olive', hex: '#777b3b' },
    { name: 'Brown', hex: '#81563d' },
    { name: 'Tan', hex: '#bd9368' },
    { name: 'Beige', hex: '#d6c4a0' },
    { name: 'Sand', hex: '#c8b38c' },
    { name: 'Cream', hex: '#f1e8d3' }
];

function colorChoicesMarkup(selectedColors = []) {
    return colorPalette.map(color => `
            <label class="admin-color-choice">
                <input type="checkbox" name="colors" value="${color.name}" ${selectedColors.includes(color.name) ? 'checked' : ''}>
                <span class="admin-color-chip" style="--swatch-color: ${color.hex}" aria-hidden="true"></span>
                <span>${color.name}</span>
            </label>`).join('');
}

function colorPaletteMarkup(selectedColors = []) {
    return `<fieldset class="admin-color-fieldset product-form-wide">
        <legend>Available colors <span class="optional-label">(select all that apply)</span></legend>
        <div class="admin-color-palette">${colorChoicesMarkup(selectedColors)}
        </div>
    </fieldset>`;
}

function escapeAttribute(value) {
    return String(value ?? '').replace(/[&"'<>]/g, character => ({
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;',
        '<': '&lt;',
        '>': '&gt;'
    })[character]);
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            if (typeof reader.result !== 'string') {
                reject(new Error('The image could not be read.'));
                return;
            }
            resolve(reader.result);
        });
        reader.addEventListener('error', () => reject(reader.error || new Error('The image could not be read.')));
        reader.readAsDataURL(file);
    });
}

async function prepareProductImage(file) {
    if (!file || !file.type.startsWith('image/')) {
        throw new Error('Choose a valid image file.');
    }
    if (file.size > 10 * 1024 * 1024) {
        throw new Error('Choose an image smaller than 10 MB.');
    }

    const bitmap = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Your browser could not prepare this image.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        for (const quality of [0.82, 0.68, 0.54]) {
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
            if (blob && blob.size <= 900 * 1024) return readFileAsDataUrl(blob);
        }
        throw new Error('This image is too large to store in the browser. Choose a smaller picture.');
    } finally {
        bitmap.close();
    }
}

if (role !== 'admin' || email !== 'tshwarelo3@eliteshop.com') {
    window.location.replace('index.html');
} else {
    const productForm = document.getElementById('product-form');
    const productGrid = document.getElementById('admin-product-grid');
    const productTotal = document.getElementById('product-total');
    const adminProductSearch = document.getElementById('admin-product-search');
    const adminProductCategoryFilter = document.getElementById('admin-product-category-filter');
    const heroQuickAddProductBtn = document.getElementById('hero-quick-add-product-btn');
    const adminToolbarAddProductBtn = document.getElementById('admin-toolbar-add-product-btn');
    const adminAddProductDialog = document.getElementById('admin-add-product-dialog');
    const adminAddProductClose = document.getElementById('admin-add-product-close');
    const heroQuickOrdersBtn = document.getElementById('hero-quick-orders-btn');
    const heroQuickCustomersBtn = document.getElementById('hero-quick-customers-btn');
    const heroQuickDiagBtn = document.getElementById('hero-quick-diag-btn');
    const heroQuickStatsBtn = document.getElementById('hero-quick-stats-btn');
    const ordersMenuStatsBtn = document.getElementById('orders-menu-stats-btn');
    const kpiTotalRevenue = document.getElementById('kpi-total-revenue');
    const kpiRevenueOrders = document.getElementById('kpi-revenue-orders');
    const kpiUnshippedOrders = document.getElementById('kpi-unshipped-orders');
    const kpiOrdersSubtext = document.getElementById('kpi-orders-subtext');
    const kpiTotalProducts = document.getElementById('kpi-total-products');
    const kpiCategoriesCount = document.getElementById('kpi-categories-count');
    const kpiTotalCustomers = document.getElementById('kpi-total-customers');
    const kpiOnlineCustomers = document.getElementById('kpi-online-customers');
    const adminTimesButton = document.getElementById('admin-times-button');
    const heroQuickTimesBtn = document.getElementById('hero-quick-times-btn');
    const ordersMenuTimesBtn = document.getElementById('orders-menu-times-btn');
    const adminTimesDialog = document.getElementById('admin-times-dialog');
    const adminTimesClose = document.getElementById('admin-times-close');
    const adminTimesLiveClock = document.getElementById('admin-times-live-clock');
    const adminTimesLiveDate = document.getElementById('admin-times-live-date');
    const adminTimesStatusBadge = document.getElementById('admin-times-status-badge');
    const adminTimesStatusText = document.getElementById('admin-times-status-text');
    const adminTimesTabSchedule = document.getElementById('admin-times-tab-schedule');
    const adminTimesTabOrders = document.getElementById('admin-times-tab-orders');
    const adminTimesPanelSchedule = document.getElementById('admin-times-panel-schedule');
    const adminTimesPanelOrders = document.getElementById('admin-times-panel-orders');
    const adminTimesOrdersTabCount = document.getElementById('admin-times-orders-tab-count');
    const adminTimesOrdersSearch = document.getElementById('admin-times-orders-search');
    const adminTimesOrdersSummary = document.getElementById('admin-times-orders-summary');
    const adminTimesOrdersList = document.getElementById('admin-times-orders-list');
    let adminTimesClockTimer = null;
    let adminTimesCachedOrders = [];
    const btnClockAnalogue = document.getElementById('btn-clock-analogue');
    const btnClockDigital = document.getElementById('btn-clock-digital');
    const adminClockPopupOverlay = document.getElementById('admin-clock-popup-overlay');
    const adminClockPopupCard = document.getElementById('admin-clock-popup-card');
    const adminClockPopupTitle = document.getElementById('admin-clock-popup-title');
    const popupModeAnalogue = document.getElementById('popup-mode-analogue');
    const popupModeDigital = document.getElementById('popup-mode-digital');
    const adminClockPopupClose = document.getElementById('admin-clock-popup-close');
    const adminAnalogueView = document.getElementById('admin-analogue-view');
    const adminDigitalReadoutWrap = document.getElementById('admin-digital-readout-wrap');
    const analogueHourHand = document.getElementById('analogue-hour-hand');
    const analogueMinuteHand = document.getElementById('analogue-minute-hand');
    const analogueSecondHand = document.getElementById('analogue-second-hand');
    const clockHoursVal = document.getElementById('clock-hours-val');
    const clockMinutesVal = document.getElementById('clock-minutes-val');
    const clockSecondsVal = document.getElementById('clock-seconds-val');
    const clockMsVal = document.getElementById('clock-ms-val');
    const adminClockLocalDate = document.getElementById('admin-clock-local-date');
    const adminClockTzName = document.getElementById('admin-clock-tz-name');
    let clockPrecisionRafId = null;
    let clockPrecisionActiveMode = 'analogue';

    // Statistics & Analytics Graph Elements
    const adminStatisticsButton = document.getElementById('admin-statistics-button');
    const adminStatisticsDialog = document.getElementById('admin-statistics-dialog');
    const adminStatisticsClose = document.getElementById('admin-statistics-close');
    const adminStatsRefreshBtn = document.getElementById('admin-stats-refresh-btn');
    const btnChartModeRevenue = document.getElementById('btn-chart-mode-revenue');
    const btnChartModeVolume = document.getElementById('btn-chart-mode-volume');
    const revenueChartSvgContainer = document.getElementById('revenue-chart-svg-container');
    const revenueChartTooltip = document.getElementById('revenue-chart-tooltip');
    const revenueChartHeading = document.getElementById('revenue-chart-heading');
    const chartRevenueTotalPill = document.getElementById('chart-revenue-total-pill');
    const statsMetricGross = document.getElementById('stats-metric-gross');
    const statsMetricAov = document.getElementById('stats-metric-aov');
    const statsMetricPeak = document.getElementById('stats-metric-peak');
    const statsMetricCount = document.getElementById('stats-metric-count');
    const chartFulfillmentRateTag = document.getElementById('chart-fulfillment-rate-tag');
    const fulfillmentDonutContainer = document.getElementById('fulfillment-donut-container');
    const fulfillmentDonutLegend = document.getElementById('fulfillment-donut-legend');
    const chartCatalogValueTag = document.getElementById('chart-catalog-value-tag');
    const categoryBarsContainer = document.getElementById('category-bars-container');
    const chartCustomersOnlineTag = document.getElementById('chart-customers-online-tag');
    const customerStatsContainer = document.getElementById('customer-stats-container');
    let adminStatisticsOrders = [];
    let adminStatisticsDiagnostics = null;
    let adminStatisticsRevenueMode = 'revenue';

    let adminProductSearchQuery = '';
    let adminProductCategory = '';
    document.querySelector('[data-color-options]').innerHTML = colorChoicesMarkup();
    
    // Select all colors functionality
    const selectAllColorsCheckbox = document.getElementById('select-all-colors');
    const colorCheckboxes = document.querySelectorAll('input[name="colors"]');
    
    if (selectAllColorsCheckbox) {
        selectAllColorsCheckbox.addEventListener('change', (e) => {
            colorCheckboxes.forEach(checkbox => {
                checkbox.checked = e.target.checked;
            });
        });
    }
    
    // Update select all checkbox when individual checkboxes change
    colorCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            const allChecked = Array.from(colorCheckboxes).every(cb => cb.checked);
            if (selectAllColorsCheckbox) {
                selectAllColorsCheckbox.checked = allChecked;
            }
        });
    });
    
    const categoryForm = document.getElementById('category-form');
    const deliveryCalendarDialog = document.getElementById('delivery-calendar-dialog');
    const deliveryCalendarEyebrow = document.getElementById('delivery-calendar-eyebrow');
    const deliveryCalendarTitle = document.getElementById('delivery-calendar-title');
    const deliveryCalendarNotice = document.getElementById('delivery-calendar-notice');
    const tabCountUnshipped = document.getElementById('tab-count-unshipped');
    const tabCountTransit = document.getElementById('tab-count-transit');
    const tabCountDelivered = document.getElementById('tab-count-delivered');
    const ordersYearCalendar = document.getElementById('orders-year-calendar');
    const ordersCalendarYear = document.getElementById('orders-calendar-year');
    const ordersCalendarMonths = document.getElementById('orders-calendar-months');
    const selectedCalendarDateHeading = document.getElementById('selected-calendar-date');
    const deliveryOrderList = document.getElementById('delivery-order-list');
    const deliveryResultsCount = document.getElementById('delivery-results-count');
    const deliveryCalendarButton = document.getElementById('delivery-calendar-button');
    const ordersMenu = document.getElementById('orders-menu');
    const adminMessageButton = document.getElementById('admin-message-button');
    const adminMessageMenu = document.getElementById('admin-message-menu');
    const adminMessageDialog = document.getElementById('admin-message-dialog');
    const adminMessageForm = document.getElementById('admin-message-form');
    const adminMessageChannel = document.getElementById('admin-message-channel');
    const adminMessageEmailField = document.getElementById('admin-message-email-field');
    const adminMessagePhoneField = document.getElementById('admin-message-phone-field');
    const adminMessageSubjectField = document.getElementById('admin-message-subject-field');
    const adminMessageEmail = document.getElementById('admin-message-email');
    const adminMessagePhone = document.getElementById('admin-message-phone');
    const adminMessageSubject = document.getElementById('admin-message-subject');
    const adminMessageContent = document.getElementById('admin-message-content');
    const adminMessageSend = document.getElementById('admin-message-send');
    const adminMessageNotice = document.getElementById('admin-message-notice');
    const adminMessageResult = document.getElementById('admin-message-result');
    const adminChatLauncher = document.getElementById('admin-chat-launcher');
    const adminChatUnread = document.getElementById('admin-chat-unread');
    const adminChatPanel = document.getElementById('admin-chat-panel');
    const adminChatMessages = document.getElementById('admin-chat-messages');
    const adminChatForm = document.getElementById('admin-chat-form');
    const adminChatInput = document.getElementById('admin-chat-input');
    const adminChatEmojiToggle = document.getElementById('admin-chat-emoji-toggle');
    const adminChatEmojiMenu = document.getElementById('admin-chat-emoji-menu');
    const adminChatMicButton = document.getElementById('admin-chat-mic-button');
    const adminChatCustomers = document.getElementById('admin-chat-customers');
    const adminChatSearch = document.getElementById('admin-chat-search');
    const adminChatSelected = document.getElementById('admin-chat-selected');
    const adminChatAutoToggle = document.getElementById('admin-chat-auto-toggle');
    const adminChatAutoReply = document.getElementById('admin-chat-auto-reply');
    const purchaseHistoryButton = document.getElementById('purchase-history-button');
    const purchaseHistoryDialog = document.getElementById('purchase-history-dialog');
    const purchaseHistoryRows = document.getElementById('purchase-history-rows');
    const purchaseHistoryCompactRows = document.getElementById('purchase-history-compact-rows');
    const purchaseHistoryCardsList = document.getElementById('purchase-history-cards-list');
    const purchaseHistoryCount = document.getElementById('purchase-history-count');
    const phCopyTsvButton = document.getElementById('ph-copy-tsv-button');
    const refundRequestsButton = document.getElementById('refund-requests-button');
    const refundRequestsDialog = document.getElementById('refund-requests-dialog');
    const refundRequestsRows = document.getElementById('refund-requests-rows');
    const refundRequestsCount = document.getElementById('refund-requests-count');
    const refreshRefundRequestsButton = document.getElementById('refresh-refund-requests-button');
    const adminDiagnosticsButton = document.getElementById('admin-diagnostics-button');
    const adminDiagnosticsDialog = document.getElementById('admin-diagnostics-dialog');
    const adminDiagnosticsClose = document.getElementById('admin-diagnostics-close');
    const adminDiagnosticRefresh = document.getElementById('admin-diagnostic-refresh');
    const adminDiagnosticsGrid = document.getElementById('admin-diagnostics-grid');
    const diagnosticOverallDot = document.getElementById('diagnostic-overall-dot');
    const diagnosticOverallStatus = document.getElementById('diagnostic-overall-status');
    const diagnosticLastUpdated = document.getElementById('diagnostic-last-updated');
    const adminDiagTabOverview = document.getElementById('admin-diag-tab-overview');
    const adminDiagTabCustomers = document.getElementById('admin-diag-tab-customers');
    const adminDiagCustomersTabCount = document.getElementById('admin-diag-customers-tab-count');
    const adminDiagPanelOverview = document.getElementById('admin-diag-panel-overview');
    const adminDiagPanelCustomers = document.getElementById('admin-diag-panel-customers');
    const diagCustStatTotal = document.getElementById('diag-cust-stat-total');
    const diagCustStatOnline = document.getElementById('diag-cust-stat-online');
    const diagCustStatOffline = document.getElementById('diag-cust-stat-offline');
    const diagFilterCountAll = document.getElementById('diag-filter-count-all');
    const diagFilterCountOnline = document.getElementById('diag-filter-count-online');
    const diagFilterCountOffline = document.getElementById('diag-filter-count-offline');
    const adminDiagCustomerSearch = document.getElementById('admin-diag-customer-search');
    const adminDiagCustomersList = document.getElementById('admin-diag-customers-list');
    const adminCustomersNavButton = document.getElementById('admin-customers-nav-button');
    const adminDiagAddCustomerBtn = document.getElementById('admin-diag-add-customer-btn');
    const adminCustomerDialog = document.getElementById('admin-customer-dialog');
    const adminCustomerDialogClose = document.getElementById('admin-customer-dialog-close');
    const adminCustomerForm = document.getElementById('admin-customer-form');
    const adminCustomerDialogTitle = document.getElementById('admin-customer-dialog-title');
    const adminCustomerDialogEyebrow = document.getElementById('admin-customer-dialog-eyebrow');
    const adminCustId = document.getElementById('admin-cust-id');
    const adminCustName = document.getElementById('admin-cust-name');
    const adminCustEmail = document.getElementById('admin-cust-email');
    const adminCustPhone = document.getElementById('admin-cust-phone');
    const adminCustDob = document.getElementById('admin-cust-dob');
    const adminCustVerified = document.getElementById('admin-cust-verified');
    const adminCustPassword = document.getElementById('admin-cust-password');
    const adminCustPasswordHelp = document.getElementById('admin-cust-password-help');
    const adminCustSaveBtn = document.getElementById('admin-cust-save-btn');
    const adminCustCancelBtn = document.getElementById('admin-cust-cancel-btn');
    const adminCustomerDeleteDialog = document.getElementById('admin-customer-delete-dialog');
    const adminCustomerDeleteClose = document.getElementById('admin-customer-delete-close');
    const adminCustDelName = document.getElementById('admin-cust-del-name');
    const adminCustDelEmail = document.getElementById('admin-cust-del-email');
    const adminCustDelCancel = document.getElementById('admin-cust-del-cancel');
    const adminCustDelConfirm = document.getElementById('admin-cust-del-confirm');
    let customerIdPendingDeletion = null;
    let diagnosticCustomers = [];
    let diagnosticCustomerFilter = 'all';
    let diagnosticCustomerSearch = '';
    let selectedCalendarDate = localDateInputValue();
    let calendarYear = new Date().getFullYear();
    let adminCustomers = [];
    let activeChatCustomer = null;
    let adminChatPoll = null;
    let products = window.EliteCatalog.getProducts();

    function formatPurchaseDate(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
    }

    function formatChatTime(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
    }

    function renderAdminCustomers() {
        const query = adminChatSearch.value.trim().toLowerCase();
        const matchingCustomers = adminCustomers.filter(customer =>
            `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(query));
        if (!matchingCustomers.length) {
            const status = document.createElement('p');
            status.className = 'admin-inbox-status';
            status.textContent = query ? 'No matching customers.' : 'No verified customer accounts yet.';
            adminChatCustomers.replaceChildren(status);
            return;
        }
        const buttons = matchingCustomers.map(customer => {
            const button = document.createElement('button');
            button.className = 'admin-inbox-customer';
            button.type = 'button';
            button.dataset.customerId = String(customer.id);
            button.setAttribute('aria-current', String(activeChatCustomer?.id === customer.id));
            const avatar = document.createElement('span');
            avatar.className = 'admin-inbox-avatar';
            avatar.setAttribute('aria-hidden', 'true');
            avatar.textContent = customer.name.split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
            const copy = document.createElement('span');
            copy.className = 'admin-inbox-customer-copy';
            const name = document.createElement('strong');
            name.textContent = customer.name;
            const preview = document.createElement('small');
            preview.textContent = customer.lastMessage || customer.email;
            copy.append(name, preview);
            button.append(avatar, copy);
            return button;
        });
        adminChatCustomers.replaceChildren(...buttons);
    }

    function updateAdminUnreadBadge() {
        const seenMessages = JSON.parse(localStorage.getItem('eliteAdminChatSeenMessages') || '{}');
        const unreadCount = adminChatPanel.hidden
            ? adminCustomers.filter(customer => customer.lastSender === 'customer'
                && Number(customer.lastMessageId) > Number(seenMessages[customer.id] || 0)).length
            : 0;
        adminChatUnread.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
        adminChatUnread.hidden = unreadCount === 0;
        adminChatLauncher.setAttribute('aria-label', unreadCount
            ? `Open customer conversations, ${unreadCount} unread`
            : 'Open customer conversations');
    }

    function renderAdminConversation(messages) {
        const previousScrollTop = adminChatMessages.scrollTop;
        const shouldStickToBottom = adminChatMessages.scrollHeight - previousScrollTop - adminChatMessages.clientHeight < 48;
        if (!messages.length) {
            const empty = document.createElement('p');
            empty.className = 'admin-inbox-empty';
            empty.textContent = 'No messages yet. Start the conversation with this customer.';
            adminChatMessages.replaceChildren(empty);
            return;
        }
        const messageElements = messages.map(message => {
            const wrapper = document.createElement('article');
            wrapper.className = `admin-thread-message ${message.sender === 'admin' ? 'is-outgoing' : ''}`;
            const bubble = document.createElement('p');
            bubble.className = 'admin-thread-bubble';
            bubble.textContent = message.message;
            const meta = document.createElement('span');
            meta.className = 'admin-thread-meta';
            meta.textContent = `${message.sender === 'admin' ? 'ELITE team' : message.sender === 'assistant' ? 'Kyliee' : 'Customer'}${message.createdAt ? ` · ${formatChatTime(message.createdAt)}` : ''}`;
            wrapper.append(bubble, meta);
            return wrapper;
        });
        adminChatMessages.replaceChildren(...messageElements);
        adminChatMessages.scrollTop = shouldStickToBottom
            ? adminChatMessages.scrollHeight
            : Math.min(previousScrollTop, adminChatMessages.scrollHeight - adminChatMessages.clientHeight);
    }

    async function loadAdminCustomers() {
        const response = await fetch('/api/admin/conversations', {
            headers: { 'X-Admin-Email': email },
            cache: 'no-store'
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Customer conversations could not be loaded.');
        adminCustomers = result.customers;
        if (activeChatCustomer) {
            activeChatCustomer = adminCustomers.find(customer => customer.id === activeChatCustomer.id) || null;
        }
        renderAdminCustomers();
        updateAdminUnreadBadge();
    }

    async function loadAdminConversation(customer = activeChatCustomer) {
        if (!customer) return;
        const response = await fetch(`/api/admin/conversations/${customer.id}`, {
            headers: { 'X-Admin-Email': email },
            cache: 'no-store'
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'This customer conversation could not be loaded.');
        if (activeChatCustomer && activeChatCustomer.id !== customer.id) return;
        activeChatCustomer = result.customer;
        adminChatSelected.replaceChildren();
        const name = document.createElement('span');
        name.textContent = result.customer.name;
        const contact = document.createElement('small');
        contact.textContent = `${result.customer.email} · ${result.customer.phone}`;
        adminChatSelected.append(name, contact);
        adminChatAutoReply.checked = result.autoReplyEnabled;
        adminChatAutoToggle.hidden = false;
        adminChatInput.disabled = false;
        if (adminChatEmojiToggle) adminChatEmojiToggle.disabled = false;
        if (adminChatMicButton) adminChatMicButton.disabled = false;
        adminChatForm.querySelector('button[type="submit"]').disabled = false;
        renderAdminConversation(result.messages);
        renderAdminCustomers();
    }

    async function refreshAdminInbox() {
        await loadAdminCustomers();
        if (activeChatCustomer) await loadAdminConversation();
    }

    function closeAdminInbox() {
        adminChatPanel.hidden = true;
        document.getElementById('admin-chat-assistant').classList.remove('is-open');
        adminChatLauncher.setAttribute('aria-expanded', 'false');
        adminChatLauncher.hidden = false;
        if (isSpeechRecording && speechRecognition) {
            speechRecognition.stop();
        }
        if (adminChatEmojiMenu) {
            adminChatEmojiMenu.hidden = true;
            adminChatEmojiToggle?.setAttribute('aria-expanded', 'false');
        }
        updateAdminUnreadBadge();
    }

    async function openAdminInbox() {
        adminChatPanel.hidden = false;
        document.getElementById('admin-chat-assistant').classList.add('is-open');
        adminChatLauncher.setAttribute('aria-expanded', 'true');
        adminChatLauncher.hidden = true;
        updateAdminUnreadBadge();
        if (window.lucide) window.lucide.createIcons();
        try {
            await loadAdminCustomers();
            const seenMessages = JSON.parse(localStorage.getItem('eliteAdminChatSeenMessages') || '{}');
            for (const customer of adminCustomers) {
                if (customer.lastMessageId) seenMessages[customer.id] = customer.lastMessageId;
            }
            localStorage.setItem('eliteAdminChatSeenMessages', JSON.stringify(seenMessages));
            updateAdminUnreadBadge();
            if (!activeChatCustomer && adminCustomers.length) {
                activeChatCustomer = adminCustomers[0];
            }
            if (activeChatCustomer) await loadAdminConversation();
            if (!adminChatPoll) {
                adminChatPoll = window.setInterval(() => {
                    refreshAdminInbox().catch(error => console.warn(error.message));
                }, 3000);
            }
            if (activeChatCustomer) adminChatInput.focus();
        } catch (error) {
            const status = document.createElement('p');
            status.className = 'admin-inbox-status';
            status.textContent = error.message || 'Customer conversations could not be loaded.';
            adminChatCustomers.replaceChildren(status);
        }
    }

    function escapePhHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function getPhStatusClass(status) {
        const s = String(status || '').toLowerCase();
        if (s.includes('deliver')) return 'is-delivered';
        if (s.includes('transit')) return 'is-transit';
        if (s.includes('paid')) return 'is-paid';
        return 'is-processing';
    }

    function copyPhText(text, triggerEl, successText = 'Copied!') {
        if (!text) return;
        const doSuccess = () => {
            if (!triggerEl) return;
            const original = triggerEl.innerHTML;
            triggerEl.textContent = successText;
            triggerEl.style.pointerEvents = 'none';
            setTimeout(() => {
                triggerEl.innerHTML = original;
                triggerEl.style.pointerEvents = '';
                if (window.lucide) lucide.createIcons();
            }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(doSuccess).catch(() => fallbackCopy(text, doSuccess));
        } else {
            fallbackCopy(text, doSuccess);
        }
        function fallbackCopy(val, cb) {
            const ta = document.createElement('textarea');
            ta.value = val;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); cb(); } catch (e) { console.warn('Copy failed:', e); }
            document.body.removeChild(ta);
        }
    }

    let lastPurchaseHistoryTsv = '';

    function appendPurchaseCell(row, value) {
        const cell = document.createElement('td');
        cell.textContent = value === null || value === undefined || value === '' ? '—' : String(value);
        row.append(cell);
    }

    function renderPurchaseHistory(orders) {
        const rawRows = [];
        const compactRows = [];
        const cards = [];
        const tsvLines = [
            ['Order', 'Purchased item', 'Price', 'Qty', 'Order total', 'Customer', 'Delivery address', 'Delivery date', 'Status', 'Payment', 'Cell number', 'Email address', 'Purchased'].join('\t')
        ];

        let localOrders = [];
        try {
            const savedOrders = JSON.parse(localStorage.getItem('eliteShopOrders') || '[]');
            if (Array.isArray(savedOrders)) localOrders = savedOrders;
        } catch (error) {
            console.warn('Local order statuses could not be loaded:', error.message);
        }

        for (const order of orders) {
            const matchingLocalOrder = localOrders.find(candidate => candidate?.reference === order.reference);
            const status = matchingLocalOrder?.status || order.status || 'Processing';
            const items = Array.isArray(order.items) ? order.items : [];
            const paymentText = order.paymentMode === 'demo'
                ? 'Demo — no payment taken'
                : order.paymentStatus === 'paid' ? 'PayFast — paid' : order.status;
            const orderTotalNum = Number(order.total);
            const orderTotalText = Number.isFinite(orderTotalNum) ? `R${orderTotalNum.toFixed(2)}` : '—';
            const purchaseDateText = formatPurchaseDate(order.createdAt);

            for (const item of items.length ? items : [{}]) {
                const itemName = item.name || 'Item details unavailable';
                const variantSpecs = [
                    item.size ? `Size: ${item.size}` : '',
                    item.color ? `Color: ${item.color}` : ''
                ].filter(Boolean).join(' · ');
                const fullItemDesc = [itemName, variantSpecs].filter(Boolean).join(' · ');
                const quantity = Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 1;
                const priceNum = Number(item.price);
                const priceText = Number.isFinite(priceNum) ? `R${priceNum.toFixed(2)}` : '—';
                const statusClass = getPhStatusClass(status);

                // 1. TSV export row
                tsvLines.push([
                    order.reference || '—',
                    fullItemDesc,
                    priceText,
                    quantity,
                    orderTotalText,
                    order.customerName || '—',
                    order.deliveryAddress || '—',
                    order.deliveryDate || '—',
                    status,
                    paymentText,
                    order.phone || '—',
                    order.email || '—',
                    purchaseDateText
                ].join('\t'));

                // 2. Compact row (6 columns, strictly fits width, zero horizontal scroll)
                const tr = document.createElement('tr');

                // Col 1: Order & Date
                const tdOrder = document.createElement('td');
                const orderChip = document.createElement('span');
                orderChip.className = 'ph-order-code';
                orderChip.title = 'Click to copy order reference';
                orderChip.textContent = order.reference || '—';
                if (order.reference) {
                    orderChip.addEventListener('click', (e) => {
                        e.stopPropagation();
                        copyPhText(order.reference, orderChip, 'Copied!');
                    });
                }
                const dateDiv = document.createElement('div');
                dateDiv.className = 'ph-sub-text';
                dateDiv.innerHTML = `<i data-lucide="clock" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(purchaseDateText)}</span>`;
                tdOrder.append(orderChip, dateDiv);

                // Col 2: Purchased Item
                const tdItem = document.createElement('td');
                const itemNameEl = document.createElement('div');
                itemNameEl.className = 'ph-item-name';
                itemNameEl.textContent = itemName;
                tdItem.append(itemNameEl);
                if (variantSpecs) {
                    const varEl = document.createElement('div');
                    varEl.className = 'ph-item-variant';
                    varEl.textContent = variantSpecs;
                    tdItem.append(varEl);
                }

                // Col 3: Price & Qty
                const tdPrice = document.createElement('td');
                const priceEl = document.createElement('div');
                priceEl.className = 'ph-price-line';
                priceEl.innerHTML = `${escapePhHtml(priceText)} <span class="ph-qty-tag">&times; ${quantity}</span>`;
                const totalEl = document.createElement('div');
                totalEl.className = 'ph-total-line';
                totalEl.innerHTML = `Order total: <strong>${escapePhHtml(orderTotalText)}</strong>`;
                tdPrice.append(priceEl, totalEl);

                // Col 4: Customer & Contact
                const tdCust = document.createElement('td');
                const custNameEl = document.createElement('div');
                custNameEl.className = 'ph-cust-name';
                custNameEl.textContent = order.customerName || '—';
                tdCust.append(custNameEl);
                if (order.phone) {
                    const phoneEl = document.createElement('div');
                    phoneEl.className = 'ph-cust-contact';
                    phoneEl.innerHTML = `<a href="tel:${escapePhHtml(order.phone)}"><i data-lucide="phone" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(order.phone)}</span></a>`;
                    tdCust.append(phoneEl);
                }
                if (order.email) {
                    const emailEl = document.createElement('div');
                    emailEl.className = 'ph-cust-contact';
                    emailEl.innerHTML = `<a href="mailto:${escapePhHtml(order.email)}"><i data-lucide="mail" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(order.email)}</span></a>`;
                    tdCust.append(emailEl);
                }

                // Col 5: Delivery Details
                const tdDelivery = document.createElement('td');
                const addrEl = document.createElement('div');
                addrEl.className = 'ph-address';
                addrEl.textContent = order.deliveryAddress || '—';
                tdDelivery.append(addrEl);
                if (order.deliveryDate) {
                    const dateTag = document.createElement('div');
                    dateTag.className = 'ph-date-tag';
                    dateTag.innerHTML = `<i data-lucide="calendar" class="ph-sub-icon" aria-hidden="true"></i><span>Est: ${escapePhHtml(order.deliveryDate)}</span>`;
                    tdDelivery.append(dateTag);
                }

                // Col 6: Status & Payment
                const tdStatus = document.createElement('td');
                const statusPill = document.createElement('span');
                statusPill.className = `ph-status-pill ${statusClass}`;
                statusPill.textContent = status;
                const payEl = document.createElement('div');
                payEl.className = 'ph-payment-note';
                payEl.textContent = paymentText;
                tdStatus.append(statusPill, payEl);

                tr.append(tdOrder, tdItem, tdPrice, tdCust, tdDelivery, tdStatus);
                compactRows.push(tr);

                // 3. Card view block
                const card = document.createElement('div');
                card.className = 'ph-card';
                card.innerHTML = `
                    <div class="ph-card-header">
                        <div class="ph-card-ref-group">
                            <span class="ph-order-code" title="Click to copy order reference">${escapePhHtml(order.reference || '—')}</span>
                            <span class="ph-status-pill ${statusClass}">${escapePhHtml(status)}</span>
                        </div>
                        <div class="ph-card-meta-group">
                            <span class="ph-sub-text"><i data-lucide="clock" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(purchaseDateText)}</span></span>
                            <span class="ph-card-total-badge">Total: <strong>${escapePhHtml(orderTotalText)}</strong></span>
                        </div>
                    </div>
                    <div class="ph-card-grid">
                        <div class="ph-card-col">
                            <div class="ph-card-section-title">Purchased Item</div>
                            <div class="ph-item-name">${escapePhHtml(itemName)}</div>
                            ${variantSpecs ? `<div class="ph-item-variant">${escapePhHtml(variantSpecs)}</div>` : ''}
                            <div class="ph-price-line" style="margin-top:6px;">Price: ${escapePhHtml(priceText)} <span class="ph-qty-tag">&times; ${quantity}</span></div>
                        </div>
                        <div class="ph-card-col">
                            <div class="ph-card-section-title">Customer & Contact</div>
                            <div class="ph-cust-name">${escapePhHtml(order.customerName || '—')}</div>
                            ${order.phone ? `<div class="ph-cust-contact"><a href="tel:${escapePhHtml(order.phone)}"><i data-lucide="phone" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(order.phone)}</span></a></div>` : ''}
                            ${order.email ? `<div class="ph-cust-contact"><a href="mailto:${escapePhHtml(order.email)}"><i data-lucide="mail" class="ph-sub-icon" aria-hidden="true"></i><span>${escapePhHtml(order.email)}</span></a></div>` : ''}
                        </div>
                        <div class="ph-card-col">
                            <div class="ph-card-section-title">Delivery & Payment</div>
                            <div class="ph-address">${escapePhHtml(order.deliveryAddress || '—')}</div>
                            ${order.deliveryDate ? `<div class="ph-date-tag"><i data-lucide="calendar" class="ph-sub-icon" aria-hidden="true"></i><span>Est: ${escapePhHtml(order.deliveryDate)}</span></div>` : ''}
                            <div class="ph-payment-note" style="margin-top:6px;">Payment: ${escapePhHtml(paymentText)}</div>
                        </div>
                    </div>
                `;
                const cardChip = card.querySelector('.ph-order-code');
                if (cardChip && order.reference) {
                    cardChip.addEventListener('click', (e) => {
                        e.stopPropagation();
                        copyPhText(order.reference, cardChip, 'Copied!');
                    });
                }
                cards.push(card);

                // 4. Raw 13-columns row
                const rawTr = document.createElement('tr');
                appendPurchaseCell(rawTr, order.reference);
                appendPurchaseCell(rawTr, fullItemDesc);
                appendPurchaseCell(rawTr, priceText);
                appendPurchaseCell(rawTr, quantity);
                appendPurchaseCell(rawTr, orderTotalText);
                appendPurchaseCell(rawTr, order.customerName);
                appendPurchaseCell(rawTr, order.deliveryAddress);
                appendPurchaseCell(rawTr, order.deliveryDate);
                appendPurchaseCell(rawTr, status);
                appendPurchaseCell(rawTr, paymentText);
                appendPurchaseCell(rawTr, order.phone);
                appendPurchaseCell(rawTr, order.email);
                appendPurchaseCell(rawTr, purchaseDateText);
                rawRows.push(rawTr);
            }
        }

        lastPurchaseHistoryTsv = tsvLines.join('\n');

        // Populate Compact Table
        if (purchaseHistoryCompactRows) {
            if (compactRows.length) {
                purchaseHistoryCompactRows.replaceChildren(...compactRows);
            } else {
                const tr = document.createElement('tr');
                const td = document.createElement('td');
                td.colSpan = 6;
                td.style.textAlign = 'center';
                td.style.padding = '24px';
                td.textContent = 'No purchases have been saved yet.';
                tr.append(td);
                purchaseHistoryCompactRows.replaceChildren(tr);
            }
        }

        // Populate Cards
        if (purchaseHistoryCardsList) {
            if (cards.length) {
                purchaseHistoryCardsList.replaceChildren(...cards);
            } else {
                const empty = document.createElement('div');
                empty.style.textAlign = 'center';
                empty.style.padding = '24px';
                empty.textContent = 'No purchases have been saved yet.';
                purchaseHistoryCardsList.replaceChildren(empty);
            }
        }

        // Populate Raw Table
        if (purchaseHistoryRows) {
            if (rawRows.length) {
                purchaseHistoryRows.replaceChildren(...rawRows);
            } else {
                const tr = document.createElement('tr');
                const td = document.createElement('td');
                td.colSpan = 13;
                td.textContent = 'No purchases have been saved yet.';
                tr.append(td);
                purchaseHistoryRows.replaceChildren(tr);
            }
        }

        if (purchaseHistoryCount) {
            purchaseHistoryCount.textContent = `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · ${compactRows.length} purchased ${compactRows.length === 1 ? 'item' : 'items'}`;
        }

        if (window.lucide) lucide.createIcons();
    }

    async function loadPurchaseHistory() {
        if (purchaseHistoryCount) purchaseHistoryCount.textContent = 'Loading saved orders...';
        
        if (purchaseHistoryCompactRows) {
            const loadingTr = document.createElement('tr');
            const loadingTd = document.createElement('td');
            loadingTd.colSpan = 6;
            loadingTd.className = 'ph-loading-cell';
            loadingTd.style.textAlign = 'center';
            loadingTd.style.padding = '20px';
            loadingTd.textContent = 'Loading saved orders...';
            loadingTr.append(loadingTd);
            purchaseHistoryCompactRows.replaceChildren(loadingTr);
        }

        if (purchaseHistoryRows) {
            const loadingTr = document.createElement('tr');
            const loadingTd = document.createElement('td');
            loadingTd.colSpan = 13;
            loadingTd.textContent = 'Loading saved orders...';
            loadingTr.append(loadingTd);
            purchaseHistoryRows.replaceChildren(loadingTr);
        }

        const response = await fetch('/api/admin/orders', {
            headers: { 'X-Admin-Email': email },
            cache: 'no-store',
            credentials: 'same-origin'
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Purchase History is not available on the running server yet. Close the server window, start ELITE Shop Server from your desktop, then refresh this page.');
            }
            throw new Error(result.error || `Purchase history could not be loaded (HTTP ${response.status}).`);
        }
        if (!Array.isArray(result.orders)) throw new Error('The server returned invalid purchase history.');
        renderPurchaseHistory(result.orders);
    }

    // Purchase History View Switcher
    const phTabButtons = document.querySelectorAll('.ph-tab-button');
    const phViewWraps = {
        compact: document.getElementById('ph-wrap-compact'),
        cards: document.getElementById('ph-wrap-cards'),
        full: document.getElementById('ph-wrap-full')
    };

    function setPurchaseHistoryView(view) {
        phTabButtons.forEach(btn => {
            const isActive = btn.dataset.phView === view;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-selected', String(isActive));
        });
        Object.entries(phViewWraps).forEach(([v, wrap]) => {
            if (wrap) wrap.hidden = (v !== view);
        });
        if (window.lucide) lucide.createIcons();
    }

    phTabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.phView;
            setPurchaseHistoryView(view);
        });
    });

    if (phCopyTsvButton) {
        phCopyTsvButton.addEventListener('click', () => {
            if (!lastPurchaseHistoryTsv) {
                copyPhText('No order data loaded yet.', phCopyTsvButton, 'No data');
                return;
            }
            copyPhText(lastPurchaseHistoryTsv, phCopyTsvButton, 'Data Copied!');
        });
    }

    purchaseHistoryButton.addEventListener('click', () => {
        setPurchaseHistoryView('compact');
        purchaseHistoryDialog.showModal();
        loadPurchaseHistory().catch(error => {
            if (purchaseHistoryCount) purchaseHistoryCount.textContent = 'Purchase history could not be loaded.';
            const msg = error.message || 'Purchase history could not be loaded.';
            if (purchaseHistoryCompactRows) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 6;
                cell.style.padding = '20px';
                cell.style.textAlign = 'center';
                cell.textContent = msg;
                row.append(cell);
                purchaseHistoryCompactRows.replaceChildren(row);
            }
            if (purchaseHistoryRows) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 13;
                cell.textContent = msg;
                row.append(cell);
                purchaseHistoryRows.replaceChildren(row);
            }
        });
    });
    document.getElementById('purchase-history-close').addEventListener('click', () => purchaseHistoryDialog.close());
    purchaseHistoryDialog.addEventListener('click', event => {
        if (event.target === purchaseHistoryDialog) purchaseHistoryDialog.close();
    });

    if (refundRequestsButton) {
        refundRequestsButton.addEventListener('click', () => {
            refundRequestsDialog.showModal();
            loadRefundRequests();
        });
    }
    document.getElementById('refund-requests-close').addEventListener('click', () => refundRequestsDialog.close());
    refundRequestsDialog.addEventListener('click', event => {
        if (event.target === refundRequestsDialog) refundRequestsDialog.close();
    });
    if (refreshRefundRequestsButton) {
        refreshRefundRequestsButton.addEventListener('click', loadRefundRequests);
    }

    async function loadRefundRequests() {
        if (!refundRequestsRows) return;
        refundRequestsRows.innerHTML = '<tr><td colspan="4" class="ph-loading-cell">Loading refund requests...</td></tr>';
        try {
            const response = await fetch('/api/admin/refund-requests', {
                headers: { 'X-Admin-Email': email }
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Failed to load refund requests');
            }
            const orders = result.orders || [];
            if (refundRequestsCount) {
                refundRequestsCount.textContent = orders.length === 0 
                    ? 'No pending refund requests' 
                    : `${orders.length} pending refund request${orders.length === 1 ? '' : 's'}`;
            }
            if (orders.length === 0) {
                refundRequestsRows.innerHTML = '<tr><td colspan="4" class="ph-loading-cell">No pending refund requests</td></tr>';
                return;
            }
            refundRequestsRows.innerHTML = orders.map(order => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <strong>${order.reference}</strong><br>
                        <small>${new Date(order.createdAt).toLocaleDateString()}</small>
                    </td>
                    <td>
                        ${order.customerName}<br>
                        <small>${order.email}</small>
                    </td>
                    <td>R${order.total.toFixed(2)}</td>
                    <td>
                        <button class="secondary-button" data-refund-action="approve" data-reference="${order.reference}" style="margin-right: 8px;">Approve</button>
                        <button class="secondary-button" data-refund-action="reject" data-reference="${order.reference}">Reject</button>
                    </td>
                `;
                return row;
            }).join('');
            
            refundRequestsRows.querySelectorAll('button[data-refund-action]').forEach(button => {
                button.addEventListener('click', async (event) => {
                    const action = event.target.dataset.refundAction;
                    const reference = event.target.dataset.reference;
                    let reason = '';
                    if (action === 'reject') {
                        reason = prompt('Please provide a reason for rejecting this refund:');
                        if (reason === null) return;
                    }
                    if (action === 'approve' && !confirm('Are you sure you want to approve this refund?')) return;
                    
                    try {
                        const response = await fetch('/api/admin/process-refund', {
                            method: 'POST',
                            headers: { 
                                'Content-Type': 'application/json',
                                'X-Admin-Email': email
                            },
                            body: JSON.stringify({ reference, action, reason })
                        });
                        const result = await response.json();
                        if (response.ok) {
                            showToast(result.message);
                            loadRefundRequests();
                        } else {
                            showToast(result.error || 'Failed to process refund');
                        }
                    } catch (error) {
                        showToast('Failed to process refund. Please try again.');
                    }
                });
            });
        } catch (error) {
            if (refundRequestsCount) refundRequestsCount.textContent = 'Failed to load refund requests';
            refundRequestsRows.innerHTML = '<tr><td colspan="4" class="ph-loading-cell">Failed to load refund requests</td></tr>';
        }
    }

    async function loadSystemDiagnostics() {
        if (!adminDiagnosticsGrid) return;
        const startTime = performance.now();
        diagnosticOverallStatus.textContent = 'Running diagnostics...';
        diagnosticLastUpdated.textContent = 'Contacting server & checking services';
        diagnosticOverallDot.className = 'diagnostic-pulse-dot';

        let data = null;
        let latency = 0;
        let isServerOnline = false;

        try {
            const response = await fetch('/api/admin/diagnostics', {
                headers: { 'X-Admin-Email': email },
                cache: 'no-store'
            });
            latency = Math.round(performance.now() - startTime);
            if (response.ok) {
                data = await response.json();
                isServerOnline = true;
            } else {
                throw new Error(`HTTP ${response.status}`);
            }
        } catch (err) {
            latency = Math.round(performance.now() - startTime);
            isServerOnline = false;
        }

        const nowStr = new Date().toLocaleTimeString();

        if (isServerOnline && data) {
            const allOk = data.system.status === 'operational' && data.database.status === 'connected';
            const hasWarning = !data.email.verified || !data.payfast.configured || !data.sms.configured;
            
            diagnosticOverallDot.className = `diagnostic-pulse-dot ${allOk && !hasWarning ? '' : (allOk ? 'is-warning' : 'is-error')}`;
            diagnosticOverallStatus.textContent = allOk && !hasWarning 
                ? 'All Systems Operational' 
                : (allOk ? 'Operational (Services Active / Simulation Fallback)' : 'System Requires Attention');
            diagnosticLastUpdated.textContent = `Checked at ${nowStr} · Ping: ${latency}ms`;

            const formatUptime = (sec) => {
                const h = Math.floor(sec / 3600);
                const m = Math.floor((sec % 3600) / 60);
                const s = sec % 60;
                return `${h}h ${m}s`;
            };

            adminDiagnosticsGrid.innerHTML = `
                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="server"></i> Server & Node.js</div>
                        <span class="admin-diag-badge is-ok">ONLINE</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Uptime</span><span>${formatUptime(data.system.uptimeSeconds)}</span></div>
                        <div class="admin-diag-row"><span>Node Version</span><span>${data.system.nodeVersion}</span></div>
                        <div class="admin-diag-row"><span>Platform</span><span>${data.system.platform}</span></div>
                        <div class="admin-diag-row"><span>Memory (RSS / Heap)</span><span>${data.system.memoryMb.rss} MB / ${data.system.memoryMb.heapUsed} MB</span></div>
                        <div class="admin-diag-row"><span>Port</span><span>${data.system.port} (${data.system.env})</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="database"></i> SQLite Database</div>
                        <span class="admin-diag-badge is-ok">CONNECTED</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Engine</span><span>${data.database.engine}</span></div>
                        <div class="admin-diag-row"><span>Products in Store</span><span>${data.database.counts.products}</span></div>
                        <div class="admin-diag-row"><span>Total Orders</span><span>${data.database.counts.orders}</span></div>
                        <div class="admin-diag-row"><span>Customer Accounts</span><span>${data.database.counts.customers}</span></div>
                        <div class="admin-diag-row"><span>Chat Sessions / Messages</span><span>${data.database.counts.chatSessions} / ${data.database.counts.chatMessages}</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="mail"></i> Email Service (SMTP)</div>
                        <span class="admin-diag-badge ${data.email.verified ? 'is-ok' : (data.email.configured ? 'is-warn' : 'is-err')}">${data.email.verified ? 'VERIFIED' : (data.email.configured ? 'CONFIGURED' : 'NOT SET')}</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Status</span><span>${data.email.message}</span></div>
                        <div class="admin-diag-row"><span>Host & Port</span><span>${data.email.host}:${data.email.port}</span></div>
                        <div class="admin-diag-row"><span>User</span><span>${data.email.user}</span></div>
                        <div class="admin-diag-row"><span>Welcome Automation</span><span>Active on Register</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="message-square"></i> SMS & WhatsApp</div>
                        <span class="admin-diag-badge ${data.sms.configured ? 'is-ok' : 'is-warn'}">${data.sms.configured ? 'GATEWAY READY' : 'SIMULATED'}</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>SMS Provider</span><span>${data.sms.provider}</span></div>
                        <div class="admin-diag-row"><span>SMS Sender Number</span><span>${data.sms.fromPhone}</span></div>
                        <div class="admin-diag-row"><span>WhatsApp Channel</span><span>${data.whatsapp.mode}</span></div>
                        <div class="admin-diag-row"><span>WhatsApp Phone ID</span><span>${data.whatsapp.phoneNumberId}</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="credit-card"></i> PayFast Gateway</div>
                        <span class="admin-diag-badge ${data.payfast.configured ? 'is-ok' : 'is-warn'}">${data.payfast.configured ? 'READY' : 'SANDBOX / DEMO'}</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Merchant ID</span><span>${data.payfast.merchantId}</span></div>
                        <div class="admin-diag-row"><span>Payment Environment</span><span>${data.payfast.mode}</span></div>
                        <div class="admin-diag-row"><span>Passphrase Security</span><span>${data.payfast.passphrase ? 'Configured' : 'None'}</span></div>
                        <div class="admin-diag-row"><span>Instant Notifications (ITN)</span><span>Active</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="bot"></i> Kyliee AI Assistant</div>
                        <span class="admin-diag-badge ${data.aiAssistant.configured ? 'is-ok' : 'is-warn'}">${data.aiAssistant.configured ? 'ACTIVE' : 'SIMULATED / DEMO'}</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Provider</span><span>${data.aiAssistant.provider.toUpperCase()}</span></div>
                        <div class="admin-diag-row"><span>Model</span><span>${data.aiAssistant.model}</span></div>
                        <div class="admin-diag-row"><span>Catalog Grounding</span><span>Synchronized</span></div>
                        <div class="admin-diag-row"><span>Multimodal Vision & Docs</span><span>Supported</span></div>
                    </div>
                </div>
            `;

            if (data.customers) {
                diagnosticCustomers = data.customers.list || [];
                if (diagCustStatTotal) diagCustStatTotal.textContent = data.customers.total;
                if (diagCustStatOnline) diagCustStatOnline.textContent = data.customers.onlineCount;
                if (diagCustStatOffline) diagCustStatOffline.textContent = data.customers.offlineCount;
                if (diagFilterCountAll) diagFilterCountAll.textContent = data.customers.total;
                if (diagFilterCountOnline) diagFilterCountOnline.textContent = data.customers.onlineCount;
                if (diagFilterCountOffline) diagFilterCountOffline.textContent = data.customers.offlineCount;
                if (adminDiagCustomersTabCount) adminDiagCustomersTabCount.textContent = data.customers.total;
                renderDiagnosticCustomers();
            }
        } else {
            diagnosticOverallDot.className = 'diagnostic-pulse-dot is-warning';
            diagnosticOverallStatus.textContent = 'Server Unreachable (Offline Mode)';
            diagnosticLastUpdated.textContent = `Checked at ${nowStr} · Local diagnostics active`;

            const localProducts = window.EliteCatalog?.getProducts() || [];
            const speechSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

            adminDiagnosticsGrid.innerHTML = `
                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="server"></i> Web Server Connection</div>
                        <span class="admin-diag-badge is-warn">OFFLINE</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Status</span><span>Cannot reach backend HTTP server</span></div>
                        <div class="admin-diag-row"><span>Remedy</span><span>Run <code>node server.js</code> in workspace</span></div>
                        <div class="admin-diag-row"><span>Target Port</span><span>3000</span></div>
                    </div>
                </div>

                <div class="admin-diag-card">
                    <div class="admin-diag-card-head">
                        <div class="admin-diag-card-title"><i data-lucide="database"></i> Client Storage</div>
                        <span class="admin-diag-badge is-ok">ACTIVE</span>
                    </div>
                    <div class="admin-diag-details">
                        <div class="admin-diag-row"><span>Local Catalog Items</span><span>${localProducts.length} items</span></div>
                        <div class="admin-diag-row"><span>Speech Recognition API</span><span>${speechSupported ? 'Supported' : 'Not supported in this browser'}</span></div>
                        <div class="admin-diag-row"><span>Session User</span><span>${email || 'None'}</span></div>
                    </div>
                </div>
            `;

            if (adminDiagCustomersList) {
                adminDiagCustomersList.innerHTML = `
                    <p class="admin-diag-empty-notice" style="color: #b78103;">
                        Customer presence monitoring is offline because the backend server is unreachable.<br>
                        Start <code>node server.js</code> to view live customer presence and last online timestamps.
                    </p>
                `;
            }
        }

        if (typeof updateDashboardKpis === 'function') {
            updateDashboardKpis(data);
        }
        if (window.lucide) window.lucide.createIcons();
    }

    function formatLastOnlineDateTime(isoString) {
        if (!isoString) return 'Never recorded';
        const rawDate = isoString.includes('T') ? isoString : isoString.replace(' ', 'T') + 'Z';
        const date = new Date(rawDate);
        if (Number.isNaN(date.getTime())) return isoString;
        const datePart = date.toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
        const timePart = date.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        return `${datePart} at ${timePart}`;
    }

    function getCustomerInitials(name) {
        if (!name || typeof name !== 'string') return 'CU';
        const parts = name.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return 'CU';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function switchDiagnosticsTab(tabName) {
        if (tabName === 'customers') {
            adminDiagTabOverview?.classList.remove('is-active');
            adminDiagTabOverview?.setAttribute('aria-selected', 'false');
            adminDiagTabCustomers?.classList.add('is-active');
            adminDiagTabCustomers?.setAttribute('aria-selected', 'true');
            if (adminDiagPanelOverview) adminDiagPanelOverview.hidden = true;
            if (adminDiagPanelCustomers) adminDiagPanelCustomers.hidden = false;
        } else {
            adminDiagTabCustomers?.classList.remove('is-active');
            adminDiagTabCustomers?.setAttribute('aria-selected', 'false');
            adminDiagTabOverview?.classList.add('is-active');
            adminDiagTabOverview?.setAttribute('aria-selected', 'true');
            if (adminDiagPanelCustomers) adminDiagPanelCustomers.hidden = true;
            if (adminDiagPanelOverview) adminDiagPanelOverview.hidden = false;
        }
        if (window.lucide) window.lucide.createIcons();
    }

    function renderDiagnosticCustomers() {
        if (!adminDiagCustomersList) return;
        const search = diagnosticCustomerSearch.trim().toLowerCase();
        const filtered = diagnosticCustomers.filter(customer => {
            if (diagnosticCustomerFilter === 'online' && !customer.isOnline) return false;
            if (diagnosticCustomerFilter === 'offline' && customer.isOnline) return false;
            if (search) {
                const name = (customer.name || '').toLowerCase();
                const customerEmail = (customer.email || '').toLowerCase();
                const phone = (customer.phone || '').toLowerCase();
                if (!name.includes(search) && !customerEmail.includes(search) && !phone.includes(search)) {
                    return false;
                }
            }
            return true;
        });

        if (!filtered.length) {
            const emptyNotice = document.createElement('p');
            emptyNotice.className = 'admin-diag-empty-notice';
            emptyNotice.textContent = diagnosticCustomers.length === 0
                ? 'No registered customers found in database.'
                : 'No customers match your filter or search query.';
            adminDiagCustomersList.replaceChildren(emptyNotice);
            return;
        }

        const cards = filtered.map(customer => {
            const card = document.createElement('div');
            card.className = 'admin-diag-customer-card';

            const left = document.createElement('div');
            left.className = 'admin-diag-customer-left';

            const avatarWrap = document.createElement('div');
            avatarWrap.className = 'diag-avatar-wrap';
            const avatar = document.createElement('span');
            avatar.className = 'diag-avatar';
            avatar.textContent = getCustomerInitials(customer.name);
            const avatarDot = document.createElement('span');
            avatarDot.className = `diag-avatar-dot ${customer.isOnline ? 'is-online' : 'is-offline'}`;
            avatarWrap.append(avatar, avatarDot);

            const info = document.createElement('div');
            info.className = 'admin-diag-customer-info';

            const nameRow = document.createElement('div');
            nameRow.className = 'diag-customer-name-row';
            const nameEl = document.createElement('strong');
            nameEl.className = 'diag-customer-name';
            nameEl.textContent = customer.name;
            nameRow.append(nameEl);

            if (!customer.emailVerified) {
                const unverifiedBadge = document.createElement('span');
                unverifiedBadge.className = 'diag-customer-unverified';
                unverifiedBadge.textContent = 'Pending verification';
                nameRow.append(unverifiedBadge);
            }

            const meta = document.createElement('div');
            meta.className = 'diag-customer-meta';
            const orderLabel = customer.orderCount ? ` · ${customer.orderCount} order${customer.orderCount === 1 ? '' : 's'}` : '';
            const passwordDisplay = customer.passwordHash ? ` · Hash: ${customer.passwordHash.substring(0, 16)}...` : '';
            meta.textContent = `${customer.email} · ${customer.phone}${orderLabel}${passwordDisplay}`;

            info.append(nameRow, meta);
            left.append(avatarWrap, info);

            const right = document.createElement('div');
            right.className = 'admin-diag-customer-right';

            const presence = document.createElement('div');
            presence.className = 'diag-customer-presence';

            const statusBadge = document.createElement('span');
            statusBadge.className = `diag-status-badge ${customer.isOnline ? 'is-online' : 'is-offline'}`;
            statusBadge.textContent = customer.isOnline ? 'Online Now' : 'Offline';

            const timeLabel = document.createElement('span');
            timeLabel.className = 'diag-time-label';

            if (customer.isOnline) {
                timeLabel.innerHTML = '<i data-lucide="activity"></i> Active right now';
            } else {
                const formattedTime = formatLastOnlineDateTime(customer.lastActiveAt);
                timeLabel.innerHTML = `<i data-lucide="clock"></i> Last online: <strong>${formattedTime}</strong>`;
            }

            presence.append(statusBadge, timeLabel);

            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'diag-customer-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'diag-action-btn is-edit';
            editBtn.type = 'button';
            editBtn.title = `Edit customer info for ${customer.name}`;
            editBtn.innerHTML = '<i data-lucide="edit-3"></i><span>Edit</span>';
            editBtn.addEventListener('click', () => openEditCustomerModal(customer));

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'diag-action-btn is-delete';
            deleteBtn.type = 'button';
            deleteBtn.title = `Delete account for ${customer.name}`;
            deleteBtn.innerHTML = '<i data-lucide="trash-2"></i><span>Delete</span>';
            deleteBtn.addEventListener('click', () => openDeleteCustomerModal(customer));

            const chatBtn = document.createElement('button');
            chatBtn.className = 'diag-chat-action-btn';
            chatBtn.type = 'button';
            chatBtn.title = `Message ${customer.name} in Kyliee inbox`;
            chatBtn.innerHTML = '<i data-lucide="message-square"></i><span>Chat</span>';
            chatBtn.addEventListener('click', () => {
                adminDiagnosticsDialog?.close();
                let chatCust = adminCustomers.find(c => c.id === customer.id || (c.email && c.email.toLowerCase() === customer.email.toLowerCase()));
                if (!chatCust) {
                    chatCust = { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone };
                    adminCustomers.unshift(chatCust);
                }
                activeChatCustomer = chatCust;
                if (typeof openAdminInbox === 'function') {
                    openAdminInbox();
                }
            });

            actionsWrap.append(editBtn, deleteBtn, chatBtn);
            right.append(presence, actionsWrap);
            card.append(left, right);
            return card;
        });

        adminDiagCustomersList.replaceChildren(...cards);
        if (window.lucide) window.lucide.createIcons();
    }

    function openCreateCustomerModal() {
        if (!adminCustomerDialog) return;
        adminCustomerForm.reset();
        adminCustId.value = '';
        adminCustomerDialogTitle.textContent = 'New Customer Account';
        adminCustomerDialogEyebrow.textContent = 'Create Customer';
        adminCustPassword.required = true;
        adminCustPasswordHelp.textContent = 'For new accounts, enter an initial password (min. 8 characters).';
        adminCustSaveBtn.textContent = 'Create Customer';
        adminCustomerDialog.showModal();
        adminCustName.focus();
    }

    function openEditCustomerModal(customer) {
        if (!adminCustomerDialog) return;
        adminCustomerForm.reset();
        adminCustId.value = customer.id;
        adminCustName.value = customer.name || '';
        adminCustEmail.value = customer.email || '';
        adminCustPhone.value = customer.phone || '';
        adminCustDob.value = customer.dateOfBirth || '';
        adminCustVerified.value = customer.emailVerified ? '1' : '0';
        adminCustomerDialogTitle.textContent = `Edit ${customer.name}`;
        adminCustomerDialogEyebrow.textContent = 'Update Customer Info';
        adminCustPassword.value = '';
        adminCustPassword.required = false;
        adminCustPasswordHelp.textContent = 'Leave blank to keep existing password, or enter a new password (min. 8 characters).';
        adminCustSaveBtn.textContent = 'Save Changes';
        adminCustomerDialog.showModal();
        adminCustName.focus();
    }

    function openDeleteCustomerModal(customer) {
        if (!adminCustomerDeleteDialog) return;
        customerIdPendingDeletion = customer.id;
        adminCustDelName.textContent = customer.name;
        adminCustDelEmail.textContent = customer.email;
        adminCustomerDeleteDialog.showModal();
    }

    if (adminDiagAddCustomerBtn) {
        adminDiagAddCustomerBtn.addEventListener('click', () => openCreateCustomerModal());
    }
    if (adminCustomerDialogClose) {
        adminCustomerDialogClose.addEventListener('click', () => adminCustomerDialog?.close());
    }
    if (adminCustCancelBtn) {
        adminCustCancelBtn.addEventListener('click', () => adminCustomerDialog?.close());
    }
    if (adminCustomerDialog) {
        adminCustomerDialog.addEventListener('click', event => {
            if (event.target === adminCustomerDialog) adminCustomerDialog.close();
        });
    }

    if (adminCustomerForm) {
        adminCustomerForm.addEventListener('submit', async event => {
            event.preventDefault();
            const id = adminCustId.value.trim();
            const isEdit = Boolean(id);
            const name = adminCustName.value.trim();
            const customerEmail = adminCustEmail.value.trim().toLowerCase();
            const phone = adminCustPhone.value.trim();
            const dateOfBirth = adminCustDob.value;
            const emailVerified = adminCustVerified.value === '1';
            const password = adminCustPassword.value;

            if (isEdit && password && password.length < 8) {
                showToast('Password must be at least 8 characters long.');
                return;
            }

            adminCustSaveBtn.disabled = true;
            adminCustSaveBtn.textContent = isEdit ? 'Saving...' : 'Creating...';

            try {
                const url = isEdit ? `/api/admin/customers/${id}` : '/api/admin/customers';
                const method = isEdit ? 'PUT' : 'POST';
                const payload = {
                    name,
                    email: customerEmail,
                    phone,
                    dateOfBirth,
                    emailVerified,
                    ...(password ? { password } : {})
                };

                const response = await fetch(url, {
                    method,
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Admin-Email': email
                    },
                    body: JSON.stringify(payload)
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(result.error || 'Failed to save customer account.');

                showToast(result.message || (isEdit ? 'Customer updated successfully.' : 'Customer created successfully.'));
                adminCustomerDialog.close();
                await loadSystemDiagnostics();
                if (typeof loadAdminCustomers === 'function') loadAdminCustomers().catch(() => {});
            } catch (err) {
                showToast(err.message || 'Operation failed.');
            } finally {
                adminCustSaveBtn.disabled = false;
                adminCustSaveBtn.textContent = isEdit ? 'Save Changes' : 'Create Customer';
            }
        });
    }

    if (adminCustomerDeleteClose) {
        adminCustomerDeleteClose.addEventListener('click', () => adminCustomerDeleteDialog?.close());
    }
    if (adminCustDelCancel) {
        adminCustDelCancel.addEventListener('click', () => adminCustomerDeleteDialog?.close());
    }
    if (adminCustomerDeleteDialog) {
        adminCustomerDeleteDialog.addEventListener('click', event => {
            if (event.target === adminCustomerDeleteDialog) adminCustomerDeleteDialog.close();
        });
    }

    if (adminCustDelConfirm) {
        adminCustDelConfirm.addEventListener('click', async () => {
            if (!customerIdPendingDeletion) return;
            adminCustDelConfirm.disabled = true;
            adminCustDelConfirm.textContent = 'Deleting...';
            try {
                const response = await fetch(`/api/admin/customers/${customerIdPendingDeletion}`, {
                    method: 'DELETE',
                    headers: { 'X-Admin-Email': email }
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(result.error || 'Failed to delete customer.');

                showToast(result.message || 'Customer account deleted.');
                adminCustomerDeleteDialog?.close();
                customerIdPendingDeletion = null;
                await loadSystemDiagnostics();
                if (typeof loadAdminCustomers === 'function') loadAdminCustomers().catch(() => {});
            } catch (err) {
                showToast(err.message || 'Deletion failed.');
            } finally {
                adminCustDelConfirm.disabled = false;
                adminCustDelConfirm.textContent = 'Delete Account';
            }
        });
    }

    if (adminCustomersNavButton && adminDiagnosticsDialog) {
        adminCustomersNavButton.addEventListener('click', () => {
            adminDiagnosticsDialog.showModal();
            switchDiagnosticsTab('customers');
            loadSystemDiagnostics();
        });
    }

    if (adminDiagTabOverview && adminDiagTabCustomers) {
        adminDiagTabOverview.addEventListener('click', () => switchDiagnosticsTab('overview'));
        adminDiagTabCustomers.addEventListener('click', () => switchDiagnosticsTab('customers'));
    }
    if (adminDiagCustomerSearch) {
        adminDiagCustomerSearch.addEventListener('input', (event) => {
            diagnosticCustomerSearch = event.target.value;
            renderDiagnosticCustomers();
        });
    }
    document.querySelectorAll('.admin-diag-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.admin-diag-filter-btn').forEach(b => b.classList.remove('is-active'));
            btn.classList.add('is-active');
            diagnosticCustomerFilter = btn.dataset.filter || 'all';
            if (diagnosticCustomerFilter === 'top') {
                loadTopCustomers();
            } else {
                renderDiagnosticCustomers();
            }
        });
    });

    async function loadTopCustomers() {
        if (!adminDiagCustomersList) return;
        adminDiagCustomersList.innerHTML = '<p class="admin-diag-empty-notice">Loading top customers...</p>';
        
        try {
            const response = await fetch('/api/admin/top-customers', {
                headers: { 'X-Admin-Email': email }
            });
            const result = await response.json();
            if (response.ok && Array.isArray(result.customers)) {
                renderTopCustomers(result.customers);
            } else {
                adminDiagCustomersList.innerHTML = '<p class="admin-diag-empty-notice">Failed to load top customers.</p>';
            }
        } catch (error) {
            adminDiagCustomersList.innerHTML = '<p class="admin-diag-empty-notice">Failed to load top customers.</p>';
        }
    }

    function renderTopCustomers(customers) {
        if (!adminDiagCustomersList) return;
        
        if (customers.length === 0) {
            adminDiagCustomersList.innerHTML = '<p class="admin-diag-empty-notice">No customer data available yet.</p>';
            return;
        }

        adminDiagCustomersList.innerHTML = customers.map(customer => {
            const totalSpent = Number(customer.total_spent_cents) / 100;
            const orderCount = Number(customer.order_count);
            const isOnline = customer.is_online === 1;
            const lastActive = customer.last_active_at ? formatLastOnlineDateTime(customer.last_active_at) : 'Never';
            
            return `
                <article class="admin-diag-customer-card" style="border-left: 4px solid #2e7d32;">
                    <div class="admin-diag-customer-left">
                        <div class="admin-diag-customer-avatar">
                            <strong>${(customer.name || 'Unknown').charAt(0).toUpperCase()}</strong>
                        </div>
                        <div class="admin-diag-customer-info">
                            <div class="admin-diag-customer-name">${escapeHtml(customer.name || 'Unknown')}</div>
                            <div class="admin-diag-customer-email">${escapeHtml(customer.email || '')}</div>
                            <div class="admin-diag-customer-stats">
                                <span><strong>${orderCount}</strong> orders</span>
                                <span>·</span>
                                <span><strong>R${totalSpent.toFixed(2)}</strong> spent</span>
                            </div>
                        </div>
                    </div>
                    <div class="admin-diag-customer-right">
                        <div class="diag-customer-presence">
                            <span class="diag-status-badge ${isOnline ? 'is-online' : 'is-offline'}">${isOnline ? 'Online Now' : 'Offline'}</span>
                            <span class="diag-time-label">${isOnline ? '<i data-lucide="activity"></i> Active right now' : `<i data-lucide="clock"></i> Last: <strong>${lastActive}</strong>`}</span>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
        
        lucide.createIcons();
    }

    if (adminDiagnosticsButton && adminDiagnosticsDialog) {
        adminDiagnosticsButton.addEventListener('click', () => {
            adminDiagnosticsDialog.showModal();
            loadSystemDiagnostics();
        });
        if (adminDiagnosticsClose) {
            adminDiagnosticsClose.addEventListener('click', () => adminDiagnosticsDialog.close());
        }
        adminDiagnosticsDialog.addEventListener('click', event => {
            if (event.target === adminDiagnosticsDialog) adminDiagnosticsDialog.close();
        });
        if (adminDiagnosticRefresh) {
            adminDiagnosticRefresh.addEventListener('click', () => loadSystemDiagnostics());
        }
    }

    // Low stock dialog
    const adminLowstockButton = document.getElementById('admin-lowstock-button');
    const adminLowstockDialog = document.getElementById('admin-lowstock-dialog');
    const adminLowstockClose = document.getElementById('admin-lowstock-close');

    if (adminLowstockButton && adminLowstockDialog) {
        adminLowstockButton.addEventListener('click', async () => {
            adminLowstockDialog.showModal();
            await loadLowStockProducts();
        });
        if (adminLowstockClose) {
            adminLowstockClose.addEventListener('click', () => adminLowstockDialog.close());
        }
        adminLowstockDialog.addEventListener('click', event => {
            if (event.target === adminLowstockDialog) adminLowstockDialog.close();
        });
    }

    async function loadLowStockProducts() {
        const list = document.getElementById('lowstock-list');
        if (!list) return;
        list.innerHTML = '<p style="padding: 20px; text-align: center;">Loading...</p>';
        
        try {
            const response = await fetch('/api/products/lowstock');
            const result = await response.json();
            if (response.ok && Array.isArray(result.products)) {
                if (result.products.length === 0) {
                    list.innerHTML = '<p style="padding: 20px; text-align: center;">No products with low stock.</p>';
                } else {
                    list.innerHTML = result.products.map(product => `
                        <div style="padding: 12px; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <strong>${product.name}</strong>
                                <br><small>Category: ${product.category || 'N/A'}</small>
                            </div>
                            <div style="text-align: right;">
                                <strong style="color: #c62828;">${product.stock} units</strong>
                            </div>
                        </div>
                    `).join('');
                }
            } else {
                list.innerHTML = '<p style="padding: 20px; text-align: center;">Failed to load low stock products.</p>';
            }
        } catch (error) {
            list.innerHTML = '<p style="padding: 20px; text-align: center;">Failed to load low stock products.</p>';
        }
    }

    function updateLiveTimesClock() {
        if (!adminTimesLiveClock) return;
        const now = new Date();
        const sastTimeStr = now.toLocaleTimeString('en-GB', { timeZone: 'Africa/Johannesburg' });
        const sastDateStr = now.toLocaleDateString('en-GB', {
            timeZone: 'Africa/Johannesburg',
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        adminTimesLiveClock.textContent = `${sastTimeStr} SAST`;
        if (adminTimesLiveDate) adminTimesLiveDate.textContent = sastDateStr;

        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Africa/Johannesburg',
            hour: 'numeric',
            minute: 'numeric',
            weekday: 'short',
            hour12: false
        }).formatToParts(now);

        const hourPart = Number(parts.find(p => p.type === 'hour')?.value || 0);
        const weekdayPart = parts.find(p => p.type === 'weekday')?.value;
        const isWeekend = weekdayPart === 'Sat' || weekdayPart === 'Sun';
        const isOpen = !isWeekend && hourPart >= 8 && hourPart < 17;

        if (adminTimesStatusBadge && adminTimesStatusText) {
            if (isOpen) {
                adminTimesStatusBadge.className = 'admin-times-status-badge is-open';
                adminTimesStatusText.textContent = 'Store Open · Dispatch Active';
            } else {
                adminTimesStatusBadge.className = 'admin-times-status-badge is-closed';
                adminTimesStatusText.textContent = isWeekend
                    ? 'Weekend Pause · Dispatch Resumes Monday'
                    : 'After Hours · Orders Queue for Next Dispatch';
            }
        }
    }

    function switchTimesTab(tabName) {
        if (tabName === 'orders') {
            adminTimesTabSchedule?.classList.remove('is-active');
            adminTimesTabSchedule?.setAttribute('aria-selected', 'false');
            adminTimesTabOrders?.classList.add('is-active');
            adminTimesTabOrders?.setAttribute('aria-selected', 'true');
            if (adminTimesPanelSchedule) adminTimesPanelSchedule.hidden = true;
            if (adminTimesPanelOrders) adminTimesPanelOrders.hidden = false;
            loadTimesOrders();
        } else {
            adminTimesTabOrders?.classList.remove('is-active');
            adminTimesTabOrders?.setAttribute('aria-selected', 'false');
            adminTimesTabSchedule?.classList.add('is-active');
            adminTimesTabSchedule?.setAttribute('aria-selected', 'true');
            if (adminTimesPanelOrders) adminTimesPanelOrders.hidden = true;
            if (adminTimesPanelSchedule) adminTimesPanelSchedule.hidden = false;
        }
        if (window.lucide) window.lucide.createIcons();
    }

    async function loadTimesOrders() {
        if (!adminTimesOrdersList) return;
        adminTimesOrdersList.innerHTML = '<p style="padding: 20px; text-align: center; color: var(--muted); font-size: 12px;">Loading scheduled order deliveries...</p>';

        let orders = [];
        try {
            const response = await fetch('/api/admin/orders', {
                headers: { 'X-Admin-Email': email },
                cache: 'no-store'
            }).catch(() => null);

            if (response && response.ok) {
                const result = await response.json().catch(() => ({}));
                if (Array.isArray(result.orders)) orders = result.orders;
            } else {
                const saved = JSON.parse(localStorage.getItem('eliteShopOrders') || '[]');
                if (Array.isArray(saved)) orders = saved;
            }
        } catch (err) {
            console.warn('Could not load orders for times dialog:', err.message);
        }

        adminTimesCachedOrders = orders;
        renderTimesOrders();
    }

    function renderTimesOrders() {
        if (!adminTimesOrdersList) return;
        const query = (adminTimesOrdersSearch?.value || '').trim().toLowerCase();
        const filtered = adminTimesCachedOrders.filter(order => {
            if (!query) return true;
            const searchStr = `${order.reference || ''} ${order.customer || ''} ${order.deliveryDate || ''} ${order.status || ''}`.toLowerCase();
            return searchStr.includes(query);
        });

        if (adminTimesOrdersTabCount) adminTimesOrdersTabCount.textContent = String(adminTimesCachedOrders.length);
        if (adminTimesOrdersSummary) {
            adminTimesOrdersSummary.textContent = `${filtered.length} of ${adminTimesCachedOrders.length} ${adminTimesCachedOrders.length === 1 ? 'order' : 'orders'} scheduled`;
        }

        if (!filtered.length) {
            adminTimesOrdersList.innerHTML = `
                <div class="empty-state" style="padding: 24px 14px; text-align: center;">
                    <p style="margin: 0; color: var(--muted); font-size: 12px;">${adminTimesCachedOrders.length === 0 ? 'No orders recorded in system yet.' : 'No orders match your search query.'}</p>
                </div>
            `;
            return;
        }

        const cards = filtered.map(order => {
            const card = document.createElement('div');
            card.className = 'admin-times-order-card';

            const info = document.createElement('div');
            info.className = 'admin-times-order-info';
            const title = document.createElement('strong');
            title.textContent = `Order ${order.reference || '#'} · ${order.customer || 'Guest'}`;
            const meta = document.createElement('span');
            const itemsSummary = Array.isArray(order.items) && order.items.length
                ? order.items.map(it => `${it.quantity || 1}x ${it.name || 'item'}`).join(', ')
                : '1 item';
            const placedAt = order.createdAt ? formatPurchaseDate(order.createdAt) : 'Recently';
            meta.textContent = `${itemsSummary} · Ordered: ${placedAt}`;
            info.append(title, meta);

            const badgeWrap = document.createElement('div');
            badgeWrap.className = 'admin-times-order-time-badge';
            const dateSpan = document.createElement('span');
            dateSpan.className = 'admin-times-order-date';
            dateSpan.textContent = order.deliveryDate ? `Delivery: ${order.deliveryDate}` : 'Date unassigned';

            const statusPill = document.createElement('span');
            const st = (order.status || 'unshipped').toLowerCase();
            statusPill.className = `admin-times-order-status ${st}`;
            statusPill.textContent = st === 'in-transit' ? 'In Transit' : st;

            badgeWrap.append(dateSpan, statusPill);
            card.append(info, badgeWrap);
            return card;
        });

        adminTimesOrdersList.replaceChildren(...cards);
        if (window.lucide) window.lucide.createIcons();
    }

    function openTimesDialog(tab = 'schedule') {
        if (!adminTimesDialog) return;
        adminTimesDialog.showModal();
        updateLiveTimesClock();
        if (!adminTimesClockTimer) {
            adminTimesClockTimer = window.setInterval(updateLiveTimesClock, 1000);
        }
        switchTimesTab(tab);
        loadTimesOrders();
    }

    if (adminTimesButton) {
        adminTimesButton.addEventListener('click', () => openTimesDialog('schedule'));
    }
    if (heroQuickTimesBtn) {
        heroQuickTimesBtn.addEventListener('click', () => openTimesDialog('schedule'));
    }
    if (ordersMenuTimesBtn) {
        ordersMenuTimesBtn.addEventListener('click', () => {
            ordersMenu.hidden = true;
            deliveryCalendarButton.setAttribute('aria-expanded', 'false');
            openTimesDialog('schedule');
        });
    }
    if (adminTimesClose) {
        adminTimesClose.addEventListener('click', () => {
            closeClockPrecisionPopup();
            adminTimesDialog?.close();
            if (adminTimesClockTimer) {
                window.clearInterval(adminTimesClockTimer);
                adminTimesClockTimer = null;
            }
        });
    }
    if (adminTimesDialog) {
        adminTimesDialog.addEventListener('click', event => {
            if (event.target === adminTimesDialog) {
                closeClockPrecisionPopup();
                adminTimesDialog.close();
                if (adminTimesClockTimer) {
                    window.clearInterval(adminTimesClockTimer);
                    adminTimesClockTimer = null;
                }
            }
        });
    }
    if (adminTimesTabSchedule && adminTimesTabOrders) {
        adminTimesTabSchedule.addEventListener('click', () => switchTimesTab('schedule'));
        adminTimesTabOrders.addEventListener('click', () => switchTimesTab('orders'));
    }
    if (adminTimesOrdersSearch) {
        adminTimesOrdersSearch.addEventListener('input', renderTimesOrders);
    }

    function updatePrecisionClock() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const ms = now.getMilliseconds();

        if (clockHoursVal) clockHoursVal.textContent = String(hours).padStart(2, '0');
        if (clockMinutesVal) clockMinutesVal.textContent = String(minutes).padStart(2, '0');
        if (clockSecondsVal) clockSecondsVal.textContent = String(seconds).padStart(2, '0');
        if (clockMsVal) clockMsVal.textContent = String(ms).padStart(3, '0');

        if (clockPrecisionActiveMode === 'analogue') {
            const secondAngle = ((seconds + ms / 1000) / 60) * 360;
            const minuteAngle = ((minutes + seconds / 60 + ms / 60000) / 60) * 360;
            const hourAngle = (((hours % 12) + minutes / 60 + seconds / 3600) / 12) * 360;

            if (analogueSecondHand) analogueSecondHand.setAttribute('transform', `rotate(${secondAngle.toFixed(2)} 100 100)`);
            if (analogueMinuteHand) analogueMinuteHand.setAttribute('transform', `rotate(${minuteAngle.toFixed(2)} 100 100)`);
            if (analogueHourHand) analogueHourHand.setAttribute('transform', `rotate(${hourAngle.toFixed(2)} 100 100)`);
        }

        if (adminClockLocalDate) {
            adminClockLocalDate.textContent = now.toLocaleDateString(undefined, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        if (adminClockTzName) {
            try {
                adminClockTzName.textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
            } catch {
                adminClockTzName.textContent = 'Local Time';
            }
        }

        if (adminClockPopupOverlay && !adminClockPopupOverlay.hidden) {
            clockPrecisionRafId = window.requestAnimationFrame(updatePrecisionClock);
        }
    }

    function setClockPrecisionMode(mode) {
        clockPrecisionActiveMode = mode;
        if (mode === 'digital') {
            if (adminClockPopupTitle) adminClockPopupTitle.textContent = 'Digital Local Time';
            if (popupModeDigital) popupModeDigital.classList.add('is-active');
            if (popupModeAnalogue) popupModeAnalogue.classList.remove('is-active');
            if (adminAnalogueView) adminAnalogueView.hidden = true;
            if (adminDigitalReadoutWrap) adminDigitalReadoutWrap.classList.add('is-digital-mode');
        } else {
            if (adminClockPopupTitle) adminClockPopupTitle.textContent = 'Analogue Local Time';
            if (popupModeAnalogue) popupModeAnalogue.classList.add('is-active');
            if (popupModeDigital) popupModeDigital.classList.remove('is-active');
            if (adminAnalogueView) adminAnalogueView.hidden = false;
            if (adminDigitalReadoutWrap) adminDigitalReadoutWrap.classList.remove('is-digital-mode');
        }
    }

    function openClockPrecisionPopup(initialMode = 'analogue') {
        if (!adminClockPopupOverlay) return;
        setClockPrecisionMode(initialMode);
        adminClockPopupOverlay.hidden = false;
        if (clockPrecisionRafId) {
            window.cancelAnimationFrame(clockPrecisionRafId);
            clockPrecisionRafId = null;
        }
        clockPrecisionRafId = window.requestAnimationFrame(updatePrecisionClock);
        if (window.lucide) window.lucide.createIcons();
    }

    function closeClockPrecisionPopup() {
        if (!adminClockPopupOverlay) return;
        adminClockPopupOverlay.hidden = true;
        if (clockPrecisionRafId) {
            window.cancelAnimationFrame(clockPrecisionRafId);
            clockPrecisionRafId = null;
        }
    }

    if (btnClockAnalogue) {
        btnClockAnalogue.addEventListener('click', () => openClockPrecisionPopup('analogue'));
    }
    if (btnClockDigital) {
        btnClockDigital.addEventListener('click', () => openClockPrecisionPopup('digital'));
    }
    if (popupModeAnalogue) {
        popupModeAnalogue.addEventListener('click', () => setClockPrecisionMode('analogue'));
    }
    if (popupModeDigital) {
        popupModeDigital.addEventListener('click', () => setClockPrecisionMode('digital'));
    }
    if (adminClockPopupClose) {
        adminClockPopupClose.addEventListener('click', closeClockPrecisionPopup);
    }
    if (adminClockPopupOverlay) {
        adminClockPopupOverlay.addEventListener('click', event => {
            if (event.target === adminClockPopupOverlay) {
                closeClockPrecisionPopup();
            }
        });
    }

    async function fetchDatabaseProducts() {
        const response = await fetch('/api/products');
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not load saved products.');
        products = [...products.filter(product => !product.id), ...result.products];
        renderAdminProducts();
        if (typeof updateDashboardKpis === 'function') updateDashboardKpis();
    }

    async function requestProductChange(url, method, product) {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'X-Admin-Email': email
            },
            ...(product ? { body: JSON.stringify(product) } : {})
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not save the product.');
        return result.product;
    }

    function saveLocalProducts(nextProducts) {
        window.EliteCatalog.saveProducts(nextProducts.filter(product => !product.id));
    }

    function notifyDatabaseProductsChanged() {
        try {
            localStorage.setItem('eliteShopDatabaseProductsUpdated', String(Date.now()));
        } catch (error) {
            console.error('Could not notify other shop tabs about product changes:', error);
        }
    }

    function localDateInputValue(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function renderOrderCards(matchingOrders, emptyMessage, view) {
        if (!matchingOrders.length) {
            const emptyState = document.createElement('p');
            emptyState.className = 'delivery-empty-state';
            emptyState.textContent = emptyMessage;
            deliveryOrderList.replaceChildren(emptyState);
            return;
        }

        const cards = matchingOrders.map(order => {
            const card = document.createElement('article');
            card.className = 'delivery-order-card';
            const heading = document.createElement('div');
            heading.className = 'delivery-order-heading';
            const reference = document.createElement('strong');
            reference.textContent = order.reference;
            const total = document.createElement('strong');
            const orderTotal = Number(order.total ?? order.subtotal ?? 0);
            total.textContent = Number.isFinite(orderTotal) ? `R${orderTotal.toFixed(2)}` : 'R0.00';
            heading.append(reference, total);

            const customer = document.createElement('p');
            customer.textContent = `${order.customerName || 'Customer'} · ${order.email || 'No email'}`;
            const address = document.createElement('p');
            address.textContent = order.deliveryAddress || 'Delivery address was not saved for this order.';
            const items = document.createElement('p');
            const itemsList = Array.isArray(order.items) ? order.items : [];
            items.textContent = itemsList.map(item =>
                `${item.name || 'Item'} × ${Number.isInteger(item.quantity) ? item.quantity : 1}`
            ).join(', ') || 'No item details saved.';
            const status = document.createElement('p');
            status.className = 'delivery-order-status';
            const rawStatus = (order.status || order.fulfillmentStatus || 'unshipped');
            status.textContent = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);

            const normalizedStatus = rawStatus.toLowerCase();
            const currentTrackingStatus = /delivered|complete/.test(normalizedStatus) ? 'Delivered'
                : /in transit|in-transit|shipped/.test(normalizedStatus) ? 'In transit'
                    : /dispatched/.test(normalizedStatus) ? 'Dispatched'
                        : /processing|preparing/.test(normalizedStatus) ? 'Processing'
                            : 'Order placed';
            const trackingForm = document.createElement('form');
            trackingForm.className = 'delivery-order-tracking-form';
            const trackingLabel = document.createElement('label');
            trackingLabel.textContent = 'Update order status';
            const trackingSelect = document.createElement('select');
            trackingSelect.setAttribute('aria-label', `Tracking status for order ${order.reference}`);
            ['Order placed', 'Processing', 'Dispatched', 'In transit', 'Delivered'].forEach(trackingStatus => {
                const option = document.createElement('option');
                option.value = trackingStatus;
                option.textContent = trackingStatus;
                option.selected = trackingStatus === currentTrackingStatus;
                trackingSelect.append(option);
            });
            trackingLabel.append(trackingSelect);
            const trackingSubmit = document.createElement('button');
            trackingSubmit.type = 'submit';
            trackingSubmit.textContent = 'Save status';
            trackingForm.append(trackingLabel, trackingSubmit);
            trackingForm.addEventListener('submit', async event => {
                event.preventDefault();
                try {
                    const newStatus = trackingSelect.value;
                    let savedOrders = [];
                    try {
                        savedOrders = JSON.parse(localStorage.getItem('eliteShopOrders') || '[]');
                        if (!Array.isArray(savedOrders)) savedOrders = [];
                    } catch (e) {}

                    let localMatch = savedOrders.find(savedOrder => savedOrder.reference === order.reference);
                    if (!localMatch) {
                        localMatch = {
                            reference: order.reference,
                            email: order.email,
                            customerName: order.customerName,
                            deliveryAddress: order.deliveryAddress,
                            deliveryDate: order.deliveryDate,
                            items: order.items,
                            total: order.total,
                            createdAt: order.createdAt,
                            status: newStatus,
                            fulfillmentStatus: newStatus.toLowerCase().replace(/\s+/g, '-')
                        };
                        savedOrders.push(localMatch);
                    } else {
                        if (localMatch.status === newStatus) {
                            showToast('This order already has that tracking status.');
                            return;
                        }
                        localMatch.status = newStatus;
                        localMatch.fulfillmentStatus = newStatus.toLowerCase().replace(/\s+/g, '-');
                    }
                    localStorage.setItem('eliteShopOrders', JSON.stringify(savedOrders));

                    if (Array.isArray(adminStatisticsOrders)) {
                        const statsMatch = adminStatisticsOrders.find(o => o.reference === order.reference);
                        if (statsMatch) {
                            statsMatch.status = newStatus;
                            statsMatch.fulfillmentStatus = newStatus.toLowerCase().replace(/\s+/g, '-');
                        }
                    }

                    trackingSubmit.disabled = true;
                    trackingSubmit.textContent = 'Saving...';

                    fetch('/api/order-status-email', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            email: order.email,
                            name: order.customerName || '',
                            reference: order.reference,
                            status: newStatus
                        })
                    }).then(async response => {
                        const result = await response.json().catch(() => ({}));
                        if (!response.ok) {
                            showToast(result.error || `Status saved, but notification email for ${order.reference} could not be sent.`);
                        } else {
                            showToast(`Status updated and notification sent for ${order.reference}`);
                        }
                    }).catch(() => {
                        showToast(`Status updated locally for ${order.reference}`);
                    }).finally(async () => {
                        trackingSubmit.disabled = false;
                        trackingSubmit.textContent = 'Save status';
                        await renderDeliveryOrders(currentFulfillmentView);
                        updateDashboardKpis();
                    });
                } catch (error) {
                    showToast(error.message || 'Could not update this order status.');
                }
            });
            card.append(heading, customer, address, items, status, trackingForm);
            return card;
        });
        deliveryOrderList.replaceChildren(...cards);
    }

    function statusGroup(order) {
        const status = (order.status || order.fulfillmentStatus || '').toLowerCase();
        if (/\b(not shipped|unshipped|pending|processing|order placed|preparing)\b/.test(status)) return 'unshipped';
        if (/\b(delivered|complete|completed)\b/.test(status)) return 'delivered';
        if (/\b(in transit|in-transit|shipped|dispatched)\b/.test(status)) return 'in-transit';
        return 'unshipped';
    }

    function renderYearCalendar(orders) {
        const dateStatuses = new Map();
        const dateOrderCounts = new Map();
        orders.forEach(order => {
            if (typeof order.deliveryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(order.deliveryDate)) {
                if (!dateStatuses.has(order.deliveryDate)) dateStatuses.set(order.deliveryDate, new Set());
                dateStatuses.get(order.deliveryDate).add(statusGroup(order));
                dateOrderCounts.set(order.deliveryDate, (dateOrderCounts.get(order.deliveryDate) || 0) + 1);
            }
        });

        ordersCalendarYear.textContent = String(calendarYear);
        const monthCards = Array.from({ length: 12 }, (_, month) => {
            const monthCard = document.createElement('section');
            monthCard.className = 'orders-calendar-month';
            const monthTitle = document.createElement('h4');
            monthTitle.textContent = new Date(calendarYear, month, 1).toLocaleDateString(undefined, { month: 'long' });
            monthCard.append(monthTitle);

            const monthGrid = document.createElement('div');
            monthGrid.className = 'orders-calendar-month-grid';
            ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((weekday, index) => {
                const weekdayLabel = document.createElement('span');
                weekdayLabel.className = 'orders-calendar-weekday';
                weekdayLabel.setAttribute('aria-label', ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][index]);
                weekdayLabel.textContent = weekday;
                monthGrid.append(weekdayLabel);
            });

            const firstWeekday = new Date(calendarYear, month, 1).getDay();
            const daysInMonth = new Date(calendarYear, month + 1, 0).getDate();
            for (let blank = 0; blank < firstWeekday; blank += 1) {
                const spacer = document.createElement('span');
                spacer.setAttribute('aria-hidden', 'true');
                monthGrid.append(spacer);
            }
            for (let day = 1; day <= daysInMonth; day += 1) {
                const date = `${calendarYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const statuses = dateStatuses.get(date) || new Set();
                const dayButton = document.createElement('button');
                dayButton.type = 'button';
                dayButton.className = 'orders-calendar-day';
                dayButton.dataset.calendarDate = date;
                const dateOrderCount = dateOrderCounts.get(date) || 0;
                const dayNumber = document.createElement('span');
                dayNumber.className = 'orders-calendar-day-number';
                dayNumber.textContent = String(day);
                dayButton.append(dayNumber);
                dayButton.setAttribute('aria-pressed', String(date === selectedCalendarDate));
                if (dateOrderCount) {
                    const orderCount = document.createElement('span');
                    orderCount.className = 'orders-calendar-order-count';
                    orderCount.setAttribute('aria-hidden', 'true');
                    orderCount.textContent = String(dateOrderCount);
                    dayButton.append(orderCount);
                }
                if (statuses.size) {
                    const marker = document.createElement('span');
                    marker.className = 'orders-calendar-day-markers';
                    marker.setAttribute('aria-hidden', 'true');
                    statuses.forEach(status => {
                        const dot = document.createElement('span');
                        dot.className = `orders-calendar-legend-dot ${status}`;
                        marker.append(dot);
                    });
                    dayButton.append(marker);
                }
                const statusNames = [...statuses].map(status => ({
                    unshipped: 'not shipped yet',
                    'in-transit': 'in transit',
                    delivered: 'delivered'
                })[status]);
                const orderSummary = dateOrderCount
                    ? `, ${dateOrderCount} ${dateOrderCount === 1 ? 'parcel' : 'parcels'} scheduled: ${statusNames.join(', ')}`
                    : '';
                dayButton.setAttribute('aria-label', `${new Date(calendarYear, month, day).toLocaleDateString()}${orderSummary}`);
                if (dateOrderCount) dayButton.title = `${dateOrderCount} ${dateOrderCount === 1 ? 'parcel' : 'parcels'} scheduled: ${statusNames.join(', ')}`;
                monthGrid.append(dayButton);
            }
            monthCard.append(monthGrid);
            return monthCard;
        });
        ordersCalendarMonths.replaceChildren(...monthCards);
    }

    async function loadFulfillmentOrders() {
        let localOrders = [];
        try {
            const savedOrders = JSON.parse(localStorage.getItem('eliteShopOrders') || '[]');
            if (Array.isArray(savedOrders)) localOrders = savedOrders;
        } catch (e) {
            console.warn('Could not parse local orders:', e);
        }

        let serverOrders = [];
        try {
            const response = await fetch('/api/admin/orders', {
                headers: { 'X-Admin-Email': email },
                cache: 'no-store'
            });
            if (response.ok) {
                const result = await response.json().catch(() => ({}));
                if (Array.isArray(result.orders)) {
                    serverOrders = result.orders;
                    adminStatisticsOrders = serverOrders;
                }
            }
        } catch (err) {
            console.warn('Could not fetch server orders:', err);
        }

        const ordersMap = new Map();
        serverOrders.forEach(order => {
            if (order && order.reference) {
                ordersMap.set(order.reference, {
                    ...order,
                    status: (order.fulfillmentStatus || order.status || 'unshipped').toLowerCase(),
                    items: Array.isArray(order.items) ? order.items : []
                });
            }
        });

        localOrders.forEach(order => {
            if (order && order.reference) {
                const existing = ordersMap.get(order.reference) || {};
                ordersMap.set(order.reference, {
                    ...existing,
                    ...order,
                    status: (order.status || existing.status || 'unshipped').toLowerCase(),
                    items: Array.isArray(order.items) ? order.items : (existing.items || [])
                });
            }
        });

        return Array.from(ordersMap.values());
    }

    async function renderDeliveryOrders(view = 'unshipped') {
        currentFulfillmentView = view;
        const orders = await loadFulfillmentOrders();

        const unshippedCount = orders.filter(order => statusGroup(order) === 'unshipped').length;
        const transitCount = orders.filter(order => statusGroup(order) === 'in-transit').length;
        const deliveredCount = orders.filter(order => statusGroup(order) === 'delivered').length;

        if (tabCountUnshipped) tabCountUnshipped.textContent = String(unshippedCount);
        if (tabCountTransit) tabCountTransit.textContent = String(transitCount);
        if (tabCountDelivered) tabCountDelivered.textContent = String(deliveredCount);

        document.querySelectorAll('.admin-fulfillment-tab').forEach(tab => {
            const isActive = tab.dataset.orderTab === view;
            tab.classList.toggle('is-active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });

        const viewDetails = {
            unshipped: { eyebrow: 'Fulfillment & Dispatch', title: 'Unshipped Orders', empty: 'No unshipped orders waiting for dispatch.' },
            'in-transit': { eyebrow: 'Order Tracking', title: 'Orders In Transit', empty: 'No orders are currently in transit.' },
            delivered: { eyebrow: 'Delivery Archives', title: 'Delivered Orders', empty: 'No delivered orders found.' },
            calendar: { eyebrow: 'Schedule & Logistics', title: 'Orders Calendar', empty: 'No orders scheduled for this date.' }
        }[view] || { eyebrow: 'Fulfillment & Dispatch', title: 'Orders Fulfillment', empty: 'No orders found.' };

        if (deliveryCalendarEyebrow) deliveryCalendarEyebrow.textContent = viewDetails.eyebrow;
        if (deliveryCalendarTitle) deliveryCalendarTitle.textContent = viewDetails.title;

        deliveryCalendarNotice.textContent = view === 'calendar'
            ? 'Year view: select any date to see orders scheduled for delivery. Shipping and delivery dates are tracked in real-time.'
            : 'Review, update tracking statuses, and notify customers directly. Status changes update the database and store analytics.';

        ordersYearCalendar.hidden = view !== 'calendar';
        selectedCalendarDateHeading.hidden = view !== 'calendar';

        const matchingOrders = orders
            .filter(order => view === 'calendar'
                ? order.deliveryDate === selectedCalendarDate
                : statusGroup(order) === view)
            .sort((first, second) => (second.createdAt || '').localeCompare(first.createdAt || ''));

        if (view === 'calendar') {
            renderYearCalendar(orders);
            selectedCalendarDateHeading.textContent = new Date(`${selectedCalendarDate}T12:00:00`).toLocaleDateString(undefined, {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
            deliveryResultsCount.textContent = `${matchingOrders.length} ${matchingOrders.length === 1 ? 'order' : 'orders'} scheduled`;
        } else {
            deliveryResultsCount.textContent = `${matchingOrders.length} ${matchingOrders.length === 1 ? 'order' : 'orders'} in this stage`;
        }

        renderOrderCards(matchingOrders, viewDetails.empty, view);
    }

    async function openFulfillmentDialog(view = 'unshipped') {
        if (!deliveryCalendarDialog) return;
        await renderDeliveryOrders(view);
        deliveryCalendarDialog.showModal();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function closeFulfillmentDialog() {
        if (!deliveryCalendarDialog) return;
        deliveryCalendarDialog.close();
    }

    // Attach click events to fulfillment tab pills inside dialog
    document.querySelectorAll('.admin-fulfillment-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const targetView = tab.dataset.orderTab;
            if (targetView) {
                renderDeliveryOrders(targetView);
            }
        });
    });

    ordersCalendarMonths.addEventListener('click', event => {
        const dayButton = event.target.closest('[data-calendar-date]');
        if (!dayButton) return;
        selectedCalendarDate = dayButton.dataset.calendarDate;
        renderDeliveryOrders('calendar');
    });
    ordersYearCalendar.querySelectorAll('[data-year-shift]').forEach(button => {
        button.addEventListener('click', () => {
            const selectedDate = new Date(`${selectedCalendarDate}T12:00:00`);
            calendarYear += Number(button.dataset.yearShift);
            const day = Math.min(selectedDate.getDate(), new Date(calendarYear, selectedDate.getMonth() + 1, 0).getDate());
            selectedCalendarDate = localDateInputValue(new Date(calendarYear, selectedDate.getMonth(), day));
            renderDeliveryOrders('calendar');
        });
    });

    deliveryCalendarButton.addEventListener('click', () => {
        const expanded = deliveryCalendarButton.getAttribute('aria-expanded') === 'true';
        deliveryCalendarButton.setAttribute('aria-expanded', String(!expanded));
        ordersMenu.hidden = expanded;
    });
    ordersMenu.addEventListener('click', event => {
        const option = event.target.closest('[data-order-view]');
        if (!option) return;
        ordersMenu.hidden = true;
        deliveryCalendarButton.setAttribute('aria-expanded', 'false');
        if (option.dataset.orderView === 'times') {
            openTimesDialog('schedule');
            return;
        }
        if (option.dataset.orderView === 'statistics') {
            openStatisticsDialog();
            return;
        }
        openFulfillmentDialog(option.dataset.orderView);
    });
    adminMessageButton.addEventListener('click', () => {
        const expanded = adminMessageButton.getAttribute('aria-expanded') === 'true';
        adminMessageButton.setAttribute('aria-expanded', String(!expanded));
        adminMessageMenu.hidden = expanded;
    });
    adminChatLauncher.addEventListener('click', () => {
        const isOpen = adminChatLauncher.getAttribute('aria-expanded') === 'true' || !adminChatPanel.hidden;
        if (isOpen) {
            closeAdminInbox();
            return;
        }
        openAdminInbox();
    });
    document.getElementById('admin-chat-close').addEventListener('click', () => {
        closeAdminInbox();
        adminChatLauncher.focus();
    });
    adminChatSearch.addEventListener('input', renderAdminCustomers);
    adminChatCustomers.addEventListener('click', event => {
        const button = event.target.closest('[data-customer-id]');
        if (!button) return;
        const customer = adminCustomers.find(item => item.id === Number(button.dataset.customerId));
        if (!customer) return;
        activeChatCustomer = customer;
        loadAdminConversation(customer).catch(error => showToast(error.message));
    });
    adminChatAutoReply.addEventListener('change', async () => {
        if (!activeChatCustomer) return;
        adminChatAutoReply.disabled = true;
        try {
            const response = await fetch(`/api/admin/conversations/${activeChatCustomer.id}/settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Admin-Email': email },
                body: JSON.stringify({ autoReplyEnabled: adminChatAutoReply.checked })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || 'The auto-reply setting could not be saved.');
            showToast(result.autoReplyEnabled ? 'Kyliee auto-replies are on' : 'Manual admin chat is on');
        } catch (error) {
            adminChatAutoReply.checked = !adminChatAutoReply.checked;
            showToast(error.message || 'The auto-reply setting could not be saved.');
        } finally {
            adminChatAutoReply.disabled = false;
        }
    });
    adminChatForm.addEventListener('submit', async event => {
        event.preventDefault();
        const message = adminChatInput.value.trim();
        if (!message || !activeChatCustomer) return;
        if (adminChatEmojiMenu) {
            adminChatEmojiMenu.hidden = true;
            adminChatEmojiToggle?.setAttribute('aria-expanded', 'false');
        }
        if (isSpeechRecording && speechRecognition) {
            speechRecognition.stop();
        }
        const sendButton = adminChatForm.querySelector('button[type="submit"]');
        sendButton.disabled = true;
        adminChatInput.disabled = true;
        if (adminChatEmojiToggle) adminChatEmojiToggle.disabled = true;
        if (adminChatMicButton) adminChatMicButton.disabled = true;
        try {
            const response = await fetch(`/api/admin/conversations/${activeChatCustomer.id}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Admin-Email': email },
                body: JSON.stringify({ message })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || 'Your reply could not be sent.');
            adminChatInput.value = '';
            await refreshAdminInbox();
        } catch (error) {
            showToast(error.message || 'Your reply could not be sent.');
        } finally {
            sendButton.disabled = false;
            adminChatInput.disabled = !activeChatCustomer;
            if (adminChatEmojiToggle) adminChatEmojiToggle.disabled = !activeChatCustomer;
            if (adminChatMicButton) adminChatMicButton.disabled = !activeChatCustomer;
            if (activeChatCustomer) adminChatInput.focus();
        }
    });

    const chatEmojiGroups = [
        {
            label: 'Faces',
            emojis: [
                ['😀', 'Grinning face'], ['😃', 'Grinning face with big eyes'], ['😄', 'Smiling face with smiling eyes'],
                ['😁', 'Beaming face'], ['😆', 'Grinning squinting face'], ['😅', 'Grinning face with sweat'],
                ['🤣', 'Rolling on the floor laughing'], ['😂', 'Face with tears of joy'], ['🙂', 'Slightly smiling face'],
                ['🙃', 'Upside-down face'], ['😉', 'Winking face'], ['😊', 'Smiling face'],
                ['😇', 'Smiling face with halo'], ['🥰', 'Smiling face with hearts'], ['😍', 'Heart eyes'],
                ['🤩', 'Star-struck'], ['😘', 'Face blowing a kiss'], ['😋', 'Face savoring food'],
                ['😛', 'Face with tongue'], ['🤔', 'Thinking face'], ['🤗', 'Hugging face'],
                ['🤭', 'Face with hand over mouth'], ['😎', 'Smiling face with sunglasses'], ['🥳', 'Partying face'],
                ['😭', 'Loudly crying face'], ['😴', 'Sleeping face'], ['🤯', 'Exploding head'],
                ['😮', 'Face with open mouth'], ['😬', 'Grimacing face'], ['🫶', 'Heart hands']
            ]
        },
        {
            label: 'Hearts & feelings',
            emojis: [
                ['❤️', 'Red heart'], ['🧡', 'Orange heart'], ['💛', 'Yellow heart'],
                ['💚', 'Green heart'], ['💙', 'Blue heart'], ['💜', 'Purple heart'],
                ['🖤', 'Black heart'], ['🤍', 'White heart'], ['💖', 'Sparkling heart'],
                ['💗', 'Growing heart'], ['💓', 'Beating heart'], ['💞', 'Revolving hearts'],
                ['💕', 'Two hearts'], ['💌', 'Love letter'], ['💝', 'Heart with ribbon'],
                ['💘', 'Heart with arrow'], ['💔', 'Broken heart'], ['✨', 'Sparkles']
            ]
        },
        {
            label: 'Hands & gestures',
            emojis: [
                ['👋', 'Waving hand'], ['🤚', 'Raised back of hand'], ['🖐️', 'Hand with fingers splayed'],
                ['✋', 'Raised hand'], ['🖖', 'Vulcan salute'], ['👌', 'OK hand'],
                ['🤌', 'Pinched fingers'], ['🤏', 'Pinching hand'], ['✌️', 'Victory hand'],
                ['🤞', 'Crossed fingers'], ['🤟', 'Love-you gesture'], ['🤘', 'Sign of the horns'],
                ['🤙', 'Call me hand'], ['👈', 'Backhand pointing left'], ['👉', 'Backhand pointing right'],
                ['👆', 'Backhand pointing up'], ['👇', 'Backhand pointing down'], ['☝️', 'Index pointing up'],
                ['👍', 'Thumbs up'], ['👎', 'Thumbs down'], ['👏', 'Clapping hands'],
                ['🙌', 'Raising hands'], ['🙏', 'Folded hands'], ['💪', 'Flexed biceps']
            ]
        },
        {
            label: 'Shopping & objects',
            emojis: [
                ['🛍️', 'Shopping bags'], ['🛒', 'Shopping cart'], ['🎁', 'Wrapped gift'],
                ['👗', 'Dress'], ['👚', 'Clothing'], ['👕', 'T-shirt'],
                ['👖', 'Jeans'], ['👟', 'Running shoe'], ['👜', 'Handbag'],
                ['👛', 'Purse'], ['🎒', 'Backpack'], ['💍', 'Ring'],
                ['⌚', 'Watch'], ['🏺', 'Amphora'], ['🕯️', 'Candle'],
                ['☕', 'Hot beverage'], ['🏠', 'House'], ['🪴', 'Potted plant'],
                ['🛋️', 'Couch and lamp'], ['🧸', 'Teddy bear'], ['📦', 'Package'],
                ['🏷️', 'Label'], ['💐', 'Bouquet'], ['🌹', 'Rose']
            ]
        },
        {
            label: 'Celebration & nature',
            emojis: [
                ['🎉', 'Party popper'], ['🎊', 'Confetti ball'], ['🎈', 'Balloon'],
                ['🎂', 'Birthday cake'], ['🥂', 'Clinking glasses'], ['🍾', 'Bottle with popping cork'],
                ['🌟', 'Glowing star'], ['⭐', 'Star'], ['🌈', 'Rainbow'],
                ['☀️', 'Sun'], ['🌸', 'Cherry blossom'], ['🌷', 'Tulip'],
                ['🌻', 'Sunflower'], ['🍀', 'Four-leaf clover'], ['🦋', 'Butterfly'],
                ['🐶', 'Dog face'], ['🐱', 'Cat face'], ['🐻', 'Bear face']
            ]
        }
    ];

    if (adminChatEmojiMenu) {
        for (const group of chatEmojiGroups) {
            const section = document.createElement('div');
            section.className = 'chat-emoji-category';
            const heading = document.createElement('strong');
            heading.textContent = group.label;
            section.append(heading);
            for (const [emoji, label] of group.emojis) {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('aria-label', label);
                button.title = label;
                button.textContent = emoji;
                section.append(button);
            }
            adminChatEmojiMenu.append(section);
        }
    }

    if (adminChatEmojiToggle && adminChatEmojiMenu) {
        adminChatEmojiToggle.addEventListener('click', () => {
            if (!activeChatCustomer || adminChatInput.disabled) return;
            const opening = adminChatEmojiMenu.hidden;
            adminChatEmojiMenu.hidden = !opening;
            adminChatEmojiToggle.setAttribute('aria-expanded', String(opening));
            if (opening) adminChatEmojiMenu.querySelector('button')?.focus();
        });

        adminChatEmojiMenu.addEventListener('click', event => {
            const emojiButton = event.target.closest('button');
            if (!emojiButton) return;
            const emoji = emojiButton.textContent;
            const start = adminChatInput.selectionStart ?? adminChatInput.value.length;
            const end = adminChatInput.selectionEnd ?? start;
            const nextValue = `${adminChatInput.value.slice(0, start)}${emoji}${adminChatInput.value.slice(end)}`;
            if (nextValue.length > Number(adminChatInput.getAttribute('maxlength') || 4096)) {
                showToast('Message length limit reached.');
                return;
            }
            adminChatInput.value = nextValue;
            const caret = start + emoji.length;
            adminChatInput.focus();
            adminChatInput.setSelectionRange(caret, caret);
            adminChatEmojiMenu.hidden = true;
            adminChatEmojiToggle.setAttribute('aria-expanded', 'false');
        });

        adminChatEmojiMenu.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            event.stopPropagation();
            adminChatEmojiMenu.hidden = true;
            adminChatEmojiToggle.setAttribute('aria-expanded', 'false');
            adminChatEmojiToggle.focus();
        });

        document.addEventListener('click', event => {
            if (!adminChatEmojiMenu.hidden && !event.target.closest('.admin-chat-emoji-picker')) {
                adminChatEmojiMenu.hidden = true;
                adminChatEmojiToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    let speechRecognition = null;
    let isSpeechRecording = false;
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (adminChatMicButton) {
        if (!SpeechRecognitionAPI) {
            adminChatMicButton.title = 'Voice dictation is not supported in this browser';
        }

        adminChatMicButton.addEventListener('click', () => {
            if (!activeChatCustomer || adminChatInput.disabled) return;
            if (!SpeechRecognitionAPI) {
                showToast('Voice dictation is not supported in this browser.');
                return;
            }

            if (isSpeechRecording && speechRecognition) {
                speechRecognition.stop();
                return;
            }

            try {
                speechRecognition = new SpeechRecognitionAPI();
                speechRecognition.continuous = false;
                speechRecognition.interimResults = true;
                speechRecognition.lang = 'en-US';

                speechRecognition.onstart = () => {
                    isSpeechRecording = true;
                    adminChatMicButton.classList.add('is-recording');
                    adminChatMicButton.setAttribute('aria-label', 'Stop dictation');
                    adminChatMicButton.title = 'Listening... Click to stop';
                };

                let initialText = adminChatInput.value;

                speechRecognition.onresult = event => {
                    const transcript = Array.from(event.results)
                        .map(result => result[0].transcript)
                        .join('');
                    const separator = initialText && !initialText.endsWith(' ') ? ' ' : '';
                    adminChatInput.value = `${initialText}${separator}${transcript}`.trimStart();
                };

                speechRecognition.onerror = event => {
                    console.warn('Speech recognition error:', event.error);
                    if (event.error !== 'no-speech' && event.error !== 'aborted') {
                        showToast(`Voice dictation error: ${event.error}`);
                    }
                };

                speechRecognition.onend = () => {
                    isSpeechRecording = false;
                    adminChatMicButton.classList.remove('is-recording');
                    adminChatMicButton.setAttribute('aria-label', 'Voice dictation');
                    adminChatMicButton.title = 'Voice dictation';
                    adminChatInput.focus();
                };

                speechRecognition.start();
            } catch (error) {
                isSpeechRecording = false;
                adminChatMicButton.classList.remove('is-recording');
                showToast(error.message || 'Could not start voice dictation.');
            }
        });
    }
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || adminChatPanel.hidden) return;
        closeAdminInbox();
    });
    adminMessageMenu.addEventListener('click', event => {
        const action = event.target.closest('[data-message-action]')?.dataset.messageAction;
        if (!action) return;
        adminMessageMenu.hidden = true;
        adminMessageButton.setAttribute('aria-expanded', 'false');
        if (action === 'kyliee') {
            openAdminInbox();
            return;
        }
        if (!['email', 'sms', 'whatsapp'].includes(action)) return;
        adminMessageForm.reset();
        adminMessageChannel.value = action;
        adminMessageResult.hidden = true;
        updateAdminMessageFields();
        adminMessageDialog.showModal();
    });
    function updateAdminMessageFields() {
        const channel = adminMessageChannel.value;
        const emailSelected = channel === 'email';
        adminMessageEmailField.hidden = !emailSelected;
        adminMessagePhoneField.hidden = emailSelected;
        adminMessageSubjectField.hidden = !emailSelected;
        adminMessageEmail.required = emailSelected;
        adminMessagePhone.required = !emailSelected;
        adminMessageSubject.required = emailSelected;
        adminMessageContent.maxLength = channel === 'sms' ? 160 : 4096;
        adminMessageSend.textContent = `Send ${channel === 'whatsapp' ? 'WhatsApp' : channel.toUpperCase()}`;
        adminMessageNotice.textContent = channel === 'whatsapp'
            ? 'Only message WhatsApp recipients who have opted in. Outside WhatsApp’s 24-hour customer service window, use an approved template.'
            : channel === 'sms'
                ? 'SMS messages are limited to 160 characters. Check that the recipient has agreed to receive messages.'
                : 'Send a direct email to a customer using the shop email service.';
    }
    adminMessageChannel.addEventListener('change', updateAdminMessageFields);
    document.getElementById('admin-message-close').addEventListener('click', () => adminMessageDialog.close());
    adminMessageDialog.addEventListener('click', event => {
        if (event.target === adminMessageDialog) adminMessageDialog.close();
    });
    adminMessageForm.addEventListener('submit', async event => {
        event.preventDefault();
        const channel = adminMessageChannel.value;
        const recipient = channel === 'email' ? adminMessageEmail.value.trim() : adminMessagePhone.value.trim();
        const message = adminMessageContent.value.trim();
        const submitLabel = adminMessageSend.textContent;
        adminMessageSend.disabled = true;
        adminMessageSend.textContent = 'Sending...';
        adminMessageResult.hidden = false;
        adminMessageResult.dataset.state = 'pending';
        adminMessageResult.textContent = 'Sending message...';
        try {
            const endpoint = channel === 'email' ? '/api/email/send'
                : channel === 'sms' ? '/api/sms/send'
                    : '/api/whatsapp/send';
            const payload = channel === 'email'
                ? { to: recipient, subject: adminMessageSubject.value.trim(), message }
                : { to: recipient, message };
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Admin-Email': email },
                body: JSON.stringify(payload)
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || result.sent === false || result.emailSent === false) {
                throw new Error(result.error || `Could not send the ${channel} message.`);
            }
            const channelName = channel === 'whatsapp' ? 'WhatsApp' : channel.toUpperCase();
            adminMessageResult.dataset.state = 'success';
            adminMessageResult.textContent = result.live === false
                ? `${channelName} message was saved to the local outbox, but was not delivered to ${result.recipient || recipient}.`
                : `${channelName} message sent successfully to ${result.recipient || recipient}.`;
            adminMessageContent.value = '';
        } catch (error) {
            adminMessageResult.dataset.state = 'error';
            adminMessageResult.textContent = error.message || `Could not send the ${channel} message.`;
        } finally {
            adminMessageSend.disabled = false;
            adminMessageSend.textContent = submitLabel;
        }
    });
    document.getElementById('delivery-calendar-close').addEventListener('click', () => deliveryCalendarDialog.close());
    deliveryCalendarDialog.addEventListener('click', event => {
        if (event.target === deliveryCalendarDialog) deliveryCalendarDialog.close();
    });

    const adminEmailButton = document.getElementById('admin-email-button');
    const adminEmailDialog = document.getElementById('admin-email-dialog');
    const adminEmailClose = document.getElementById('admin-email-close');
    const emailToolStatus = document.getElementById('email-tool-status');
    const adminEmailTestForm = document.getElementById('admin-email-test-form');
    const emailTestResult = document.getElementById('email-test-result');

    if (adminEmailButton && adminEmailDialog) {
        adminEmailButton.addEventListener('click', async () => {
            adminEmailDialog.showModal();
            if (window.lucide) window.lucide.createIcons();
            emailToolStatus.innerHTML = '<em>Checking SMTP connection...</em>';
            emailTestResult.hidden = true;
            try {
                const response = await fetch('/api/email/status');
                const result = await response.json();
                if (result.ok) {
                    emailToolStatus.innerHTML = `<span style="color: #15803d; font-weight: 600;">Active: Connected (${result.message})</span>`;
                } else {
                    emailToolStatus.innerHTML = `<span style="color: #b91c1c; font-weight: 600;">Error: ${result.error || result.message}</span>` +
                        (result.hint ? `<div style="margin-top: 4px; font-size: 12px; color: #6b7280;">${result.hint}</div>` : '');
                }
            } catch (err) {
                emailToolStatus.innerHTML = `<span style="color: #b91c1c;">Could not check status: ${err.message}</span>`;
            }
        });

        adminEmailClose?.addEventListener('click', () => adminEmailDialog.close());
        adminEmailDialog.addEventListener('click', event => {
            if (event.target === adminEmailDialog) adminEmailDialog.close();
        });

        adminEmailTestForm?.addEventListener('submit', async event => {
            event.preventDefault();
            const submitBtn = document.getElementById('test-email-send-button');
            const name = document.getElementById('test-email-name').value.trim();
            const email = document.getElementById('test-email-address').value.trim();
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending registration email...';
            emailTestResult.hidden = false;
            emailTestResult.innerHTML = '<em>Sending message...</em>';

            try {
                const response = await fetch('/api/email/test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email })
                });
                const result = await response.json();
                if (result.sent) {
                    emailTestResult.innerHTML = `<div style="padding: 10px; background: #dcfce7; border-left: 4px solid #16a34a; border-radius: 4px; color: #166534;"><strong>Sent!</strong> Registration email successfully delivered to <strong>${email}</strong>.</div>`;
                } else if (result.fallback && result.outbox) {
                    emailTestResult.innerHTML = `<div style="padding: 10px; background: #fef9c3; border-left: 4px solid #ca8a04; border-radius: 4px; color: #854d0e;"><strong>Saved to Outbox:</strong> Direct delivery failed (${result.error || 'Check credentials'}). Registration message saved to <code>${result.outbox.filename}</code>.</div>`;
                } else {
                    emailTestResult.innerHTML = `<div style="padding: 10px; background: #fee2e2; border-left: 4px solid #dc2626; border-radius: 4px; color: #991b1b;"><strong>Failed:</strong> ${result.error || 'Delivery failed'}</div>`;
                }
            } catch (err) {
                emailTestResult.innerHTML = `<div style="padding: 10px; background: #fee2e2; color: #991b1b;">Error: ${err.message}</div>`;
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send Test Registration Email';
            }
        });
    }

    const adminSmsButton = document.getElementById('admin-sms-button');
    const adminSmsDialog = document.getElementById('admin-sms-dialog');
    const adminSmsClose = document.getElementById('admin-sms-close');
    const adminSmsForm = document.getElementById('admin-sms-form');
    const adminSmsResult = document.getElementById('admin-sms-result');
    const smsTplWelcome = document.getElementById('sms-tpl-welcome');
    const smsTplOrder = document.getElementById('sms-tpl-order');
    const smsMessageArea = document.getElementById('admin-sms-message');

    if (adminSmsButton && adminSmsDialog) {
        adminSmsButton.addEventListener('click', () => {
            adminSmsDialog.showModal();
            if (window.lucide) window.lucide.createIcons();
            adminSmsResult.hidden = true;
            const toInput = document.getElementById('admin-sms-to');
            if (toInput && !toInput.value) {
                toInput.value = '0724927020';
            }
        });

        adminSmsClose?.addEventListener('click', () => adminSmsDialog.close());
        adminSmsDialog.addEventListener('click', event => {
            if (event.target === adminSmsDialog) adminSmsDialog.close();
        });

        smsTplWelcome?.addEventListener('click', () => {
            smsMessageArea.value = 'Welcome to ELITE! Your customer account is active. Discover our latest collections at https://www.eliteshop.com';
            smsMessageArea.focus();
        });

        smsTplOrder?.addEventListener('click', () => {
            smsMessageArea.value = 'Your ELITE order #ELT-1001 has been dispatched! Track your parcel delivery at https://www.eliteshop.com/customer.html#orders';
            smsMessageArea.focus();
        });

        adminSmsForm?.addEventListener('submit', async event => {
            event.preventDefault();
            const submitBtn = document.getElementById('admin-sms-send-btn');
            const to = document.getElementById('admin-sms-to').value.trim();
            const message = smsMessageArea.value.trim();
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending SMS...';
            adminSmsResult.hidden = false;
            adminSmsResult.innerHTML = '<em>Dispatching SMS message...</em>';

            try {
                const response = await fetch('/api/sms/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Admin-Email': email },
                    body: JSON.stringify({ to, message })
                });
                const result = await response.json();
                if (result.sent) {
                    const badge = result.live ? 'Live Network SMS' : 'Simulated / Outbox';
                    adminSmsResult.innerHTML = `<div style="padding: 10px; background: #dcfce7; border-left: 4px solid #16a34a; border-radius: 4px; color: #166534;">` +
                        `<strong>SMS Dispatched!</strong><br>` +
                        `From: <strong>${result.from} (0724927020)</strong><br>` +
                        `To: <strong>${result.recipient}</strong><br>` +
                        `Status: <strong>${badge}</strong>` +
                        (result.outbox ? `<br><small>Saved: ${result.outbox.filename}</small>` : '') +
                        (result.smsUrl ? `<br><a href="${result.smsUrl}" class="primary-button" style="display: inline-flex; align-items: center; margin-top: 8px; text-decoration: none; padding: 6px 12px; font-size: 12px;">📱 Open in SMS App</a>` : '') +
                        `</div>`;
                } else {
                    adminSmsResult.innerHTML = `<div style="padding: 10px; background: #fee2e2; border-left: 4px solid #dc2626; border-radius: 4px; color: #991b1b;"><strong>SMS Failed:</strong> ${result.error || 'Could not send SMS.'}</div>`;
                }
            } catch (err) {
                adminSmsResult.innerHTML = `<div style="padding: 10px; background: #fee2e2; color: #991b1b;">Error: ${err.message}</div>`;
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send SMS Message';
            }
        });
    }

    const adminWhatsAppButton = document.getElementById('admin-whatsapp-button');
    const adminWhatsAppDialog = document.getElementById('admin-whatsapp-dialog');
    const adminWhatsAppClose = document.getElementById('admin-whatsapp-close');
    const adminWhatsAppForm = document.getElementById('admin-whatsapp-form');
    const adminWhatsAppResult = document.getElementById('admin-whatsapp-result');

    if (adminWhatsAppButton && adminWhatsAppDialog) {
        adminWhatsAppButton.addEventListener('click', () => {
            adminWhatsAppDialog.showModal();
            if (window.lucide) window.lucide.createIcons();
            adminWhatsAppResult.hidden = true;
            const toInput = document.getElementById('admin-whatsapp-to');
            if (toInput && !toInput.value) {
                toInput.value = '0724927020';
            }
        });

        adminWhatsAppClose?.addEventListener('click', () => adminWhatsAppDialog.close());
        adminWhatsAppDialog.addEventListener('click', event => {
            if (event.target === adminWhatsAppDialog) adminWhatsAppDialog.close();
        });

        adminWhatsAppForm?.addEventListener('submit', async event => {
            event.preventDefault();
            const submitButton = document.getElementById('admin-whatsapp-send-btn');
            const to = document.getElementById('admin-whatsapp-to').value.trim();
            const message = document.getElementById('admin-whatsapp-message').value.trim();
            submitButton.disabled = true;
            submitButton.textContent = 'Sending WhatsApp message...';
            adminWhatsAppResult.hidden = false;
            adminWhatsAppResult.textContent = 'Dispatching WhatsApp message...';

            try {
                const response = await fetch('/api/whatsapp/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Admin-Email': email },
                    body: JSON.stringify({ to, message })
                });
                const result = await response.json();
                if (!response.ok || !result.sent) {
                    throw new Error(result.error || 'Could not send WhatsApp message.');
                }

                const mode = result.live ? 'Live WhatsApp Cloud API' : 'Simulation / Outbox';
                adminWhatsAppResult.replaceChildren();
                const pre = document.createElement('pre');
                pre.style.whiteSpace = 'pre-wrap';
                pre.style.margin = '0 0 10px 0';
                pre.style.fontFamily = 'inherit';
                pre.textContent =
                    `WhatsApp ${result.live ? 'accepted for delivery' : 'message recorded'}.\n` +
                    `To: ${result.recipient}\nMode: ${mode}` +
                    (result.messageId ? `\nMessage ID: ${result.messageId}` : '') +
                    (result.outbox ? `\nSaved: ${result.outbox.filename}` : '') +
                    (result.note ? `\n${result.note}` : '');
                adminWhatsAppResult.append(pre);

                if (result.whatsappUrl) {
                    const link = document.createElement('a');
                    link.href = result.whatsappUrl;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.className = 'primary-button';
                    link.style.display = 'inline-flex';
                    link.style.alignItems = 'center';
                    link.style.gap = '8px';
                    link.style.textDecoration = 'none';
                    link.style.marginTop = '6px';
                    link.textContent = '💬 Open in WhatsApp Web / App';
                    adminWhatsAppResult.append(link);
                }
            } catch (error) {
                adminWhatsAppResult.textContent = `WhatsApp send failed: ${error.message}`;
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = 'Send WhatsApp Message';
            }
        });
    }

    document.addEventListener('click', event => {
        if (!event.target.closest('.admin-calendar-menu')) {
            ordersMenu.hidden = true;
            deliveryCalendarButton.setAttribute('aria-expanded', 'false');
            adminMessageMenu.hidden = true;
            adminMessageButton.setAttribute('aria-expanded', 'false');
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !ordersMenu.hidden) {
            ordersMenu.hidden = true;
            deliveryCalendarButton.setAttribute('aria-expanded', 'false');
            deliveryCalendarButton.focus();
        }
        if (event.key === 'Escape' && !adminMessageMenu.hidden) {
            adminMessageMenu.hidden = true;
            adminMessageButton.setAttribute('aria-expanded', 'false');
            adminMessageButton.focus();
        }
    });

    async function updateDashboardKpis(diagData = null) {
        if (kpiTotalProducts) {
            kpiTotalProducts.textContent = String(products.length);
        }
        if (kpiCategoriesCount) {
            const categories = window.EliteCatalog.getCategories();
            kpiCategoriesCount.textContent = `In ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`;
        }

        if (diagData?.customers) {
            if (kpiTotalCustomers) kpiTotalCustomers.textContent = String(diagData.customers.total || 0);
            if (kpiOnlineCustomers) {
                kpiOnlineCustomers.innerHTML = `<span class="kpi-live-dot"></span> ${diagData.customers.onlineCount || 0} active online`;
            }
        } else if (adminCustomers && adminCustomers.length) {
            if (kpiTotalCustomers) kpiTotalCustomers.textContent = String(adminCustomers.length);
        }

        try {
            let ordersList = [];
            let localOrders = [];
            try {
                const savedOrders = JSON.parse(localStorage.getItem('eliteShopOrders') || '[]');
                if (Array.isArray(savedOrders)) localOrders = savedOrders;
            } catch (err) {}

            const response = await fetch('/api/admin/orders', {
                headers: { 'X-Admin-Email': email },
                cache: 'no-store'
            }).catch(() => null);

            if (response && response.ok) {
                const result = await response.json().catch(() => ({}));
                if (Array.isArray(result.orders)) ordersList = result.orders;
            } else {
                ordersList = localOrders;
            }

            let totalRevenue = 0;
            let completedOrdersCount = 0;
            let unshippedCount = 0;

            for (const order of ordersList) {
                const matchingLocal = localOrders.find(candidate => candidate?.reference === order.reference);
                const status = (matchingLocal?.status || order.status || '').toLowerCase();
                const total = Number(order.total) || 0;

                if (status === 'delivered' || status === 'completed' || status === 'paid' || status === 'in-transit') {
                    totalRevenue += total;
                    completedOrdersCount++;
                } else if (order.paymentStatus === 'completed' || order.paid) {
                    totalRevenue += total;
                    completedOrdersCount++;
                }

                if (status === 'unshipped' || status === 'processing' || status === 'pending' || !status) {
                    unshippedCount++;
                }
            }

            if (kpiTotalRevenue) {
                kpiTotalRevenue.textContent = `R${totalRevenue.toFixed(2)}`;
            }
            if (kpiRevenueOrders) {
                kpiRevenueOrders.textContent = `From ${completedOrdersCount} ${completedOrdersCount === 1 ? 'completed order' : 'completed orders'}`;
            }
            if (kpiUnshippedOrders) {
                kpiUnshippedOrders.textContent = String(unshippedCount);
            }
            if (kpiOrdersSubtext) {
                kpiOrdersSubtext.textContent = unshippedCount === 0 ? 'All orders dispatched' : 'Ready for delivery dispatch';
            }

            // Sync with Store Statistics
            adminStatisticsOrders = ordersList.map(o => {
                const matching = localOrders.find(candidate => candidate?.reference === o.reference);
                return {
                    ...o,
                    status: (matching?.status || o.status || 'unshipped').toLowerCase()
                };
            });
            if (diagData) adminStatisticsDiagnostics = diagData;
            renderStoreStatistics();
        } catch (error) {
            console.warn('Could not update order KPIs:', error.message);
        }
    }

    function openStatisticsDialog() {
        if (!adminStatisticsDialog) return;
        adminStatisticsDialog.showModal();
        renderStoreStatistics();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function closeStatisticsDialog() {
        if (!adminStatisticsDialog) return;
        adminStatisticsDialog.close();
    }

    function openAddProductDialog() {
        if (!adminAddProductDialog) return;
        adminAddProductDialog.showModal();
        renderCategorySelects();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function closeAddProductDialog() {
        if (!adminAddProductDialog) return;
        adminAddProductDialog.close();
    }

    function renderStoreStatistics() {
        renderRevenueChart();
        renderFulfillmentChart();
        renderCategoryInventoryChart();
        renderCustomerEngagementChart();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function renderRevenueChart() {
        if (!revenueChartSvgContainer) return;

        const orders = [...adminStatisticsOrders].sort((a, b) => {
            const timeA = new Date(a.createdAt || 0).getTime();
            const timeB = new Date(b.createdAt || 0).getTime();
            return timeA - timeB;
        });

        const isRevenueMode = adminStatisticsRevenueMode === 'revenue';
        if (revenueChartHeading) {
            revenueChartHeading.textContent = isRevenueMode ? 'Revenue Trajectory' : 'Order Volume Growth';
        }

        if (orders.length === 0) {
            revenueChartSvgContainer.innerHTML = `
                <div class="admin-chart-empty-msg">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                    <p style="margin: 4px 0; font-weight: 700; color: var(--ink);">No transaction data recorded yet</p>
                    <span style="font-size: 11px;">Customer purchases will immediately plot revenue curves and metrics here.</span>
                </div>`;
            if (chartRevenueTotalPill) chartRevenueTotalPill.textContent = isRevenueMode ? 'R0.00' : '0 Orders';
            if (statsMetricGross) statsMetricGross.textContent = 'R0.00';
            if (statsMetricAov) statsMetricAov.textContent = 'R0.00';
            if (statsMetricPeak) statsMetricPeak.textContent = 'R0.00';
            if (statsMetricCount) statsMetricCount.textContent = '0 orders';
            return;
        }

        const totals = orders.map(o => Math.max(0, Number(o.total) || 0));
        const grossRevenue = totals.reduce((sum, val) => sum + val, 0);
        const orderCount = orders.length;
        const aov = orderCount > 0 ? (grossRevenue / orderCount) : 0;
        const peakOrder = Math.max(...totals, 0);

        if (chartRevenueTotalPill) {
            chartRevenueTotalPill.textContent = isRevenueMode ? `R${grossRevenue.toFixed(2)}` : `${orderCount} Orders`;
        }
        if (statsMetricGross) statsMetricGross.textContent = `R${grossRevenue.toFixed(2)}`;
        if (statsMetricAov) statsMetricAov.textContent = `R${aov.toFixed(2)}`;
        if (statsMetricPeak) statsMetricPeak.textContent = `R${peakOrder.toFixed(2)}`;
        if (statsMetricCount) statsMetricCount.textContent = `${orderCount} ${orderCount === 1 ? 'order' : 'orders'}`;

        const svgWidth = 680;
        const svgHeight = 220;
        const padL = 60;
        const padR = 25;
        const padT = 20;
        const padB = 30;
        const plotW = svgWidth - padL - padR;
        const plotH = svgHeight - padT - padB;

        let pointsData = [];
        let maxY = 100;

        if (isRevenueMode) {
            maxY = Math.max(peakOrder, 100) * 1.15;
            pointsData = orders.map((order, i) => {
                const val = totals[i];
                const x = orders.length === 1 ? (padL + plotW / 2) : (padL + (i / (orders.length - 1)) * plotW);
                const y = padT + plotH - (val / maxY) * plotH;
                return { x, y, val, order, index: i };
            });
        } else {
            maxY = Math.max(orderCount, 5) * 1.15;
            pointsData = orders.map((order, i) => {
                const val = i + 1;
                const x = orders.length === 1 ? (padL + plotW / 2) : (padL + (i / (orders.length - 1)) * plotW);
                const y = padT + plotH - (val / maxY) * plotH;
                return { x, y, val, order, index: i };
            });
        }

        const gridLevels = [0, 0.33, 0.66, 1];
        const gridHtml = gridLevels.map(level => {
            const val = maxY * level;
            const y = padT + plotH - level * plotH;
            const formattedVal = isRevenueMode ? (val >= 1000 ? `R${(val / 1000).toFixed(1)}k` : `R${Math.round(val)}`) : Math.round(val);
            return `
                <line class="chart-grid-line" x1="${padL}" y1="${y.toFixed(1)}" x2="${svgWidth - padR}" y2="${y.toFixed(1)}" />
                <text class="chart-axis-text" x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end">${formattedVal}</text>
            `;
        }).join('');

        let curvePathD = '';
        let areaPathD = '';

        if (pointsData.length === 1) {
            const pt = pointsData[0];
            curvePathD = `M ${padL} ${pt.y.toFixed(1)} L ${svgWidth - padR} ${pt.y.toFixed(1)}`;
            areaPathD = `M ${padL} ${pt.y.toFixed(1)} L ${svgWidth - padR} ${pt.y.toFixed(1)} L ${svgWidth - padR} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;
        } else {
            curvePathD = `M ${pointsData[0].x.toFixed(1)} ${pointsData[0].y.toFixed(1)} ` +
                pointsData.slice(1).map(pt => `L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
            areaPathD = `${curvePathD} L ${pointsData[pointsData.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pointsData[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
        }

        const dotsHtml = pointsData.map(pt => `
            <circle class="chart-data-point" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" data-point-idx="${pt.index}" />
            <circle class="chart-hit-point" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="14" data-point-idx="${pt.index}" />
        `).join('');

        const xLabels = [];
        if (orders.length > 0) {
            const firstOrder = orders[0];
            const lastOrder = orders[orders.length - 1];
            const firstDate = firstOrder.createdAt ? new Date(firstOrder.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : (firstOrder.reference || '#1');
            const lastDate = lastOrder.createdAt ? new Date(lastOrder.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : (lastOrder.reference || `#${orders.length}`);

            xLabels.push(`<text class="chart-axis-text" x="${padL}" y="${svgHeight - 10}" text-anchor="start">${firstDate}</text>`);
            if (orders.length > 1) {
                xLabels.push(`<text class="chart-axis-text" x="${svgWidth - padR}" y="${svgHeight - 10}" text-anchor="end">${lastDate}</text>`);
            }
        }

        revenueChartSvgContainer.innerHTML = `
            <svg class="admin-chart-svg" viewBox="0 0 ${svgWidth} ${svgHeight}" preserveAspectRatio="none">
                <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="var(--green, #35694d)" stop-opacity="0.32" />
                        <stop offset="100%" stop-color="var(--green, #35694d)" stop-opacity="0.01" />
                    </linearGradient>
                </defs>
                ${gridHtml}
                <path class="chart-area-path" d="${areaPathD}" />
                <path class="chart-curve-path" d="${curvePathD}" />
                ${dotsHtml}
                ${xLabels.join('')}
            </svg>
        `;

        const hitPoints = revenueChartSvgContainer.querySelectorAll('.chart-hit-point');
        hitPoints.forEach(hit => {
            hit.addEventListener('mouseenter', () => {
                const idx = Number(hit.getAttribute('data-point-idx'));
                const pt = pointsData[idx];
                if (!pt || !revenueChartTooltip) return;

                const order = pt.order;
                const amountStr = `R${Number(order.total || 0).toFixed(2)}`;
                const dateStr = order.createdAt ? new Date(order.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : (order.deliveryDate || 'Standard Order');
                const statusStr = (order.status || 'Pending').toUpperCase();

                revenueChartTooltip.innerHTML = `
                    <div class="admin-chart-tooltip-title">${escapeAttribute(order.reference || 'Order #' + (idx + 1))}</div>
                    <div class="admin-chart-tooltip-body">
                        <span><strong>Value:</strong> ${amountStr}</span>
                        <span><strong>Customer:</strong> ${escapeAttribute(order.customerName || order.email || 'Guest')}</span>
                        <span><strong>Status:</strong> ${escapeAttribute(statusStr)}</span>
                        <span><strong>Placed:</strong> ${escapeAttribute(dateStr)}</span>
                    </div>
                `;

                const viewport = document.getElementById('revenue-chart-viewport');
                if (viewport) {
                    const rect = viewport.getBoundingClientRect();
                    const svgElem = revenueChartSvgContainer.querySelector('svg');
                    if (svgElem) {
                        const svgRect = svgElem.getBoundingClientRect();
                        const scaleX = svgRect.width / svgWidth;
                        const scaleY = svgRect.height / svgHeight;
                        const posX = (pt.x * scaleX) + (svgRect.left - rect.left);
                        const posY = (pt.y * scaleY) + (svgRect.top - rect.top);

                        revenueChartTooltip.style.left = `${posX}px`;
                        revenueChartTooltip.style.top = `${posY}px`;
                        revenueChartTooltip.hidden = false;
                    }
                }
            });

            hit.addEventListener('mouseleave', () => {
                if (revenueChartTooltip) revenueChartTooltip.hidden = true;
            });
        });
    }

    function renderFulfillmentChart() {
        if (!fulfillmentDonutContainer || !fulfillmentDonutLegend) return;

        let delivered = 0;
        let inTransit = 0;
        let unshipped = 0;

        for (const order of adminStatisticsOrders) {
            const status = (order.status || '').toLowerCase();
            if (status === 'delivered' || status === 'completed') {
                delivered++;
            } else if (status === 'in-transit') {
                inTransit++;
            } else {
                unshipped++;
            }
        }

        const total = delivered + inTransit + unshipped;
        const rateDispatched = total > 0 ? Math.round(((delivered + inTransit) / total) * 100) : 0;

        if (chartFulfillmentRateTag) {
            chartFulfillmentRateTag.textContent = `${rateDispatched}% Dispatched`;
        }

        const pctDelivered = total > 0 ? Math.round((delivered / total) * 100) : 0;
        const pctInTransit = total > 0 ? Math.round((inTransit / total) * 100) : 0;
        const pctUnshipped = total > 0 ? (100 - pctDelivered - pctInTransit) : 0;

        const r = 62;
        const C = 2 * Math.PI * r;

        if (total === 0) {
            fulfillmentDonutContainer.innerHTML = `
                <svg viewBox="0 0 200 200" width="180" height="180">
                    <circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--line, #e7e9e1)" stroke-width="22" />
                    <text class="donut-center-val" x="100" y="96" text-anchor="middle">0</text>
                    <text class="donut-center-sub" x="100" y="115" text-anchor="middle">ORDERS</text>
                </svg>
            `;
            fulfillmentDonutLegend.innerHTML = `
                <p style="margin: 0; text-align: center; font-size: 11px; color: var(--muted);">No orders recorded in system yet.</p>
            `;
            return;
        }

        const lenDelivered = (delivered / total) * C;
        const lenInTransit = (inTransit / total) * C;
        const lenUnshipped = (unshipped / total) * C;

        const offsetDelivered = 0;
        const offsetInTransit = -lenDelivered;
        const offsetUnshipped = -(lenDelivered + lenInTransit);

        fulfillmentDonutContainer.innerHTML = `
            <svg viewBox="0 0 200 200" width="180" height="180" style="overflow: visible;">
                <circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--line, #edf0ea)" stroke-width="22" />
                <g transform="rotate(-90 100 100)">
                    ${delivered > 0 ? `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#35694d" stroke-width="22" stroke-dasharray="${lenDelivered.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${offsetDelivered.toFixed(2)}" stroke-linecap="${(inTransit === 0 && unshipped === 0) ? 'butt' : 'round'}" />` : ''}
                    ${inTransit > 0 ? `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#f59e0b" stroke-width="22" stroke-dasharray="${lenInTransit.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${offsetInTransit.toFixed(2)}" stroke-linecap="round" />` : ''}
                    ${unshipped > 0 ? `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#e11d48" stroke-width="22" stroke-dasharray="${lenUnshipped.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${offsetUnshipped.toFixed(2)}" stroke-linecap="round" />` : ''}
                </g>
                <text class="donut-center-val" x="100" y="96" text-anchor="middle">${total}</text>
                <text class="donut-center-sub" x="100" y="115" text-anchor="middle">TOTAL ORDERS</text>
            </svg>
        `;

        fulfillmentDonutLegend.innerHTML = `
            <div class="admin-donut-legend-item">
                <div class="donut-legend-left">
                    <span class="donut-legend-dot" style="background: #35694d;"></span>
                    <span>Delivered &amp; Complete</span>
                </div>
                <div class="donut-legend-right">
                    <span>${delivered}</span>
                    <span>${pctDelivered}%</span>
                </div>
            </div>
            <div class="admin-donut-legend-item">
                <div class="donut-legend-left">
                    <span class="donut-legend-dot" style="background: #f59e0b;"></span>
                    <span>In Transit (Courier)</span>
                </div>
                <div class="donut-legend-right">
                    <span>${inTransit}</span>
                    <span>${pctInTransit}%</span>
                </div>
            </div>
            <div class="admin-donut-legend-item">
                <div class="donut-legend-left">
                    <span class="donut-legend-dot" style="background: #e11d48;"></span>
                    <span>Pending / Unshipped</span>
                </div>
                <div class="donut-legend-right">
                    <span>${unshipped}</span>
                    <span>${pctUnshipped}%</span>
                </div>
            </div>
        `;
    }

    function renderCategoryInventoryChart() {
        if (!categoryBarsContainer) return;

        let categories = [];
        if (window.EliteCatalog && typeof window.EliteCatalog.getCategories === 'function') {
            categories = window.EliteCatalog.getCategories();
        }
        if (!categories.length) {
            categories = [...new Set(products.map(p => p.category).filter(Boolean))];
        }

        if (!categories.length) {
            categoryBarsContainer.innerHTML = `
                <p style="margin: 20px 0; text-align: center; font-size: 12px; color: var(--muted);">No catalog items added yet.</p>
            `;
            if (chartCatalogValueTag) chartCatalogValueTag.textContent = 'R0.00 Total';
            return;
        }

        const categoryStats = categories.map(cat => {
            const catProds = products.filter(p => (p.category || '').toLowerCase() === cat.toLowerCase());
            const itemCount = catProds.length;
            const totalStock = catProds.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
            const totalValuation = catProds.reduce((sum, p) => sum + ((Number(p.price) || 0) * (Number(p.stock) || 0)), 0);
            const hasLowStock = catProds.some(p => Number(p.stock) <= 2);

            return {
                category: cat,
                itemCount,
                totalStock,
                totalValuation,
                hasLowStock
            };
        }).sort((a, b) => b.totalValuation - a.totalValuation);

        const grandValuation = categoryStats.reduce((sum, c) => sum + c.totalValuation, 0);
        if (chartCatalogValueTag) {
            chartCatalogValueTag.textContent = `R${grandValuation.toFixed(2)} Total`;
        }

        const maxVal = Math.max(...categoryStats.map(c => c.totalValuation), 1);

        categoryBarsContainer.innerHTML = categoryStats.map(stat => {
            const pct = Math.max(8, Math.min(100, Math.round((stat.totalValuation / maxVal) * 100)));
            const healthBadge = stat.hasLowStock
                ? `<span class="category-status-pill is-warning">Low stock</span>`
                : `<span class="category-status-pill is-healthy">Optimal</span>`;

            return `
                <div class="category-bar-row">
                    <div class="category-bar-meta">
                        <div class="category-bar-name">
                            <span>${escapeAttribute(stat.category)}</span>
                            <span class="category-bar-count">(${stat.itemCount} ${stat.itemCount === 1 ? 'item' : 'items'} · ${stat.totalStock} units)</span>
                            ${healthBadge}
                        </div>
                        <div class="category-bar-value">R${stat.totalValuation.toFixed(2)}</div>
                    </div>
                    <div class="category-bar-track">
                        <div class="category-bar-fill" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderCustomerEngagementChart() {
        if (!customerStatsContainer) return;

        const totalCustomers = adminStatisticsDiagnostics?.customers?.total || (adminCustomers && adminCustomers.length) || 0;
        const onlineCustomers = adminStatisticsDiagnostics?.customers?.onlineCount || 0;
        const customerList = adminStatisticsDiagnostics?.customers?.list || adminCustomers || [];

        let verifiedCount = 0;
        for (const c of customerList) {
            if (c.verified || c.emailVerified || c.email) {
                verifiedCount++;
            }
        }
        if (verifiedCount === 0 && totalCustomers > 0) {
            verifiedCount = totalCustomers;
        }

        const verifiedPct = totalCustomers > 0 ? Math.round((verifiedCount / totalCustomers) * 100) : 100;

        const buyerEmails = new Set(adminStatisticsOrders.map(o => (o.email || '').toLowerCase()).filter(Boolean));
        const conversionRate = totalCustomers > 0 ? Math.min(100, Math.round((buyerEmails.size / totalCustomers) * 100)) : (buyerEmails.size > 0 ? 100 : 0);

        if (chartCustomersOnlineTag) {
            chartCustomersOnlineTag.innerHTML = `<span class="kpi-live-dot"></span> ${onlineCustomers} Active`;
        }

        const onlinePct = totalCustomers > 0 ? Math.min(100, Math.round((onlineCustomers / totalCustomers) * 100)) : 0;

        customerStatsContainer.innerHTML = `
            <div class="customer-metric-card">
                <div class="customer-metric-header">
                    <span class="customer-metric-title">Live Presence</span>
                    <span class="admin-chart-tag"><span class="kpi-live-dot"></span> Realtime</span>
                </div>
                <div class="customer-metric-large">${onlineCustomers}</div>
                <div class="customer-metric-sub">${onlineCustomers} of ${totalCustomers} registered shoppers active</div>
                <div class="customer-ratio-bar-track">
                    <div class="customer-ratio-bar-fill-a" style="width: ${Math.max(onlinePct, onlineCustomers > 0 ? 15 : 0)}%;"></div>
                    <div class="customer-ratio-bar-fill-b" style="width: ${100 - Math.max(onlinePct, onlineCustomers > 0 ? 15 : 0)}%;"></div>
                </div>
            </div>

            <div class="customer-metric-card">
                <div class="customer-metric-header">
                    <span class="customer-metric-title">Account Verification</span>
                    <span class="admin-chart-tag">Trust &amp; Auth</span>
                </div>
                <div class="customer-metric-large">${verifiedPct}%</div>
                <div class="customer-metric-sub">${verifiedCount} verified of ${totalCustomers} accounts</div>
                <div class="customer-ratio-bar-track">
                    <div class="customer-ratio-bar-fill-a" style="width: ${verifiedPct}%;"></div>
                    <div class="customer-ratio-bar-fill-b" style="width: ${100 - verifiedPct}%;"></div>
                </div>
            </div>

            <div class="customer-metric-card">
                <div class="customer-metric-header">
                    <span class="customer-metric-title">Order Conversion</span>
                    <span class="admin-chart-tag">Shopper Yield</span>
                </div>
                <div class="customer-metric-large">${conversionRate}%</div>
                <div class="customer-metric-sub">${buyerEmails.size} repeat or purchasing customers</div>
                <div class="customer-ratio-bar-track">
                    <div class="customer-ratio-bar-fill-a" style="width: ${conversionRate}%; background: linear-gradient(90deg, #35694d 0%, #10b981 100%);"></div>
                    <div class="customer-ratio-bar-fill-b" style="width: ${100 - conversionRate}%;"></div>
                </div>
            </div>
        `;
    }

    // Chart Mode Switching & Refresh Event Listeners
    if (btnChartModeRevenue && btnChartModeVolume) {
        btnChartModeRevenue.addEventListener('click', () => {
            adminStatisticsRevenueMode = 'revenue';
            btnChartModeRevenue.classList.add('is-active');
            btnChartModeRevenue.setAttribute('aria-selected', 'true');
            btnChartModeVolume.classList.remove('is-active');
            btnChartModeVolume.setAttribute('aria-selected', 'false');
            renderRevenueChart();
        });

        btnChartModeVolume.addEventListener('click', () => {
            adminStatisticsRevenueMode = 'volume';
            btnChartModeVolume.classList.add('is-active');
            btnChartModeVolume.setAttribute('aria-selected', 'true');
            btnChartModeRevenue.classList.remove('is-active');
            btnChartModeRevenue.setAttribute('aria-selected', 'false');
            renderRevenueChart();
        });
    }

    if (adminStatsRefreshBtn) {
        adminStatsRefreshBtn.addEventListener('click', async () => {
            adminStatsRefreshBtn.classList.add('is-spinning');
            try {
                await updateDashboardKpis(adminStatisticsDiagnostics);
                showToast('Store statistics refreshed');
            } catch (e) {
                console.warn('Statistics refresh failed:', e.message);
            } finally {
                window.setTimeout(() => adminStatsRefreshBtn.classList.remove('is-spinning'), 700);
            }
        });
    }

    window.addEventListener('resize', () => {
        renderRevenueChart();
    });

    if (heroQuickAddProductBtn) {
        heroQuickAddProductBtn.addEventListener('click', openAddProductDialog);
    }

    if (adminToolbarAddProductBtn) {
        adminToolbarAddProductBtn.addEventListener('click', openAddProductDialog);
    }

    if (adminAddProductClose) {
        adminAddProductClose.addEventListener('click', closeAddProductDialog);
    }

    if (adminAddProductDialog) {
        adminAddProductDialog.addEventListener('click', event => {
            if (event.target === adminAddProductDialog) {
                closeAddProductDialog();
            }
        });
    }

    const kpiCatalogCard = document.querySelector('.admin-kpi-card.is-catalog');
    if (kpiCatalogCard) {
        kpiCatalogCard.style.cursor = 'pointer';
        kpiCatalogCard.setAttribute('tabindex', '0');
        kpiCatalogCard.setAttribute('role', 'button');
        kpiCatalogCard.setAttribute('aria-label', 'Open add product dialog');
        kpiCatalogCard.addEventListener('click', openAddProductDialog);
        kpiCatalogCard.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openAddProductDialog();
            }
        });
    }

    if (heroQuickOrdersBtn) {
        heroQuickOrdersBtn.addEventListener('click', () => {
            openFulfillmentDialog('unshipped');
        });
    }

    const kpiOrdersCard = document.querySelector('.admin-kpi-card.is-orders');
    if (kpiOrdersCard) {
        kpiOrdersCard.style.cursor = 'pointer';
        kpiOrdersCard.setAttribute('tabindex', '0');
        kpiOrdersCard.setAttribute('role', 'button');
        kpiOrdersCard.setAttribute('aria-label', 'Open fulfillment and unshipped orders');
        kpiOrdersCard.addEventListener('click', () => {
            openFulfillmentDialog('unshipped');
        });
        kpiOrdersCard.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openFulfillmentDialog('unshipped');
            }
        });
    }

    if (heroQuickCustomersBtn) {
        heroQuickCustomersBtn.addEventListener('click', () => {
            if (adminDiagnosticsDialog) {
                adminDiagnosticsDialog.showModal();
                switchDiagnosticsTab('customers');
                loadSystemDiagnostics();
            }
        });
    }

    if (heroQuickDiagBtn) {
        heroQuickDiagBtn.addEventListener('click', () => {
            if (adminDiagnosticsDialog) {
                adminDiagnosticsDialog.showModal();
                switchDiagnosticsTab('overview');
                loadSystemDiagnostics();
            }
        });
    }

    if (heroQuickStatsBtn) {
        heroQuickStatsBtn.addEventListener('click', openStatisticsDialog);
    }

    const kpiRevenueCard = document.querySelector('.admin-kpi-card.is-revenue');
    if (kpiRevenueCard) {
        kpiRevenueCard.style.cursor = 'pointer';
        kpiRevenueCard.setAttribute('tabindex', '0');
        kpiRevenueCard.setAttribute('role', 'button');
        kpiRevenueCard.setAttribute('aria-label', 'Open store statistics and revenue analytics');
        kpiRevenueCard.addEventListener('click', openStatisticsDialog);
        kpiRevenueCard.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openStatisticsDialog();
            }
        });
    }

    if (ordersMenuStatsBtn) {
        ordersMenuStatsBtn.addEventListener('click', () => {
            ordersMenu.hidden = true;
            deliveryCalendarButton.setAttribute('aria-expanded', 'false');
            openStatisticsDialog();
        });
    }

    if (adminStatisticsButton) {
        adminStatisticsButton.addEventListener('click', openStatisticsDialog);
    }

    if (adminStatisticsClose) {
        adminStatisticsClose.addEventListener('click', closeStatisticsDialog);
    }

    if (adminStatisticsDialog) {
        adminStatisticsDialog.addEventListener('click', event => {
            if (event.target === adminStatisticsDialog) {
                closeStatisticsDialog();
            }
        });
    }

    if (adminProductSearch) {
        adminProductSearch.addEventListener('input', (event) => {
            adminProductSearchQuery = event.target.value.trim().toLowerCase();
            renderAdminProducts();
        });
    }

    if (adminProductCategoryFilter) {
        adminProductCategoryFilter.addEventListener('change', (event) => {
            adminProductCategory = event.target.value;
            renderAdminProducts();
        });
    }

    function renderCategorySelects() {
        const categories = window.EliteCatalog.getCategories();
        const productCategorySelect = productForm.querySelector('[data-product-category]');
        if (productCategorySelect) {
            productCategorySelect.innerHTML = categories.map(category =>
                `<option value="${escapeAttribute(category)}">${escapeAttribute(category)}</option>`).join('');
        }

        if (adminProductCategoryFilter) {
            const currentFilter = adminProductCategory;
            adminProductCategoryFilter.innerHTML = '<option value="">All Categories</option>' + categories.map(category =>
                `<option value="${escapeAttribute(category)}" ${category === currentFilter ? 'selected' : ''}>${escapeAttribute(category)}</option>`).join('');
        }

        productGrid.querySelectorAll('.inventory-edit-form').forEach((form) => {
            const select = form.querySelector('[name="category"]');
            const selectedCategory = form.dataset.selectedCategory;
            if (select) {
                select.innerHTML = categories.map(category =>
                    `<option value="${escapeAttribute(category)}" ${category === selectedCategory ? 'selected' : ''}>${escapeAttribute(category)}</option>`).join('');
            }
        });
    }

    function renderAdminProducts() {
        productGrid.replaceChildren();
        renderCategorySelects();

        let displayedProducts = products.map((product, originalIndex) => ({ product, originalIndex }));
        if (adminProductCategory) {
            displayedProducts = displayedProducts.filter(item => item.product.category === adminProductCategory);
        }
        if (adminProductSearchQuery) {
            displayedProducts = displayedProducts.filter(item => {
                const name = (item.product.name || '').toLowerCase();
                const category = (item.product.category || '').toLowerCase();
                const sizes = (item.product.sizes || []).join(' ').toLowerCase();
                const colors = (item.product.colors || []).join(' ').toLowerCase();
                return name.includes(adminProductSearchQuery)
                    || category.includes(adminProductSearchQuery)
                    || sizes.includes(adminProductSearchQuery)
                    || colors.includes(adminProductSearchQuery);
            });
        }

        const totalCount = products.length;
        const filteredCount = displayedProducts.length;
        if (adminProductCategory || adminProductSearchQuery) {
            productTotal.textContent = `${filteredCount} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`;
        } else {
            productTotal.textContent = `${totalCount} ${totalCount === 1 ? 'product' : 'products'}`;
        }

        if (!products.length) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'Your collection is ready for something lovely.';
            productGrid.append(emptyState);
            return;
        }

        if (!displayedProducts.length) {
            const emptySearch = document.createElement('div');
            emptySearch.className = 'empty-state';
            emptySearch.style.gridColumn = '1 / -1';
            emptySearch.style.textAlign = 'center';
            emptySearch.style.padding = '40px 20px';
            emptySearch.innerHTML = `
                <p style="margin: 0 0 10px; font-weight: 600; color: var(--ink);">No products found matching your filters.</p>
                <button type="button" class="admin-hero-action-pill is-primary" id="admin-clear-filters-btn" style="cursor: pointer;">
                    <span>Clear Search &amp; Filter</span>
                </button>
            `;
            emptySearch.querySelector('#admin-clear-filters-btn').addEventListener('click', () => {
                adminProductSearchQuery = '';
                adminProductCategory = '';
                if (adminProductSearch) adminProductSearch.value = '';
                if (adminProductCategoryFilter) adminProductCategoryFilter.value = '';
                renderAdminProducts();
            });
            productGrid.append(emptySearch);
            return;
        }

        displayedProducts.forEach(({ product, originalIndex }) => {
            const index = originalIndex;
            const card = document.createElement('article');
            card.className = 'admin-product-card';

            const imageWrap = document.createElement('div');
            imageWrap.className = 'admin-product-image-wrap';

            const image = document.createElement('img');
            image.src = window.EliteCatalog.imageUrl(product.image);
            image.alt = product.alt || product.name;
            image.loading = 'lazy';
            imageWrap.append(image);

            if (product.badge) {
                const categoryBadge = document.createElement('span');
                categoryBadge.className = 'admin-card-badge';
                categoryBadge.textContent = product.badge;
                imageWrap.append(categoryBadge);
            }

            const stock = Number(product.stock);
            const stockBadge = document.createElement('span');
            if (stock <= 0) {
                stockBadge.className = 'admin-card-stock-badge sold-out';
                stockBadge.textContent = 'Sold out';
            } else {
                stockBadge.className = 'admin-card-stock-badge in-stock';
                stockBadge.textContent = `${stock} in stock`;
            }
            imageWrap.append(stockBadge);

            const details = document.createElement('div');
            details.className = 'admin-product-details';

            const headerRow = document.createElement('div');
            headerRow.className = 'admin-product-header-row';

            const titleWrap = document.createElement('div');
            const name = document.createElement('h3');
            name.className = 'admin-product-name';
            name.textContent = product.name;
            name.title = product.name;

            const category = document.createElement('p');
            category.className = 'admin-product-category-text';
            category.textContent = product.category;
            titleWrap.append(name, category);

            const price = document.createElement('strong');
            const discountPercentage = window.EliteProductPricing.getDiscountPercentage(
                Number(product.price),
                Number(product.compareAtPrice)
            );
            price.className = 'admin-product-price';
            price.innerHTML = discountPercentage
                ? `<span class="price-current">R${Number(product.price).toFixed(2)}</span>
                    <s class="price-original">R${Number(product.compareAtPrice).toFixed(2)}</s>
                    <span class="price-discount">${discountPercentage}% OFF</span>`
                : `R${Number(product.price).toFixed(2)}`;

            headerRow.append(titleWrap, price);

            const metaRow = document.createElement('div');
            metaRow.className = 'admin-product-meta-row';
            const sizesText = (product.sizes && product.sizes.length) ? `Sizes: ${product.sizes.join(', ')}` : 'Sizes: One size';
            const colorsText = (product.colors && product.colors.length) ? `Colors: ${product.colors.join(', ')}` : 'Colors: Standard';
            metaRow.innerHTML = `<span>${escapeAttribute(sizesText)}</span><span>·</span><span>${escapeAttribute(colorsText)}</span>`;

            const cardActions = document.createElement('div');
            cardActions.className = 'admin-product-card-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'admin-card-btn is-edit';
            editBtn.type = 'button';
            editBtn.innerHTML = '<i data-lucide="edit-3" aria-hidden="true"></i><span>Edit</span>';

            const removeBtn = document.createElement('button');
            removeBtn.className = 'admin-card-btn is-delete';
            removeBtn.type = 'button';
            removeBtn.innerHTML = '<i data-lucide="trash-2" aria-hidden="true"></i><span>Remove</span>';
            removeBtn.setAttribute('aria-label', `Remove ${product.name}`);

            cardActions.append(editBtn, removeBtn);

            const editForm = document.createElement('form');
            editForm.className = 'inventory-edit-form';
            editForm.hidden = true;
            editForm.dataset.selectedCategory = product.category || '';
            editForm.innerHTML = `
                <label>Product name<input name="name" type="text" maxlength="80" value="${escapeAttribute(product.name)}" required></label>
                <label>Category<select name="category" required></select></label>
                <label>Price (R)<input name="price" type="number" min="0.01" step="0.01" value="${escapeAttribute(product.price)}" required></label>
                <label>Stock<input name="stock" type="number" min="0" step="1" value="${product.stock ?? ''}" required></label>
                <label>Badge<input name="badge" type="text" maxlength="30" value="${escapeAttribute(product.badge || '')}"></label>
                <label>Sizes<input name="sizes" type="text" maxlength="120" value="${escapeAttribute((product.sizes || []).join(', '))}" placeholder="S, M, L or One size" required></label>
                ${colorPaletteMarkup(product.colors || [])}
                <label class="product-form-wide">Replace picture<input name="image" type="file" accept="image/*"><span class="product-image-help">Leave empty to keep the current picture.</span></label>
                <label class="product-form-wide">Image description<input name="alt" type="text" maxlength="160" value="${escapeAttribute(product.alt || '')}" required></label>
                <button type="submit">Save changes</button>
                <button type="button" class="admin-edit-cancel-btn">Cancel</button>`;

            editBtn.addEventListener('click', () => {
                const willOpen = editForm.hidden;
                editForm.hidden = !willOpen;
                editBtn.classList.toggle('is-active', willOpen);
                if (willOpen) {
                    editForm.elements.name?.focus();
                }
            });

            editForm.querySelector('.admin-edit-cancel-btn').addEventListener('click', () => {
                editForm.hidden = true;
                editBtn.classList.remove('is-active');
            });

            editForm.addEventListener('submit', async event => {
                event.preventDefault();
                const formData = new FormData(editForm);
                const nameVal = formData.get('name').trim();
                const priceVal = Number(formData.get('price'));
                const stockVal = Number(formData.get('stock'));
                const altVal = formData.get('alt').trim();
                const imageFile = formData.get('image');
                const sizesVal = parseOptions(formData.get('sizes'));
                const colorsVal = formData.getAll('colors');
                if (!sizesVal.length || !colorsVal.length) {
                    showToast('Add at least one size and one color before saving');
                    return;
                }
                if (!nameVal || !altVal || !Number.isFinite(priceVal) || priceVal <= 0
                    || !Number.isInteger(stockVal) || stockVal < 0) {
                    showToast('Enter a name, image description, valid price, and whole stock quantity');
                    return;
                }
                try {
                    const updatedProduct = {
                        ...product,
                        name: nameVal,
                        category: formData.get('category'),
                        price: priceVal,
                        compareAtPrice: window.EliteProductPricing.getCompareAtPrice(
                            Number(product.price),
                            Number(product.compareAtPrice),
                            priceVal
                        ),
                        stock: stockVal,
                        badge: formData.get('badge').trim().toUpperCase(),
                        sizes: sizesVal,
                        colors: colorsVal,
                        alt: altVal
                    };
                    if (imageFile && imageFile.size) updatedProduct.image = await prepareProductImage(imageFile);
                    const updatedProducts = [...products];
                    if (product.id) {
                        updatedProducts[index] = await requestProductChange(
                            `/api/products/${product.id}`,
                            'PUT',
                            updatedProduct
                        );
                        notifyDatabaseProductsChanged();
                    } else {
                        updatedProducts[index] = updatedProduct;
                        saveLocalProducts(updatedProducts);
                    }
                    products = updatedProducts;
                    renderAdminProducts();
                    updateDashboardKpis();
                    const updatedDiscount = window.EliteProductPricing.getDiscountPercentage(
                        Number(updatedProduct.price),
                        Number(updatedProduct.compareAtPrice)
                    );
                    showToast(updatedDiscount ? `${nameVal} updated — ${updatedDiscount}% off` : `${nameVal} updated`);
                } catch (error) {
                    showToast(error instanceof DOMException && error.name === 'QuotaExceededError'
                        ? 'Browser storage is full. Remove products or choose a smaller picture.'
                        : error.message || 'Could not save product changes. Please try again.');
                }
            });

            removeBtn.addEventListener('click', async () => {
                const updatedProducts = products.filter((_, productIndex) => productIndex !== index);
                try {
                    if (product.id) {
                        await requestProductChange(`/api/products/${product.id}`, 'DELETE');
                        notifyDatabaseProductsChanged();
                    } else {
                        saveLocalProducts(updatedProducts);
                    }
                    products = updatedProducts;
                    renderAdminProducts();
                    updateDashboardKpis();
                    showToast(`${product.name} removed`);
                } catch (error) {
                    showToast(error instanceof DOMException && error.name === 'QuotaExceededError'
                        ? 'Browser storage is full. Remove products or choose a smaller picture.'
                        : 'Could not remove product. Please try again.');
                }
            });

            details.append(headerRow, metaRow, cardActions, editForm);
            card.append(imageWrap, details);
            productGrid.append(card);
        });

        renderCategorySelects();
        if (window.lucide) window.lucide.createIcons();
    }

    categoryForm.addEventListener('submit', event => {
        event.preventDefault();
        const input = categoryForm.elements.category;
        const category = input.value.trim().replace(/\s+/g, ' ');
        if (!category) {
            showToast('Enter a category name');
            input.focus();
            return;
        }
        if (category.toLowerCase() === 'all') {
            showToast('"All" is reserved for the customer shop filter');
            input.focus();
            return;
        }
        let categories;
        try {
            categories = window.EliteCatalog.getCategories();
            if (categories.some(existing => existing.toLowerCase() === category.toLowerCase())) {
                showToast('That category already exists');
                input.focus();
                return;
            }
            window.EliteCatalog.saveCategories([...categories, category]);
            renderCategorySelects();
            updateDashboardKpis();
            input.value = '';
            showToast(`${category} category added`);
        } catch (error) {
            showToast(error instanceof DOMException && error.name === 'QuotaExceededError'
                ? 'Browser storage is full. Could not save the category.'
                : error.message || 'Could not save the category. Please try again.');
        }
    });

    productForm.addEventListener('submit', async event => {
        event.preventDefault();
        const formData = new FormData(productForm);
        const imageFile = formData.get('image');
        const additionalImages = formData.getAll('images');
        const videos = formData.getAll('videos');
        const product = {
            name: formData.get('name').trim(),
            category: formData.get('category'),
            price: Number(formData.get('price')),
            stock: Number(formData.get('stock')),
            sizes: parseOptions(formData.get('sizes')),
            colors: formData.getAll('colors'),
            alt: formData.get('alt').trim(),
            badge: formData.get('badge').trim().toUpperCase()
        };

        if (!product.sizes.length || !product.colors.length) {
            showToast('Add at least one size and one color before adding the product');
            return;
        }
        if (!product.name || !product.alt || !imageFile.size || !Number.isFinite(product.price) || product.price <= 0
            || !Number.isInteger(product.stock) || product.stock < 0) {
            showToast('Enter a name, picture, image description, valid price, and whole stock quantity');
            return;
        }

        try {
            product.image = await prepareProductImage(imageFile);
            
            // Process additional images
            if (additionalImages && additionalImages.length > 0 && additionalImages[0].size > 0) {
                product.images = [];
                for (const imgFile of additionalImages) {
                    if (imgFile.size > 0) {
                        product.images.push(await prepareProductImage(imgFile));
                    }
                }
            }
            
            // Process videos
            if (videos && videos.length > 0 && videos[0].size > 0) {
                product.videos = [];
                for (const videoFile of videos) {
                    if (videoFile.size > 0) {
                        product.videos.push(await prepareProductImage(videoFile));
                    }
                }
            }
            
            const savedProduct = await requestProductChange('/api/products', 'POST', product);
            const updatedProducts = [...products, savedProduct];
            products = updatedProducts;
            notifyDatabaseProductsChanged();
            renderAdminProducts();
            updateDashboardKpis();
            productForm.reset();
            closeAddProductDialog();
            showToast(`${product.name} added to the shop`);
        } catch (error) {
            showToast(error.message || 'The picture could not be added. Please try another image.');
        }
    });

    document.getElementById('admin-sign-out').addEventListener('click', () => {
        sessionStorage.removeItem('eliteDemoEmail');
        sessionStorage.removeItem('eliteChatToken');
        sessionStorage.removeItem('eliteDemoName');
        sessionStorage.removeItem('eliteDemoPhone');
        sessionStorage.removeItem('eliteDemoDateOfBirth');
        sessionStorage.removeItem('eliteDemoRole');
        window.location.replace('index.html');
    });

    window.addEventListener('storage', event => {
        if (event.key === window.EliteCatalog.storageKey) {
            products = window.EliteCatalog.getProducts();
            fetchDatabaseProducts().catch(error => showToast(error.message));
            renderAdminProducts();
            updateDashboardKpis();
        } else if (event.key === window.EliteCatalog.categoryStorageKey) {
            renderCategorySelects();
            updateDashboardKpis();
        }
    });

    renderAdminProducts();
    updateDashboardKpis();
    if (window.lucide) window.lucide.createIcons();
    fetchDatabaseProducts().then(() => updateDashboardKpis()).catch(error => showToast(error.message));
    loadAdminCustomers().then(() => updateDashboardKpis()).catch(error => console.warn(error.message));
    loadSystemDiagnostics().catch(() => {});
    adminChatPoll = window.setInterval(() => {
        loadAdminCustomers().catch(error => console.warn(error.message));
    }, 3000);

    // Offline game functionality
    const offlineGameContainer = document.getElementById('offline-game-container');
    const offlineGameCanvas = document.getElementById('offline-game-canvas');
    const offlinePointsDisplay = document.getElementById('offline-points');

    let offlinePoints = 0;
    let offlineRoadOffset = 0;
    let offlineCurrentBackground = 0;
    let offlineGameRunning = false;
    let offlineCtx = null;
    let offlineAnimationId = null;

    // Car controls
    let offlineCarX = 0;
    let offlineCarSpeed = 5;
    let offlineCarLane = 1;
    let offlineKeys = {};

    // Enemy cars
    let enemyCars = [];
    let enemyCarSpawnTimer = 0;
    let gameOver = false;

    const offlineBackgrounds = [
        { type: 'road', color: '#2d5a27', detail: '#3d6a37' },
        { type: 'road', color: '#8b4513', detail: '#a0522d' },
        { type: 'road', color: '#4a4a4a', detail: '#5a5a5a' },
        { type: 'offroad', color: '#228b22', detail: '#32cd32' },
        { type: 'offroad', color: '#8b7355', detail: '#a0826d' },
        { type: 'offroad', color: '#4682b4', detail: '#5c9bd6' },
        { type: 'road', color: '#8b0000', detail: '#a52a2a' },
        { type: 'offroad', color: '#ff6347', detail: '#ff7f50' },
    ];

    function initOfflineGame() {
        if (!offlineGameCanvas) return;
        offlineCtx = offlineGameCanvas.getContext('2d');
        resizeOfflineCanvas();
        offlineCarX = offlineGameCanvas.width / 2;
    }

    function resizeOfflineCanvas() {
        if (offlineGameCanvas) {
            offlineGameCanvas.width = window.innerWidth;
            offlineGameCanvas.height = window.innerHeight;
            offlineCarX = offlineGameCanvas.width / 2;
        }
    }

    function drawOfflineRoad(y) {
        const bg = offlineBackgrounds[offlineCurrentBackground];
        
        offlineCtx.fillStyle = bg.color;
        offlineCtx.fillRect(0, y, offlineGameCanvas.width, offlineGameCanvas.height - y);
        
        const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
        const roadX = (offlineGameCanvas.width - roadWidth) / 2;
        
        offlineCtx.fillStyle = bg.detail;
        offlineCtx.fillRect(roadX, y, roadWidth, offlineGameCanvas.height - y);
        
        // Draw 5 lanes (4 lane dividers)
        offlineCtx.strokeStyle = '#ffffff';
        offlineCtx.lineWidth = 2;
        offlineCtx.setLineDash([20, 20]);
        offlineCtx.lineDashOffset = -offlineRoadOffset;
        
        for (let i = 1; i < 5; i++) {
            const laneX = roadX + (roadWidth / 5) * i;
            offlineCtx.beginPath();
            offlineCtx.moveTo(laneX, y);
            offlineCtx.lineTo(laneX, offlineGameCanvas.height);
            offlineCtx.stroke();
        }
        
        offlineCtx.setLineDash([]);
    }

    function drawOfflineCar(y) {
        const carWidth = 50;
        const carHeight = 25;
        const carX = offlineCarX - carWidth / 2;
        const carY = y + 100;
        
        // Sleek toy car body - rounded aerodynamic shape
        offlineCtx.fillStyle = '#ff6b00';
        offlineCtx.beginPath();
        // Top curve of car
        offlineCtx.moveTo(carX + 5, carY + carHeight);
        offlineCtx.quadraticCurveTo(carX + 10, carY + 5, carX + 25, carY + 2);
        offlineCtx.quadraticCurveTo(carX + carWidth / 2, carY - 2, carX + carWidth - 25, carY + 2);
        offlineCtx.quadraticCurveTo(carX + carWidth - 10, carY + 5, carX + carWidth - 5, carY + carHeight);
        offlineCtx.closePath();
        offlineCtx.fill();
        
        // Windows - black rounded
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.moveTo(carX + 15, carY + 8);
        offlineCtx.quadraticCurveTo(carX + 18, carY + 4, carX + 25, carY + 3);
        offlineCtx.lineTo(carX + carWidth - 25, carY + 3);
        offlineCtx.quadraticCurveTo(carX + carWidth - 18, carY + 4, carX + carWidth - 15, carY + 8);
        offlineCtx.closePath();
        offlineCtx.fill();
        
        // Windshield divider
        offlineCtx.strokeStyle = '#333';
        offlineCtx.lineWidth = 1;
        offlineCtx.beginPath();
        offlineCtx.moveTo(carX + carWidth / 2, carY + 3);
        offlineCtx.lineTo(carX + carWidth / 2, carY + 8);
        offlineCtx.stroke();
        
        // Front bumper - black
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + carWidth / 2, carY + carHeight - 2, 15, 4, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Headlights - yellow
        offlineCtx.fillStyle = '#ffff00';
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + 8, carY + carHeight - 3, 5, 3, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + carWidth - 8, carY + carHeight - 3, 5, 3, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheels - black
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 7, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 7, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheel rims - silver
        offlineCtx.fillStyle = '#c0c0c0';
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 4, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 4, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheel hub - orange
        offlineCtx.fillStyle = '#ff6b00';
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 2, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 2, 0, Math.PI * 2);
        offlineCtx.fill();
    }

    function spawnEnemyCar() {
        const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
        const roadX = (offlineGameCanvas.width - roadWidth) / 2;
        const laneWidth = roadWidth / 5;
        
        const lane = Math.floor(Math.random() * 5);
        const laneX = roadX + (lane * laneWidth) + (laneWidth / 2);
        
        enemyCars.push({
            x: laneX,
            y: -100,
            width: 50,
            height: 25,
            speed: offlineCarSpeed * 0.5,
            color: ['#ff0000', '#0000ff', '#00ff00', '#ffff00', '#ff00ff'][Math.floor(Math.random() * 5)],
            lane: lane,
            laneChangeTimer: 0,
            targetLane: lane
        });
    }

    function drawEnemyCar(car) {
        const carWidth = car.width;
        const carHeight = car.height;
        const carX = car.x - carWidth / 2;
        const carY = car.y;
        
        // Sleek toy car body - rounded aerodynamic shape
        offlineCtx.fillStyle = car.color;
        offlineCtx.beginPath();
        offlineCtx.moveTo(carX + 5, carY + carHeight);
        offlineCtx.quadraticCurveTo(carX + 10, carY + 5, carX + 25, carY + 2);
        offlineCtx.quadraticCurveTo(carX + carWidth / 2, carY - 2, carX + carWidth - 25, carY + 2);
        offlineCtx.quadraticCurveTo(carX + carWidth - 10, carY + 5, carX + carWidth - 5, carY + carHeight);
        offlineCtx.closePath();
        offlineCtx.fill();
        
        // Windows - black rounded
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.moveTo(carX + 15, carY + 8);
        offlineCtx.quadraticCurveTo(carX + 18, carY + 4, carX + 25, carY + 3);
        offlineCtx.lineTo(carX + carWidth - 25, carY + 3);
        offlineCtx.quadraticCurveTo(carX + carWidth - 18, carY + 4, carX + carWidth - 15, carY + 8);
        offlineCtx.closePath();
        offlineCtx.fill();
        
        // Windshield divider
        offlineCtx.strokeStyle = '#333';
        offlineCtx.lineWidth = 1;
        offlineCtx.beginPath();
        offlineCtx.moveTo(carX + carWidth / 2, carY + 3);
        offlineCtx.lineTo(carX + carWidth / 2, carY + 8);
        offlineCtx.stroke();
        
        // Front bumper - black
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + carWidth / 2, carY + carHeight - 2, 15, 4, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Headlights - yellow
        offlineCtx.fillStyle = '#ffff00';
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + 8, carY + carHeight - 3, 5, 3, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.ellipse(carX + carWidth - 8, carY + carHeight - 3, 5, 3, 0, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheels - black
        offlineCtx.fillStyle = '#1a1a1a';
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 7, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 7, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheel rims - silver
        offlineCtx.fillStyle = '#c0c0c0';
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 4, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 4, 0, Math.PI * 2);
        offlineCtx.fill();
        
        // Wheel hub - same color as car
        offlineCtx.fillStyle = car.color;
        offlineCtx.beginPath();
        offlineCtx.arc(carX + 12, carY + carHeight + 4, 2, 0, Math.PI * 2);
        offlineCtx.fill();
        offlineCtx.beginPath();
        offlineCtx.arc(carX + carWidth - 12, carY + carHeight + 4, 2, 0, Math.PI * 2);
        offlineCtx.fill();
    }

    function checkCollision(car1, car2) {
        const car1Width = 50;
        const car1Height = 25;
        const car1X = car1 - car1Width / 2;
        const car1Y = 100;
        
        const car2X = car2.x - car2.width / 2;
        const car2Y = car2.y;
        
        return (car1X < car2X + car2.width &&
                car1X + car1Width > car2X &&
                car1Y < car2Y + car2.height &&
                car1Y + car1Height > car2Y);
    }

    function offlineGameLoop() {
        if (!offlineGameRunning || !offlineCtx) return;
        
        if (gameOver) return;
        
        offlineCtx.clearRect(0, 0, offlineGameCanvas.width, offlineGameCanvas.height);
        
        const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
        const roadX = (offlineGameCanvas.width - roadWidth) / 2;
        const laneWidth = roadWidth / 5;
        
        if (offlineKeys['ArrowLeft'] || offlineKeys['a'] || offlineKeys['A']) {
            offlineCarX -= 8;
        }
        if (offlineKeys['ArrowRight'] || offlineKeys['d'] || offlineKeys['D']) {
            offlineCarX += 8;
        }
        
        if (offlineCarX < roadX + 30) offlineCarX = roadX + 30;
        if (offlineCarX > roadX + roadWidth - 30) offlineCarX = roadX + roadWidth - 30;
        
        offlineRoadOffset += offlineCarSpeed;
        if (offlineRoadOffset > 70) offlineRoadOffset = 0;
        
        if (offlinePoints > 0 && offlinePoints % 500 === 0 && offlinePoints !== offlineLastBackgroundChange) {
            offlineCurrentBackground = (offlineCurrentBackground + 1) % offlineBackgrounds.length;
            offlineLastBackgroundChange = offlinePoints;
        }
        
        enemyCarSpawnTimer++;
        const spawnInterval = Math.max(60, 120 - Math.min(offlinePoints / 50, 40));
        if (enemyCarSpawnTimer > spawnInterval) {
            spawnEnemyCar();
            enemyCarSpawnTimer = 0;
        }
        
        for (let i = enemyCars.length - 1; i >= 0; i--) {
            enemyCars[i].y += offlineCarSpeed;
            
            // Lane changing logic
            enemyCars[i].laneChangeTimer++;
            if (enemyCars[i].laneChangeTimer > 100 && Math.random() < 0.02) {
                const newLane = Math.floor(Math.random() * 5);
                enemyCars[i].targetLane = newLane;
                enemyCars[i].laneChangeTimer = 0;
            }
            
            // Smoothly move to target lane
            const targetX = roadX + (enemyCars[i].targetLane * laneWidth) + (laneWidth / 2);
            enemyCars[i].x += (targetX - enemyCars[i].x) * 0.05;
            
            if (enemyCars[i].y > offlineGameCanvas.height + 100) {
                enemyCars.splice(i, 1);
                continue;
            }
            
            if (checkCollision(offlineCarX, enemyCars[i])) {
                gameOver = true;
                const gameOverScreen = document.getElementById('game-over-screen');
                const finalScore = document.getElementById('final-score');
                if (gameOverScreen) gameOverScreen.style.display = 'block';
                if (finalScore) finalScore.textContent = offlinePoints;
                return;
            }
            
            drawEnemyCar(enemyCars[i]);
        }
        
        drawOfflineRoad(0);
        drawOfflineCar(0);
        
        offlinePoints++;
        if (offlinePointsDisplay) offlinePointsDisplay.textContent = offlinePoints;
        
        offlineAnimationId = requestAnimationFrame(offlineGameLoop);
    }

    // Button controls
    const acceleratorBtn = document.getElementById('accelerator-btn');
    const brakeBtn = document.getElementById('brake-btn');
    const leftBtn = document.getElementById('left-btn');
    const rightBtn = document.getElementById('right-btn');
    const restartBtn = document.getElementById('restart-btn');

    let isAccelerating = false;
    let isBraking = false;
    let isTurningLeft = false;
    let isTurningRight = false;

    if (acceleratorBtn) {
        acceleratorBtn.addEventListener('mousedown', () => { isAccelerating = true; });
        acceleratorBtn.addEventListener('mouseup', () => { isAccelerating = false; });
        acceleratorBtn.addEventListener('mouseleave', () => { isAccelerating = false; });
        acceleratorBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isAccelerating = true; });
        acceleratorBtn.addEventListener('touchend', (e) => { e.preventDefault(); isAccelerating = false; });
    }

    if (brakeBtn) {
        brakeBtn.addEventListener('mousedown', () => { isBraking = true; });
        brakeBtn.addEventListener('mouseup', () => { isBraking = false; });
        brakeBtn.addEventListener('mouseleave', () => { isBraking = false; });
        brakeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isBraking = true; });
        brakeBtn.addEventListener('touchend', (e) => { e.preventDefault(); isBraking = false; });
    }

    if (leftBtn) {
        leftBtn.addEventListener('mousedown', () => { isTurningLeft = true; });
        leftBtn.addEventListener('mouseup', () => { isTurningLeft = false; });
        leftBtn.addEventListener('mouseleave', () => { isTurningLeft = false; });
        leftBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isTurningLeft = true; });
        leftBtn.addEventListener('touchend', (e) => { e.preventDefault(); isTurningLeft = false; });
    }

    if (rightBtn) {
        rightBtn.addEventListener('mousedown', () => { isTurningRight = true; });
        rightBtn.addEventListener('mouseup', () => { isTurningRight = false; });
        rightBtn.addEventListener('mouseleave', () => { isTurningRight = false; });
        rightBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isTurningRight = true; });
        rightBtn.addEventListener('touchend', (e) => { e.preventDefault(); isTurningRight = false; });
    }

    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            gameOver = false;
            offlinePoints = 0;
            enemyCars = [];
            enemyCarSpawnTimer = 0;
            offlineCarX = offlineGameCanvas.width / 2;
            const gameOverScreen = document.getElementById('game-over-screen');
            if (gameOverScreen) gameOverScreen.style.display = 'none';
            offlineGameLoop();
        });
    }

    // Speed control interval
    setInterval(() => {
        if (offlineGameRunning && !gameOver) {
            if (isAccelerating) {
                offlineCarSpeed = Math.min(offlineCarSpeed + 0.5, 15);
            } else if (isBraking) {
                offlineCarSpeed = Math.max(offlineCarSpeed - 0.5, 2);
            } else {
                if (offlineCarSpeed > 5) {
                    offlineCarSpeed -= 0.2;
                } else if (offlineCarSpeed < 5) {
                    offlineCarSpeed += 0.2;
                }
            }
            
            const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
            const roadX = (offlineGameCanvas.width - roadWidth) / 2;
            
            if (isTurningLeft) {
                offlineCarX -= 8;
            }
            if (isTurningRight) {
                offlineCarX += 8;
            }
            
            if (offlineCarX < roadX + 30) offlineCarX = roadX + 30;
            if (offlineCarX > roadX + roadWidth - 30) offlineCarX = roadX + roadWidth - 30;
        }
    }, 50);

    let offlineLastBackgroundChange = 0;

    function startOfflineGame() {
        if (offlineGameRunning) return;
        initOfflineGame();
        offlineGameRunning = true;
        offlinePoints = 0;
        offlineCurrentBackground = 0;
        offlineLastBackgroundChange = 0;
        enemyCars = [];
        enemyCarSpawnTimer = 0;
        gameOver = false;
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.style.display = 'none';
        if (offlineGameContainer) {
            offlineGameContainer.style.display = 'block';
        }
        offlineGameLoop();
    }

    function stopOfflineGame() {
        offlineGameRunning = false;
        if (offlineAnimationId) {
            cancelAnimationFrame(offlineAnimationId);
        }
        if (offlineGameContainer) {
            offlineGameContainer.style.display = 'none';
        }
    }

    function checkOnlineStatus() {
        if (navigator.onLine) {
            stopOfflineGame();
        } else {
            startOfflineGame();
        }
    }

    window.addEventListener('online', checkOnlineStatus);
    window.addEventListener('offline', checkOnlineStatus);
    window.addEventListener('resize', resizeOfflineCanvas);

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
        offlineKeys[e.key] = true;
    });

    window.addEventListener('keyup', (e) => {
        offlineKeys[e.key] = false;
    });

    checkOnlineStatus();
    setInterval(checkOnlineStatus, 1000);
}
