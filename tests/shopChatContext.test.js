const test = require('node:test');
const assert = require('node:assert/strict');
const { buildShopChatContext, getUpcomingDeliveryDates } = require('../server/tools/shopChatContext');

const contact = {
    cell_number: '072 492 7020',
    email_address: 'hello@example.com',
    location: {
        street_name: '14 Main Road',
        suburb: 'Central',
        city: 'eMalahleni',
        region: 'Mpumalanga',
        postal_code: '1035'
    }
};

test('builds shop context from the current catalog, stock, sales, and contact data', () => {
    const products = [
        {
            name: 'Ceramic Bowl',
            category: 'Home',
            price: 80,
            compareAtPrice: 100,
            discountPercentage: 20,
            stock: 4
        },
        {
            name: 'Linen Cushion',
            category: 'Home',
            price: 120,
            compareAtPrice: null,
            discountPercentage: 0,
            stock: 0
        },
        {
            name: 'Woven Tote',
            category: 'Accessories',
            price: 60,
            compareAtPrice: null,
            discountPercentage: 0,
            stock: null
        }
    ];
    const context = buildShopChatContext(
        products,
        contact,
        { isConfigured: true, isLive: false },
        new Date('2026-10-23T06:00:00.000Z')
    );

    assert.match(context, /catalog has 3 products/);
    assert.match(context, /Accessories, Home/);
    assert.match(context, /representing 4 units total; 1 product has unknown stock/);
    assert.match(context, /Linen Cushion/);
    assert.match(context, /Ceramic Bowl.*"currentPrice":80.*"previousPrice":100.*"discountPercentage":20/);
    assert.match(context, /PayFast is configured in sandbox mode/);
    assert.match(context, /072 492 7020/);
    assert.match(context, /14 Main Road, Central, eMalahleni, Mpumalanga, 1035/);
});

test('lists only dates allowed by current delivery-date rules', () => {
    const now = new Date('2026-10-23T06:00:00.000Z');
    const dates = getUpcomingDeliveryDates(now);
    assert.equal(dates.length, 5);
    for (const date of dates) {
        assert.equal(require('../server/tools/deliveryDates').getUnavailableReason(date, now), '');
    }
});

test('describes a catalog without sales or tracked inventory accurately', () => {
    const context = buildShopChatContext(
        [{
            name: 'Sample',
            category: 'Home',
            price: 25,
            compareAtPrice: null,
            discountPercentage: 0,
            stock: null
        }],
        contact,
        { isConfigured: false, isLive: false },
        new Date('2026-10-23T06:00:00.000Z')
    );
    assert.match(context, /There are no products with a configured sale price/);
    assert.match(context, /1 product has unknown stock/);
    assert.match(context, /PayFast is not configured/);
});
