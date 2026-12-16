<?php

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/pokemon.php';
require __DIR__ . '/../src/typechart.php';
require __DIR__ . '/../src/compare.php';

// The address holds the choice (?a=6&b=9&c=3), so it is also the link to share
$wanted = array_map(fn (string $key) => (int) filter_var($_GET[$key] ?? '', FILTER_VALIDATE_INT), ['a', 'b', 'c']);

$byId = [];
if (array_filter($wanted) !== []) {
    foreach (findAllPokemons(getDb()) as $pokemon) {
        if (in_array($pokemon['id'], $wanted, true)) {
            $byId[$pokemon['id']] = $pokemon;
        }
    }
}

// Unknown ids and repeats leave their slot empty
$chosen = [];
foreach ($wanted as $id) {
    $chosen[] = isset($byId[$id]) && !in_array($id, $chosen, true) ? $id : null;
}
$entries = array_map(fn (int $id) => $byId[$id], array_filter($chosen));

$pageTitle = t('title.compare');
$pageScripts = ['js/data.js', 'js/compare.js'];
require __DIR__ . '/../partials/header.php';
?>
<div class="stack compare" data-chosen="<?= htmlspecialchars(implode(',', array_map('intval', $chosen))) ?>">
  <h2 class="box-title"><?= te('compare.heading') ?></h2>
  <ul class="compare-slots">
    <?php foreach (SERIES as $slot => ['letter' => $letter]): ?>
      <?php if ($chosen[$slot] === null): ?>
        <li class="compare-empty">
          <button type="button" class="pick-empty" id="pick-<?= $slot ?>" data-pick="<?= $slot ?>" aria-haspopup="dialog">
            <?= te('compare.choose', ['letter' => $letter]) ?>

            <?php if ($slot === 2): ?><span class="hint"><?= te('compare.optional') ?></span><?php endif; ?>
          </button>
        </li>
      <?php else: $pokemon = $byId[$chosen[$slot]]; ?>
        <li class="compare-card card-box" data-type="<?= htmlspecialchars($pokemon['types'][0]['key'] ?? '') ?>">
          <p class="compare-letter"><?= seriesMarker($slot) ?> Pokémon <?= $letter ?></p>
          <div class="compare-id">
            <img src="<?= htmlspecialchars($pokemon['image']) ?>" alt="" width="96" height="96">
            <div>
              <h3 class="compare-name"><a class="link-row" href="./#pokemon-<?= $pokemon['id'] ?>"><?= htmlspecialchars($pokemon['name']) ?><span class="visually-hidden"><?= te('compare.seeSheet') ?></span></a></h3>
              <p class="compare-number">#<?= $pokemon['number'] ?></p>
              <ul class="compare-types" aria-label="<?= te('detail.types') ?>">
                <?php foreach ($pokemon['types'] as $type): ?>
                  <li class="type-pill" data-type="<?= htmlspecialchars($type['key']) ?>"><?= htmlspecialchars($type['label']) ?></li>
                <?php endforeach; ?>
              </ul>
            </div>
          </div>
          <dl class="compare-facts">
            <div><dt><?= te('detail.height') ?></dt><dd><?= $pokemon['height'] ?></dd></div>
            <div><dt><?= te('detail.weight') ?></dt><dd><?= $pokemon['weight'] ?></dd></div>
          </dl>
          <p class="compare-label"><?= te('compare.weaknesses') ?></p>
          <?php $weak = typeWeaknesses(array_column($pokemon['types'], 'key')); ?>
          <?php if ($weak === []): ?>
            <p class="compare-none"><?= te('compare.noWeakness') ?></p>
          <?php else: ?>
            <ul class="compare-weak">
              <?php foreach ($weak as $type => $value): ?>
                <li><span class="type-pill" data-type="<?= $type ?>"><?= te("type.$type") ?></span> <strong>×<?= $value ?></strong></li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>
          <div class="compare-actions">
            <button type="button" class="button button-outline button-small" id="change-<?= $slot ?>" data-pick="<?= $slot ?>" aria-haspopup="dialog" aria-label="<?= te('compare.changeNamed', ['letter' => $letter, 'name' => $pokemon['name']]) ?>"><?= te('compare.change') ?></button>
            <a class="button button-outline button-small" href="<?= htmlspecialchars(compareUrl(array_replace($chosen, [$slot => null]))) ?>#pick-<?= $slot ?>" aria-label="<?= te('compare.removeNamed', ['letter' => $letter, 'name' => $pokemon['name']]) ?>"><?= te('compare.remove') ?></a>
          </div>
        </li>
      <?php endif; ?>
    <?php endforeach; ?>
  </ul>

  <?php if (count($entries) < 2): ?>
    <div class="card-box">
      <h2 class="box-title"><?= te('compare.pickTwo') ?></h2>
      <p class="hint"><?= te('compare.pickTwoHint') ?></p>
    </div>
  <?php else: ?>
    <div class="card-box compare-result">
      <h2 class="box-title"><?= te('compare.verdict') ?></h2>
      <p class="compare-verdict"><?= htmlspecialchars(compareVerdict(array_values($entries))) ?></p>
      <button type="button" id="share" class="button"><?= te('compare.share') ?></button>
      <p id="share-status" class="hint" role="status"></p>
    </div>

    <div class="card-box compare-stats">
      <h2 class="box-title"><?= te('compare.stats') ?></h2>
      <div>
        <?= radarSvg($entries) ?>
        <ul class="legend">
          <?php foreach ($entries as $slot => $entry): ?>
            <li><?= seriesMarker($slot) ?> <?= te('compare.legend', ['letter' => SERIES[$slot]['letter'], 'name' => $entry['name']]) ?></li>
          <?php endforeach; ?>
        </ul>
      </div>
      <div class="table-box">
      <table class="data-table compare-table">
        <caption class="visually-hidden"><?= te('compare.caption') ?></caption>
        <thead>
          <tr>
            <th scope="col"><?= te('compare.stat') ?></th>
            <?php foreach ($entries as $slot => $entry): ?>
              <th scope="col"><?= seriesMarker($slot) ?><span class="head-letter"><?= SERIES[$slot]['letter'] ?><span class="visually-hidden"> : </span></span><span class="head-name"><?= htmlspecialchars($entry['name']) ?></span></th>
            <?php endforeach; ?>
          </tr>
        </thead>
        <tbody>
          <?php
          $labels = array_map(fn (string $stat) => te("stat.long.$stat"), STAT_COLUMNS);
          $labels[] = te('compare.total');
          $columns = array_values(array_map(function (array $entry) {
              $values = array_column($entry['stats'], 'value');
              return [...$values, array_sum($values)];
          }, $entries));
          ?>
          <?php foreach ($labels as $line => $label): ?>
            <?php $values = array_column($columns, $line); $best = bestIndexes($values); ?>
            <tr>
              <th scope="row"><?= $label ?></th>
              <?php foreach ($values as $index => $value): ?>
                <?php if (in_array($index, $best, true)): ?>
                  <td class="best"><svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8"></path></svg><?= $value ?><span class="visually-hidden"><?= te('compare.best') ?></span></td>
                <?php else: ?>
                  <td><?= $value ?></td>
                <?php endif; ?>
              <?php endforeach; ?>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
      </div>
    </div>
  <?php endif; ?>
</div>

<dialog id="picker" class="drawer" aria-labelledby="picker-title">
  <div class="drawer-head">
    <h2 id="picker-title" class="box-title"><?= te('team.pick') ?></h2>
    <button type="button" class="drawer-close" aria-label="<?= te('common.close') ?>">
      <svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"></path></svg>
    </button>
  </div>
  <div class="drawer-body">
    <label class="picker-label" for="picker-search"><?= te('picker.label') ?></label>
    <input id="picker-search" class="picker-search" type="search" placeholder="<?= te('search.placeholder') ?>" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    <p id="picker-status" class="hint" role="status"></p>
    <ul id="picker-list" class="picker-list"></ul>
  </div>
</dialog>
<?php require __DIR__ . '/../partials/footer.php'; ?>
