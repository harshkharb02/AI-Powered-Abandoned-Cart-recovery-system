const https = require('https');

async function testWebhookEndpoint() {
  const webhookUrl = 'https://app.skiddlyai.com/api/shopify/webhooks';
  
  console.log('Testing webhook endpoint accessibility...');
  console.log(`URL: ${webhookUrl}`);
  
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-shopify-topic': 'test',
        'x-shopify-shop-domain': 'test-shop.myshopify.com',
        'x-shopify-hmac-sha256': 'test-hmac'
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log(`Status: ${response.status}`);
    console.log(`Headers:`, Object.fromEntries(response.headers.entries()));
    
    if (response.status === 401) {
      console.log('✅ Webhook endpoint is accessible and properly rejecting invalid HMAC');
    } else {
      console.log('⚠️ Unexpected response status');
    }
    
  } catch (error) {
    console.error('❌ Error accessing webhook endpoint:', error.message);
  }
}

testWebhookEndpoint();
