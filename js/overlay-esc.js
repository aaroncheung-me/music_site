// Shared "Escape closes the open overlay" wiring, used by every modal/
// lightbox/popup on the site. One permanent document-level listener
// guarded by isOpen() instead of add/remove-per-open bookkeeping, which is
// easy to get wrong (e.g. a second open() before close() orphaning the
// first listener).
function bindEscapeToClose(isOpen, onClose) {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) onClose();
  });
}
