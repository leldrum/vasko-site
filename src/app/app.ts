import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Navbar } from './components/navbar/navbar';
import { Footer } from './components/footer/footer';
import { Toasts } from './components/toasts/toasts';

@Component({
  selector: 'app-root',
  imports: [Navbar, RouterOutlet, Footer, Toasts, ConfirmDialog],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {}
