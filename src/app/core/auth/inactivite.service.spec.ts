import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { InactiviteService } from './inactivite.service';
import { AuthService } from './auth.service';

describe('InactiviteService : déconnexion après 15 minutes sans action (guide ANSSI, R29)', () => {
  const MINUTE = 60_000;
  const logout = vi.fn();
  let service: InactiviteService;

  const attendre = (ms: number) => vi.advanceTimersByTime(ms);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 28, 9, 0, 0));
    localStorage.removeItem('logintegrite.derniereActivite');
    logout.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { logout } }] });
    service = TestBed.inject(InactiviteService);
    service.demarrer();
  });

  afterEach(() => {
    service.arreter();
    vi.useRealTimers();
    localStorage.removeItem('logintegrite.derniereActivite');
  });

  it('ne fait rien avant 14 minutes', () => {
    attendre(13 * MINUTE);

    expect(service.avertissement()).toBe(false);
    expect(logout).not.toHaveBeenCalled();
  });

  it('avertit une minute avant', () => {
    attendre(14 * MINUTE + 5_000);

    expect(service.avertissement()).toBe(true);
    expect(logout).not.toHaveBeenCalled();
  });

  it('déconnecte une seule fois après 15 minutes sans action', () => {
    attendre(17 * MINUTE);

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('repart de zéro à chaque action', () => {
    attendre(14 * MINUTE + 5_000);
    document.dispatchEvent(new KeyboardEvent('keydown'));
    expect(service.avertissement()).toBe(false);

    attendre(13 * MINUTE);

    expect(logout).not.toHaveBeenCalled();
  });

  it('tient compte de l’activité dans un autre onglet', () => {
    attendre(10 * MINUTE);
    localStorage.setItem('logintegrite.derniereActivite', String(Date.now()));

    attendre(10 * MINUTE);

    expect(logout).not.toHaveBeenCalled();
  });

  it('au réveil de l’ordinateur, un mouvement de souris ne prolonge pas une session expirée', () => {
    vi.setSystemTime(new Date(Date.now() + 40 * MINUTE));

    document.dispatchEvent(new MouseEvent('mousemove'));

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('ne surveille plus rien une fois arrêté', () => {
    service.arreter();

    attendre(30 * MINUTE);

    expect(logout).not.toHaveBeenCalled();
  });
});
