import { Contacts, PublicHeader, PublicFooter, urls } from "./PublicShell";
const policies = {
  terms: [
    ["Terms of use", "Conditions d’utilisation"],
    [
      "Who can use StudySpark",
      "Qui peut utiliser StudySpark ?",
      "StudySpark provides independent practice for Cameroon exams. To use an account you must be at least 13. If you are under 18, you must have permission from a parent or guardian to use the account and to pay. You confirm this yourself when signing in. You can use our free public lesson without an account.",
      "StudySpark propose des exercices indépendants pour les examens camerounais. Tu dois avoir au moins 13 ans pour avoir un compte. Avant 18 ans, il te faut l’autorisation d’un parent ou tuteur pour utiliser le compte et pour payer. Tu le confirmes lors de la connexion. La séance publique est accessible sans compte.",
    ],
    [
      "Your account",
      "Ton compte",
      "Use a private password, keep sign-in links and codes to yourself and contact us if someone else accesses your account. We may ask you to confirm your identity before sensitive changes.",
      "Choisis un mot de passe personnel. Ne partage aucun lien ou code de connexion. Préviens-nous en cas d’accès non autorisé. Nous pouvons vérifier ton identité avant une modification sensible.",
    ],
    [
      "Practice materials",
      "Utilisation des contenus",
      "You may download and print worksheets marked for download for personal study. Share links to our public guides. Other material belongs to StudySpark or its licensors and is for personal use inside the app. Do not bypass restrictions, extract content in bulk, redistribute or sell it.",
      "Tu peux télécharger et imprimer les fiches proposées au téléchargement pour ton usage personnel et partager les liens publics. Les autres contenus appartiennent à StudySpark ou à ses concédants et restent réservés à ton usage dans l’application. Ne contourne pas les restrictions et ne copie pas en masse, ne redistribue pas et ne revends pas ces contenus.",
    ],
    [
      "Premium",
      "Premium",
      "One month costs 1,500 FCFA. One year costs 12,000 FCFA in a single payment through Fapshi. Twelve separate months would cost 18,000 FCFA. Access starts after payment verification. We never renew automatically. Check the refund policy before paying.",
      "Un mois coûte 1 500 FCFA. Un an coûte 12 000 FCFA en un seul paiement via Fapshi. Douze mois séparés coûteraient 18 000 FCFA. L’accès commence après vérification du paiement. Aucun renouvellement automatique. Consulte les conditions de remboursement avant de payer.",
    ],
    [
      "Accuracy",
      "Exactitude",
      "Original practice papers are not official past papers. AI may help with formatting, explanations and study plans. Check important answers with a teacher and the syllabus. Report a mistake from the reader or contact us. No exam result is guaranteed.",
      "Les exercices originaux ne sont pas des annales officielles. L’IA peut aider à la mise en forme, aux explications et à la planification. Vérifie les réponses importantes avec un enseignant et le programme. Signale les erreurs dans le lecteur ou contacte-nous. Aucun résultat n’est garanti.",
    ],
    [
      "Suspension and liability",
      "Suspension et responsabilité",
      "We may suspend or close accounts for abuse, fraud or breaches of these terms. The service is provided as available without warranties. Where Cameroon law permits, liability is limited to Premium fees paid in the last three months. We cannot guarantee connectivity or payment processing times.",
      "Un abus, une fraude ou le non-respect de ces conditions peut entraîner la suspension ou la fermeture du compte. Le service est fourni en l’état, sans garantie. Dans les limites du droit camerounais, la responsabilité est plafonnée aux frais Premium des trois derniers mois. La connexion et les délais de paiement ne sont pas garantis.",
    ],
    [
      "Applicable law",
      "Droit applicable",
      "Cameroon law applies. Disputes are subject to the courts of Yaoundé, subject to mandatory legal rights. We publish updates here with the review date.",
      "Le droit camerounais s’applique. Les tribunaux de Yaoundé sont compétents sous réserve des droits impératifs. Les mises à jour sont publiées ici avec leur date de révision.",
    ],
  ],
  privacy: [
    ["Privacy policy", "Confidentialité"],
    [
      "Account and learning",
      "Compte et apprentissage",
      "Account access is for ages 13 and over. Under 18s need guardian permission. We ask for a declaration, without a birth date. We use your email, sign-in method, display name, language, class, subjects, region, optional city and plan to provide access. We keep study sessions, answers you mark, bookmarks and preferences to restore progress and suggest revision.",
      "Les comptes sont réservés aux personnes de 13 ans et plus, avec accord parental avant 18 ans. Nous demandons une déclaration sans date de naissance. Nous utilisons ton adresse e-mail, ton mode de connexion, ton nom affiché, ta langue, ta classe, tes matières, ta région, ta ville facultative et ta formule pour donner accès au service. Les séances, autoévaluations, favoris et préférences servent au suivi et à la révision.",
    ],
    [
      "Location and ranking",
      "Localisation et classement",
      "Choose a region manually or allow your device to suggest it. Your device uses coordinates for this suggestion. Coordinates stay on the device. The ranking shows study statistics and class information under aliases, without names or places. Avoid entering an address or school name.",
      "Choisis ta région ou autorise ton appareil à la proposer. L’appareil utilise les coordonnées pour cette suggestion sans les envoyer. Le classement affiche les statistiques de révision et la classe sous pseudonyme, sans nom ni lieu. Ne saisis ni adresse ni nom d’établissement.",
    ],
    [
      "Payments and help",
      "Paiements et aide",
      "Fapshi receives order details and your email and processes payment. We keep the amount, status, dates, plan and references. Never send us a PIN. If you choose email or WhatsApp, the corresponding provider handles the message you send.",
      "Fapshi reçoit les informations de commande et ton e-mail et traite le paiement. Nous conservons le montant, l’état, les dates, la formule et les références. N’envoie jamais de code secret. Ton fournisseur d’e-mail ou WhatsApp traite le message que tu choisis d’envoyer.",
    ],
    [
      "AI services",
      "Services d’IA",
      "For tutoring and planning, providers may receive your question, recent messages, curriculum and study activity. Staff may send a paper for AI formatting. Providers can include Google Gemini, Groq, Cerebras and OpenRouter. Leave out personal details and confidential material.",
      "Pour l’aide et la planification, les prestataires peuvent recevoir ta question, des messages récents, ton programme et ton activité. L’équipe peut soumettre un sujet pour sa mise en forme. Les prestataires incluent notamment Google Gemini, Groq, Cerebras et OpenRouter. Évite les données personnelles et confidentielles.",
    ],
    [
      "Hosting and measurement",
      "Hébergement et mesure",
      "Supabase handles accounts and data. Vercel hosts the site and helps measure page visits, study actions, payment steps and response times. We do not include your answers or contact details in those analytics events. Providers may process information outside Cameroon.",
      "Supabase gère les comptes et les données. Vercel héberge le site et aide à mesurer les visites, les actions de révision, les étapes de paiement et les délais. Ces mesures n’incluent pas tes réponses ni tes coordonnées de contact. Des prestataires peuvent traiter des informations hors du Cameroun.",
    ],
    [
      "On your device",
      "Sur ton appareil",
      "The browser stores your session, preferences, recent chat and saved guides. Sign out on a shared phone. Downloaded PDFs and saved public guides can remain on the device after sign-out. Delete them separately.",
      "Le navigateur garde ta session, tes préférences, tes conversations récentes et tes guides. Déconnecte-toi sur un téléphone partagé. Les PDF téléchargés et guides publics enregistrés peuvent rester sur l’appareil après déconnexion. Supprime-les séparément.",
    ],
    [
      "Your choices",
      "Tes droits et tes choix",
      "Keep your profile up to date in Settings. Download your data or delete your account there. Deletion removes your login and linked learning records. Provider records and backups may persist separately. Contact us to request access, correction or deletion, or to flag a child’s account. We aim to handle data requests within 30 days.",
      "Dans les paramètres, modifie ton profil, télécharge tes données ou supprime ton compte. La suppression retire ton accès et les données d’apprentissage liées. Les prestataires et sauvegardes peuvent conserver des traces séparées. Contacte-nous pour accéder aux données, les rectifier, demander leur suppression ou signaler un compte d’enfant. Nous visons un traitement sous 30 jours.",
    ],
  ],
  refund: [
    ["Payments and refunds", "Paiements et remboursements"],
    [
      "Pay once",
      "Paiement unique",
      "Pay 1,500 FCFA for one month or 12,000 FCFA for one year via Fapshi. Available options may include MTN Mobile Money or Orange Money. We activate Premium after confirming your payment. Check payment history before retrying a pending payment.",
      "Paie 1 500 FCFA pour un mois ou 12 000 FCFA pour un an via Fapshi. MTN Mobile Money ou Orange Money peuvent être proposés. Premium est activé après confirmation. Vérifie l’historique avant de relancer un paiement en attente.",
    ],
    [
      "No automatic renewal",
      "Aucun renouvellement automatique",
      "If you do nothing, your plan returns to Free when it expires. Contact us to deactivate early. We handle deactivation requests within 48 hours. Unused days do not qualify for partial refunds.",
      "Sans nouveau paiement, ton compte redevient gratuit à l’expiration. Contacte-nous pour une désactivation anticipée. Nous traitons ces demandes sous 48 heures. Les jours inutilisés ne donnent pas droit à un remboursement partiel.",
    ],
    [
      "Seven days to request a review",
      "Sept jours pour faire une demande",
      "You may request a refund within seven days of an initial payment or renewal. This is a request window, not a money-back guarantee. Email us the account email, transaction reference and reason. You can contact us without signing in.",
      "Tu peux demander un remboursement dans les sept jours suivant l’achat ou le renouvellement. Il s’agit d’un délai de demande, sans garantie de remboursement. Envoie par e-mail l’adresse du compte, la référence et le motif. Aucune connexion nécessaire.",
    ],
    [
      "Exclusions",
      "Exclusions",
      "Requests after seven days, a voluntary downgrade alone, or access to paid papers, courses or revision sheets delivered as described during this period do not qualify. Declined or failed attempts without a debit are not refundable. If you were charged incorrectly, tell us so we can investigate.",
      "Sont exclus les demandes après sept jours, le simple retour volontaire à la formule gratuite et la consultation pendant la période de sujets, cours ou fiches payants fournis comme prévu. Une tentative refusée ou échouée sans débit ne donne pas lieu à remboursement. Signale tout débit incorrect pour vérification.",
    ],
    [
      "What happens next",
      "Suite de la demande",
      "We aim to reply within 48 hours and verify payments within one to two business days. We forward refund requests to Fapshi. Fapshi and the mobile operator determine eligibility, deductions and timing. Approved refunds use the original payment channel. Mandatory consumer rights still apply.",
      "Nous visons une réponse sous 48 heures et une vérification sous un à deux jours ouvrables. Nous transmettons les demandes à Fapshi. Fapshi et l’opérateur déterminent l’éligibilité, les retenues et les délais. Le remboursement approuvé suit le canal d’origine. Les droits impératifs des consommateurs restent applicables.",
    ],
  ],
};
export function Policy({ page, fr }: { page: keyof typeof policies; fr: boolean }) {
  const [title, ...sections] = policies[page];
  return (
    <>
      <PublicHeader fr={fr} other={(fr ? "" : "/fr") + "/" + page} />
      <main className="mx-auto max-w-3xl px-5 py-12 leading-7">
        <h1 className="font-display text-5xl">{title[fr ? 1 : 0]}</h1>
        <p className="my-5 text-muted-foreground">
          {fr ? "Révision du 17 décembre 2026" : "Reviewed 17 December 2026"}
        </p>
        {sections.map((a) => (
          <section key={a[0]} className="mt-8">
            <h2 className="mb-2 font-display text-3xl">{a[fr ? 1 : 0]}</h2>
            <p>{a[fr ? 3 : 2]}</p>
          </section>
        ))}
        <Contacts fr={fr} />
        <a className="underline" href={urls(fr).help}>
          {fr ? "Aide sans connexion" : "Help without signing in"}
        </a>
      </main>
      <PublicFooter fr={fr} />
    </>
  );
}
