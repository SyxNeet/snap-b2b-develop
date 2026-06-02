// NetTerm Test Script
console.log('NetTerm Test: Script loaded');

// Check if we're on cart page
if (window.location.pathname.includes('/cart')) {
  console.log('NetTerm Test: On cart page');
  
  // Create a simple test element
  const testElement = document.createElement('div');
  testElement.id = 'netterm-test';
  testElement.innerHTML = `
    <div style="
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      margin: 20px 0;
      border-radius: 10px;
      text-align: center;
      font-family: 'Courier New', monospace;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    ">
      <h2 style="margin: 0 0 10px 0; font-size: 24px;">🚀 NetTerm Test</h2>
      <p style="margin: 0; font-size: 16px;">App embed is working!</p>
      <p style="margin: 10px 0 0 0; font-size: 12px; opacity: 0.8;">
        Timestamp: ${new Date().toLocaleString()}
      </p>
    </div>
  `;
  
  // Try to find cart buttons area and insert test element
  const cartButtons = document.querySelector('#main-cart-footer > div > div > div > div.cart__ctas');
  if (cartButtons) {
    console.log('NetTerm Test: Found cart buttons, inserting test element...');
    cartButtons.parentNode.appendChild(testElement);
    console.log('NetTerm Test: Test element inserted successfully');
  } else {
    // Fallback: append to body
    console.log('NetTerm Test: Cart buttons not found, appending to body...');
    document.body.appendChild(testElement);
    console.log('NetTerm Test: Test element appended to body');
  }
  
  // Add some debugging info
  setTimeout(() => {
    console.log('NetTerm Test: DOM elements found:');
    console.log('- cart__ctas:', document.querySelector('.cart__ctas'));
    console.log('- main-cart-footer:', document.querySelector('#main-cart-footer'));
    console.log('- netterm-container:', document.getElementById('netterm-container'));
    console.log('- netterm-test:', document.getElementById('netterm-test'));
  }, 1000);
  
} else {
  console.log('NetTerm Test: Not on cart page');
} 