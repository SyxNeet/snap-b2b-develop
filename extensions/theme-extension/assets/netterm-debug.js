// NetTerm Debug Script
console.log('NetTerm Debug: Script loaded');

// Check if we're on cart page
if (window.location.pathname.includes('/cart')) {
  console.log('NetTerm Debug: On cart page');
  
  // Wait for DOM to be ready
  function checkNetTermSetup() {
    console.log('NetTerm Debug: Checking setup...');
    
    // Check if container exists
    const container = document.getElementById('netterm-container');
    console.log('NetTerm Debug: Container found:', container);
    
    if (container) {
      console.log('NetTerm Debug: Container details:', {
        id: container.id,
        className: container.className,
        innerHTML: container.innerHTML,
        parentNode: container.parentNode?.tagName,
        style: {
          display: container.style.display,
          visibility: container.style.visibility,
          opacity: container.style.opacity
        }
      });
      
      // Check if React app is mounted
      const reactRoot = container.querySelector('[data-netterm-initialized]');
      console.log('NetTerm Debug: React initialized:', reactRoot);
      
      // Check for any error messages
      const errorElements = container.querySelectorAll('.error, [class*="error"]');
      console.log('NetTerm Debug: Error elements found:', errorElements.length);
      
    } else {
      console.error('NetTerm Debug: Container not found!');
      
      // List all elements with similar IDs
      const allElements = document.querySelectorAll('[id*="netterm"]');
      console.log('NetTerm Debug: Elements with "netterm" in ID:', allElements);
      
      // List all elements with netterm-scope class
      const scopeElements = document.querySelectorAll('.netterm-scope');
      console.log('NetTerm Debug: Elements with netterm-scope class:', scopeElements);
    }
    
    // Check if CSS is loaded
    const nettermCSS = document.querySelector('link[href*="netterm.css"]');
    console.log('NetTerm Debug: CSS loaded:', nettermCSS);
    
    // Check if JS is loaded
    const nettermJS = document.querySelector('script[src*="netterm.js"]');
    console.log('NetTerm Debug: JS loaded:', nettermJS);
  }
  
  // Check multiple times
  setTimeout(checkNetTermSetup, 0);
  setTimeout(checkNetTermSetup, 100);
  setTimeout(checkNetTermSetup, 500);
  setTimeout(checkNetTermSetup, 1000);
  setTimeout(checkNetTermSetup, 2000);
  
  // Listen for DOM changes
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.type === 'childList') {
        const container = document.getElementById('netterm-container');
        if (container) {
          console.log('NetTerm Debug: Container appeared in DOM');
          checkNetTermSetup();
        }
      }
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  console.log('NetTerm Debug: Observer started');
} else {
  console.log('NetTerm Debug: Not on cart page');
} 