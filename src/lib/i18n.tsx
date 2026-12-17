import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Language } from "@/lib/study-reference-data";

export type Locale = "en" | "fr";
export type TranslationKey = keyof typeof en;

const STORAGE_KEY = "studyspark.locale";

export const en = {
  "common.accountPayments": "Account and payments",
  "common.advancedSearch": "Advanced search",
  "common.availableNow": "available now",
  "common.bookmarks": "Bookmarks",
  "common.cancel": "Cancel",
  "common.cheatsheets": "Cheatsheets",
  "common.chat": "Study chat",
  "common.clearFilters": "Clear filters",
  "common.clearSearch": "Clear search",
  "common.continue": "Continue",
  "common.courses": "Courses",
  "common.dashboard": "Dashboard",
  "common.email": "Email",
  "common.free": "Free",
  "common.language": "Language",
  "common.learningPath": "Learning path",
  "common.leaderboard": "Leaderboard",
  "common.loading": "Loading...",
  "common.notifications": "Notifications",
  "common.papers": "Papers",
  "common.gce": "GCE",
  "common.premium": "Premium",
  "common.ready": "Ready",
  "common.read": "read",
  "common.search": "Search",
  "common.searchResults": "Search results",
  "common.settings": "Settings",
  "common.signOut": "Sign out",
  "common.subjects": "Subjects",
  "common.support": "Support",
  "common.viewPremium": "View Premium",
  "common.back": "Back",
  "common.topic": "Topic",
  "common.progress": "Progress",
  "common.studied": "Studied",
  "common.courseTime": "Course time",
  "common.sheet": "Sheet",
  "common.focus": "Focus",
  "common.cheatsheet": "Cheatsheet",
  "common.quickRevision": "Quick revision",
  "common.clear": "Clear",
  "app.checkingProfile": "Checking your study profile...",
  "app.openingSignIn": "Opening sign in...",
  "app.openingProfileSetup": "Opening profile setup...",
  "app.searchPlaceholder": "Search...",
  "app.notificationsNew": "{count} new",
  "app.viewAllNotifications": "View all notifications",
  "app.renewEarly": "Renew early to keep uninterrupted access.",
  "app.renewPremium": "Renew Premium",
  "app.adminPanel": "Admin panel",
  "app.streak": "Streak",
  "app.navigation": "Navigation",
  "app.student": "Student",
  "app.openMenu": "Open menu",
  "app.searchAria": "Search",
  "app.notificationsAria": "Notifications",
  "app.upgradeToPremium": "Upgrade to Premium",
  "commandMenu.searchPlaceholder": "Search topics, subjects, or pages...",
  "commandMenu.empty": "No results found.",
  "commandMenu.pages": "Pages",
  "commandMenu.topics": "Topics",
  "library.premiumBlurb": "This paper matches your profile and unlocks with Premium.",
  "library.unlock": "Unlock",
  "library.percentRead": "{percent}% passed",
  "library.readThrough": "All questions passed",
  "library.ready": "Ready",
  "library.protectedPaper": "Protected paper",
  "document.backCourses": "My courses",
  "document.backTopics": "My topics",
  "document.backCheatsheets": "My cheatsheets",
  "document.kindCourse": "Course lesson",
  "document.kindTextbook": "Textbook chapter",
  "document.kindCheatsheet": "Revision cheatsheet",
  "document.kindPaper": "Protected paper",
  "document.fallbackTitle": "Course document",
  "document.loadError": "Document could not be loaded: {error}",
  "document.loading": "Loading protected document...",
  "document.unavailable": "Document unavailable",
  "document.unavailableDescription":
    "This document is not published or does not match your current class, series, language, and subjects.",
  "document.premiumCourse": "Premium course",
  "document.premiumTextbook": "Premium textbook",
  "document.premiumPaper": "Premium paper",
  "document.lockedDescription":
    "This {kind} matches your class, series, and subjects, but it is locked on the Free plan. Free learners can open only the first preview papers.",
  "document.backTo": "Back to {label}",
  "document.preparing": "Preparing protected {kind}...",
  "document.startQuestionFirst": "Start this question first, then mark it passed or failed.",
  "document.saveQuestionError": "Could not save question progress.",
  "document.saveTopicError": "Could not save topic progress.",
  "document.reportTitle": "Report a content issue",
  "document.reportDescription":
    "Tell admins about wrong answers, broken formatting, metadata mistakes, or missing solutions.",
  "document.closeReport": "Close report",
  "document.reportIssue": "Report issue",
  "document.issueType": "Issue type",
  "document.issueContentError": "Content error",
  "document.issueFormatting": "Formatting",
  "document.issueWrongMetadata": "Wrong metadata",
  "document.issueMissingSolution": "Missing solution",
  "document.issueCopyright": "Copyright concern",
  "document.issueOther": "Other",
  "document.questionLabel": "Question",
  "document.questionPlaceholder": "Example: 4",
  "document.topicSection": "Topic or section",
  "document.optional": "Optional",
  "document.reportBodyPlaceholder": "Describe what is wrong so an admin can fix it.",
  "document.sending": "Sending...",
  "document.sendReport": "Send report",
  "document.reportNotConfigured": "Content reporting is not configured yet.",
  "document.reportThanks": "Thanks. StudySpark admins will review this content issue.",
  "document.reportSendError": "Could not send this report.",
  "document.courseContents": "Course contents",
  "document.units": "{count} units",
  "document.readingProgress": "Reading progress",
  "document.topicUnderstanding": "Topic understanding",
  "document.markEachTopic": "Mark each {kind} beside its heading",
  "document.topicUnderstandingDescription":
    "Understood and review marks now sit directly inside the content where you study.",
  "document.understood": "Understood",
  "document.review": "Review",
  "document.unmarked": "Unmarked",
  "document.needReview": "Need review",
  "document.studySession": "Study session",
  "document.trackQuietly": "Track this {kind} quietly",
  "document.trackDescription":
    "StudySpark tracks reading time, scroll depth, and useful checkpoints for {title}.",
  "document.time": "Time",
  "document.read": "Read",
  "document.saved": "Saved",
  "document.iUnderstandThis": "I understand this",
  "document.bookmark": "Bookmark",
  "document.resumeAt": "Resume at {percent}%",
  "document.savedConfirmation": "Saved. This {kind} now counts toward progress.",
  "document.saveCheckpointError": "Could not save this checkpoint.",
  "document.notMarked": "Not marked",
  "document.start": "Start",
  "document.started": "Started",
  "document.passed": "Passed",
  "document.failed": "Failed",
  "dashboard.analyticsTitle": "Premium progress analytics",
  "dashboard.analyticsDescription":
    "Upgrade to unlock streaks, pass rate, timing, mastery, and your personalized learning path.",
  "dashboard.avgReadDepth": "Learning progress",
  "dashboard.bookmarksHint": "bookmarks",
  "dashboard.continueReading": "Continue reading",
  "dashboard.currentStreak": "Current streak",
  "dashboard.dailyGoal": "Today's goal",
  "dashboard.dailyGoalHint": "Target of 5 actions",
  "dashboard.learningActionsHint": "questions/topics marked",
  "dashboard.noPaper": "No published paper is available for your profile yet.",
  "dashboard.openLibrary": "Open paper library",
  "dashboard.paperActivity": "Recent learning activity",
  "dashboard.paperActivityDescription":
    "Your latest passed, failed, understood, and review marks. Scroll depth is only context.",
  "dashboard.papersOpened": "Questions marked",
  "dashboard.questionsMarkedHint": "passed or failed",
  "dashboard.readThrough": "read through",
  "dashboard.recommendedPaper": "Recommended paper",
  "dashboard.reviewMarks": "review marks",
  "dashboard.startReading": "Start reading",
  "dashboard.startToday": "start today",
  "dashboard.studySignals": "Study signals",
  "dashboard.studySignalsDescription": "Useful marks you add while studying.",
  "dashboard.studyTime": "Study time",
  "dashboard.topicsMarked": "Topics marked",
  "dashboard.topicsMarkedHint": "understood or review",
  "dashboard.weeklyPerformance": "Weekly performance",
  "dashboard.weeklyPerformanceHint": "Daily study minutes",
  "dashboard.masteryBySubject": "Mastery by subject",
  "dashboard.masteryBySubjectHint": "Question and topic marks",
  "dashboard.noSessionsYet": "No study sessions yet",
  "dashboard.studySessions": "study sessions",
  "dashboard.weeklyEmpty": "Study for a few minutes to see your weekly trend.",
  "dashboard.masteryEmpty": "Your subject mastery will appear here once you start studying.",
  "dashboard.whereLeftOff": "Continue where you left off",
  "dashboard.learningActivity": "Learning activity",
  "dashboard.study": "Study",
  "dashboard.studyDays": "study days",
  "dashboard.resumePercent":
    "You're {percent}% through this {subject} paper — pick up right there.",
  "dashboard.protectedPaper": "Protected paper for {subject}.",
  "dashboard.passed": "passed",
  "dashboard.failed": "failed",
  "dashboard.understood": "understood",
  "dashboard.needsReview": "needs review",
  "dashboard.buildProgress":
    "Open a paper, mark questions, bookmark, and add review points to build your progress.",
  "dashboard.passedQuestions": "Passed questions",
  "dashboard.failedQuestions": "Failed questions",
  "dashboard.topicsUnderstood": "Topics understood",
  "dashboard.topicsNeedReview": "Topics need review",
  "library.descriptionFallback": "Your class and series",
  "library.empty": "No papers match your filters.",
  "library.protectedNotice":
    "Questions are opened inside the app only. Copying, downloads, and bulk viewing are disabled in the student flow.",
  "library.searchPlaceholder": "Search all papers by title, subject, or series...",
  "library.searchResults": "Search results",
  "library.noSearchResults": 'No papers match "{query}".',
  "library.title": "Papers",
  "library.loadError": "Study content could not be loaded: {error}",
  "library.paperCount": "Papers available · {open} / {total}",
  "library.allLanguages": "All languages",
  "courses.continueCourse": "Continue course",
  "courses.continueLearning": "Continue learning",
  "courses.description":
    "Topic-by-topic GCE lessons with worked examples and exam technique — built for your class and series.",
  "courses.emptyTitle": "No courses for your profile yet",
  "courses.emptyDescription":
    "Complete subject courses will appear here once they are published for your class, series, and subjects. Check back soon, or keep practising with papers in the meantime.",
  "courses.premiumDescription":
    "Upgrade to access full subject courses, lesson sequences, and guided revision.",
  "courses.premiumTitle": "Premium courses",
  "courses.searchPlaceholder": "Search course topics, subject, or lesson...",
  "courses.noSearchResults": 'No course topics match "{query}".',
  "courses.title": "Courses",
  "courses.subjects": "Subjects",
  "courses.topics": "{count} topics",
  "cheatsheets.description":
    "Fast GCE revision cards for formulas, definitions, exam traps, and last-minute practice.",
  "cheatsheets.emptyDescription":
    "Cheatsheets will appear here when revision cards match your class, series, language, and selected subjects.",
  "cheatsheets.emptyTitle": "No cheatsheets for your profile yet",
  "cheatsheets.premiumDescription":
    "Upgrade to access focused revision cards across your selected subjects.",
  "cheatsheets.premiumTitle": "Premium cheatsheets",
  "cheatsheets.searchPlaceholder": "Search cheatsheet topics, formulas, or subject...",
  "cheatsheets.noSearchResults": 'No cheatsheets match "{query}".',
  "cheatsheets.title": "Cheatsheets",
  "pricing.monthly": "Monthly",
  "pricing.yearly": "Yearly",
  "pricing.payWithFapshi": "Pay with Fapshi",
  "pricing.paymentConfirmed": "Payment confirmed. Premium is now active on your account.",
  "pricing.paymentPending":
    "Payment is still pending. We will unlock Premium as soon as Fapshi confirms it.",
  "pricing.paymentNotConfirmed":
    "Payment has not been confirmed yet. If you paid, wait a moment and refresh.",
  "pricing.paymentCheckFailed": "Payment could not be checked right now. Please try again.",
  "pricing.paymentStartFailed":
    "Checkout could not be started right now. Please try again in a moment.",
  "pricing.feature": "Feature",
  "pricing.commonQuestions": "Common questions",
  "pricing.footer": "Made for Cameroon students.",
  "notifications.description": "Account reminders and paper progress updates will appear here.",
  "notifications.markAllRead": "Mark all read",
  "notifications.loadError": "Notifications could not be loaded.",
  "notifications.loading": "Checking your latest learner updates...",
  "notifications.all": "All",
  "notifications.content": "Papers",
  "notifications.progress": "Progress",
  "notifications.streak": "Streaks",
  "notifications.membership": "Account",
  "notifications.new": "New",
  "notifications.markRead": "Mark read",
  "notifications.emptyGroupTitle": "No notifications in this group",
  "notifications.emptyGroupDescription":
    "Try another category or check back after your next study activity.",
  "notifications.emptyTitle": "No notifications yet",
  "notifications.emptyDescription":
    "You will only see real profile, paper, and account updates here.",
  "notifications.generated.newPaper.title": "New paper ready",
  "notifications.generated.newPaper.body": "{title} is available for {subject}.",
  "notifications.generated.weakSubject.title": "Weak subject reminder",
  "notifications.generated.weakSubject.body":
    "{subject} is at {score}% mastery. Revisit failed structural questions.",
  "notifications.generated.streak.title": "Restart your streak",
  "notifications.generated.streak.body":
    "Mark one structural question today to start a new streak.",
  "notifications.generated.premiumEnds.title": "Premium ends soon",
  "notifications.generated.premiumEndsToday.body":
    "Your Premium access ends today. Renew early if you want uninterrupted access.",
  "notifications.generated.premiumEnds.body":
    "Your Premium access ends in {days} day(s). Renew early if you want uninterrupted access.",
  "notifications.generated.paymentFailed.title": "Payment needs attention",
  "notifications.generated.paymentFailed.body":
    "Your last Premium payment did not complete. You can retry from the pricing page.",
  "settings.accountDeletion": "Account deletion",
  "settings.appearance": "Appearance",
  "settings.curriculumPath": "Curriculum path",
  "settings.displayName": "Display name",
  "settings.avatar": "Avatar",
  "settings.accessHint": "Controls class, series, subjects, and content access",
  "settings.emailHint": "Managed by your sign-in provider",
  "settings.languageHint": "Controls interface and support messaging language",
  "settings.profile": "Profile",
  "settings.profileDescription": "Customize your learner identity and access.",
  "settings.saveProfile": "Save profile",
  "settings.title": "Settings",
  "settings.description": "Manage your profile, exam prep, and preferences.",
  "signin.agreement": "By continuing you agree to our terms and privacy policy.",
  "signin.continueEmail": "Continue with email",
  "signin.continueGoogle": "Continue with Google",
  "signin.emailAddress": "Email address",
  "signin.emailPlaceholder": "you@school.edu",
  "signin.magicLinkSending": "Sending magic link...",
  "signin.magicLinkSent": "Check your inbox for the sign-in link.",
  "signin.emailFailed":
    "Email sign-in failed. If magic links are disabled in your Supabase project, use the password option below.",
  "signin.passwordPlaceholder": "Password (min. 6 characters)",
  "signin.passwordWorking": "Working...",
  "signin.createPasswordAccount": "Create account with password",
  "signin.signInPassword": "Sign in with password",
  "signin.noAccount": "No account yet? Create one",
  "signin.hasAccount": "Already have an account? Sign in",
  "signin.accountCreated":
    "Account created. If email confirmation is required, check your inbox — otherwise you are signed in.",
  "signin.signedIn": "Signed in. Opening your dashboard...",
  "signin.confirmEmail":
    "Please confirm your email first — check your inbox for the confirmation link, then sign in again.",
  "signin.passwordFailed": "Password sign-in failed.",
  "signin.googleFailed": "Google sign-in failed.",
  "signin.notConfigured": "Supabase is not configured in this environment.",
  "signin.newHere": "New here?",
  "signin.brandBadge": "Synced & secure",
  "signin.brandText":
    "Sign in, create your study profile, and unlock only the structural papers that match your class, series, and subjects.",
  "signin.openingDashboard": "Opening your dashboard...",
  "signin.openingGoogle": "Opening Google...",
  "signin.openingProfile": "Opening profile setup...",
  "signin.passwordSummary": "Or sign in with email and password",
  "signin.setupProfile": "Set up your profile",
  "signin.subtitle":
    "Sign in to keep your streak, topic practice, and progress synced across all your devices.",
  "signin.title": "Sign in to StudySpark",
  "signin.or": "or",
  "onboarding.welcomeTitle": "Welcome to StudySpark",
  "onboarding.welcomeDescription": "Let's set up your study space. Takes 30 seconds.",
  "onboarding.nameLabel": "What should we call you?",
  "onboarding.namePlaceholder": "Your first name",
  "onboarding.languageTitle": "Choose your study language",
  "onboarding.languageDescription":
    "Choose your interface language and the Cameroon curriculum you follow.",
  "onboarding.englishInterface": "English interface",
  "onboarding.frenchInterface": "French interface",
  "onboarding.curriculumPath": "Curriculum path",
  "onboarding.gceHint": "Form 5, Lower Sixth, Upper Sixth",
  "onboarding.frHint": "BEPC, Probatoire, BAC",
  "onboarding.locationTitle": "Add your location",
  "onboarding.locationDescription":
    "Choose your region manually or let this device suggest it. Coordinates stay on this device. Your town is optional and private.",
  "onboarding.country": "Country",
  "onboarding.region": "Region",
  "onboarding.city": "Town or city (optional)",
  "onboarding.cityPlaceholder": "Example: Douala, Yaounde, Buea",
  "onboarding.verifyLocation": "Verify with browser location",
  "onboarding.verifyingLocation": "Verifying location...",
  "onboarding.locationVerified": "Location verified",
  "onboarding.manualRegion": "We could not confirm your region. Select it manually or try again.",
  "onboarding.locationVerifiedHint":
    "Region selected from your device location. Check it before continuing.",
  "onboarding.classTitle": "Choose your class",
  "onboarding.classDescriptionGce": "Select Ordinary or Advanced Level, then your class.",
  "onboarding.classDescriptionFr": "Select your cycle (Collège or Lycée), then your class.",
  "onboarding.subjectTitleGce": "Pick your subjects",
  "onboarding.subjectTitleFr": "Choisis ta filière",
  "onboarding.subjectDescriptionGce":
    "Choose your series and the subjects you want on your dashboard.",
  "onboarding.subjectDescriptionFr": "Choisis ta série et les matières pour ton tableau de bord.",
  "onboarding.useAnotherAccount": "Use another account",
  "onboarding.getStarted": "Get started",
  "onboarding.saving": "Saving...",
  "onboarding.selected": "selected",
  "support.title": "Support",
  "support.description": "Get help with a question, account or payment.",
  "support.contactTitle": "Contact support",
  "support.categoryLabel": "What is your issue about?",
  "support.messageLabel": "Describe the problem",
  "support.messagePlaceholder": "Tell us what happened, what you expected, and what you tried...",
  "support.contextNote":
    "This information will be attached to help us respond faster. No private keys or tokens are included.",
  "support.sendEmail": "Send via email",
  "support.sendWhatsApp": "Send via WhatsApp",
  "support.sentNote":
    "Your message app should have opened with the request pre-filled. We reply within 24 hours.",
  "support.directEmail": "No app? Write directly to",
  "support.expectTitle": "What to expect",
  "support.expect1": "Tell us which step failed. Never send a password, PIN or sign-in code.",
  "support.expect2":
    "For payments, include the reference, date and amount. We aim to respond to refund requests within 48 hours.",
  "support.expect3": "For an answer correction, include the paper reference and question number.",
  "support.quickLinksTitle": "Common help topics",
  "support.linkPayment": "Payment and Premium upgrade",
  "support.linkAccount": "Account and profile settings",
  "support.linkPapers": "Browse available papers",
  "support.linkSignIn": "Sign-in help",
  "support.subjectPlaceholder": "Subject",
  "support.sendRequest": "Send request",
  "support.emailOpened":
    "Your email app should have opened with the request pre-filled. We reply within 24 hours.",
  "support.noEmailApp": "No email app? Write to us directly at",
  "support.autoDetails":
    "Your plan, level, and subjects are attached automatically so we can help faster.",
} as const;

