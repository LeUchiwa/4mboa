import Legal from './Legal';

export default function SalesTerms() {
  return (
    <Legal title="Conditions Générales de Vente">
      <h2>1. Champ d'application</h2>
      <p>
        Les présentes Conditions Générales de Vente (CGV) s'appliquent aux ventes
        réalisées via la plateforme 4MBOA entre un vendeur (professionnel ou particulier)
        et un acheteur.
      </p>

      <h2>2. Prix et paiement</h2>
      <p>
        Les prix sont indiqués en Francs CFA (FCFA), toutes taxes comprises. Le paiement
        s'effectue par Mobile Money (MTN ou Orange Money) via le numéro de la plateforme.
        La commande est validée après confirmation du paiement.
      </p>

      <h2>3. Commission et frais</h2>
      <p>
        4MBOA prélève une commission sur chaque transaction (actuellement 2,5 % du
        montant des articles). Les frais de livraison sont définis par la plateforme
        et varient selon la zone géographique (2 000 FCFA à Douala, 5 000 FCFA hors Douala).
      </p>

      <h2>4. Livraison</h2>
      <p>
        Les livraisons sont assurées par la plateforme dans un délai indicatif de
        48 heures après expédition. Le client est invité à confirmer la réception
        dans les 48 heures suivant l'expédition.
      </p>

      <h2>5. Droit de rétractation et remboursement</h2>
      <p>
        En cas de litige (produit non reçu, non conforme, endommagé), le client
        peut ouvrir un litige depuis son espace « Mes commandes ». Après examen,
        la plateforme peut procéder au remboursement (total hors commission) ou
        libérer les fonds au vendeur.
      </p>

      <h2>6. Annulation par le vendeur</h2>
      <p>
        Si le vendeur annule une commande déjà payée, le client est remboursé du
        montant de la commande moins la commission de la plateforme (non remboursable).
      </p>

      <h2>7. Garanties</h2>
      <p>
        Le vendeur garantit la conformité et la légalité des produits mis en vente.
        Il s'engage à livrer les produits commandés dans les délais annoncés.
      </p>

      <h2>8. Litiges</h2>
      <p>
        En cas de désaccord entre vendeur et acheteur, la plateforme peut jouer le rôle
        d'arbitre. Sa décision s'impose aux parties dans le cadre de l'utilisation du
        service.
      </p>

      <p className={styles.legalNote}>
        ⚠️ Ce document est un modèle à titre indicatif. Pour un lancement public,
        faites-le valider par un juriste.
      </p>
    </Legal>
  );
}
