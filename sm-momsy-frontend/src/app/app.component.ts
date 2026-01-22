import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EnumsService } from './services/enums.service';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet // Permette di visualizzare i componenti delle rotte
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'sm-momsy';
  constructor(private enumsService: EnumsService, private authService: AuthService) { }

  async ngOnInit() {
    if(this.authService.isAuthenticated()){
      await this.enumsService.loadAll();
    }
  }
}