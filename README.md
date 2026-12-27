# Comparateur de financement automobile

Petit site Quarto interactif pour comparer l’achat comptant, un prêt à taux fixe
et le scénario où l’on n’achète pas le véhicule et où l’on investit à la place.

## Utilisation

Installez [Quarto](https://quarto.org/docs/get-started/) puis, à la racine du
projet, lancez `quarto preview`. Pour produire le site statique, lancez
`quarto render`; les fichiers générés se trouvent dans `_site`.

Les calculs sont aussi testables avec `node --test`.

## Publication

Le workflow GitHub Actions `.github/workflows/publish.yml` teste le calculateur,
génère le site et le publie sur GitHub Pages à chaque push sur `main`. Pour la
première mise en ligne, sélectionnez **GitHub Actions** dans **Settings > Pages
> Build and deployment**.

L’adresse du site sera `https://xaroy.github.io/Budget/`.

## Hypothèses du comparateur

- Le prix, les taxes et les frais sont inclus dans le coût du véhicule.
- La mise de fonds est payée immédiatement et réduit le capital emprunté.
- Le prêt à taux fixe utilise un taux nominal annuel divisé par 12 pour les
  versements mensuels ou par 26 pour les versements aux deux semaines.
- Le scénario « Ne pas acheter et investir » place la mise de fonds disponible
  aujourd’hui, puis ajoute à chaque période l’équivalent du versement du prêt à
  taux fixe. Les versements investis cessent à la fin du prêt ou de la période
  de placement, selon la première échéance.
- Le rendement annuel saisi est converti en rendement effectif par période. Il
  sert à projeter le placement et à exprimer le coût des options d’achat en
  dollars d’aujourd’hui.
- Le résumé compare les deux méthodes d’achat par leur valeur actualisée et
  affiche séparément la valeur future estimée du placement si vous n’achetez
  pas. Cette projection ne tient compte ni de la valeur de revente, ni des
  coûts d’utilisation, ni de l’utilité du véhicule.
- L’option comptant n’est considérée comme abordable que si les liquidités
  disponibles couvrent le coût total immédiat.

Il s’agit d’une simulation: vérifiez les modalités, les frais et les montants
auprès du vendeur ou du prêteur avant de prendre une décision.