export const fr: Partial<Record<TranslationKey, string>> = {
  "common.accountPayments": "Compte et paiements",
  "common.advancedSearch": "Recherche avancée",
  "common.availableNow": "disponibles maintenant",
  "common.bookmarks": "Favoris",
  "common.cancel": "Annuler",
  "common.cheatsheets": "Fiches de révision",
  "common.chat": "Chat d'étude",
  "common.clearFilters": "Effacer les filtres",
  "common.clearSearch": "Effacer la recherche",
  "common.continue": "Continuer",
  "common.courses": "Cours",
  "common.dashboard": "Tableau de bord",
  "common.email": "E-mail",
  "common.free": "Gratuit",
  "common.language": "Langue",
  "common.learningPath": "Parcours d'apprentissage",
  "common.leaderboard": "Classement",
  "common.loading": "Chargement...",
  "common.notifications": "Notifications",
  "common.papers": "Épreuves",
  "common.gce": "GCE",
  "common.premium": "Premium",
  "common.ready": "Prêt",
  "common.read": "lu",
  "common.search": "Rechercher",
  "common.searchResults": "Résultats de recherche",
  "common.settings": "Paramètres",
  "common.signOut": "Se déconnecter",
  "common.subjects": "Matières",
  "common.support": "Assistance",
  "common.viewPremium": "Voir Premium",
  "common.back": "Retour",
  "common.topic": "Thème",
  "common.progress": "Progression",
  "common.studied": "Étudié",
  "common.courseTime": "Temps du cours",
  "common.sheet": "Fiche",
  "common.focus": "Objectif",
  "common.cheatsheet": "Fiche",
  "common.quickRevision": "Révision rapide",
  "common.clear": "Effacer",
  "app.checkingProfile": "Vérification de ton profil d'étude...",
  "app.openingSignIn": "Ouverture de la connexion...",
  "app.openingProfileSetup": "Ouverture de la configuration du profil...",
  "app.searchPlaceholder": "Rechercher...",
  "app.notificationsNew": "{count} nouveaux",
  "app.viewAllNotifications": "Voir toutes les notifications",
  "app.renewEarly": "Renouvelle tôt pour éviter une coupure.",
  "app.renewPremium": "Renouveler Premium",
  "app.adminPanel": "Panneau d'administration",
  "app.streak": "Série",
  "app.navigation": "Navigation",
  "app.student": "Élève",
  "app.openMenu": "Ouvrir le menu",
  "app.searchAria": "Rechercher",
  "app.notificationsAria": "Notifications",
  "app.upgradeToPremium": "Passer à Premium",
  "commandMenu.searchPlaceholder": "Rechercher des sujets, matières ou pages...",
  "commandMenu.empty": "Aucun résultat trouvé.",
  "commandMenu.pages": "Pages",
  "commandMenu.topics": "Sujets",
  "dashboard.analyticsTitle": "Analyses Premium de progression",
  "dashboard.analyticsDescription":
    "Passe à Premium pour débloquer les séries, le taux de réussite, le temps d'étude, la maîtrise et ton parcours personnalisé.",
  "dashboard.avgReadDepth": "Progression réelle",
  "dashboard.bookmarksHint": "favoris",
  "dashboard.continueReading": "Continuer la lecture",
  "dashboard.currentStreak": "Série actuelle",
  "dashboard.dailyGoal": "Objectif du jour",
  "dashboard.dailyGoalHint": "Objectif de 5 actions",
  "dashboard.learningActionsHint": "questions/sujets marqués",
  "dashboard.noPaper": "Aucune épreuve publiée n'est encore disponible pour ton profil.",
  "dashboard.openLibrary": "Ouvrir les épreuves",
  "dashboard.paperActivity": "Activité récente",
  "dashboard.paperActivityDescription":
    "Tes dernières marques réussies, échouées, comprises et à revoir. Le défilement sert seulement de contexte.",
  "dashboard.papersOpened": "Questions marquées",
  "dashboard.questionsMarkedHint": "réussies ou échouées",
  "dashboard.readThrough": "lues jusqu'au bout",
  "dashboard.recommendedPaper": "Épreuve recommandée",
  "dashboard.reviewMarks": "points à revoir",
  "dashboard.startReading": "Commencer la lecture",
  "dashboard.startToday": "commence aujourd'hui",
  "dashboard.studySignals": "Signaux d'étude",
  "dashboard.studySignalsDescription": "Marques utiles ajoutées pendant ton étude.",
  "dashboard.studyTime": "Temps d'étude",
  "dashboard.topicsMarked": "Sujets marqués",
  "dashboard.topicsMarkedHint": "compris ou à revoir",
  "dashboard.weeklyPerformance": "Performance hebdomadaire",
  "dashboard.weeklyPerformanceHint": "Minutes étudiées par jour",
  "dashboard.masteryBySubject": "Maîtrise par matière",
  "dashboard.masteryBySubjectHint": "Questions et sujets marqués",
  "dashboard.noSessionsYet": "Aucune session pour le moment",
  "dashboard.studySessions": "sessions d'étude",
  "dashboard.weeklyEmpty": "Étudie quelques minutes pour voir ta tendance hebdomadaire.",
  "dashboard.masteryEmpty":
    "Ta maîtrise par matière apparaîtra ici quand tu commenceras à étudier.",
  "dashboard.whereLeftOff": "Reprendre là où tu t'es arrêté",
  "dashboard.learningActivity": "Activité d'apprentissage",
  "dashboard.study": "Étude",
  "dashboard.studyDays": "jours d'étude",
  "dashboard.resumePercent":
    "Tu es à {percent}% de cette épreuve de {subject} — reprends là où tu t'es arrêté.",
  "dashboard.protectedPaper": "Épreuve protégée de {subject}.",
  "dashboard.passed": "réussi",
  "dashboard.failed": "échoué",
  "dashboard.understood": "compris",
  "dashboard.needsReview": "à revoir",
  "dashboard.buildProgress":
    "Ouvre une épreuve, marque des questions, ajoute des favoris et des points à revoir pour construire ta progression.",
  "dashboard.passedQuestions": "Questions réussies",
  "dashboard.failedQuestions": "Questions échouées",
  "dashboard.topicsUnderstood": "Sujets compris",
  "dashboard.topicsNeedReview": "Sujets à revoir",
  "library.descriptionFallback": "Ta classe et ta série",
  "library.empty": "Aucune épreuve ne correspond à tes filtres.",
  "library.protectedNotice":
    "Les questions s'ouvrent uniquement dans l'application. La copie, les téléchargements et l'affichage massif sont désactivés pour les élèves.",
  "library.searchPlaceholder": "Rechercher une épreuve par titre, matière ou série...",
  "library.searchResults": "Résultats de recherche",
  "library.noSearchResults": 'Aucune épreuve ne correspond à "{query}".',
  "library.title": "Épreuves",
  "library.loadError": "Le contenu d'étude n'a pas pu être chargé : {error}",
  "library.paperCount": "Épreuves accessibles · {open} / {total}",
  "library.allLanguages": "Toutes les langues",
  "library.premiumBlurb": "Cette épreuve correspond à ton profil et se débloque avec Premium.",
  "library.unlock": "Débloquer",
  "library.percentRead": "{percent}% de réussite sur le total",
  "library.readThrough": "Toutes réussies",
  "library.ready": "Prête",
  "library.protectedPaper": "Épreuve protégée",
  "document.backCourses": "Mes cours",
  "document.backTopics": "Mes épreuves",
  "document.backCheatsheets": "Mes fiches",
  "document.kindCourse": "Leçon de cours",
  "document.kindTextbook": "Chapitre de manuel",
  "document.kindCheatsheet": "Fiche de révision",
  "document.kindPaper": "Épreuve protégée",
  "document.fallbackTitle": "Document de cours",
  "document.loadError": "Le document n'a pas pu être chargé : {error}",
  "document.loading": "Chargement du document protégé...",
  "document.unavailable": "Document indisponible",
  "document.unavailableDescription":
    "Ce document n'est pas publié ou ne correspond pas à ta classe, ta série, ta langue et tes matières actuelles.",
  "document.premiumCourse": "Cours Premium",
  "document.premiumTextbook": "Manuel Premium",
  "document.premiumPaper": "Épreuve Premium",
  "document.lockedDescription":
    "Ce {kind} correspond à ta classe, ta série et tes matières, mais il est verrouillé sur le plan Gratuit. Les apprenants gratuits ne peuvent ouvrir que les premières épreuves d'aperçu.",
  "document.backTo": "Retour à {label}",
  "document.preparing": "Préparation du {kind} protégé...",
  "document.startQuestionFirst":
    "Commence d'abord cette question, puis marque-la comme réussie ou échouée.",
  "document.saveQuestionError": "Impossible d'enregistrer la progression de la question.",
  "document.saveTopicError": "Impossible d'enregistrer la progression du sujet.",
  "document.reportTitle": "Signaler un problème de contenu",
  "document.reportDescription":
    "Signale aux admins les mauvaises réponses, la mise en forme cassée, les erreurs de métadonnées ou les solutions manquantes.",
  "document.closeReport": "Fermer le signalement",
  "document.reportIssue": "Signaler un problème",
  "document.issueType": "Type de problème",
  "document.issueContentError": "Erreur de contenu",
  "document.issueFormatting": "Mise en forme",
  "document.issueWrongMetadata": "Métadonnées erronées",
  "document.issueMissingSolution": "Solution manquante",
  "document.issueCopyright": "Problème de droits d'auteur",
  "document.issueOther": "Autre",
  "document.questionLabel": "Question",
  "document.questionPlaceholder": "Exemple : 4",
  "document.topicSection": "Sujet ou section",
  "document.optional": "Facultatif",
  "document.reportBodyPlaceholder": "Décris ce qui ne va pas pour qu'un admin puisse le corriger.",
  "document.sending": "Envoi...",
  "document.sendReport": "Envoyer le signalement",
  "document.reportNotConfigured": "Le signalement de contenu n'est pas encore configuré.",
  "document.reportThanks": "Merci. Les admins de StudySpark examineront ce problème de contenu.",
  "document.reportSendError": "Impossible d'envoyer ce signalement.",
  "document.courseContents": "Contenu du cours",
  "document.units": "{count} unités",
  "document.readingProgress": "Progression de lecture",
  "document.topicUnderstanding": "Compréhension des sujets",
  "document.markEachTopic": "Indique ta compréhension à côté de chaque titre",
  "document.topicUnderstandingDescription":
    "Les marques « Compris » et « À revoir » se trouvent désormais directement dans le contenu où tu étudies.",
  "document.understood": "Compris",
  "document.review": "À revoir",
  "document.unmarked": "Non marqué",
  "document.needReview": "À revoir",
  "document.studySession": "Séance d'étude",
  "document.trackQuietly": "Suivi de la séance",
  "document.trackDescription":
    "StudySpark suit le temps de lecture, la profondeur de défilement et des points de contrôle utiles pour {title}.",
  "document.time": "Temps",
  "document.read": "Lecture",
  "document.saved": "Enregistré",
  "document.iUnderstandThis": "J'ai compris",
  "document.bookmark": "Signet",
  "document.resumeAt": "Reprendre à {percent}%",
  "document.savedConfirmation": "Enregistré dans ta progression.",
  "document.saveCheckpointError": "Impossible d'enregistrer ce point de contrôle.",
  "document.notMarked": "Non marqué",
  "document.start": "Commencer",
  "document.started": "Commencé",
  "document.passed": "Réussi",
  "document.failed": "Échoué",
  "courses.continueCourse": "Continuer le cours",
  "courses.continueLearning": "Continuer l'apprentissage",
  "courses.description":
    "Cours par thème avec exemples corrigés et méthode d'examen, adaptés à ta classe et ta série.",
  "courses.emptyTitle": "Aucun cours pour ton profil pour le moment",
  "courses.emptyDescription":
    "Les cours complets apparaîtront ici dès qu'ils seront publiés pour ta classe, ta série et tes matières. En attendant, continue avec les épreuves.",
  "courses.premiumDescription":
    "Passe à Premium pour accéder aux cours complets, aux séquences et à la révision guidée.",
  "courses.premiumTitle": "Cours Premium",
  "courses.searchPlaceholder": "Rechercher des thèmes, matières ou leçons...",
  "courses.noSearchResults": 'Aucun thème ne correspond à "{query}".',
  "courses.subjects": "Matières",
  "courses.topics": "{count} thèmes",
  "courses.title": "Cours",
  "cheatsheets.description":
    "Fiches rapides pour formules, définitions, pièges d'examen et révision de dernière minute.",
  "cheatsheets.emptyDescription":
    "Les fiches apparaîtront ici quand elles correspondront à ta classe, ta série, ta langue et tes matières.",
  "cheatsheets.emptyTitle": "Aucune fiche pour ton profil pour le moment",
  "cheatsheets.premiumDescription":
    "Passe à Premium pour accéder aux fiches ciblées de tes matières.",
  "cheatsheets.premiumTitle": "Fiches Premium",
  "cheatsheets.searchPlaceholder": "Rechercher des fiches, formules ou matières...",
  "cheatsheets.noSearchResults": 'Aucune fiche ne correspond à "{query}".',
  "cheatsheets.title": "Fiches de révision",
  "pricing.monthly": "Mensuel",
  "pricing.yearly": "Annuel",
  "pricing.payWithFapshi": "Payer avec Fapshi",
  "pricing.paymentConfirmed": "Paiement confirmé. Premium est maintenant actif sur ton compte.",
  "pricing.paymentPending":
    "Le paiement est encore en attente. Premium sera activé dès que Fapshi confirme.",
  "pricing.paymentNotConfirmed":
    "Le paiement n'est pas encore confirmé. Si tu as payé, attends un moment puis actualise.",
  "pricing.paymentCheckFailed":
    "Nous ne pouvons pas vérifier le paiement maintenant. Réessaie dans un instant.",
  "pricing.paymentStartFailed":
    "Le paiement ne peut pas démarrer maintenant. Réessaie dans un instant.",
  "pricing.feature": "Fonctionnalité",
  "pricing.commonQuestions": "Questions fréquentes",
  "pricing.footer": "Créé pour les élèves du Cameroun.",
  "notifications.description": "Tes rappels de compte et de progression apparaîtront ici.",
  "notifications.markAllRead": "Tout marquer comme lu",
  "notifications.loadError": "Les notifications n'ont pas pu être chargées.",
  "notifications.loading": "Vérification de tes dernières mises à jour...",
  "notifications.all": "Tout",
  "notifications.content": "Épreuves",
  "notifications.progress": "Progression",
  "notifications.streak": "Séries",
  "notifications.membership": "Compte",
  "notifications.new": "Nouveau",
  "notifications.markRead": "Marquer comme lu",
  "notifications.emptyGroupTitle": "Aucune notification dans cette catégorie",
  "notifications.emptyGroupDescription":
    "Essaie une autre catégorie ou reviens après ta prochaine activité.",
  "notifications.emptyTitle": "Aucune notification pour le moment",
  "notifications.emptyDescription":
    "Tu verras seulement les vraies mises à jour de profil, d'épreuves et de compte ici.",
  "notifications.generated.newPaper.title": "Nouvelle épreuve disponible",
  "notifications.generated.newPaper.body": "{title} est disponible en {subject}.",
  "notifications.generated.weakSubject.title": "Matière à renforcer",
  "notifications.generated.weakSubject.body":
    "{subject} est à {score}% de maîtrise. Reprends les questions échouées.",
  "notifications.generated.streak.title": "Relance ta série",
  "notifications.generated.streak.body":
    "Marque une question structurale aujourd'hui pour commencer une nouvelle série.",
  "notifications.generated.premiumEnds.title": "Premium se termine bientôt",
  "notifications.generated.premiumEndsToday.body":
    "Ton accès Premium se termine aujourd'hui. Renouvelle tôt pour éviter une coupure.",
  "notifications.generated.premiumEnds.body":
    "Ton accès Premium se termine dans {days} jour(s). Renouvelle tôt pour éviter une coupure.",
  "notifications.generated.paymentFailed.title": "Paiement à vérifier",
  "notifications.generated.paymentFailed.body":
    "Ton dernier paiement Premium n'a pas abouti. Tu peux réessayer depuis la page des tarifs.",
  "settings.accountDeletion": "Suppression du compte",
  "settings.appearance": "Apparence",
  "settings.curriculumPath": "Parcours scolaire",
  "settings.displayName": "Nom affiché",
  "settings.avatar": "Avatar",
  "settings.accessHint": "Contrôle la classe, la série, les matières et l'accès au contenu",
  "settings.emailHint": "Géré par ton fournisseur de connexion",
  "settings.languageHint": "Contrôle l'interface et les messages d'assistance",
  "settings.profile": "Profil",
  "settings.profileDescription": "Personnalise ton identité d'élève et ton accès.",
  "settings.saveProfile": "Enregistrer le profil",
  "settings.title": "Paramètres",
  "settings.description": "Gère ton profil, ta préparation aux examens et tes préférences.",
  "signin.agreement":
    "En continuant, tu acceptes nos conditions et notre politique de confidentialité.",
  "signin.continueEmail": "Continuer avec e-mail",
  "signin.continueGoogle": "Continuer avec Google",
  "signin.emailAddress": "Adresse e-mail",
  "signin.emailPlaceholder": "toi@ecole.cm",
  "signin.magicLinkSending": "Envoi du lien magique...",
  "signin.magicLinkSent": "Vérifie ta boîte e-mail pour le lien de connexion.",
  "signin.emailFailed":
    "La connexion par e-mail a échoué. Si les liens magiques sont désactivés dans Supabase, utilise l'option mot de passe ci-dessous.",
  "signin.passwordPlaceholder": "Mot de passe (min. 6 caractères)",
  "signin.passwordWorking": "Traitement...",
  "signin.createPasswordAccount": "Créer un compte avec mot de passe",
  "signin.signInPassword": "Se connecter avec mot de passe",
  "signin.noAccount": "Pas encore de compte ? Crée-en un",
  "signin.hasAccount": "Tu as déjà un compte ? Connecte-toi",
  "signin.accountCreated":
    "Compte créé. Si la confirmation e-mail est requise, vérifie ta boîte — sinon tu es connecté.",
  "signin.signedIn": "Connecté. Ouverture du tableau de bord...",
  "signin.confirmEmail":
    "Confirme d'abord ton e-mail — vérifie ta boîte pour le lien de confirmation, puis reconnecte-toi.",
  "signin.passwordFailed": "La connexion par mot de passe a échoué.",
  "signin.googleFailed": "La connexion Google a échoué.",
  "signin.notConfigured": "Supabase n'est pas configuré dans cet environnement.",
  "signin.newHere": "Nouveau ici ?",
  "signin.brandBadge": "Synchronisé et sécurisé",
  "signin.brandText":
    "Connecte-toi, crée ton profil d'étude et débloque seulement les épreuves qui correspondent à ta classe, ta série et tes matières.",
  "signin.openingDashboard": "Ouverture du tableau de bord...",
  "signin.openingGoogle": "Ouverture de Google...",
  "signin.openingProfile": "Ouverture de la configuration du profil...",
  "signin.passwordSummary": "Ou se connecter avec e-mail et mot de passe",
  "signin.setupProfile": "Configurer ton profil",
  "signin.subtitle":
    "Connecte-toi pour synchroniser ta série, tes exercices par thème et ta progression sur tous tes appareils.",
  "signin.title": "Connexion à StudySpark",
  "signin.or": "ou",
  "onboarding.welcomeTitle": "Bienvenue sur StudySpark",
  "onboarding.welcomeDescription": "Configurons ton espace d'étude. Cela prend 30 secondes.",
  "onboarding.nameLabel": "Comment devons-nous t'appeler ?",
  "onboarding.namePlaceholder": "Ton prénom",
  "onboarding.languageTitle": "Choisis ta langue d'étude",
  "onboarding.languageDescription":
    "Choisis la langue de l'interface et le parcours scolaire camerounais que tu suis.",
  "onboarding.englishInterface": "Interface en anglais",
  "onboarding.frenchInterface": "Interface en français",
  "onboarding.curriculumPath": "Parcours scolaire",
  "onboarding.gceHint": "Form 5, Lower Sixth, Upper Sixth",
  "onboarding.frHint": "BEPC, Probatoire, BAC",
  "onboarding.locationTitle": "Ajoute ta localisation",
  "onboarding.locationDescription":
    "Choisis ta région ou laisse ton appareil la suggérer. Les coordonnées restent sur ton appareil. La ville est facultative et privée.",
  "onboarding.country": "Pays",
  "onboarding.region": "Région",
  "onboarding.city": "Ville (facultatif)",
  "onboarding.cityPlaceholder": "Exemple : Douala, Yaoundé, Bafoussam",
  "onboarding.verifyLocation": "Vérifier avec la localisation du navigateur",
  "onboarding.verifyingLocation": "Vérification en cours...",
  "onboarding.locationVerified": "Localisation vérifiée",
  "onboarding.manualRegion": "Région non confirmée. Choisis ta région ou réessaie.",
  "onboarding.locationVerifiedHint": "Région détectée. Vérifie ton choix avant de continuer.",
  "onboarding.classTitle": "Choisis ta classe",
  "onboarding.classDescriptionGce": "Choisis Ordinary ou Advanced Level, puis ta classe.",
  "onboarding.classDescriptionFr": "Choisis ton cycle (Collège ou Lycée), puis ta classe.",
  "onboarding.subjectTitleGce": "Choisis tes matières",
  "onboarding.subjectTitleFr": "Choisis ta filière",
  "onboarding.subjectDescriptionGce":
    "Choisis ta série et les matières que tu veux voir sur ton tableau de bord.",
  "onboarding.subjectDescriptionFr": "Choisis ta série et les matières pour ton tableau de bord.",
  "onboarding.useAnotherAccount": "Utiliser un autre compte",
  "onboarding.getStarted": "Commencer",
  "onboarding.saving": "Enregistrement...",
  "onboarding.selected": "sélectionné(s)",
  "support.title": "Assistance",
  "support.description": "Demande de l’aide pour un exercice, un compte ou un paiement.",
  "support.contactTitle": "Contacter l'assistance",
  "support.categoryLabel": "Quel est ton problème ?",
  "support.messageLabel": "Décris le problème",
  "support.messagePlaceholder":
    "Explique ce qui s'est passé, ce que tu attendais et ce que tu as essayé...",
  "support.contextNote":
    "Ces informations seront jointes pour nous aider à répondre plus vite. Aucune clé privée ni token n'est inclus.",
  "support.sendEmail": "Envoyer par e-mail",
  "support.sendWhatsApp": "Envoyer par WhatsApp",
  "support.sentNote":
    "Ton application de messagerie devrait s'être ouverte avec la demande pré-remplie. Nous répondons sous 24 heures.",
  "support.directEmail": "Pas d'application ? Écris-nous directement à",
  "support.expectTitle": "Ce à quoi s'attendre",
  "support.expect1":
    "Indique où tu es bloqué. Ne transmets jamais de mot de passe, de code PIN ou de connexion.",
  "support.expect2":
    "Pour un paiement, indique la référence, la date et le montant. Nous visons une réponse sous 48 heures pour les demandes de remboursement.",
  "support.expect3": "Pour une erreur, précise la référence du sujet et le numéro de la question.",
  "support.quickLinksTitle": "Sujets d'aide fréquents",
  "support.linkPayment": "Paiement et mise à niveau Premium",
  "support.linkAccount": "Compte et paramètres du profil",
  "support.linkPapers": "Parcourir les épreuves disponibles",
  "support.linkSignIn": "Aide à la connexion",
  "support.subjectPlaceholder": "Sujet",
  "support.sendRequest": "Envoyer la demande",
  "support.emailOpened":
    "Ton application e-mail devrait s'ouvrir avec la demande préremplie. Nous répondons sous 24 heures.",
  "support.noEmailApp": "Pas d'application e-mail ? Écris-nous directement à",
  "support.autoDetails":
    "Ton plan, ta classe et tes matières sont ajoutés automatiquement pour accélérer l'aide.",
};

