import { Injectable, signal } from '@angular/core';

const CLE_PREFERENCE = 'logintegrite.menu.plie';
const LARGEUR_PETIT_ECRAN = 900;
/** Jusqu'a cette largeur (telephone), le menu n'est plus une colonne : il se cache derriere un bouton. */
export const LARGEUR_TELEPHONE = 600;

/**
 * Etat du menu lateral : deplie par defaut sur ordinateur (les libelles restent visibles),
 * replie par defaut sur petit ecran. Le choix de l'utilisateur est memorise dans ce navigateur.
 */
@Injectable({ providedIn: 'root' })
export class SidebarStateService {
  readonly pliee = signal(this.etatInitial());

  /** Vrai sur telephone : le menu est alors un tiroir qui passe par-dessus la page. */
  readonly telephone = signal(this.estTelephone());
  /** Tiroir ouvert (telephone seulement) ; jamais memorise : il est ferme a chaque ouverture de l'application. */
  readonly tiroirOuvert = signal(false);

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const media = window.matchMedia(`(max-width: ${LARGEUR_TELEPHONE}px)`);
      media.addEventListener?.('change', (e) => {
        this.telephone.set(e.matches);
        if (!e.matches) this.tiroirOuvert.set(false);
      });
    }
  }

  basculerTiroir(): void {
    this.tiroirOuvert.update((o) => !o);
  }

  fermerTiroir(): void {
    this.tiroirOuvert.set(false);
  }

  etendre(): void {
    this.definir(false);
  }

  reduire(): void {
    this.definir(true);
  }

  basculer(): void {
    this.definir(!this.pliee());
  }

  private definir(pliee: boolean): void {
    this.pliee.set(pliee);
    try {
      localStorage.setItem(CLE_PREFERENCE, pliee ? '1' : '0');
    } catch {
      /* stockage indisponible (navigation privee) : la preference n'est simplement pas memorisee */
    }
  }

  private estTelephone(): boolean {
    return typeof window !== 'undefined' && window.innerWidth <= LARGEUR_TELEPHONE;
  }

  private etatInitial(): boolean {
    if (typeof window !== 'undefined' && window.innerWidth <= LARGEUR_PETIT_ECRAN) {
      return true;
    }
    try {
      return localStorage.getItem(CLE_PREFERENCE) === '1';
    } catch {
      return false;
    }
  }
}
