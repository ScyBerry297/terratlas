/**
 * On narrow screens, tables with class "stack" show each cell with its column label.
 * This observer copies the header text into a data-l attribute that CSS displays.
 */
export function initStackedTables() {
  new MutationObserver(() => {
    for (const cell of document.querySelectorAll('.stack td:not([data-l])')) {
      let i = 0;
      let p = cell;
      while ((p = p.previousElementSibling)) i += p.colSpan;
      cell.dataset.l = cell.closest('table').rows[0].cells[i]?.textContent || '';
    }
  }).observe(document, { childList: true, subtree: true });
}
