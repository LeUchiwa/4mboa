import Legal from './Legal';

export default function Privacy() {
  return (
    <Legal title="Politique de Confidentialité">
      <h2>1. Données collectées</h2>
      <p>Dans le cadre de l'utilisation de 4MBOA, nous collectons :</p>
      <ul>
        <li>Données d'identité : nom, email, téléphone</li>
        <li>Données de localisation : adresse, ville (pour la livraison)</li>
        <li>Données de paiement : numéro Mobile Money (vendeurs)</li>
        <li>Données KYC (vendeurs) : pièce d'identité, justificatif de domicile</li>
        <li>Données de navigation : pages visitées, produits consultés</li>
      </ul>

      <h2>2. Finalités du traitement</h2>
      <p>Ces données sont utilisées pour :</p>
      <ul>
        <li>Gérer les comptes utilisateurs et les commandes</li>
        <li>Assurer la livraison des produits</li>
        <li>Traiter les paiements et les reversements vendeurs</li>
        <li>Vérifier l'identité des vendeurs (obligation légale)</li>
        <li>Améliorer le service et prévenir la fraude</li>
      </ul>

      <h2>3. Partage des données</h2>
      <p>
        Les données ne sont jamais vendues à des tiers. Elles peuvent être partagées
        avec : les vendeurs (pour la livraison), les prestataires de paiement, les
        autorités compétentes en cas d'obligation légale.
      </p>

      <h2>4. Durée de conservation</h2>
      <p>
        Les données sont conservées pendant la durée de vie du compte, puis archivées
        pendant 3 ans pour des raisons comptables et légales.
      </p>

      <h2>5. Sécurité</h2>
      <p>
        Les données sont chiffrées et stockées sur des serveurs sécurisés (Supabase).
        L'accès est strictement limité aux personnes autorisées. Les documents KYC sont
        stockés dans un espace privé accessible uniquement par l'équipe de vérification.
      </p>

      <h2>6. Vos droits</h2>
      <p>
        Conformément à la réglementation, vous disposez des droits suivants :
        accès, rectification, suppression, portabilité, opposition. Pour exercer ces
        droits, contactez-nous à l'adresse indiquée ci-dessous.
      </p>

      <h2>7. Cookies</h2>
      <p>
        4MBOA utilise des cookies techniques (session, panier, préférences) nécessaires
        au fonctionnement du service. Aucun cookie publicitaire n'est utilisé.
      </p>

      <h2>8. Contact</h2>
      <p>
        Pour toute question relative à vos données personnelles :
        <br />📧 [VOTRE_EMAIL_DE_CONTACT]
        <br />📍 [VOTRE_ADRESSE]
      </p>

      <p className={styles.legalNote}>
        ⚠️ Ce document est un modèle à titre indicatif. Pour un lancement public,
        faites-le valider par un juriste.
      </p>
    </Legal>
  );
}
