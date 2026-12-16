/**
 * What the server keeps about an account, the same information as on the PHP site.
 */
export function PrivacyNote() {
    return (
        <section
            aria-labelledby="account-privacy"
            className="grid gap-2 rounded-2xl border bg-muted p-3 text-sm text-muted-foreground"
        >
            <h3 id="account-privacy" className="text-sm font-bold text-foreground">
                Ce que le site garde
            </h3>
            <p>
                Votre nom d’utilisateur, une empreinte de votre mot de passe (jamais le mot de passe
                lui-même), vos équipes enregistrées et vos parties : pièces, Pokémon vus et
                capturés, boosters et records. Un cookie garde votre connexion pendant 7 jours sans
                visite.
            </p>
            <p className="font-bold text-foreground">
                Aucune adresse e-mail n’est demandée : un mot de passe perdu ne peut pas être
                récupéré.
            </p>
            <p>
                La personne qui héberge le site peut voir la liste des comptes (nom d’utilisateur,
                date de création, nombre d’équipes enregistrées) et supprimer un compte.
            </p>
        </section>
    );
}
