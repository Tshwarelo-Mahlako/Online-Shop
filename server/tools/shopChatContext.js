const deliveryDates = require('./deliveryDates');

function formatSouthAfricanDateTime(date) {
    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        dateStyle: 'full',
        timeStyle: 'short'
    }).format(date);
}

function getUpcomingDeliveryDates(now, count = 5) {
    const availableDates = [];
    const firstDate = deliveryDates.getMinimumDeliveryDate(now);
    const date = new Date(`${firstDate}T12:00:00.000Z`);

    for (let offset = 0; offset < 45 && availableDates.length < count; offset += 1) {
        const dateString = date.toISOString().slice(0, 10);
        if (!deliveryDates.getUnavailableReason(dateString, now)) {
            availableDates.push(dateString);
        }
        date.setUTCDate(date.getUTCDate() + 1);
    }

    return availableDates;
}

function buildShopChatContext(products, contact, paymentConfig, now = new Date()) {
    const categories = [...new Set(products.map(product => product.category).filter(Boolean))]
        .sort((first, second) => first.localeCompare(second));
    const trackedStock = products.filter(product => Number.isInteger(product.stock) && product.stock >= 0);
    const unknownStockCount = products.length - trackedStock.length;
    const trackedUnits = trackedStock.reduce((total, product) => total + product.stock, 0);
    const soldOutProducts = trackedStock.filter(product => product.stock === 0).map(product => product.name);
    const saleProducts = products
        .filter(product => Number.isFinite(product.compareAtPrice)
            && Number.isFinite(product.price)
            && product.compareAtPrice > product.price)
        .map(product => ({
            name: product.name,
            currentPrice: product.price,
            previousPrice: product.compareAtPrice,
            discountPercentage: product.discountPercentage
        }));
    const location = contact.location;
    const productWord = count => `${count} ${count === 1 ? 'product' : 'products'}`;
    const address = location
        ? [location.street_name, location.suburb, location.city, location.region, location.postal_code]
            .filter(Boolean)
            .join(', ')
        : '';
    const upcomingDates = getUpcomingDeliveryDates(now);

    return [
        `Current date and time in South Africa: ${formatSouthAfricanDateTime(now)}.`,
        `ELITE is a South African online shop for considered home and everyday products, featuring consciously chosen materials and small makers. The current catalog has ${productWord(products.length)} in these categories: ${categories.join(', ') || 'No categories are currently listed'}.`,
        `Current stock overview: ${productWord(trackedStock.length)} ${trackedStock.length === 1 ? 'has' : 'have'} tracked stock, representing ${trackedUnits} units total; ${productWord(unknownStockCount)} ${unknownStockCount === 1 ? 'has' : 'have'} unknown stock and must not be described as available; ${productWord(soldOutProducts.length)} ${soldOutProducts.length === 1 ? 'is' : 'are'} sold out${soldOutProducts.length ? ` (${soldOutProducts.join(', ')})` : ''}.`,
        `Current sale items: ${saleProducts.length ? JSON.stringify(saleProducts) : 'There are no products with a configured sale price right now.'}`,
        `Delivery: dates require at least 96 hours notice, weekdays only, and exclude South African public holidays. The next valid requested delivery dates are ${upcomingDates.join(', ') || 'not currently available'}. Dates are requests and are not confirmed until the shop confirms them.`,
        `Shipping: R50 when the items total is below R400; free when the items total is R400 or more. Prices include VAT; shipping is not taxed.`,
        `Payment: ${paymentConfig.isConfigured
            ? `PayFast is configured in ${paymentConfig.isLive ? 'live' : 'sandbox'} mode.`
            : 'PayFast is not configured.'} Never claim a payment succeeded unless it has been confirmed.`,
        `Store contact: phone ${contact.cell_number}; email ${contact.email_address}; address ${address}.`
    ].join('\n');
}

module.exports = { buildShopChatContext, getUpcomingDeliveryDates };
