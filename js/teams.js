// Saved teams page: ask before deleting a team (WCAG 3.3.4, an action on the user's own data
// must be confirmed or reversible). Purely additive: the form still posts to delete-team.php.

document.querySelectorAll('.saved-team-delete').forEach((form) => {
  form.addEventListener('submit', (event) => {
    const name = form.dataset.team || 'cette équipe';
    if (!window.confirm(`Supprimer l'équipe « ${name} » ? Cette action est définitive.`)) {
      event.preventDefault();
    }
  });
});
