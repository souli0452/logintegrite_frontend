import { Injectable, NgZone, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

const DUREE_MAXIMALE = 15 * 60_000;
const AVERTIR_AVANT = 60_000;
const CONTROLE_TOUTES_LES = 5_000;
const CLE = 'logintegrite.derniereActivite';
const ACTIONS = ['mousedown', 'mousemove', 'keydown', 'wheel', 'scroll', 'touchstart'];

/**
 * Déconnecte après 15 minutes sans action (guide ANSSI, R29). Keycloak ne peut pas le mesurer seul : l'écran
 * renouvelle le jeton dès qu'il expire, ce qui prolonge la session tant que l'onglet reste ouvert.
 * L'heure de la dernière action est partagée entre les onglets, et comparée à l'horloge (mise en veille comprise).
 */
@Injectable({ providedIn: 'root' })
export class InactiviteService {
  private readonly auth = inject(AuthService);
  private readonly zone = inject(NgZone);

  /** Vrai pendant la dernière minute avant la déconnexion. */
  readonly avertissement = signal(false);

  private derniereAction = 0;
  private minuteur: ReturnType<typeof setInterval> | null = null;

  private readonly surAction = () => {
    // Une session déjà expirée (réveil de l'ordinateur) n'est pas prolongée par le premier mouvement
    if (this.inactifDepuis() >= DUREE_MAXIMALE) {
      this.deconnecter();
      return;
    }
    // Pas plus d'une écriture par seconde : la souris émet des dizaines d'événements
    if (Date.now() - this.derniereAction >= 1_000) {
      this.noter();
    }
    if (this.avertissement()) {
      this.zone.run(() => this.avertissement.set(false));
    }
  };

  demarrer(): void {
    this.arreter();
    this.noter();
    // Hors d'Angular : ces événements ne doivent pas redessiner l'écran à chaque mouvement
    this.zone.runOutsideAngular(() => {
      ACTIONS.forEach((a) => document.addEventListener(a, this.surAction, { capture: true, passive: true }));
      this.minuteur = setInterval(() => this.controler(), CONTROLE_TOUTES_LES);
    });
  }

  arreter(): void {
    ACTIONS.forEach((a) => document.removeEventListener(a, this.surAction, { capture: true }));
    if (this.minuteur) {
      clearInterval(this.minuteur);
      this.minuteur = null;
    }
    this.avertissement.set(false);
  }

  private controler(): void {
    const inactif = this.inactifDepuis();
    if (inactif >= DUREE_MAXIMALE) {
      this.deconnecter();
      return;
    }
    const bientot = inactif >= DUREE_MAXIMALE - AVERTIR_AVANT;
    if (bientot !== this.avertissement()) {
      this.zone.run(() => this.avertissement.set(bientot));
    }
  }

  private deconnecter(): void {
    this.arreter();
    void this.auth.logout();
  }

  private inactifDepuis(): number {
    let autresOnglets = 0;
    try {
      autresOnglets = Number(localStorage.getItem(CLE)) || 0;
    } catch {
      /* stockage refusé : seul cet onglet compte */
    }
    return Date.now() - Math.max(this.derniereAction, autresOnglets);
  }

  private noter(): void {
    this.derniereAction = Date.now();
    try {
      localStorage.setItem(CLE, String(this.derniereAction));
    } catch {
      /* stockage refusé */
    }
  }
}
