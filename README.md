# Comparateur de financement automobile

Petit site Quarto interactif pour comparer l’achat comptant, un prêt à taux fixe
et un prêt avec un montant d’intérêts fixe et une réduction du capital financé.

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
- Pour l’autre prêt, l’intérêt total saisi en dollars est réparti également
  entre les versements de l’intervalle choisi. La réduction saisie diminue le
  capital à emprunter, jusqu’au solde restant; elle ne représente pas une mise
  de fonds supplémentaire.
- La valeur actualisée utilise le taux annuel personnel saisi, converti en taux
  effectif selon l’intervalle choisi. Les versements sont actualisés à partir
  du premier versement.
- L’option comptant n’est considérée comme abordable que si les liquidités
  disponibles couvrent le coût total immédiat.

Il s’agit d’une simulation: vérifiez les modalités, les frais et les montants
auprès du vendeur ou du prêteur avant de prendre une décision.
