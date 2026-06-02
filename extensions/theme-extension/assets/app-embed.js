// App Embed JavaScript
document.addEventListener('DOMContentLoaded', function() {
  const embedContainer = document.getElementById('app-embed-container');
  
  if (embedContainer) {
    // Check if mobile setting is enabled
    const isMobile = window.innerWidth <= 768;
    const showOnMobile = embedContainer.dataset.showOnMobile === 'true';
    
    if (isMobile && !showOnMobile) {
      embedContainer.style.display = 'none';
    }
    
    // Add click event listener
    embedContainer.addEventListener('click', function(e) {
      console.log('App embed clicked');
      // Add your custom functionality here
    });
  }
}); 