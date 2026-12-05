const role = sessionStorage.getItem('eliteDemoRole');
const email = sessionStorage.getItem('eliteDemoEmail');

if (role !== 'customer' || !email) {
    window.location.replace('index.html');
} else {
    document.getElementById('customer-email').textContent = email;
    const profile = document.getElementById('customer-profile');
    [
        ['Full names', sessionStorage.getItem('eliteDemoName')],
        ['Cell number', sessionStorage.getItem('eliteDemoPhone')],
        ['Date of birth', sessionStorage.getItem('eliteDemoDateOfBirth')]
    ].forEach(([label, value]) => {
        if (!value) return;
        const term = document.createElement('dt');
        term.textContent = label;
        const description = document.createElement('dd');
        description.textContent = value;
        profile.append(term, description);
    });
}

function formatOrderStatus(order) {
    const raw = order.fulfillmentStatus && !/unshipped/i.test(order.fulfillmentStatus)
        ? order.fulfillmentStatus
        : (order.status || 'unshipped');
    const spaced = String(raw).replace(/[-_]+/g, ' ').trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

async function renderCustomerOrders(accountEmail) {
    const container = document.getElementById('customer-order-list');
    let orders = [];
    try {
        const saved = localStorage.getItem('eliteShopOrders');
        const parsed = saved === null ? [] : JSON.parse(saved);
        if (Array.isArray(parsed)) {
            orders = parsed.filter(order =>
                order && typeof order.reference === 'string' && typeof order.email === 'string'
                && typeof order.status === 'string' && Array.isArray(order.items)
                && (Number.isFinite(order.subtotal) || Number.isFinite(order.total))
                && typeof order.createdAt === 'string');
        }
    } catch (error) {
        orders = [];
    }

    let serverOrders = [];
    try {
        const response = await fetch('/api/customer/orders', {
            headers: { 'X-Customer-Email': accountEmail }
        });
        if (response.ok) {
            const data = await response.json();
            if (Array.isArray(data.orders)) serverOrders = data.orders;
        }
    } catch (error) {
        serverOrders = [];
    }

    const mergedOrders = new Map();
    for (const order of serverOrders) {
        if (!order || typeof order.reference !== 'string') continue;
        mergedOrders.set(order.reference, {
            ...order,
            fulfillmentStatus: order.fulfillmentStatus || 'unshipped'
        });
    }
    for (const order of orders) {
        const normalized = { ...order, fulfillmentStatus: order.fulfillmentStatus || 'unshipped' };
        if (!mergedOrders.has(normalized.reference)) mergedOrders.set(normalized.reference, normalized);
    }

    const customerOrders = [...mergedOrders.values()]
        .filter(order => typeof order.email === 'string' && order.email.toLowerCase() === accountEmail.toLowerCase())
        .sort((first, second) => String(second.createdAt).localeCompare(String(first.createdAt)));
    if (!customerOrders.length) {
        const emptyState = document.createElement('div');
        emptyState.className = 'customer-empty-orders';
        const title = document.createElement('p');
        title.textContent = 'No orders yet';
        const description = document.createElement('span');
        description.textContent = 'Orders saved in this browser will appear here. Ask Kyliee to look up an order reference.';
        emptyState.append(title, description);
        container.replaceChildren(emptyState);
        return;
    }

    const cards = customerOrders.map(order => {
        const card = document.createElement('article');
        card.className = 'customer-order-card';
        const heading = document.createElement('div');
        heading.className = 'customer-order-heading';
        const reference = document.createElement('strong');
        reference.textContent = order.reference;
        const date = document.createElement('time');
        date.dateTime = order.createdAt;
        date.textContent = new Date(order.createdAt).toLocaleDateString();
        heading.append(reference, date);
        const displayStatus = formatOrderStatus(order);
        const status = document.createElement('p');
        status.textContent = displayStatus;
        const details = document.createElement('p');
        const itemCount = order.items.reduce((total, item) =>
            total + (Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0), 0);
        const deliveryDate = typeof order.deliveryDate === 'string'
            ? ` · Requested delivery: ${new Date(`${order.deliveryDate}T12:00:00`).toLocaleDateString()}`
            : '';
        const orderTotal = Number.isFinite(order.total) ? order.total : order.subtotal;
        details.textContent = `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · R${Number.isFinite(orderTotal) ? orderTotal.toFixed(2) : '0.00'}${deliveryDate}`;

        const normalizedStatus = displayStatus.toLowerCase();
        const currentStage = /delivered|complete/.test(normalizedStatus) ? 4
            : /in transit|shipped/.test(normalizedStatus) ? 3
                : /dispatched/.test(normalizedStatus) ? 2
                    : /processing|preparing/.test(normalizedStatus) ? 1
                        : 0;
        const tracking = document.createElement('section');
        tracking.className = 'customer-order-tracking';
        tracking.setAttribute('aria-label', `Parcel tracking for order ${order.reference}`);
        const trackingTitle = document.createElement('h3');
        trackingTitle.textContent = 'Parcel progress';
        const trackingScroll = document.createElement('div');
        trackingScroll.className = 'customer-tracking-scroll';
        trackingScroll.tabIndex = 0;
        trackingScroll.setAttribute('role', 'region');
        trackingScroll.setAttribute('aria-label', 'Parcel progress milestones; scroll horizontally on small screens');
        const trackingSteps = document.createElement('ol');
        trackingSteps.className = 'customer-tracking-steps';
        ['Order placed', 'Processing', 'Dispatched', 'In transit', 'Delivered'].forEach((label, index) => {
            const step = document.createElement('li');
            step.className = `customer-tracking-step ${index < currentStage ? 'is-complete' : index === currentStage ? 'is-current' : 'is-upcoming'}`;
            if (index === currentStage) step.setAttribute('aria-current', 'step');
            const marker = document.createElement('span');
            marker.className = 'customer-tracking-marker';
            marker.setAttribute('aria-hidden', 'true');
            const stepLabel = document.createElement('span');
            stepLabel.textContent = label;
            step.append(marker, stepLabel);
            trackingSteps.append(step);
        });
        trackingScroll.append(trackingSteps);
        const trackingNotice = document.createElement('p');
        trackingNotice.className = 'customer-tracking-notice';
        trackingNotice.textContent = 'Status updates are managed by the shop and are not connected to a delivery carrier.';
        tracking.append(trackingTitle, trackingScroll, trackingNotice);

        const actions = document.createElement('div');
        actions.className = 'customer-order-actions';
        
        const fulfillmentStatus = order.fulfillmentStatus || 'unshipped';
        const isShipped = fulfillmentStatus.toLowerCase() !== 'unshipped';
        
        if (!isShipped) {
            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'secondary-button';
            cancelBtn.textContent = 'Cancel order';
            cancelBtn.addEventListener('click', async () => {
                if (!confirm('Are you sure you want to cancel this order?')) return;
                try {
                    const response = await fetch('/api/customer/cancel-order', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ reference: order.reference })
                    });
                    const result = await response.json();
                    if (response.ok) {
                        alert('Order cancelled successfully.');
                        location.reload();
                    } else {
                        alert(result.error || 'Failed to cancel order.');
                    }
                } catch (error) {
                    alert('Failed to cancel order. Please try again.');
                }
            });
            actions.appendChild(cancelBtn);
        } else {
            const refundBtn = document.createElement('button');
            refundBtn.className = 'secondary-button';
            refundBtn.textContent = 'Request refund';
            refundBtn.addEventListener('click', async () => {
                const reason = prompt('Please provide a reason for your refund request:');
                if (!reason) return;
                try {
                    const response = await fetch('/api/customer/request-refund', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ reference: order.reference, reason })
                    });
                    const result = await response.json();
                    if (response.ok) {
                        alert('Refund request submitted successfully. The shop will review your request.');
                        location.reload();
                    } else {
                        alert(result.error || 'Failed to submit refund request.');
                    }
                } catch (error) {
                    alert('Failed to submit refund request. Please try again.');
                }
            });
            actions.appendChild(refundBtn);
        }
        
        card.append(heading, status, details, tracking, actions);
        return card;
    });
    container.replaceChildren(...cards);
}

