<?php
// Provided: bottom of every PHP page.
?>
          </main>
        </div>
      </section>
    </div>

    <footer class="credits">
      <p class="credits-links"><a href="privacy"<?= $pageTitle === t('title.privacy') ? ' aria-current="page"' : '' ?>><?= te('title.privacy') ?></a></p>
      <!-- No script needed: command opens a modal dialog, popovertarget is the fallback of older browsers. -->
      <button type="button" class="legal-open" commandfor="legal" command="show-modal" popovertarget="legal" aria-haspopup="dialog" aria-label="<?= te('legal.title') ?>">
        <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="M12 11v6M12 7.5h.01"></path></svg>
      </button>
      <dialog id="legal" class="drawer legal" popover closedby="any" aria-labelledby="legal-title">
        <div class="drawer-head">
          <h2 id="legal-title" class="box-title"><?= te('legal.title') ?></h2>
          <button type="button" class="drawer-close" commandfor="legal" command="close" popovertarget="legal" popovertargetaction="hide" aria-label="<?= te('common.close') ?>">
            <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"></path></svg>
          </button>
        </div>
        <div class="drawer-body">
          <p class="credits-sign"><a href="https://sylvain.sh" target="_blank" rel="noopener"><span class="author-logo" aria-hidden="true"></span><span><span><?= te('byline.by') ?></span> <strong>Sylvain L.</strong></span><span class="visually-hidden"><?= te('common.newTab') ?></span><svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg></a></p>
          <!-- These texts hold links: they come from lang/*.json only, and are printed as they are -->
          <p><?= t('legal.design') ?></p>
          <p><?= t('legal.data') ?></p>
          <p><?= t('legal.fonts') ?></p>
          <p><?= t('legal.icons') ?></p>
          <p><?= te('legal.trademark') ?></p>
          <p><?= t('legal.privacy') ?></p>
        </div>
      </dialog>
    </footer>
  </div>
</body>
</html>
