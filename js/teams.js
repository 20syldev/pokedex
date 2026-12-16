// Saved teams page: ask before deleting a team (WCAG 3.3.4, an action on the user's own data
// must be confirmed or reversible). Purely additive: the form still posts to delete-team.php.

// iOS Safari applies the :active styles only when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });

// Enlarged text grows the tab bar: css/style.css reads --dock-size so that the focus never hides under it (WCAG 2.4.11)
const dock = document.querySelector('.dock');
if (dock && 'ResizeObserver' in window) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--dock-size', `${Math.ceil(dock.getBoundingClientRect().height)}px`);
  }).observe(dock);
}

document.querySelectorAll('.saved-team-delete').forEach((form) => {
  form.addEventListener('submit', (event) => {
    const name = form.dataset.team || 'cette équipe';
    if (!window.confirm(`Supprimer l'équipe « ${name} » ? Cette action est définitive.`)) {
      event.preventDefault();
    }
  });
});