function pingCustomerHeartbeat() {
    const currentRole = sessionStorage.getItem('eliteDemoRole');
    const currentEmail = sessionStorage.getItem('eliteDemoEmail');
    const chatToken = sessionStorage.getItem('eliteChatToken');
    if (currentRole !== 'customer' || !currentEmail) return;
    fetch('/api/customer/heartbeat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(chatToken ? { 'X-Customer-Chat-Token': chatToken } : {})
        },
        body: JSON.stringify({ email: currentEmail })
    }).catch(() => {});
}

if (role === 'customer' && email) {
    void renderCustomerOrders(email);
    loadRecommendations();
    pingCustomerHeartbeat();
    window.setInterval(pingCustomerHeartbeat, 30000);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') pingCustomerHeartbeat();
    });
}

async function loadRecommendations() {
    const grid = document.getElementById('recommendations-grid');
    if (!grid) return;
    
    try {
        const response = await fetch('/api/products/recommendations', {
            headers: { 'X-Customer-Email': email }
        });
        const result = await response.json();
        if (response.ok && Array.isArray(result.products)) {
            renderRecommendations(result.products);
        }
    } catch (error) {
        console.error('Failed to load recommendations:', error);
    }
}

function renderRecommendations(products) {
    const grid = document.getElementById('recommendations-grid');
    if (!grid) return;
    
    grid.innerHTML = products.map(product => {
        const priceRands = product.price_cents / 100;
        let images = [];
        if (Array.isArray(product.images)) {
            images = product.images;
        } else if (product.images) {
            try {
                const parsed = JSON.parse(product.images);
                if (Array.isArray(parsed)) images = parsed;
            } catch (error) {
                images = [];
            }
        }
        const displayImage = images.length > 0 ? images[0] : product.image;
        return `
            <article class="product-card">
                <img src="${displayImage}" alt="${product.name}" class="product-image">
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-price">R${priceRands.toFixed(2)}</div>
                    <a class="primary-button" href="/index.html#shop" style="display: block; text-align: center; text-decoration: none;">View product</a>
                </div>
            </article>
        `;
    }).join('');
}

window.addEventListener('storage', event => {
    if (event.key === 'eliteShopOrders' && role === 'customer' && email) {
        void renderCustomerOrders(email);
    }
});

document.getElementById('customer-sign-out').addEventListener('click', () => {
    sessionStorage.removeItem('eliteDemoEmail');
    sessionStorage.removeItem('eliteChatToken');
    sessionStorage.removeItem('eliteDemoName');
    sessionStorage.removeItem('eliteDemoPhone');
    sessionStorage.removeItem('eliteDemoDateOfBirth');
    sessionStorage.removeItem('eliteDemoRole');
    window.location.replace('index.html');
});

lucide.createIcons();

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