const dictionaries = { en, fr };

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function languageToLocale(language?: Language | null): Locale {
  return language === "french" ? "fr" : "en";
}

export function localeToLanguage(locale: Locale): Language {
  return locale === "fr" ? "french" : "english";
}

function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  let saved;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    /* storage optional */
  }
  if (saved === "en" || saved === "fr") return saved;
  return window.navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function I18nProvider({
  children,
  fixed,
  initial,
}: {
  children: ReactNode;
  fixed?: Locale;
  initial?: Locale;
}) {
  const [preferred, setLocaleState] = useState<Locale>(initial ?? "en");
  useEffect(() => {
    if (initial) {
      setLocaleState(initial);
      try {
        window.localStorage.setItem(STORAGE_KEY, initial);
      } catch {
        /* optional */
      }
    } else setLocaleState(detectInitialLocale());
  }, [initial]);
  const locale = fixed ?? preferred;

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch {
      /* in-memory preference */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale + "-CM";
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey) => dictionaries[locale][key] ?? dictionaries.en[key] ?? key,
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}

export function useSyncLocaleFromProfile(language?: Language | null) {
  const { locale, setLocale } = useI18n();
  useEffect(() => {
    if (!language) return;
    try {
      if (typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      return;
    }
    const profileLocale = languageToLocale(language);
    if (profileLocale !== locale) setLocale(profileLocale);
  }, [language, locale, setLocale]);
}
