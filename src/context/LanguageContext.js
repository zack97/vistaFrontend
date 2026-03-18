import React, { createContext, useContext, useState } from 'react';

const translations = {
  fr: {
    // Navbar
    home: 'Accueil',
    rooms: 'Chambres',
    contact: 'Contact',
    login: 'Connexion',
    register: "S'inscrire",
    profile: 'Mon Profil',
    chat: 'Messagerie',
    logout: 'Déconnexion',
    // HomePage
    hero_title: 'Bienvenue à HôtelVista',
    hero_subtitle: 'Une expérience de luxe inoubliable',
    hero_btn: 'Découvrir nos chambres',
    search_checkin: 'Arrivée',
    search_checkout: 'Départ',
    search_guests: 'Voyageurs',
    search_btn: 'Rechercher',
    // Rooms
    rooms_title: 'Nos Chambres',
    rooms_subtitle: 'Trouvez la chambre idéale pour votre séjour',
    per_night: '/ nuit',
    book_now: 'Voir & Réserver',
    available: 'Disponible',
    unavailable: 'Indisponible',
    // Room Detail
    capacity: 'Capacité',
    size: 'Superficie',
    floor: 'Étage',
    view: 'Vue',
    bed: 'Lit',
    amenities: 'Équipements',
    reserve: 'Réserver',
    check_availability: 'Vérifier disponibilité',
    // Reviews
    reviews: 'Avis clients',
    write_review: '✍️ Écrire un avis',
    login_review: 'Connectez-vous pour laisser un avis',
    // Auth
    email: 'Adresse email',
    password: 'Mot de passe',
    first_name: 'Prénom',
    last_name: 'Nom',
    login_btn: 'Se connecter',
    register_btn: "S'inscrire",
    no_account: 'Pas encore de compte?',
    have_account: 'Déjà un compte?',
    // Footer
    footer_tagline: "L'excellence au cœur de votre séjour",
    // General
    loading: 'Chargement...',
    error: 'Erreur',
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    edit: 'Modifier',
    close: 'Fermer',
    // Cookie banner
    cookie_text: 'Nous utilisons des cookies pour améliorer votre expérience sur notre site.',
    cookie_accept: 'Accepter',
    cookie_decline: 'Refuser',
    cookie_learn: 'En savoir plus',
  },
  en: {
    home: 'Home',
    rooms: 'Rooms',
    contact: 'Contact',
    login: 'Login',
    register: 'Register',
    profile: 'My Profile',
    chat: 'Messaging',
    logout: 'Logout',
    hero_title: 'Welcome to HôtelVista',
    hero_subtitle: 'An unforgettable luxury experience',
    hero_btn: 'Discover our rooms',
    search_checkin: 'Check-in',
    search_checkout: 'Check-out',
    search_guests: 'Guests',
    search_btn: 'Search',
    rooms_title: 'Our Rooms',
    rooms_subtitle: 'Find the perfect room for your stay',
    per_night: '/ night',
    book_now: 'View & Book',
    available: 'Available',
    unavailable: 'Unavailable',
    capacity: 'Capacity',
    size: 'Size',
    floor: 'Floor',
    view: 'View',
    bed: 'Bed',
    amenities: 'Amenities',
    reserve: 'Reserve',
    check_availability: 'Check availability',
    reviews: 'Guest Reviews',
    write_review: '✍️ Write a review',
    login_review: 'Login to leave a review',
    email: 'Email address',
    password: 'Password',
    first_name: 'First name',
    last_name: 'Last name',
    login_btn: 'Sign in',
    register_btn: 'Register',
    no_account: 'No account yet?',
    have_account: 'Already have an account?',
    footer_tagline: 'Excellence at the heart of your stay',
    loading: 'Loading...',
    error: 'Error',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    cookie_text: 'We use cookies to improve your experience on our site.',
    cookie_accept: 'Accept',
    cookie_decline: 'Decline',
    cookie_learn: 'Learn more',
  },
  nl: {
    home: 'Home',
    rooms: 'Kamers',
    contact: 'Contact',
    login: 'Inloggen',
    register: 'Registreren',
    profile: 'Mijn Profiel',
    chat: 'Berichten',
    logout: 'Uitloggen',
    hero_title: 'Welkom bij HôtelVista',
    hero_subtitle: 'Een onvergetelijke luxe-ervaring',
    hero_btn: 'Ontdek onze kamers',
    search_checkin: 'Aankomst',
    search_checkout: 'Vertrek',
    search_guests: 'Gasten',
    search_btn: 'Zoeken',
    rooms_title: 'Onze Kamers',
    rooms_subtitle: 'Vind de perfecte kamer voor uw verblijf',
    per_night: '/ nacht',
    book_now: 'Bekijk & Boek',
    available: 'Beschikbaar',
    unavailable: 'Niet beschikbaar',
    capacity: 'Capaciteit',
    size: 'Oppervlakte',
    floor: 'Verdieping',
    view: 'Uitzicht',
    bed: 'Bed',
    amenities: 'Faciliteiten',
    reserve: 'Reserveren',
    check_availability: 'Beschikbaarheid controleren',
    reviews: 'Gastbeoordelingen',
    write_review: '✍️ Schrijf een beoordeling',
    login_review: 'Log in om een beoordeling achter te laten',
    email: 'E-mailadres',
    password: 'Wachtwoord',
    first_name: 'Voornaam',
    last_name: 'Achternaam',
    login_btn: 'Inloggen',
    register_btn: 'Registreren',
    no_account: 'Nog geen account?',
    have_account: 'Al een account?',
    footer_tagline: 'Excellentie in het hart van uw verblijf',
    loading: 'Laden...',
    error: 'Fout',
    save: 'Opslaan',
    cancel: 'Annuleren',
    delete: 'Verwijderen',
    edit: 'Bewerken',
    close: 'Sluiten',
    cookie_text: 'We gebruiken cookies om uw ervaring op onze site te verbeteren.',
    cookie_accept: 'Accepteren',
    cookie_decline: 'Weigeren',
    cookie_learn: 'Meer info',
  }
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('hotel_lang') || 'fr');

  const changeLang = (l) => {
    setLang(l);
    localStorage.setItem('hotel_lang', l);
  };

  const t = (key) => translations[lang]?.[key] || translations['fr'][key] || key;

  return (
    <LanguageContext.Provider value={{ lang, changeLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
