import Legal from './Legal';

export default function Terms() {
  return (
    <Legal title="Conditions Générales d'Utilisation">
      <h2>1. Objet</h2>
      <p>
        Les présentes Conditions Générales d'Utilisation (CGU) régissent l'accès et
        l'utilisation de la plateforme 4MBOA, marketplace mettant en relation des
        vendeurs et des acheteurs au Cameroun.
      </p>

      <h2>2. Acceptation</h2>
      <p>
        L'accès à la plateforme implique l'acceptation sans réserve des présentes CGU.
        Tout utilisateur qui n'accepte pas ces conditions doit cesser d'utiliser le site.
      </p>

      <h2>3. Compte utilisateur</h2>
      <p>
        La création d'un compte est gratuite pour les acheteurs. Les vendeurs doivent
        souscrire un abonnement (pack) et fournir des documents d'identité valides
        (KYC) avant de pouvoir vendre.
      </p>

      <h2>4. Obligations de l'utilisateur</h2>
      <p>L'utilisateur s'engage à :</p>
      <ul>
        <li>Fournir des informations exactes lors de son inscription</li>
        <li>Ne pas usurper l'identité d'un tiers</li>
        <li>Ne pas publier de contenus illégaux, offensants ou frauduleux</li>
        <li>Respecter les droits de propriété intellectuelle</li>
      </ul>

      <h2>5. Responsabilité</h2>
      <p>
        4MBOA agit en tant qu'intermédiaire technique entre vendeurs et acheteurs.
        La plateforme ne saurait être tenue responsable des transactions conclues entre
        utilisateurs, sous réserve des obligations légales applicables.
      </p>

      <h2>6. Suspension et résiliation</h2>
      <p>
        4MBOA se réserve le droit de suspendre ou supprimer tout compte en cas de
        violation des présentes CGU, de fraude ou de comportement préjudiciable.
      </p>

      <h2>7. Modification des CGU</h2>
      <p>
        Les CGU peuvent être modifiées à tout moment. Les utilisateurs seront informés
        des modifications importantes par notification dans l'application.
      </p>

      <h2>8. Droit applicable</h2>
      <p>
        Les présentes CGU sont régies par le droit camerounais. Tout litige sera soumis
        aux tribunaux compétents de Douala.
      </p>

      <p className={styles.legalNote}>
        ⚠️ Ce document est un modèle à titre indicatif. Pour un lancement public,
        faites-le valider par un juriste.
      </p>
    </Legal>
  );
}
