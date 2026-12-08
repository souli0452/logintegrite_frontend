import { Component, ChangeDetectionStrategy, DestroyRef, HostListener, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';
import { Filigrane } from '../filigrane/filigrane';
import { PosteSecuriteService } from '../../core/security/poste-securite.service';
import { InactiviteService } from '../../core/auth/inactivite.service';
import { SidebarStateService } from '../../core/services/sidebar-state.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, Sidebar, Topbar, Filigrane],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss'
})
export class MainLayout {
  protected readonly securite = inject(PosteSecuriteService);
  protected readonly inactivite = inject(InactiviteService);
  protected readonly menu = inject(SidebarStateService);

  /** Telephone : la touche Echap referme le menu. */
  @HostListener('document:keydown.escape')
  protected fermerMenu(): void {
    this.menu.fermerTiroir();
  }

  constructor() {
    this.securite.demarrer();
    this.inactivite.demarrer();
    inject(DestroyRef).onDestroy(() => this.inactivite.arreter());
  }
}
