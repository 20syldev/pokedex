<?php
// Provided: bottom of every PHP page.
?>
          </main>
        </div>
      </section>
    </div>

    <footer class="credits">
      <!-- No script needed: command opens a modal dialog, popovertarget is the fallback of older browsers. -->
      <button type="button" class="legal-open" commandfor="legal" command="show-modal" popovertarget="legal" aria-haspopup="dialog" aria-label="Crédits et mentions">
        <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="M12 11v6M12 7.5h.01"></path></svg>
      </button>
      <dialog id="legal" class="drawer legal" popover closedby="any" aria-labelledby="legal-title">
        <div class="drawer-head">
          <h2 id="legal-title" class="box-title">Crédits et mentions</h2>
          <button type="button" class="drawer-close" commandfor="legal" command="close" popovertarget="legal" popovertargetaction="hide" aria-label="Fermer">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"></path></svg>
          </button>
        </div>
        <div class="drawer-body">
          <p class="credits-sign"><a href="https://sylvain.sh" target="_blank" rel="noopener"><span class="author-logo" aria-hidden="true"></span><span>Conçu par <strong>Sylvain L.</strong></span><span class="visually-hidden"> (nouvel onglet)</span><svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg></a></p>
          <p>Design adapté du <a href="https://www.figma.com/community/file/979132880663340794">Pokédex de Ricardo Schiniegoski</a>, sous licence <a href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>.</p>
          <p>Données et illustrations&nbsp;: <a href="https://pokeapi.co/">PokéAPI</a>.</p>
          <p>Polices sous SIL Open Font License 1.1&nbsp;: <a href="css/fonts/bricolage-grotesque-OFL.txt">Bricolage Grotesque</a> et <a href="css/fonts/outfit-OFL.txt">Outfit</a>.</p>
          <p>Icônes&nbsp;: <a href="css/lucide-LICENSE.txt">Lucide</a>, sous licences ISC et MIT.</p>
          <p>Pokémon est une marque de Nintendo, Game Freak et The Pokémon Company. Ce projet est réalisé à des fins d'apprentissage uniquement.</p>
          <p><strong>Vos données.</strong> Avec un compte, le site garde votre nom d'utilisateur, une empreinte de votre mot de passe et vos équipes enregistrées, et un cookie garde votre connexion. Aucune adresse e-mail n'est demandée.</p>
        </div>
      </dialog>
    </footer>
  </div>
</body>
</html>
