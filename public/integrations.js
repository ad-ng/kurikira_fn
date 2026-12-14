const button = document.getElementById('copy-url');
const url = document.getElementById('mcp-url');
const status = document.getElementById('copy-status');

if (navigator.clipboard?.writeText) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url.value);
      status.textContent = 'Server URL copied.';
    } catch {
      url.focus();
      url.select();
      status.textContent = 'Copy the selected URL using your keyboard or browser menu.';
    }
  });
}
