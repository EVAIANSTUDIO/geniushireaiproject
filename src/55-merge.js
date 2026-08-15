/* 55-merge.js — oyunların kendi metinlerini kaydetmesi.
   Her oyun dosyası GH.addGame(...) çağırır; metinler burada i18n'e karışır,
   oyun da Host'a kaydolur. Böylece bir oyunun metni oyunun yanında durur. */

GH.addGame = function (name, def) {
  if (def.i18n) GH.I18N.add(def.i18n);
  GH.Host.register(name, def.game);
  GH.GAME_META = GH.GAME_META || {};
  GH.GAME_META[name] = {
    titleKey: name + '.title',
    briefKey: name + '.brief',
    // Ölçtüğü boyutun adı hiçbir yerde gösterilmez (M11).
    order: GH.GAMES_ORDER.indexOf(name)
  };
};
