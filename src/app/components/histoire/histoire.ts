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
      text: "Fred décide de monter un tribute de Vasco Rossi avec des amis musiciens. C'est le début de l'aventure VASKO. La création du groupe est venue notamment grâce au live 2008 de Vasco Rossi."
    },
    {
      year: '2015',
      title: 'Premier concert',
      icon: 'pi pi-microphone',
      text: 'Notre première scène au Lycée Jules Verne de Mondeville devant 50 spectateurs enthousiastes. Une chouette expérience avec 3 chansons jouées.'
    },
    {
      year: '2017',
      title: 'Concert marquant',
      icon: 'pi pi-star',
      text: "Sur la grande scène du Festival d'Émieville devant pas moins de 1000 personnes. Un moment inoubliable qui a marqué un tournant dans notre parcours."
    },
    {
      year: '2024',
      title: 'La renaissance',
      icon: 'pi pi-refresh',
      text: 'La reprise des activités du groupe avec de nouveaux membres et une énergie renouvelée.'
    },
    {
      year: String(new Date().getFullYear()),
      title: "L'aventure continue",
      icon: 'pi pi-bolt',
      current: true,
      text: "Aujourd'hui, VASKO continue de faire vibrer les scènes avec son rock italien énergique. L'histoire ne fait que commencer…"
    }
  ];
}
