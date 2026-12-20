import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TimelineModule } from 'primeng/timeline';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';

interface HistoryEvent {
  year: string;
  title: string;
  text: string;
  icon: string;
  current?: boolean;
}

@Component({
  selector: 'app-histoire',
  imports: [RouterLink, TimelineModule, CardModule, ButtonModule],
  templateUrl: './histoire.html',
  styleUrl: './histoire.css'
})
export class Histoire {
  protected readonly events: HistoryEvent[] = [
    {
      year: '2014',
      title: 'La naissance de VASKO',
      icon: 'pi pi-sparkles',
      text: "Fred monte un tribute de Vasco Rossi avec des amis musiciens. L'idée lui vient en partie du live 2008 de Vasco Rossi."
    },
    {
      year: '2015',
      title: 'Premier concert',
      icon: 'pi pi-microphone',
      text: 'Notre première scène au Lycée Jules Verne de Mondeville devant 50 spectateurs enthousiastes. Une chouette expérience avec 3 chansons jouées.'
    },
    {
      year: '2017',
      title: "Festival d'Émieville",
      icon: 'pi pi-star',
      text: "Sur la grande scène du Festival d'Émieville, devant 1000 personnes."
    },
    {
      year: '2024',
      title: 'La reformation',
      icon: 'pi pi-refresh',
      text: "Après un arrêt en 2019, Fred reforme VASKO fin 2023 avec d'anciens membres et de nouveaux musiciens. Retour sur scène en juin 2024 à la fête de la musique d'Argentan."
    },
    {
      year: String(new Date().getFullYear()),
      title: 'Concerts en Normandie',
      icon: 'pi pi-bolt',
      current: true,
      text: 'Moult, Mondeville, May-sur-Orne, Pont-Audemer, Argences : le groupe enchaîne les dates en Normandie. Les prochaines sont sur la page Concerts.'
    }
  ];
}
